from fastapi import APIRouter, Depends

from app.deps import verify_internal_key
from app.modules.crm import service
from app.schemas.common import BaseRequest, BaseResponse
from app.schemas.crm import (
    Account360Output,
    Account360Payload,
    AskCrmOutput,
    AskCrmPayload,
    DailyBriefingOutput,
    DailyBriefingPayload,
    DealRiskOutput,
    DealRiskPayload,
    DuplicateSuggestionsOutput,
    DuplicateSuggestionsPayload,
    EmailAssistOutput,
    EmailAssistPayload,
    ForecastNarrativeOutput,
    ForecastNarrativePayload,
    LeadEnrichOutput,
    LeadEnrichPayload,
    LeadScoreOutput,
    LeadScorePayload,
    MeetingNotesOutput,
    MeetingNotesPayload,
    NextBestActionOutput,
    NextBestActionPayload,
    QuoteBuilderOutput,
    QuoteBuilderPayload,
    SalesCopilotOutput,
    SalesCopilotPayload,
)

router = APIRouter(
    prefix="/v1/crm",
    tags=["CRM"],
    dependencies=[Depends(verify_internal_key)],
)


@router.post("/lead-score", response_model=BaseResponse[LeadScoreOutput])
async def lead_score_endpoint(
    req: BaseRequest[LeadScorePayload],
) -> BaseResponse[LeadScoreOutput]:
    """Score and qualify prospective lead based on profile and activity signals."""
    data, meta = await service.score_lead(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/deal-risk", response_model=BaseResponse[DealRiskOutput])
async def deal_risk_endpoint(
    req: BaseRequest[DealRiskPayload],
) -> BaseResponse[DealRiskOutput]:
    """Evaluate deal velocity, stalled dwell time, and close probability."""
    data, meta = await service.analyze_deal_risk(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/next-best-action", response_model=BaseResponse[NextBestActionOutput])
async def next_best_action_endpoint(
    req: BaseRequest[NextBestActionPayload],
) -> BaseResponse[NextBestActionOutput]:
    """Determine highest-leverage next touchpoint for an opportunity, lead, or account."""
    data, meta = await service.get_next_best_action(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/email-assist", response_model=BaseResponse[EmailAssistOutput])
@router.post("/email-draft", response_model=BaseResponse[EmailAssistOutput])
async def email_assist_endpoint(
    req: BaseRequest[EmailAssistPayload],
) -> BaseResponse[EmailAssistOutput]:
    """Draft targeted sales outreach or strategic replies."""
    data, meta = await service.assist_email(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/meeting-notes", response_model=BaseResponse[MeetingNotesOutput])
async def meeting_notes_endpoint(
    req: BaseRequest[MeetingNotesPayload],
) -> BaseResponse[MeetingNotesOutput]:
    """Extract action items, discussion points, and sentiment from sales meeting notes."""
    data, meta = await service.extract_meeting_notes(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/ask-crm", response_model=BaseResponse[AskCrmOutput])
async def ask_crm_endpoint(
    req: BaseRequest[AskCrmPayload],
) -> BaseResponse[AskCrmOutput]:
    """Compile natural language queries into secure, validated MongoDB filter specs."""
    data, meta = await service.ask_crm(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/duplicate-suggestions", response_model=BaseResponse[DuplicateSuggestionsOutput])
async def duplicate_suggestions_endpoint(
    req: BaseRequest[DuplicateSuggestionsPayload],
) -> BaseResponse[DuplicateSuggestionsOutput]:
    """Fuzzy entity resolution and field-level merge recommendations."""
    data, meta = await service.suggest_duplicates(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/lead-enrich", response_model=BaseResponse[LeadEnrichOutput])
async def lead_enrich_endpoint(
    req: BaseRequest[LeadEnrichPayload],
) -> BaseResponse[LeadEnrichOutput]:
    """Deep profile enrichment with company sizing, tech stack, and talking points."""
    data, meta = await service.enrich_lead(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/quote-builder", response_model=BaseResponse[QuoteBuilderOutput])
async def quote_builder_endpoint(
    req: BaseRequest[QuoteBuilderPayload],
) -> BaseResponse[QuoteBuilderOutput]:
    """Build structured commercial proposal with exact Decimal money calculations."""
    data, meta = await service.build_quote(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/forecast-narrative", response_model=BaseResponse[ForecastNarrativeOutput])
async def forecast_narrative_endpoint(
    req: BaseRequest[ForecastNarrativePayload],
) -> BaseResponse[ForecastNarrativeOutput]:
    """Generate executive sales forecast narrative and commit pacing breakdown."""
    data, meta = await service.generate_forecast_narrative(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/account-360", response_model=BaseResponse[Account360Output])
async def account_360_endpoint(
    req: BaseRequest[Account360Payload],
) -> BaseResponse[Account360Output]:
    """Synthesize complete Account 360 health, risk, and expansion opportunities."""
    data, meta = await service.generate_account_360(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/daily-briefing", response_model=BaseResponse[DailyBriefingOutput])
async def daily_briefing_endpoint(
    req: BaseRequest[DailyBriefingPayload],
) -> BaseResponse[DailyBriefingOutput]:
    """Generate personalized daily sales briefing digest."""
    data, meta = await service.generate_daily_briefing(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot", response_model=BaseResponse[SalesCopilotOutput])
async def sales_copilot_endpoint(
    req: BaseRequest[SalesCopilotPayload],
) -> BaseResponse[SalesCopilotOutput]:
    """Execute conversational Sales Copilot intent with pipeline context."""
    data, meta = await service.run_sales_copilot(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


