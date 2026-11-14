from fastapi import APIRouter, Depends

from app.deps import verify_internal_key
from app.modules.analytics import service
from app.schemas.analytics import (
    ExecutiveSummaryOutput,
    ExecutiveSummaryPayload,
    MetricAnomalyOutput,
    MetricAnomalyPayload,
    NaturalLanguageQueryOutput,
    NaturalLanguageQueryPayload,
)
from app.schemas.common import BaseRequest, BaseResponse

router = APIRouter(
    prefix="/v1/analytics",
    tags=["Analytics"],
    dependencies=[Depends(verify_internal_key)],
)


@router.post("/executive-summary", response_model=BaseResponse[ExecutiveSummaryOutput])
async def executive_summary_endpoint(
    req: BaseRequest[ExecutiveSummaryPayload],
) -> BaseResponse[ExecutiveSummaryOutput]:
    """Generate high-level narrative performance brief grounded strictly in KPI numbers."""
    data, meta = await service.generate_executive_summary(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/natural-language-query", response_model=BaseResponse[NaturalLanguageQueryOutput])
async def natural_language_query_endpoint(
    req: BaseRequest[NaturalLanguageQueryPayload],
) -> BaseResponse[NaturalLanguageQueryOutput]:
    """Answer natural language business questions grounded in verified context metrics."""
    data, meta = await service.answer_natural_language_query(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/anomaly-explainer", response_model=BaseResponse[MetricAnomalyOutput])
async def anomaly_explainer_endpoint(
    req: BaseRequest[MetricAnomalyPayload],
) -> BaseResponse[MetricAnomalyOutput]:
    """Diagnose statistical metric deviation and suggest corrective actions."""
    data, meta = await service.explain_metric_anomaly(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)
