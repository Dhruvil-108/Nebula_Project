from datetime import date
from typing import Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class TenantContext(BaseModel):
    """Context identifying the tenant partition, user, timezone, and reference date."""

    organizationId: str = Field(..., min_length=1, description="Tenant organization ID")
    userId: str | None = Field(default=None, description="Requesting user ID")
    timezone: str = Field(default="UTC", description="Tenant local timezone name")
    today: str = Field(
        default_factory=lambda: date.today().isoformat(),
        description="Tenant current local date (YYYY-MM-DD)",
    )
    language: str = Field(default="en", description="Requested response language code")


class Meta(BaseModel):
    """Audit and telemetry metadata returned with every response."""

    provider: str = Field(default="groq", description="Primary AI provider or engine")
    model: str = Field(default="openai/gpt-oss-120b", description="Model identifier used")
    latencyMs: int = Field(default=0, ge=0, description="Processing latency in milliseconds")
    tokensIn: int = Field(default=0, ge=0, description="Input tokens used")
    tokensOut: int = Field(default=0, ge=0, description="Output/completion tokens used")
    inputHash: str = Field(default="", description="SHA-256 hash of task input")
    cacheHit: bool = Field(default=False, description="Whether result resolved from cache")
    isFallback: bool = Field(default=False, description="Whether deterministic fallback was used")
    fallbackReason: str | None = Field(
        default=None,
        description="Machine-readable fallback code (e.g. 'groq_timeout', 'schema_invalid', 'offline_mode')",
    )
    promptVersion: str = Field(default="v1", description="Template version utilized")
    injectionFlagged: bool = Field(
        default=False,
        description="Flag indicating potential prompt injection attempt was sanitized",
    )


class BaseRequest(BaseModel, Generic[T]):
    """Standard envelope for requests from Node.js."""

    tenant: TenantContext
    payload: T


class BaseResponse(BaseModel, Generic[T]):
    """Standard envelope returned to Node.js."""

    data: T
    meta: Meta


class ErrorDetail(BaseModel):
    """RFC-7807 problem detail item."""

    field: str | None = None
    message: str


class ProblemDetail(BaseModel):
    """RFC-7807 problem details object."""

    type: str = "about:blank"
    title: str
    status: int
    detail: str
    instance: str | None = None
    errors: list[ErrorDetail] = Field(default_factory=list)

