import hashlib
import logging
import sys
import time
from typing import Any

import orjson

from app.schemas.common import Meta

# Configure structured JSON logger
logger = logging.getLogger("nebula.ai")
logger.setLevel(logging.INFO)

# Structured JSON log handler
class JsonLogFormatter(logging.Formatter):
    """Format log events as single-line JSON without tenant PII or prompt bodies."""

    def format(self, record: logging.LogRecord) -> str:
        log_payload = {
            "timestamp": time.time(),
            "level": record.levelname,
            "message": record.getMessage(),
            "name": record.name,
        }
        if hasattr(record, "telemetry"):
            log_payload["telemetry"] = record.telemetry
        return orjson.dumps(log_payload).decode("utf-8")


if not logger.handlers:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonLogFormatter())
    logger.addHandler(handler)


def hash_payload(data: Any) -> str:
    """Compute deterministic SHA-256 hash of any input payload."""
    try:
        raw_bytes = orjson.dumps(data, option=orjson.OPT_SORT_KEYS)
    except Exception:
        raw_bytes = str(data).encode("utf-8")
    return hashlib.sha256(raw_bytes).hexdigest()


def build_meta(
    provider: str,
    model: str,
    latency_ms: int,
    input_hash: str,
    tokens_in: int = 0,
    tokens_out: int = 0,
    cache_hit: bool = False,
    is_fallback: bool = False,
    fallback_reason: str | None = None,
    prompt_version: str = "v1",
    injection_flagged: bool = False,
) -> Meta:
    """Construct validated Meta telemetry object."""
    return Meta(
        provider=provider,
        model=model,
        latencyMs=max(0, latency_ms),
        tokensIn=max(0, tokens_in),
        tokensOut=max(0, tokens_out),
        inputHash=input_hash,
        cacheHit=cache_hit,
        isFallback=is_fallback,
        fallbackReason=fallback_reason,
        promptVersion=prompt_version,
        injectionFlagged=injection_flagged,
    )


def log_task_execution(
    task: str,
    organization_id: str,
    meta: Meta,
) -> None:
    """Safely log task telemetry to stdout without exposing prompts, PII, or API keys."""
    telemetry_data = {
        "task": task,
        "orgHash": hashlib.sha256(organization_id.encode("utf-8")).hexdigest()[:12],
        "provider": meta.provider,
        "model": meta.model,
        "latencyMs": meta.latencyMs,
        "tokensIn": meta.tokensIn,
        "tokensOut": meta.tokensOut,
        "cacheHit": meta.cacheHit,
        "isFallback": meta.isFallback,
        "fallbackReason": meta.fallbackReason,
        "promptVersion": meta.promptVersion,
        "injectionFlagged": meta.injectionFlagged,
    }

    record = logging.LogRecord(
        name="nebula.ai",
        level=logging.INFO if not meta.isFallback else logging.WARNING,
        pathname="",
        lineno=0,
        msg=f"Task '{task}' executed {'(FALLBACK)' if meta.isFallback else 'successfully'}",
        args=(),
        exc_info=None,
    )
    record.telemetry = telemetry_data
    logger.handle(record)

