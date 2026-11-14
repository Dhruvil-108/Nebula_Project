# Nebula HUB AI Service — API Contracts & Schema Reference

This document catalogs all 28 AI endpoints implemented in the standalone Python microservice (`ai/`), detailing URLs, HTTP methods, Pydantic schemas, and their 1-to-1 preservation of the existing React 19 / TypeScript frontend response contracts.

---

## 1. CRM Capabilities (12 Tasks)

### 1.1 Lead Scoring (`/v1/crm/lead-score`)
- **Method:** `POST`
- **Payload (`LeadScorePayload`):**
  - `lead`: `dict` (containing `leadName`, `company`, `email`, `phone`, `industry`, `source`, `status`, `notes`, `dealValue`)
  - `activities`: `list[dict]` (historical touchpoints)
- **Response (`LeadScoreOutput`):**
  - `qualificationScore`: `int` (0–100, computed deterministically via `scoring.py`)
  - `grade`: `"A" | "B" | "C" | "D"`
  - `positiveFactors`: `list[str]`
  - `negativeFactors`: `list[str]`
  - `recommendedUrgency`: `"immediate" | "high" | "medium" | "low"`
  - `talkingPoints`: `list[str]`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Matches `useLeadScoring` and Lead detail qualification card.

### 1.2 Deal Risk Analysis (`/v1/crm/deal-risk`)
- **Method:** `POST`
- **Payload (`DealRiskPayload`):**
  - `deal`: `dict` (`dealName`, `amount`, `stage`, `expectedCloseDate`, `stageHistory`, etc.)
  - `activities`: `list[dict]`
- **Response (`DealRiskOutput`):**
  - `winProbability`: `int` (0–100, calibrated by stage velocity)
  - `healthScore`: `int` (0–100)
  - `sentiment`: `"positive" | "neutral" | "at_risk"`
  - `isStalled`: `bool`
  - `stalledReason`: `str`
  - `riskFlags`: `list[str]`
  - `keyStrengths`: `list[str]`
  - `nextBestAction`: `str`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Matches Deal Pipeline drawer and deal health indicators.

### 1.3 Next Best Action (`/v1/crm/next-best-action`)
- **Method:** `POST`
- **Payload (`NextBestActionPayload`):**
  - `entityType`: `"deal" | "lead" | "contact" | "company"`
  - `entity`: `dict`
  - `activities`: `list[dict]`
- **Response (`NextBestActionOutput`):**
  - `title`: `str`
  - `actionType`: `"call" | "email" | "meeting" | "task"`
  - `priority`: `"low" | "medium" | "high" | "urgent"`
  - `suggestedDueDateDays`: `int`
  - `suggestedContent`: `str`
  - `rationale`: `str`
  - `confidence`: `int` (0–100)
- **Frontend Compatibility:** Consumed by Action Plan drawer and CRM Activity widget.

### 1.4 Sales Email Assist (`/v1/crm/email-draft`)
- **Method:** `POST`
- **Payload (`EmailAssistPayload`):**
  - `mode`: `"draft" | "reply"`
  - `recipientName`: `str`
  - `companyName`: `str`
  - `context`: `str`
  - `incomingEmail`: `str`
  - `goal`: `str`
  - `tone`: `"professional" | "persuasive" | "friendly" | "urgent" | "executive"`
- **Response (`EmailAssistOutput`):**
  - `subject`: `str`
  - `body`: `str`
  - `tone`: `str`
  - `keyPointsCovered`: `list[str]`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Consumed by CRM Email Composer modal.

### 1.5 Meeting Notes Extraction (`/v1/crm/meeting-notes`)
- **Method:** `POST`
- **Payload (`MeetingNotesPayload`):**
  - `notes`: `str`
  - `dealOrLeadContext`: `dict`
- **Response (`MeetingNotesOutput`):**
  - `executiveSummary`: `str`
  - `keyDiscussionPoints`: `list[str]`
  - `actionItems`: `list[ActionItem]` (`title`, `priority`, `dueDateDaysFromNow`, `assigneeSuggestion`)
  - `suggestedStage`: `str | null`
  - `stageProgressionReason`: `str`
  - `sentiment`: `"positive" | "neutral" | "negative"`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Feeds meeting summary drawer and automatic task generation.

### 1.6 Ask CRM Natural Language Query (`/v1/crm/ask-crm`)
- **Method:** `POST`
- **Payload (`AskCrmPayload`):**
  - `prompt`: `str`
  - `entityType`: `"deal" | "lead" | "contact" | "company" | null`
- **Response (`AskCrmOutput`):**
  - `entityType`: `"deal" | "lead" | "contact" | "company"`
  - `filters`: `dict` (e.g. `stage`, `minAmount`, `dateRange`)
  - `summaryExplanation`: `str`
- **Frontend Compatibility:** Powers natural language global search bar in CRM.

### 1.7 Dedupe & Entity Resolution (`/v1/crm/duplicate-suggestions`)
- **Method:** `POST`
- **Payload (`DuplicateSuggestionsPayload`):**
  - `targetRecord`: `dict`
  - `candidateRecords`: `list[dict]`
  - `scoreThreshold`: `float`
- **Response (`DuplicateSuggestionsOutput`):**
  - `duplicates`: `list[DuplicateCandidateItem]` (`candidateId`, `name`, `email`, `company`, `similarityScore`, `matchingFields`, `confidence`, `rationale`)
  - `recommendedPrimaryId`: `str | null`
  - `recommendedMergedFields`: `dict | null`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Consumed by CRM Dedupe & Merge Review modal.

### 1.8 Lead Deep Profile Enrichment (`/v1/crm/lead-enrich`)
- **Method:** `POST`
- **Payload (`LeadEnrichPayload`):**
  - `lead`: `dict`
  - `activities`: `list[dict]`
- **Response (`LeadEnrichOutput`):**
  - `qualificationScore`: `int` (0–100)
  - `summary`: `str`
  - `companyProfile`: `CompanyProfileSuggestion` (`industry`, `estimatedSize`, `techStackSuggestions`)
  - `talkingPoints`: `list[str]`
  - `suggestedStrategy`: `str`
  - `estimatedBudgetRange`: `str`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Enriches Lead Intelligence drawer.

### 1.9 Natural Language Quote Builder (`/v1/crm/quote-builder`)
- **Method:** `POST`
- **Payload (`QuoteBuilderPayload`):**
  - `prompt`: `str`
  - `deal`: `dict | null`
  - `company`: `dict | null`
- **Response (`QuoteBuilderOutput`):**
  - `title`: `str`
  - `currency`: `str`
  - `lineItems`: `list[QuoteLineItem]` (`description`, `quantity`, `unitPrice`, `discountPercent`, `taxPercent`, `total`)
  - `subtotal`: `float` (strictly computed by Python `Decimal`)
  - `totalDiscount`: `float`
  - `totalTax`: `float`
  - `grandTotal`: `float`
  - `paymentTerms`: `str`
  - `notes`: `str`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Direct integration with CPQ Quote Generator view.

### 1.10 Sales Forecast Narrative (`/v1/crm/forecast-narrative`)
- **Method:** `POST`
- **Payload (`ForecastNarrativePayload`):**
  - `period`: `str`
  - `wonTotal`: `float`
  - `commitTotal`: `float`
  - `bestCaseTotal`: `float`
  - `pipelineTotal`: `float`
  - `aggregateTarget`: `float`
  - `openDeals`: `list[dict]`
- **Response (`ForecastNarrativeOutput`):**
  - `headline`: `str`
  - `confidenceLevel`: `"high" | "moderate" | "cautious"`
  - `narrativeSummary`: `str`
  - `commitPacing`: `str`
  - `upsideOpportunities`: `list[str]`
  - `vulnerableDeals`: `list[str]`
  - `recommendedActions`: `list[str]`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Consumed by Sales Analytics & Revenue Forecasting dashboard.

### 1.11 Account 360 Summary (`/v1/crm/account360`)
- **Method:** `POST`
- **Payload (`Account360Payload`):**
  - `company`: `dict`
  - `contacts`: `list[dict]`
  - `deals`: `list[dict]`
  - `tickets`: `list[dict]`
  - `activities`: `list[dict]`
- **Response (`Account360Output`):**
  - `accountHealthScore`: `int` (0–100)
  - `relationshipTier`: `"strategic" | "core" | "emerging" | "at_risk"`
  - `executiveSummary`: `str`
  - `keyStakeholderDynamics`: `str`
  - `revenueTrend`: `"accelerating" | "stable" | "declining"`
  - `expansionOpportunities`: `list[str]`
  - `riskFactors`: `list[str]`
  - `recommendedNextStep`: `str`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Consumed by Company / Account 360 view.

### 1.12 Daily Sales Briefing (`/v1/crm/daily-briefing`)
- **Method:** `POST`
- **Payload (`DailyBriefingPayload`):**
  - `userName`: `str`
  - `pendingTasks`: `list[dict]`
  - `openDeals`: `list[dict]`
  - `newLeads`: `list[dict]`
- **Response (`DailyBriefingOutput`):**
  - `greeting`: `str`
  - `motivationalQuote`: `str`
  - `focusPriorities`: `list[str]`
  - `urgentTasks`: `list[BriefingTaskItem]`
  - `dealsToWatch`: `list[BriefingDealItem]`
  - `leadsToContact`: `list[LeadToContactItem]`
  - `dailyMomentum`: `str`
  - `whyExplanation`: `str`
- **Frontend Compatibility:** Renders Morning Digest modal on sales representative dashboard.

---

## 2. Recruitment & ATS Capabilities (7 Tasks)

### 2.1 Unstructured Resume Parser (`/v1/recruitment/resume-parse`)
- **Payload:** `ResumeParserPayload` (`resumeText`, `rawFileName`)
- **Response:** `ResumeParserOutput` (`fullName`, `email`, `phone`, `currentCompany`, `currentDesignation`, `totalExperienceYears`, `skills`, `education`, `workHistory`, `summary`, `confidenceScore`)

### 2.2 Blind Candidate Match Scoring (`/v1/recruitment/candidate-match`)
- **Payload:** `CandidateMatchPayload` (`candidateProfile`, `jobRequirements`)
- **Response:** `CandidateMatchOutput` (`score`, `matchedSkills`, `missingSkills`, `experienceFit`, `recommendation`, `evidenceCitations`)

### 2.3 Job Description Synthesizer & DEI Audit (`/v1/recruitment/jd-synthesize`)
- **Payload:** `JdSynthesizePayload` (`title`, `department`, `experienceLevel`, `keySkills`, etc.)
- **Response:** `JdSynthesizeOutput` (`title`, `summary`, `responsibilities`, `requirements`, `niceToHave`, `inclusivityReport`)

### 2.4 Interview Question Kit (`/v1/recruitment/interview-kit`)
- **Payload:** `InterviewKitPayload` (`jobTitle`, `skills`, `experienceLevel`, `candidateSkills`, `roundType`)
- **Response:** `InterviewKitOutput` (`roundType`, `questions`: `list[InterviewQuestionItem]`, `interviewerTips`)

### 2.5 LinkedIn Job Post (`/v1/recruitment/linkedin-post`)
- **Payload:** `LinkedInPostPayload` (`jobTitle`, `departmentName`, `companyName`, `locationText`, `tone`, etc.)
- **Response:** `LinkedInPostOutput` (`post`, `hashtags`, `suggestedChannels`)

### 2.6 Multi-Channel Social Posts (`/v1/recruitment/social-posts`)
- **Payload:** `SocialPostsPayload` (`jobTitle`, `companyName`, `locationText`, `tone`, etc.)
- **Response:** `SocialPostsOutput` (`linkedin`, `naukri`, `indeed`, `whatsapp`, `twitter`)

### 2.7 Recruiter Copilot (`/v1/recruitment/copilot` and SSE `/copilot/stream`)
- **Payload:** `RecruiterCopilotPayload` (`jobOpening`, `candidates`, `query`, `candidateId`)
- **Response:** `RecruiterCopilotOutput` (`title`, `executiveSummary`, `keyStrengths`, `areasOfConcern`, `overallRecommendation`, `suggestedNextSteps`, `confidenceScore`)

---

## 3. Expenses Capabilities (3 Tasks)

### 3.1 Receipt OCR & Zero-Fabrication Reconciliation (`/v1/expenses/receipt-ocr`)
- **Payload:** `ReceiptOcrPayload` (`receiptBase64`, `rawText`, `mimeType`, `categoryNames`)
- **Response:** `ReceiptOcrOutput` (`extractedData`: `ExtractedReceiptData`, `fileName`)
- **Grounding Invariant:** If merchant, date, or amount are absent from source OCR, returns `amount: 0.0`, `isGroundingVerified: false`, `needsManualReview: true`.

### 3.2 Natural Language Expense Parsing (`/v1/expenses/nl-parse`)
- **Payload:** `ExpenseNlParsePayload` (`text`, `categoryNames`)
- **Response:** `ExpenseNlParseOutput` (`parsedData`: `merchant`, `amount`, `currency`, `expenseDate`, `suggestedCategory`, `isBillable`, `clientName`, `confidence`)
- **Date Invariant:** Resolves "yesterday", "last Friday", etc. relative to `tenant.today`.

### 3.3 Spend & Analytics Copilot (`/v1/expenses/copilot` and SSE `/copilot/stream`)
- **Payload:** `SpendCopilotPayload` (`prompt`, `claims`, `budgets`)
- **Response:** `SpendCopilotOutput` (`answer`, `suggestedActions`, `insights`)

---

## 4. Inventory Capabilities (6 Tasks)

### 4.1 Statistical Demand Forecasting (`/v1/inventory/demand-forecast`)
- **Payload:** `DemandForecastPayload` (`itemId`, `onHandStock`, `consumptionSeries`, `leadTimeDays`, `lookbackDays`, `forecastDays`, `standardCost`)
- **Response:** `DemandForecastOutput` (`dailyRunRate`, `daysOfSupply`, `weeklyVelocity`, `monthlyVelocity`, `reorderQuantity`, `reorderPoint`, `safetyStock`, `isStockoutRisk`, `recommendedAction`, `modelUsed`, `forecastPoints`)

### 4.2 Restock Purchase Requisition Builder (`/v1/inventory/requisition-builder`)
- **Payload:** `RequisitionBuilderPayload` (`itemsToReorder`, `departmentId`, `preferredSupplierId`, `notes`)
- **Response:** `RequisitionBuilderOutput` (`requisitionTitle`, `departmentId`, `lineItems`, `estimatedTotalCost`, `justification`)

### 4.3 PO / Delivery Challan OCR (`/v1/inventory/doc-ocr`)
- **Payload:** `DocOcrPayload` (`documentBase64`, `rawText`, `mimeType`, `purchaseOrderId`)
- **Response:** `DocOcrOutput` (`documentType`, `documentNumber`, `documentDate`, `vendorName`, `lineItems`, `subtotal`, `taxAmount`, `grandTotal`, `isGroundingVerified`, `needsManualReview`, `confidenceScore`)

### 4.4 Stock Anomaly Detection (`/v1/inventory/stock-anomaly`)
- **Payload:** `StockAnomalyPayload` (`items`, `ledgers`, `grns`)
- **Response:** `StockAnomalyOutput` (`anomalies`: `list[AnomalyItem]`, `scannedCount`, `totalTiedCapital`)

### 4.5 Multi-Factor Supplier Scorecard (`/v1/inventory/supplier-score`)
- **Payload:** `SupplierScorePayload` (`supplierId`, `purchaseOrders`, `deliveries`, `qualityInspections`)
- **Response:** `SupplierScoreOutput` (`compositeScore`, `grade`, `onTimeDeliveryRate`, `qualityAcceptanceRate`, `leadTimeVarianceDays`, `pricingCompetitivenessScore`, `status`, `recommendations`)

### 4.6 Natural Language Inventory Copilot (`/v1/inventory/copilot` and SSE `/copilot/stream`)
- **Payload:** `InventoryCopilotPayload` (`prompt`, `items`, `anomalies`, `forecasts`)
- **Response:** `InventoryCopilotOutput` (`answer`, `data`, `suggestedActions`, `suggestedFollowUps`)

---

## 5. Universal Telemetry Wrapper (`Meta`)

Every single response across all 28 capabilities includes the standard metadata object:

```json
{
  "provider": "groq | fallback | deterministic_engine",
  "model": "openai/gpt-oss-120b | deterministic_rules",
  "latencyMs": 142,
  "tokensIn": 380,
  "tokensOut": 124,
  "inputHash": "7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
  "cacheHit": false,
  "isFallback": false,
  "fallbackReason": null,
  "promptVersion": "v1.0",
  "injectionFlagged": false
}
```
Node writes this telemetry directly into the MongoDB `AiRun` collection for central observability.

