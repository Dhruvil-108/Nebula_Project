import pytest
from pydantic import BaseModel, Field, ValidationError

from app.core.errors import TenantMissingError
from app.core.gateway import run_task
from app.schemas.common import TenantContext


class SimpleOutput(BaseModel):
    score: int = Field(default=50)
    summary: str = Field(default="")


def dummy_fallback(tenant: TenantContext, payload: dict) -> dict:
    return {
        "score": 75,
        "summary": f"Fallback calculation for {payload.get('name', 'unknown')}",
    }


def dummy_validator(result: dict, payload: dict) -> dict:
    result["score"] = min(100, max(0, result.get("score", 0)))
    return result


def test_tenant_context_empty_org_rejected():
    with pytest.raises(ValidationError):
        TenantContext(organizationId="")


@pytest.mark.asyncio
async def test_gateway_missing_tenant_raises():
    with pytest.raises(TenantMissingError):
        await run_task(
            task="lead_score",
            tenant=None,  # type: ignore
            payload={"name": "Test"},
            output_schema=SimpleOutput,
            fallback_fn=dummy_fallback,
        )


@pytest.mark.asyncio
async def test_gateway_offline_fallback():
    tenant = TenantContext(organizationId="test_org_001")
    payload = {"name": "Acme Corp"}

    result, meta = await run_task(
        task="lead_score",
        tenant=tenant,
        payload=payload,
        output_schema=SimpleOutput,
        fallback_fn=dummy_fallback,
        business_validator=dummy_validator,
        use_cache=False,
    )

    assert result["score"] == 75
    assert "Acme Corp" in result["summary"]
    assert meta.isFallback is True
    assert meta.fallbackReason == "offline_mode"
    assert meta.provider == "fallback"
    assert len(meta.inputHash) == 64
