import time
from typing import Any, Callable, Type

from pydantic import BaseModel

from app.config import get_settings
from app.core.cache import get_cache_service
from app.core.errors import (
    CircuitBreakerOpenError,
    GroqTimeoutError,
    NebulaAIError,
    OfflineModeError,
    RateLimitExceededError,
    TenantMissingError,
)
from app.core.groq_client import get_groq_client
from app.core.prompts import PromptSpec, get_prompt_registry
from app.core.ratelimit import get_rate_limiter
from app.core.sanitizer import (
    harden_output_strings,
    sanitize_dict_fields,
    validate_ask_crm_filters,
)
from app.core.telemetry import build_meta, hash_payload, log_task_execution
from app.schemas.common import Meta, TenantContext


async def run_task(
    task: str,
    tenant: TenantContext,
    payload: dict[str, Any],
    output_schema: Type[BaseModel],
    fallback_fn: Callable[[TenantContext, dict[str, Any]], dict[str, Any]],
    business_validator: Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]] | None = None,
    use_cache: bool = True,
    cache_ttl: int | None = None,
) -> tuple[dict[str, Any], Meta]:
    """Central gateway orchestrating:

    Tenant validation -> Rate limiting -> Sanitization -> Cache lookup ->
    Groq call -> Schema & Business validation -> Deterministic fallback -> Telemetry logging.
    """
    start_time = time.time()
    settings = get_settings()
    prompt_registry = get_prompt_registry()
    cache_service = get_cache_service()
    rate_limiter = get_rate_limiter()
    groq_client = get_groq_client()

    # 1. Enforce Multi-Tenancy Scoping
    if not tenant or not tenant.organizationId or not tenant.organizationId.strip():
        raise TenantMissingError("All AI requests require a non-empty organizationId.")

    # 2. Rate Limiting Check
    await rate_limiter.check_and_increment(tenant.organizationId)

    # 3. Retrieve Prompt Specification
    spec: PromptSpec = prompt_registry.get_spec(task)

    # 4. Input Sanitization & Hash Calculation
    sanitized_payload, injection_flagged = sanitize_dict_fields(payload)
    input_hash = hash_payload(sanitized_payload)

    # 5. Cache Lookup
    cache_key = cache_service.generate_key(
        organization_id=tenant.organizationId,
        task=task,
        prompt_version=spec.version,
        payload_obj=sanitized_payload,
    )

    if use_cache:
        cached_val = await cache_service.get(cache_key)
        if cached_val is not None:
            latency_ms = int((time.time() - start_time) * 1000)
            meta = build_meta(
                provider="cache",
                model=settings.GROQ_MODEL,
                latency_ms=latency_ms,
                input_hash=input_hash,
                cache_hit=True,
                is_fallback=False,
                prompt_version=spec.version,
                injection_flagged=injection_flagged,
            )
            log_task_execution(task, tenant.organizationId, meta)
            return cached_val, meta

    # 6. Attempt LLM Call if in Live Mode
    tokens_in = 0
    tokens_out = 0
    fallback_reason: str | None = None
    result_data: dict[str, Any] | None = None

    try:
        if settings.AI_MODE == "offline":
            raise OfflineModeError("AI_MODE=offline")

        # Render prompt template
        rendered_prompt, _ = prompt_registry.render(task, sanitized_payload)

        # Call Groq gpt-oss-120b
        raw_result, tokens_in, tokens_out = await groq_client.execute_structured(
            prompt=rendered_prompt,
            output_schema=output_schema,
            temperature=spec.temperature,
            reasoning_effort=spec.reasoning_effort,
            max_completion_tokens=spec.max_completion_tokens,
        )

        # Output hardening
        hardened_result = harden_output_strings(raw_result)

        # Special Ask-CRM security guardrail
        if task == "ask_crm" and "filters" in hardened_result:
            validate_ask_crm_filters(hardened_result["filters"])

        # Business Rules Validator (e.g. clamp scores, date sanity, pricing checks)
        if business_validator is not None:
            result_data = business_validator(hardened_result, sanitized_payload)
        else:
            result_data = hardened_result

        # Store in cache
        if use_cache and result_data:
            await cache_service.set(cache_key, result_data, ttl=cache_ttl)

    except OfflineModeError:
        fallback_reason = "offline_mode"
    except CircuitBreakerOpenError:
        fallback_reason = "circuit_breaker_open"
    except GroqTimeoutError:
        fallback_reason = "groq_timeout"
    except RateLimitExceededError:
        raise
    except NebulaAIError as nae:
        fallback_reason = nae.fallback_reason
    except Exception as exc:
        fallback_reason = f"error_{type(exc).__name__.lower()}"

    # 7. Fallback Execution if LLM did not complete successfully
    is_fallback = False
    if result_data is None:
        is_fallback = True
        result_data = fallback_fn(tenant, sanitized_payload)
        # Apply output hardening to fallback as well
        result_data = harden_output_strings(result_data)

    latency_ms = int((time.time() - start_time) * 1000)

    # 8. Build Meta and Log
    meta = build_meta(
        provider="fallback" if is_fallback else "groq",
        model="deterministic_rules" if is_fallback else settings.GROQ_MODEL,
        latency_ms=latency_ms,
        input_hash=input_hash,
        tokens_in=tokens_in,
        tokens_out=tokens_out,
        cache_hit=False,
        is_fallback=is_fallback,
        fallback_reason=fallback_reason,
        prompt_version=spec.version,
        injection_flagged=injection_flagged,
    )

    log_task_execution(task, tenant.organizationId, meta)
    return result_data, meta

