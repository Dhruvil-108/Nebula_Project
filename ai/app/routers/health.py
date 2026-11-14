import time

from fastapi import APIRouter, Response, status

from app.config import get_settings
from app.core.groq_client import get_groq_client

router = APIRouter(tags=["Health"])


@router.get("/health", summary="Liveness probe")
async def health_check():
    """Liveness probe returning 200 OK if service is up."""
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "service": "nebula-ai",
    }


@router.get("/health/ready", summary="Readiness probe")
async def readiness_check(response: Response):
    """Readiness probe checking configuration, circuit breaker, and provider status."""
    settings = get_settings()
    groq_wrapper = get_groq_client()
    breaker_state = groq_wrapper.circuit_breaker.state

    ready = True
    details = {
        "mode": settings.AI_MODE,
        "circuitBreaker": breaker_state,
        "model": settings.GROQ_MODEL,
        "configLoaded": True,
    }

    if breaker_state == "OPEN":
        ready = False
        details["reason"] = "Circuit breaker open due to provider connectivity issues"

    if not ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": "ready" if ready else "not_ready",
        "details": details,
        "timestamp": time.time(),
    }

