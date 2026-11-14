from typing import Any

from app.core.gateway import run_task
from app.modules.analytics.fallbacks import (
    fallback_executive_summary,
    fallback_metric_anomaly,
    fallback_natural_language_query,
)
from app.schemas.analytics import (
    ExecutiveSummaryOutput,
    ExecutiveSummaryPayload,
    MetricAnomalyOutput,
    MetricAnomalyPayload,
    NaturalLanguageQueryOutput,
    NaturalLanguageQueryPayload,
)
from app.schemas.common import Meta, TenantContext


async def generate_executive_summary(
    tenant: TenantContext, payload: ExecutiveSummaryPayload
) -> tuple[ExecutiveSummaryOutput, Meta]:
    """Generate high-level narrative performance brief grounded strictly in KPI numbers."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_executive_summary(ExecutiveSummaryPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="executive_summary",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=ExecutiveSummaryOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return ExecutiveSummaryOutput(**data_dict), meta


async def answer_natural_language_query(
    tenant: TenantContext, payload: NaturalLanguageQueryPayload
) -> tuple[NaturalLanguageQueryOutput, Meta]:
    """Answer natural language business query grounded in context metrics."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_natural_language_query(NaturalLanguageQueryPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="natural_language_query",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=NaturalLanguageQueryOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return NaturalLanguageQueryOutput(**data_dict), meta


async def explain_metric_anomaly(
    tenant: TenantContext, payload: MetricAnomalyPayload
) -> tuple[MetricAnomalyOutput, Meta]:
    """Diagnose statistical anomaly and provide operational root-cause explanation."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_metric_anomaly(MetricAnomalyPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="metric_anomaly",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=MetricAnomalyOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return MetricAnomalyOutput(**data_dict), meta
