import asyncio
import time
from typing import Any, AsyncGenerator, Type

import httpx
from pydantic import BaseModel

from app.config import get_settings
from app.core.errors import (
    CircuitBreakerOpenError,
    GroqTimeoutError,
    OfflineModeError,
    SchemaValidationError,
)
from app.core.json_repair import repair_and_parse_json


def make_strict_json_schema(model_cls: Type[BaseModel]) -> dict[str, Any]:
    """Convert a Pydantic v2 model's JSON schema into a strict-mode compatible schema.

    Strict schemas require additionalProperties: false on all object definitions
    and ensure all properties are explicitly listed in the 'required' array.
    """
    raw_schema = model_cls.model_json_schema()

    def _normalize(node: Any) -> Any:
        if isinstance(node, dict):
            # If object type with properties, enforce additionalProperties: false and require all fields
            if node.get("type") == "object" or "properties" in node:
                node["additionalProperties"] = False
                props = node.get("properties", {})
                node["required"] = list(props.keys())

            # Recurse on all dictionary entries
            return {k: _normalize(v) for k, v in node.items()}
        elif isinstance(node, list):
            return [_normalize(item) for item in node]
        return node

    normalized = _normalize(raw_schema)
    # Remove top-level title and description to avoid schema parser quirks
    normalized.pop("title", None)
    normalized.pop("description", None)
    return normalized


class CircuitBreaker:
    """In-memory Circuit Breaker tracking consecutive failures and cooldowns."""

    def __init__(self, failure_threshold: int = 5, cooldown_seconds: float = 30.0):
        self.failure_threshold = failure_threshold
        self.cooldown_seconds = cooldown_seconds
        self.failure_count = 0
        self.state: str = "CLOSED"  # "CLOSED", "OPEN", "HALF_OPEN"
        self.last_failure_time: float = 0.0

    async def can_attempt(self) -> bool:
        now = time.time()
        if self.state == "CLOSED":
            return True
        elif self.state == "OPEN":
            if now - self.last_failure_time >= self.cooldown_seconds:
                self.state = "HALF_OPEN"
                return True
            return False
        elif self.state == "HALF_OPEN":
            # Allow a single probe request
            return True
        return False

    async def record_success(self) -> None:
        self.failure_count = 0
        self.state = "CLOSED"

    async def record_failure(self) -> None:
        self.failure_count += 1
        self.last_failure_time = time.time()
        if self.failure_count >= self.failure_threshold:
            self.state = "OPEN"


class GroqClientWrapper:
    """Wrapper around Groq Async client with structured outputs, reasoning controls, retries, and circuit breaker."""

    def __init__(self):
        settings = get_settings()
        self.settings = settings
        self.circuit_breaker = CircuitBreaker(
            failure_threshold=settings.CIRCUIT_BREAKER_FAILURE_THRESHOLD,
            cooldown_seconds=settings.CIRCUIT_BREAKER_COOLDOWN_SECONDS,
        )
        self._async_client = None

    def _get_client(self):
        if self._async_client is None:
            from groq import AsyncGroq
            self._async_client = AsyncGroq(
                api_key=self.settings.GROQ_API_KEY,
                timeout=httpx.Timeout(self.settings.GROQ_TIMEOUT_SECONDS, connect=5.0),
            )
        return self._async_client

    async def execute_structured(
        self,
        prompt: str,
        output_schema: Type[BaseModel],
        temperature: float = 0.1,
        reasoning_effort: str = "medium",
        max_completion_tokens: int = 1500,
        model_override: str | None = None,
        timeout_seconds: float | None = None,
    ) -> tuple[dict[str, Any], int, int]:
        """Execute structured JSON call to Groq gpt-oss-120b with fallback to json_repair.

        Returns:
            tuple[parsed_dict, tokens_in, tokens_out]
        """
        if self.settings.AI_MODE == "offline":
            raise OfflineModeError("AI_MODE is set to offline. Routing to deterministic fallback.")

        if not await self.circuit_breaker.can_attempt():
            raise CircuitBreakerOpenError(
                f"Groq circuit breaker is OPEN ({self.circuit_breaker.failure_count} consecutive failures). "
                f"Routing to deterministic fallback."
            )

        client = self._get_client()
        strict_schema = make_strict_json_schema(output_schema)
        schema_name = output_schema.__name__

        model = model_override or self.settings.GROQ_MODEL
        timeout = timeout_seconds or self.settings.GROQ_TIMEOUT_SECONDS

        # Construct messages
        messages = [
            {
                "role": "system",
                "content": (
                    "You are a strictly calibrated enterprise intelligence engine. "
                    "Follow all schema constraints precisely. Do NOT hallucinate data outside supplied context."
                ),
            },
            {"role": "user", "content": prompt},
        ]

        # Primary attempt with response_format json_schema
        payload_params: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": temperature,
            "max_completion_tokens": max_completion_tokens,
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": schema_name,
                    "strict": True,
                    "schema": strict_schema,
                },
            },
        }

        # For Groq models with reasoning (e.g. gpt-oss-120b, deepseek-r1), set reasoning_format to hidden
        # so output tokens are preserved for structured JSON content and reasoning does not leak
        if "gpt-oss" in model or "reasoning" in model or "r1" in model:
            payload_params["reasoning_format"] = "hidden"

        tokens_in = 0
        tokens_out = 0
        retries = 0
        max_retries = self.settings.GROQ_MAX_RETRIES

        while retries <= max_retries:
            try:
                response = await asyncio.wait_for(
                    client.chat.completions.create(**payload_params),
                    timeout=timeout,
                )

                if response.usage:
                    tokens_in = response.usage.prompt_tokens or 0
                    tokens_out = response.usage.completion_tokens or 0

                raw_content = response.choices[0].message.content or ""
                if not raw_content and hasattr(response.choices[0].message, "reasoning"):
                    raw_content = response.choices[0].message.reasoning or ""
                await self.circuit_breaker.record_success()

                # Parse and validate with Pydantic
                parsed_dict = repair_and_parse_json(raw_content)
                # Validate with model
                validated_model = output_schema.model_validate(parsed_dict)
                return validated_model.model_dump(), tokens_in, tokens_out

            except TimeoutError as te:
                await self.circuit_breaker.record_failure()
                if retries >= max_retries:
                    raise GroqTimeoutError(f"Groq request timed out after {timeout}s") from te
                retries += 1
                await asyncio.sleep(0.5 * (2 ** retries))

            except Exception as e:
                err_str = str(e).lower()
                # Check for rate limit (429) or temporary server error (503/500)
                is_rate_limit = "429" in err_str or "rate limit" in err_str
                is_server_err = "500" in err_str or "503" in err_str or "bad gateway" in err_str

                if is_rate_limit or is_server_err:
                    await self.circuit_breaker.record_failure()
                    # If fallback model is configured and different, try fallback model on retry
                    if is_rate_limit and self.settings.GROQ_FALLBACK_MODEL and model != self.settings.GROQ_FALLBACK_MODEL:
                        model = self.settings.GROQ_FALLBACK_MODEL
                        payload_params["model"] = model

                    if retries >= max_retries:
                        raise e
                    retries += 1
                    # Exponential backoff
                    await asyncio.sleep(1.0 * (2 ** retries))
                    continue

                # If json_schema mode was rejected by endpoint (e.g. 400 BadRequestError on schema or response_format), degrade to json_object mode
                if (
                    "response_format" in err_str
                    or "json_schema" in err_str
                    or "schema" in err_str
                    or "badrequesterror" in err_str
                    or "400" in err_str
                ):
                    payload_params["response_format"] = {"type": "json_object"}
                    retries += 1
                    continue

                # Content parsing or schema validation error
                if "validation" in err_str or isinstance(e, ValueError):
                    await self.circuit_breaker.record_failure()
                    raise SchemaValidationError(f"Failed to validate model schema: {e}") from e

                await self.circuit_breaker.record_failure()
                raise e

        raise SchemaValidationError("Exceeded max retries without successful structured extraction")

    async def execute_stream(
        self,
        prompt: str,
        temperature: float = 0.2,
        reasoning_effort: str = "medium",
        max_completion_tokens: int = 1500,
        timeout_seconds: float | None = None,
    ) -> AsyncGenerator[str, None]:
        """Stream response tokens for interactive copilots."""
        if self.settings.AI_MODE == "offline":
            yield "Service is currently operating in offline mode. Responses are generated via deterministic rules."
            return

        if not await self.circuit_breaker.can_attempt():
            yield "AI service circuit breaker is open due to recent upstream connectivity issues. Please try again shortly."
            return

        client = self._get_client()
        messages = [
            {"role": "system", "content": "You are the Nebula AI Enterprise Copilot. Be concise, grounded, and accurate."},
            {"role": "user", "content": prompt},
        ]

        stream_params: dict[str, Any] = {
            "model": self.settings.GROQ_MODEL,
            "messages": messages,
            "temperature": temperature,
            "max_completion_tokens": max_completion_tokens,
            "stream": True,
        }
        if (
            "gpt-oss" in self.settings.GROQ_MODEL
            or "reasoning" in self.settings.GROQ_MODEL
            or "r1" in self.settings.GROQ_MODEL
        ):
            stream_params["reasoning_format"] = "hidden"

        stream = await client.chat.completions.create(**stream_params)

        async for chunk in stream:
            content = chunk.choices[0].delta.content
            if content:
                yield content


# Global wrapper singleton
_groq_client_instance: GroqClientWrapper | None = None


def get_groq_client() -> GroqClientWrapper:
    global _groq_client_instance
    if _groq_client_instance is None:
        _groq_client_instance = GroqClientWrapper()
    return _groq_client_instance

