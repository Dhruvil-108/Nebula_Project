from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator


# ==============================================================================
# 1. Lead Scoring (Task 1)
# ==============================================================================

class LeadScorePayload(BaseModel):
    lead: dict[str, Any] = Field(..., description="Lead record dictionary")
    activities: list[dict[str, Any]] = Field(default_factory=list, description="Associated interaction timeline")


class LeadScoreOutput(BaseModel):
    qualificationScore: int = Field(default=50, ge=0, le=100)
    grade: Literal["A", "B", "C", "D"] = "C"
    positiveFactors: list[str] = Field(default_factory=list)
    negativeFactors: list[str] = Field(default_factory=list)
    recommendedUrgency: Literal["immediate", "high", "medium", "low"] = "medium"
    talkingPoints: list[str] = Field(default_factory=list)
    whyExplanation: str = ""


# ==============================================================================
# 2. Deal Risk & Velocity (Task 2)
# ==============================================================================

class DealRiskPayload(BaseModel):
    deal: dict[str, Any] = Field(..., description="Deal record dictionary")
    activities: list[dict[str, Any]] = Field(default_factory=list, description="Associated deal activities")


class DealRiskOutput(BaseModel):
    winProbability: int = Field(default=50, ge=0, le=100)
    healthScore: int = Field(default=50, ge=0, le=100)
    sentiment: Literal["positive", "neutral", "negative", "at_risk"] = "neutral"
    isStalled: bool = False
    stalledReason: str = ""
    riskFlags: list[str] = Field(default_factory=list)
    keyStrengths: list[str] = Field(default_factory=list)
    nextBestAction: str = ""
    whyExplanation: str = ""
    daysInCurrentStage: int = 0
    daysSinceActivity: int | None = None


# ==============================================================================
# 3. Next Best Action (Task 3)
# ==============================================================================

class NextBestActionPayload(BaseModel):
    entityType: str = "deal"
    entity: dict[str, Any] = Field(default_factory=dict)
    activities: list[dict[str, Any]] = Field(default_factory=list)


class NextBestActionOutput(BaseModel):
    title: str = "Next Action"
    actionType: Literal["call", "email", "meeting", "task", "demo", "proposal"] = "email"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    suggestedDueDateDays: int = Field(default=2, ge=0)
    suggestedContent: str = ""
    rationale: str = ""
    confidence: int = Field(default=80, ge=0, le=100)


# ==============================================================================
# 4. Email Assist (Task 4)
# ==============================================================================

class EmailAssistPayload(BaseModel):
    mode: Literal["draft", "reply"] = "draft"
    recipientName: str | None = None
    companyName: str | None = None
    goal: str | None = None
    tone: Literal["professional", "friendly", "persuasive", "executive", "urgent"] = "professional"
    threadHistory: str | None = None
    contextData: dict[str, Any] = Field(default_factory=dict)


class EmailAssistOutput(BaseModel):
    subject: str = "Outreach"
    body: str = ""
    tone: str = "professional"
    keyPointsCovered: list[str] = Field(default_factory=list)
    whyExplanation: str = ""


# ==============================================================================
# 5. Meeting Notes Extraction (Task 5)
# ==============================================================================

class ActionItem(BaseModel):
    title: str = "Action"
    priority: Literal["low", "medium", "high"] = "medium"
    dueDateDaysFromNow: int = 2


class MeetingNotesPayload(BaseModel):
    notes: str = Field(..., min_length=5)
    dealOrLeadContext: dict[str, Any] = Field(default_factory=dict)


class MeetingNotesOutput(BaseModel):
    executiveSummary: str = ""
    keyDiscussionPoints: list[str] = Field(default_factory=list)
    actionItems: list[ActionItem] = Field(default_factory=list)
    suggestedStage: str | None = None
    stageProgressionReason: str = ""
    sentiment: Literal["positive", "neutral", "negative"] = "neutral"
    whyExplanation: str = ""


# ==============================================================================
# 6. Natural Language Search / Ask CRM (Task 6)
# ==============================================================================

class AskCrmFilters(BaseModel):
    stage: list[str] | None = None
    status: list[str] | None = None
    minAmount: float | None = None
    maxAmount: float | None = None
    source: str | None = None
    industry: str | None = None
    hasOwner: bool | None = None
    search: str | None = None
    isStalled: bool | None = None

    @field_validator("stage", "status", mode="before")
    @classmethod
    def validate_list_fields(cls, v):
        if v is None or v == "":
            return None
        if isinstance(v, str):
            return [v]
        if isinstance(v, (list, tuple, set)):
            return [str(x) for x in v if x is not None]
        return v

    @field_validator("minAmount", "maxAmount", mode="before")
    @classmethod
    def validate_amounts(cls, v):
        if v is None or v == "":
            return None
        if isinstance(v, (int, float)):
            return float(v)
        if isinstance(v, str):
            cleaned = v.replace("$", "").replace(",", "").strip()
            try:
                return float(cleaned)
            except ValueError:
                return None
        return v


class AskCrmPayload(BaseModel):
    prompt: str = Field(..., min_length=2)
    entityType: str | None = None


class AskCrmOutput(BaseModel):
    entity: str = "deal"
    explanation: str = ""
    filters: AskCrmFilters = Field(default_factory=AskCrmFilters)
    sort: dict[str, int] = Field(default_factory=lambda: {"createdAt": -1})
    limit: int = 20

    @field_validator("sort", mode="before")
    @classmethod
    def validate_sort(cls, v):
        if not v or not isinstance(v, dict):
            return {"createdAt": -1}
        return v

    @field_validator("limit", mode="before")
    @classmethod
    def validate_limit(cls, v):
        if v is None:
            return 20
        try:
            return int(v)
        except (ValueError, TypeError):
            return 20


# ==============================================================================
# 7. Duplicate Resolution (Task 7)
# ==============================================================================

class DuplicateCandidateItem(BaseModel):
    candidateId: str | None = None
    name: str = "Candidate"
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    similarityScore: int = Field(default=50, ge=0, le=100)
    matchingFields: list[str] = Field(default_factory=list)
    confidence: Literal["low", "medium", "high"] = "medium"
    rationale: str = ""


class DuplicateSuggestionsPayload(BaseModel):
    targetRecord: dict[str, Any] = Field(default_factory=dict)
    candidateRecords: list[dict[str, Any]] = Field(default_factory=list)
    scoreThreshold: int = Field(default=60, ge=0, le=100)


class DuplicateSuggestionsOutput(BaseModel):
    duplicates: list[DuplicateCandidateItem] = Field(default_factory=list)
    recommendedPrimaryId: str | None = None
    recommendedMergedFields: dict[str, Any] | None = None
    whyExplanation: str = ""


# ==============================================================================
# 8. Lead Enrichment (Task 8)
# ==============================================================================

class CompanyProfileSuggestion(BaseModel):
    industry: str = ""
    estimatedSize: str = ""
    techStackSuggestions: list[str] = Field(default_factory=list)


class LeadEnrichPayload(BaseModel):
    lead: dict[str, Any] = Field(default_factory=dict)
    activities: list[dict[str, Any]] = Field(default_factory=list)


class LeadEnrichOutput(BaseModel):
    qualificationScore: int = Field(default=75, ge=0, le=100)
    summary: str = ""
    companyProfile: CompanyProfileSuggestion = Field(default_factory=CompanyProfileSuggestion)
    talkingPoints: list[str] = Field(default_factory=list)
    suggestedStrategy: str = ""
    estimatedBudgetRange: str = "$10,000 - $50,000"
    whyExplanation: str = ""


# ==============================================================================
# 9. Natural Language Quote Builder (Task 9)
# ==============================================================================

class QuoteLineItem(BaseModel):
    description: str = "Service"
    quantity: float = 1.0
    unitPrice: float = 0.0
    discountPercent: float = 0.0
    taxPercent: float = 0.0
    total: float = 0.0


class QuoteBuilderPayload(BaseModel):
    prompt: str = ""
    deal: dict[str, Any] | None = None
    company: dict[str, Any] | None = None


class QuoteBuilderOutput(BaseModel):
    title: str = "Proposal"
    currency: str = "USD"
    lineItems: list[QuoteLineItem] = Field(default_factory=list)
    subtotal: float = 0.0
    totalDiscount: float = 0.0
    totalTax: float = 0.0
    grandTotal: float = 0.0
    paymentTerms: str = "Net 30"
    notes: str = ""
    whyExplanation: str = ""


# ==============================================================================
# 10. Forecast Narrative (Task 10)
# ==============================================================================

class ForecastNarrativePayload(BaseModel):
    period: str = "current_month"
    deals: list[dict[str, Any]] = Field(default_factory=list)


class ForecastNarrativeOutput(BaseModel):
    headline: str = ""
    confidenceLevel: Literal["low", "moderate", "high"] = "moderate"
    narrativeSummary: str = ""
    commitPacing: str = ""
    upsideOpportunities: list[str] = Field(default_factory=list)
    vulnerableDeals: list[str] = Field(default_factory=list)
    recommendedActions: list[str] = Field(default_factory=list)
    projectedCloseAmount: float = 0.0
    whyExplanation: str = ""


# ==============================================================================
# 11. Account 360 (Task 11)
# ==============================================================================

class Account360Payload(BaseModel):
    company: dict[str, Any] = Field(default_factory=dict)
    deals: list[dict[str, Any]] = Field(default_factory=list)
    tickets: list[dict[str, Any]] = Field(default_factory=list)


class Account360Output(BaseModel):
    accountHealthScore: int = Field(default=80, ge=0, le=100)
    relationshipTier: Literal["strategic", "core", "emerging", "at_risk"] = "core"
    executiveSummary: str = ""
    keyStakeholderDynamics: str = ""
    revenueTrend: Literal["accelerating", "stable", "declining"] = "stable"
    expansionOpportunities: list[str] = Field(default_factory=list)
    riskFactors: list[str] = Field(default_factory=list)
    recommendedNextStep: str = ""
    whyExplanation: str = ""


# ==============================================================================
# 12. Daily Sales Briefing (Task 12)
# ==============================================================================

class UrgentTaskItem(BaseModel):
    id: str = ""
    title: str = "Task"
    due: str = "Today"
    priority: str = "high"
    relatedTo: str = "deal"


class DealToWatchItem(BaseModel):
    id: str = ""
    name: str = "Deal"
    amount: float = 0.0
    stage: str = "negotiation"
    issue: str = ""


class LeadToContactItem(BaseModel):
    id: str = ""
    name: str = "Lead"
    company: str = "Company"
    source: str = "Inbound"


class DailyBriefingPayload(BaseModel):
    userName: str = "Sales Professional"
    openTasks: list[dict[str, Any]] = Field(default_factory=list)
    openDeals: list[dict[str, Any]] = Field(default_factory=list)
    newLeads: list[dict[str, Any]] = Field(default_factory=list)


class DailyBriefingOutput(BaseModel):
    greeting: str = ""
    motivationalQuote: str = ""
    focusPriorities: list[str] = Field(default_factory=list)
    urgentTasks: list[UrgentTaskItem] = Field(default_factory=list)
    dealsToWatch: list[DealToWatchItem] = Field(default_factory=list)
    leadsToContact: list[LeadToContactItem] = Field(default_factory=list)
    whyExplanation: str = ""


# ==============================================================================
# 13. Conversational Sales Copilot
# ==============================================================================

class DataPointItem(BaseModel):
    label: str
    value: str | int | float


class SalesCopilotPayload(BaseModel):
    prompt: str = Field(..., min_length=1)
    deals: list[dict[str, Any]] = Field(default_factory=list)
    leads: list[dict[str, Any]] = Field(default_factory=list)
    quotes: list[dict[str, Any]] = Field(default_factory=list)


class SalesCopilotOutput(BaseModel):
    answer: str = ""
    dataPoints: list[DataPointItem] = Field(default_factory=list)
    suggestedFollowUps: list[str] = Field(default_factory=list)
    records: list[dict[str, Any]] = Field(default_factory=list)
