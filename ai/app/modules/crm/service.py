from typing import Any

from app.core.gateway import run_task
from app.engines.dedupe import find_duplicate_candidates
from app.engines.pricing import compute_quote_totals
from app.engines.risk import calculate_deal_risk
from app.engines.scoring import calculate_lead_score
from app.modules.crm.fallbacks import (
    fallback_account_360,
    fallback_ask_crm,
    fallback_daily_briefing,
    fallback_deal_risk,
    fallback_duplicate_suggestions,
    fallback_email_assist,
    fallback_forecast_narrative,
    fallback_lead_enrich,
    fallback_lead_score,
    fallback_meeting_notes,
    fallback_next_best_action,
    fallback_quote_builder,
    fallback_sales_copilot,
)
from app.schemas.common import Meta, TenantContext
from app.schemas.crm import (
    Account360Output,
    Account360Payload,
    AskCrmOutput,
    AskCrmPayload,
    DailyBriefingOutput,
    DailyBriefingPayload,
    DealRiskOutput,
    DealRiskPayload,
    DuplicateCandidateItem,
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
    QuoteLineItem,
    SalesCopilotOutput,
    SalesCopilotPayload,
)


async def score_lead(
    tenant: TenantContext, payload: LeadScorePayload
) -> tuple[LeadScoreOutput, Meta]:
    """Score and qualify prospective lead."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_lead_score(LeadScorePayload(**p))
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        # Code computes numerical score; LLM narrates factors
        computed = calculate_lead_score(raw_input.get("lead", {}), raw_input.get("activities", []))
        result["qualificationScore"] = computed["qualificationScore"]
        result["grade"] = computed["grade"]
        return result

    data_dict, meta = await run_task(
        task="lead_score",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=LeadScoreOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return LeadScoreOutput(**data_dict), meta


async def analyze_deal_risk(
    tenant: TenantContext, payload: DealRiskPayload
) -> tuple[DealRiskOutput, Meta]:
    """Analyze deal stage dwell time, activity hiatus, and win probability."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_deal_risk(DealRiskPayload(**p), tenant_today=tenant.today)
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        # Rule 1: Code computes scores; LLM narrates
        computed = calculate_deal_risk(raw_input.get("deal", {}), raw_input.get("activities", []), tenant_today=tenant.today)
        result["winProbability"] = computed["winProbability"]
        result["healthScore"] = computed["healthScore"]
        result["isStalled"] = computed["isStalled"]
        return result

    data_dict, meta = await run_task(
        task="deal_risk",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=DealRiskOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return DealRiskOutput(**data_dict), meta


async def get_next_best_action(
    tenant: TenantContext, payload: NextBestActionPayload
) -> tuple[NextBestActionOutput, Meta]:
    """Determine highest-leverage next action for a CRM record."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_next_best_action(NextBestActionPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="next_best_action",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=NextBestActionOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return NextBestActionOutput(**data_dict), meta


async def assist_email(
    tenant: TenantContext, payload: EmailAssistPayload
) -> tuple[EmailAssistOutput, Meta]:
    """Generate tone-calibrated sales outreach or reply email."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_email_assist(EmailAssistPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="email_assist",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=EmailAssistOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return EmailAssistOutput(**data_dict), meta


async def extract_meeting_notes(
    tenant: TenantContext, payload: MeetingNotesPayload
) -> tuple[MeetingNotesOutput, Meta]:
    """Extract action items, discussion points, and sentiment from notes."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_meeting_notes(MeetingNotesPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="meeting_notes",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=MeetingNotesOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return MeetingNotesOutput(**data_dict), meta


async def ask_crm(
    tenant: TenantContext, payload: AskCrmPayload
) -> tuple[AskCrmOutput, Meta]:
    """Compile natural language query into secure, validated MongoDB filters."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_ask_crm(AskCrmPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="ask_crm",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=AskCrmOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return AskCrmOutput(**data_dict), meta


async def suggest_duplicates(
    tenant: TenantContext, payload: DuplicateSuggestionsPayload
) -> tuple[DuplicateSuggestionsOutput, Meta]:
    """Identify fuzzy entity matches and provide field merge recommendations."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_duplicate_suggestions(DuplicateSuggestionsPayload(**p))
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        # Always run deterministic fuzzy matcher to verify scores
        computed = find_duplicate_candidates(
            target_record=raw_input.get("targetRecord", {}),
            candidate_records=raw_input.get("candidateRecords", []),
            score_threshold=raw_input.get("scoreThreshold", 40.0),
        )
        if not result.get("duplicates") and computed.get("duplicates"):
            result["duplicates"] = [
                DuplicateCandidateItem(**d).model_dump() for d in computed["duplicates"]
            ]
            result["recommendedPrimaryId"] = computed.get("recommendedPrimaryId")
            result["recommendedMergedFields"] = computed.get("recommendedMergedFields")
        return result

    data_dict, meta = await run_task(
        task="duplicate_suggestions",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=DuplicateSuggestionsOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return DuplicateSuggestionsOutput(**data_dict), meta


async def enrich_lead(
    tenant: TenantContext, payload: LeadEnrichPayload
) -> tuple[LeadEnrichOutput, Meta]:
    """Deep profile enrichment with tech stack suggestions and sizing estimates."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_lead_enrich(LeadEnrichPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="lead_enrich",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=LeadEnrichOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return LeadEnrichOutput(**data_dict), meta


async def build_quote(
    tenant: TenantContext, payload: QuoteBuilderPayload
) -> tuple[QuoteBuilderOutput, Meta]:
    """Convert natural language commercial terms into quote with Decimal money arithmetic."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_quote_builder(QuoteBuilderPayload(**p))
        return res.model_dump()

    def _business_validator(result: dict[str, Any], _raw_input: dict[str, Any]) -> dict[str, Any]:
        # Rule 1: LLM extracts items; Decimal code computes money totals
        raw_items = result.get("lineItems", [])
        computed = compute_quote_totals(raw_items)
        result["lineItems"] = [
            QuoteLineItem(**li).model_dump() for li in computed["lineItems"]
        ]
        result["subtotal"] = computed["subtotal"]
        result["totalDiscount"] = computed["totalDiscount"]
        result["totalTax"] = computed["totalTax"]
        result["grandTotal"] = computed["grandTotal"]
        return result

    data_dict, meta = await run_task(
        task="quote_builder",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=QuoteBuilderOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return QuoteBuilderOutput(**data_dict), meta


async def generate_forecast_narrative(
    tenant: TenantContext, payload: ForecastNarrativePayload
) -> tuple[ForecastNarrativeOutput, Meta]:
    """Generate executive sales forecast summary and commit pacing analysis."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_forecast_narrative(ForecastNarrativePayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="forecast_narrative",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=ForecastNarrativeOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return ForecastNarrativeOutput(**data_dict), meta


async def generate_account_360(
    tenant: TenantContext, payload: Account360Payload
) -> tuple[Account360Output, Meta]:
    """Generate Account 360 health, risk, and expansion opportunities analysis."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_account_360(Account360Payload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="account_360",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=Account360Output,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return Account360Output(**data_dict), meta


async def generate_daily_briefing(
    tenant: TenantContext, payload: DailyBriefingPayload
) -> tuple[DailyBriefingOutput, Meta]:
    """Generate personalized daily sales briefing digest."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_daily_briefing(DailyBriefingPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="daily_briefing",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=DailyBriefingOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return DailyBriefingOutput(**data_dict), meta


async def run_sales_copilot(
    tenant: TenantContext, payload: SalesCopilotPayload
) -> tuple[SalesCopilotOutput, Meta]:
    """Execute conversational Sales Copilot intent with pipeline context."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_sales_copilot(SalesCopilotPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="sales_copilot",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=SalesCopilotOutput,
        fallback_fn=_fallback,
        use_cache=False,
    )
    return SalesCopilotOutput(**data_dict), meta


