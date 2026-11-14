class NebulaAIError(Exception):
    """Base exception for all Nebula AI errors."""

    def __init__(self, message: str, fallback_reason: str = "internal_error", status_code: int = 500):
        super().__init__(message)
        self.message = message
        self.fallback_reason = fallback_reason
        self.status_code = status_code


class TenantMissingError(NebulaAIError):
    """Raised when request lacks organizationId."""

    def __init__(self, message: str = "Missing organizationId in tenant context"):
        super().__init__(message, fallback_reason="missing_tenant", status_code=400)


class RateLimitExceededError(NebulaAIError):
    """Raised when per-tenant rate limit or burst limit is exceeded."""

    def __init__(self, message: str = "Tenant rate limit exceeded", retry_after: int = 60):
        super().__init__(message, fallback_reason="rate_limited", status_code=429)
        self.retry_after = retry_after


class CircuitBreakerOpenError(NebulaAIError):
    """Raised when Groq circuit breaker is tripped open."""

    def __init__(self, message: str = "Circuit breaker is open due to consecutive provider errors"):
        super().__init__(message, fallback_reason="circuit_breaker_open", status_code=503)


class GroqTimeoutError(NebulaAIError):
    """Raised when Groq call exceeds timeout."""

    def __init__(self, message: str = "Groq API request timed out"):
        super().__init__(message, fallback_reason="groq_timeout", status_code=504)


class SchemaValidationError(NebulaAIError):
    """Raised when LLM output cannot be parsed into the target Pydantic schema."""

    def __init__(self, message: str = "Output failed schema validation"):
        super().__init__(message, fallback_reason="schema_invalid", status_code=422)


class GroundingFailedError(NebulaAIError):
    """Raised when financial amounts or critical entities fail grounding against source."""

    def __init__(self, message: str = "Financial amounts or dates not grounded in source"):
        super().__init__(message, fallback_reason="grounding_failed", status_code=422)


class OfflineModeError(NebulaAIError):
    """Raised in offline mode to route cleanly to deterministic fallback."""

    def __init__(self, message: str = "Service operating in offline mode"):
        super().__init__(message, fallback_reason="offline_mode", status_code=200)

