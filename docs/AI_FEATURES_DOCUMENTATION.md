# Nebula HUB — Comprehensive AI Features & Architecture Specification

**Document Version:** 1.0  
**Status:** Production Ready  
**Scope:** Complete Multi-Module AI Suite (CRM, Recruitment, Expenses, Inventory)  
**System Architecture:** Node.js (Express) Backend / TypeScript (React 19) Frontend / Google Gemini & Groq APIs

---

## 1. Executive Summary & Programming Language Architecture

### 1.1 Programming Language Analysis: Is AI Logic in Python?
* **Verdict:** **NO Python is used anywhere in the codebase.**
* **Core Language:** The entire backend AI orchestration, prompt engineering, multimodal vision pipelines, Zod schema validation, and deterministic heuristic fallback engines are implemented natively in **JavaScript (Node.js v18+)**.
* **Frontend:** All user-facing AI copilot components, slide-over drawers, real-time briefing widgets, and interactive feedback controls are written in **TypeScript / React 19**.
* **Reasoning:** Implementing the AI layer natively in Node.js eliminates the operational overhead of managing separate Python microservices, avoids cross-language RPC serialization latencies, enables unified multi-tenant database connection pooling with MongoDB Mongoose, and allows synchronous integration with Express middleware.

### 1.2 Multi-Provider Topology & Failover Flow
Nebula HUB implements an enterprise-grade **Multi-Provider AI Gateway** with layered resilience:

```mermaid
flowchart TD
    UserRequest([User Action or API Request]) --> TenantGuard[Tenant Quota & Module Access Guard]
    TenantGuard --> RateLimiter[Per-Tenant Rate Limiter: Max 100/day]
    RateLimiter --> CacheCheck{SHA-256 Cache Hit & < 24h?}
    
    CacheCheck -- Yes --> ReturnCache[Return Cached AI Response]
    
    CacheCheck -- No --> ProviderPriority{Select Primary Provider}
    
    ProviderPriority -- Recruitment Module --> GroqProvider[Groq Provider: LLaMA 3.3 70B / Mixtral]
    ProviderPriority -- CRM / Expense / Inventory --> GeminiProvider[Google Gemini API: Gemini 2.5 Flash / Vision]
    
    GroqProvider -- Success --> ZodValidation{Validate Output via Zod Schema}
    GroqProvider -- Failure / Timeout --> GeminiFallback[Gemini Secondary Provider]
    GeminiFallback -- Success --> ZodValidation
    GeminiFallback -- Failure / Timeout --> DeterministicEngine
    
    GeminiProvider -- Success --> ZodValidation
    GeminiProvider -- Failure / Timeout / Offline --> DeterministicEngine[Deterministic Heuristic Rules Fallback]
    
    ZodValidation -- Schema Valid --> CacheStore[Store in SHA-256 Memory Cache]
    ZodValidation -- Schema Validation Failed --> DeterministicEngine
    
    DeterministicEngine --> AuditLogger[Log Telemetry in AiRun / AIInsight]
    CacheStore --> AuditLogger
    AuditLogger --> ClientUI[Deliver Response to Client UI]
```

---

## 2. Global AI Features Matrix Across All Modules

Nebula HUB integrates **28 specialized AI capabilities** spanning 4 core enterprise modules:

| Module | Core AI Capability | Primary Engine | Fallback Engine | Key Output |
|---|---|---|---|---|
| **CRM** | Lead Scoring with Explainable Reasons | Gemini 2.5 Flash | Heuristic Profile Scorer | Score (0–100), Grade (A–D), Positive/Negative Factors |
| **CRM** | Deal Risk & Stalled-Deal Detection | Gemini 2.5 Flash | Stage Velocity Heuristic | Risk Level, Health Score, Stalled Reason, Flags |
| **CRM** | Next-Best-Action (NBA) Recommender | Gemini 2.5 Flash | Stage-Action Heuristic | Action Title, Type, Priority, Due Date, Rationale |
| **CRM** | Email Outreach & Reply Assist | Gemini 2.5 Flash | Deterministic Mail Templates | Strategic Body, Subject, Call-to-Action |
| **CRM** | Meeting Notes Summarizer & Stage Sync | Gemini 2.5 Flash | Keyword Action Parser | Executive Summary, Checklist Tasks, Stage Change |
| **CRM** | "Ask CRM" Natural-Language Search | Gemini 2.5 Flash | Regex Filter Compiler | Strictly Validated `scopedFilter` JSON |
| **CRM** | Duplicate & Merge Entity Resolution | Gemini 2.5 Flash | Normalized Levenshtein Heuristic | Duplicate Candidates, Match Confidence, Merge Plan |
| **CRM** | Automated Lead Enrichment | Gemini 2.5 Flash | Domain Heuristic Evaluator | Industry Tags, Profile Health, Revenue Band |
| **CRM** | Natural-Language CPQ Quote Builder | Gemini 2.5 Flash | Tokenized Pricing Parser | Line Items, Quantities, Discounts, Payment Terms |
| **CRM** | Executive Sales Forecast Narrative | Gemini 2.5 Flash | Statistical Run-Rate Engine | C-Level Commentary, Best-Case vs Expected |
| **CRM** | Account 360 Corporate Summary | Gemini 2.5 Flash | Aggregation Rollup Heuristic | Company Health, Open Ticket Risk, Revenue Brief |
| **CRM** | Executive Daily Briefing Widget | Gemini 2.5 Flash | Priority Agenda Compiler | Morning Checklist, Stalled Opportunities, Targets |
| **Recruitment** | Resume Parser (PDF/Text) | Groq LLaMA 3.3 / Gemini | Regex Entity Extractor | Candidate Name, Skills, Experience, Education |
| **Recruitment** | Candidate-Job Match Scorer | Groq LLaMA 3.3 / Gemini | Skill Matrix Matcher | Match % (0–100), Skill Gaps, Recommendation |
| **Recruitment** | Job Description (JD) Synthesizer | Groq LLaMA 3.3 / Gemini | Role Template Assembler | Complete JD, Responsibilities, Salary Range |
| **Recruitment** | Interview Question Kit Builder | Groq LLaMA 3.3 / Gemini | Competency Rubric Builder | Behavioral, Technical & Situational Questions |
| **Recruitment** | LinkedIn Social Post Generator | Groq LLaMA 3.3 / Gemini | Formatted Social Post | High-Converting Social Post with Hashtags |
| **Recruitment** | Multi-Channel Social Formatter | Groq LLaMA 3.3 / Gemini | Channel-Specific Parser | Tailored Posts for LinkedIn, Twitter, Indeed, etc. |
| **Recruitment** | Recruiter Copilot Assistant | Groq LLaMA 3.3 / Gemini | Recruitment Metrics Query | Pipeline Bottleneck & Sourcing Velocity Briefs |
| **Expenses** | Multimodal Receipt Vision OCR | Gemini Vision API | Honest Zero-Fabrication Engine | Merchant, Date, Amount, Tax, Category |
| **Expenses** | Natural-Language Expense Parser | Gemini 2.5 Flash | Regex Expense Matcher | Itemized Expense Claims from Text/Voice |
| **Inventory** | Predictive Demand Forecasting | Gemini + Moving Average | Holt-Winters / Daily Run-Rate | Days of Supply, Stockout Date, Reorder Qty |
| **Inventory** | Requisition Builder from Forecast | Deterministic Engine | Direct PR Generator | Formal Purchase Requisition (`PR-2026-XXXX`) |
| **Inventory** | Multimodal Document OCR (PO/Challan) | Gemini Vision API | Fallback Review Gate | Line Item Counts, Unit Rates, Billed vs Actual |
| **Inventory** | Stock Anomaly & Shrinkage Detector | Gemini + Z-Score Engine | Statistical Outlier Model | Anomaly Severity, Root Cause, Inventory Write-off |
| **Inventory** | Supplier Scoring & Performance | Gemini + KPI Aggregator | Weighted Scorecard | Delivery On-Time %, Quality Rating, Tier Grade |
| **Inventory** | Natural-Language Inventory Copilot | Gemini 2.5 Flash | SQL/Mongoose Query Router | Stock Valuations, Dead Stock Warnings |

---

## 3. Deep-Dive: Module-by-Module AI Capabilities

### 3.1 CRM Module AI Suite (Nebula Sales Copilot)
* **Backend Implementation:** [`Backend/src/services/crmAiService.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/services/crmAiService.js)
* **Controller:** [`Backend/src/controllers/crmAiController.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/controllers/crmAiController.js)
* **Model:** [`Backend/src/models/AIInsight.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/models/AIInsight.js)

#### 1. Explainable Lead Scoring (`scoreLead`)
* **Purpose:** Evaluates inbound prospects on commercial viability.
* **Input Parameters:** Lead profile (name, company, email, phone, source, industry, notes) and last 5 engagement activities.
* **Structured Output:** Qualification score (0–100), grade (`A`, `B`, `C`, `D`), positive factors, negative factors, recommended urgency (`immediate`, `high`, `medium`, `low`), strategic talking points, and explicit reasoning.
* **Deterministic Fallback:** Computes weighted score from profile completeness (+20 corporate email, +15 direct phone, +15 company presence), source authority (+20 inbound/referral), and activity volume (+10 per touchpoint). Clamped strictly between 10 and 100.

#### 2. Deal Risk & Stalled-Deal Detection (`analyzeDealRisk`)
* **Purpose:** Real-time health monitoring of active pipeline revenue opportunities.
* **Input Parameters:** Deal record (amount, stage, expected close date, stage transition history) and polymorphic activity log.
* **Structured Output:** Win probability (0–100%), deal health score (0–100%), overall sentiment (`positive`, `neutral`, `at_risk`), stalled status flag (`isStalled`), stalled diagnostic reason, risk flags, and key strengths.
* **Deterministic Fallback:** Triggers `isStalled = true` if stage duration $> 14$ days or activity hiatus $> 10$ days. Decreases win probability by 25% on stalled opportunities; flags elapsed expected close dates.

#### 3. Next-Best-Action Recommender (`getNextBestAction`)
* **Purpose:** Recommends the single highest-leverage sales activity to progress a lead or deal.
* **Input Parameters:** Target entity (Lead, Deal, Contact, Company) and timeline activities.
* **Structured Output:** Action title, action type (`call`, `email`, `meeting`, `task`), urgency priority (`low`, `medium`, `high`, `urgent`), suggested due date (1 to 14 days), content draft, strategic rationale, and confidence rating.
* **Deterministic Fallback:** Stage-based deterministic playbook (e.g., if Deal stage is `proposal`, generates high-priority walkthrough meeting task; if `negotiation`, generates commercial terms review call).

#### 4. Email Outreach & Reply Assist (`assistEmailDraftOrReply`)
* **Purpose:** High-conversion sales copy synthesizer for new outreach or incoming replies.
* **Input Parameters:** Mode (`draft` vs `reply`), recipient name, company, background context, business goal, incoming email thread, and tone (`professional`, `persuasive`, `concise`, `executive`).
* **Structured Output:** Email subject line, strategic email body, call-to-action (CTA), key value proposition points, and suggested follow-up timing.

#### 5. Meeting Notes Summarizer & Stage Sync (`extractMeetingNotes`)
* **Purpose:** Ingests unformatted conversation transcripts or meeting notes and produces actionable operational outputs.
* **Input Parameters:** Raw notes text, linked Deal or Lead context, current stage.
* **Structured Output:** Executive summary, key discussion points, structured checklist of follow-up tasks (with due dates and priority levels), and a suggested pipeline stage advancement.
* **Integration:** Direct 1-click execution automatically creates polymorphic `Activity` task documents and updates the linked Deal or Lead stage.

#### 6. "Ask CRM" Natural-Language Query Compiler (`askCrmNaturalLanguageSearch`)
* **Purpose:** Natural language query interface allowing users to filter CRM data conversational phrases.
* **Security Guardrail:** The LLM is strictly prohibited from generating raw database queries or operators (`$where`, `$regex`, `$expr`). It outputs only a validated JSON schema containing target entity and allowed filter fields.
* **Query Execution:** The compiled JSON filter is passed through `scopedFilter`, ensuring queries execute strictly within the authenticated tenant's data partition.

#### 7. Natural-Language CPQ Quote Builder (`buildQuoteFromNaturalLanguage`)
* **Purpose:** Instantly translates unstructured commercial agreements into itemized quotes.
* **Input Parameters:** Conversational request (e.g., *"Generate quote for 50 Enterprise licenses at $120/mo with 15% discount and $2,000 onboarding services"*).
* **Structured Output:** Proposal title, line items (descriptions, quantities, unit prices, discounts, taxes, line totals), subtotal, total discount, grand total, and payment terms (`Net 30`).

---

### 3.2 Recruitment & HR Module AI Suite
* **Backend Implementation:** [`Backend/src/services/ai/aiService.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/services/ai/aiService.js)
* **Controller:** [`Backend/src/controllers/recruitmentAiController.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/controllers/recruitmentAiController.js)

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter as Corporate Recruiter
    participant Ctrl as recruitmentAiController
    participant Svc as aiService (Gateway)
    participant Groq as Groq LLaMA 3.3 70B
    participant Gemini as Google Gemini
    participant Fallback as Deterministic Fallback
    participant DB as MongoDB (Candidate / AiRun)

    Recruiter->>Ctrl: Submit Resume Text / PDF
    Ctrl->>Svc: generate({ task: 'resume_parser', input })
    
    alt Groq API Configured & Healthy
        Svc->>Groq: Prompt + JSON Schema
        Groq-->>Svc: Extracted Candidate Data JSON
    else Groq Fails or Unconfigured
        Svc->>Gemini: Secondary Fallback Call
        Gemini-->>Svc: Extracted Candidate Data JSON
    else Both External APIs Down
        Svc->>Fallback: Regex Entity Extractor
        Fallback-->>Svc: Rule-Extracted Candidate Data
    end

    Svc->>Svc: Validate via Zod (outputSchema)
    Svc->>DB: Record Telemetry in AiRun
    Svc-->>Ctrl: Validated Candidate Profile
    Ctrl-->>Recruiter: Pre-Filled Candidate Profile (Skills, Experience, Education)
```

#### Key Capabilities:
1. **Resume Parser (`resume_parser`):** Normalizes resumes into structured candidate profiles including email, phone, location, skills array, total experience in years, and education.
2. **Match Scoring Engine (`match_scoring`):** Calculates percentage compatibility between candidate qualifications and job specifications. Identifies key matching strengths and missing prerequisite skills.
3. **Interview Question Kit (`interview_question_kit`):** Generates structured evaluation rubrics with 5–8 targeted questions across behavioral, technical, and culture-fit domains, accompanied by scoring criteria.
4. **Recruiter Copilot (`recruiter_copilot`):** Conversational talent intelligence analyzing pipeline bottlenecks, candidate throughput, and sourcing channel efficacy.

---

### 3.3 Expenses Module AI Suite
* **Backend Implementation:** [`Backend/src/services/aiService.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/services/aiService.js)
* **Controller:** [`Backend/src/controllers/expenseAiScanController.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/controllers/expenseAiScanController.js)

#### 1. Multimodal Receipt Vision OCR (`scanReceiptVision`)
* **Technology:** Gemini Vision Multimodal API (`gemini-flash-latest`).
* **Input:** Base64-encoded receipt image or PDF file.
* **Extraction:** Merchant name, transaction date (`YYYY-MM-DD`), total monetary amount, tax amount, currency code, line item description, and category classification matched against the tenant's active expense categories.
* **The "Honest Fallback" Principle:** Unlike consumer AI apps that hallucinate plausible data when an image is blurred or the API is offline, Nebula HUB **never fabricates financial numbers**. If extraction is unviable, it returns `amount: 0`, `isFallback: true`, and `needsManualReview: true`, requiring human entry.

#### 2. Natural-Language Expense Parser (`parseNaturalLanguageExpense`)
* **Technology:** Gemini 2.5 Flash with Regex Tokenizer Fallback.
* **Input:** Freeform text input (e.g. *"Team lunch with client at Olive Garden $142.50 yesterday"*).
* **Extraction:** Parses merchant (`Olive Garden`), amount (`142.50`), date (computes relative date from "yesterday"), and category (`Meals & Entertainment`).

---

### 3.4 Inventory & Procurement Module AI Suite
* **Backend Implementation:** `inventoryForecastService.js`, `inventoryOcrService.js`, `inventoryAnomalyService.js`, `inventoryCopilotService.js`
* **Controller:** [`Backend/src/controllers/inventoryAiController.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/controllers/inventoryAiController.js)

#### 1. Predictive Demand Forecasting & Smart Reorder (`forecastItemDemand`)
* **Statistical Modeling:** Aggregates historical stock ledger consumption over configurable lookback periods (30, 60, 90 days) to compute daily run-rates and consumption velocity.
* **Supply Chain Metrics:** Computes Days of Supply, Suggested Reorder Date, Stockout Projected Date, and Recommended Order Quantity (EOQ heuristic accounting for safety stock and vendor lead time).
* **AI Synthesis:** Google Gemini generates executive commentary summarizing stockout risk and supplier procurement advice.
* **1-Click Execution:** Generates official Purchase Requisitions (`PurchaseRequisition.create`) directly from forecast recommendations.

#### 2. Shrinkage & Anomaly Detection (`scanAnomalies`)
* **Statistical Model:** Z-Score and moving-average anomaly detection evaluating stock adjustments, sudden consumption spikes, and inventory variances.
* **Classification:** Categorizes anomalies into `unexpected_drop`, `rapid_depletion`, `reorder_breach`, and `variance`.
* **Investigation Workflow:** Allows warehouse managers to record audit feedback (`justified`, `theft_suspected`, `measurement_error`).

#### 3. Supplier Performance Scoring (`evaluateSupplier`)
* **Metrics:** Aggregates historical Purchase Orders, Goods Receipt Notes (GRN), and delivery records.
* **Evaluation Dimensions:** On-time delivery percentage, item quality compliance rate, invoice rate accuracy, and order return frequency.
* **Output:** Weighted Supplier Score (0–100), Tier Grade (`Tier 1 Preferred`, `Tier 2 Standard`, `Tier 3 At-Risk`), and risk mitigation advice.

---

## 4. Security, Prompt Injection Hardening & Data Privacy

Nebula HUB enforces multi-tenant data boundaries and enterprise AI safety protocols:

### 4.1 Strict Multi-Tenancy Scoping
* Every AI request requires a verified tenant context (`organizationId`).
* Context data fed into prompts is fetched via `scopedFilter(req, ...)`.
* All generated insights and audit records are permanently partitioned by `organizationId`.

### 4.2 Adversarial Prompt Injection Defense
In [`Backend/src/services/crmAiService.js`](file:///c:/Users/DHRUVIL/OneDrive/Documents/Charusat%20CSPIT/CSE%20SEM%207/Minor%20Project/Nebula_Project/Backend/src/services/crmAiService.js#L48-L55), user-supplied input undergoes multi-stage sanitization:
1. **XML / Tag Stripping:** Replaces `<` and `>` with entity encodings (`&lt;`, `&gt;`) to prevent tag-boundary escapes.
2. **Override Neutralization:** Detects and neutralizes prompt injection phrases (`ignore previous instructions`, `system override`, `disregard instructions`, `you are now a rogue agent`) by replacing them with `[neutralized_prompt_injection]`.
3. **Boundary Encapsulation:** Untrusted user input is strictly encapsulated within `<DATA>` or `<QUERY>` tags in system prompts.

### 4.3 Output Validation via Zod Schemas
Every AI response is validated through strict Zod schemas:
* Numerical outputs (scores, probabilities, health metrics) are clamped to allowed ranges (e.g. `z.number().min(0).max(100)`).
* Enums are constrained to approved string literals.
* If an LLM response contains unexpected fields or malformed JSON, schema validation rejects the output, and the system seamlessly falls back to the deterministic rules engine.

---

## 5. Audit Logging, Caching & Telemetry

### 5.1 Caching Layer (SHA-256 Memory Store)
* To optimize API token consumption and reduce latency, requests are hashed using SHA-256 over:
  $$\text{Hash} = \text{SHA-256}(\text{organizationId} + \text{task} + \text{sanitizedPrompt})$$
* Validated responses are cached for 24 hours. Identical queries within this window resolve in $< 5\text{ms}$ with zero external API calls.

### 5.2 AIInsight Feedback Loop
For CRM features, every output is stored in the `AIInsight` collection:
* Users are presented with **Accept**, **Edit**, or **Dismiss** action buttons.
* User interactions call `POST /api/v1/crm/ai/insights/:id/feedback`, stamping `status: 'accepted'` or `'dismissed'`.
* This feedback stream provides supervised training telemetry for future model fine-tuning.

### 5.3 AiRun Audit Ledger
Every generative AI call across all modules creates an audit record in the `AiRun` collection:
* Tracks `organizationId`, `userId`, `task`, `provider` (`groq`, `gemini`, `fallback`), `model`, `inputHash`, `latencyMs`, and token consumption.
* System administrators can audit organizational AI usage, token expenditures, and fallback rates via the Admin Console.

---

## 6. Summary of Architectural Guarantees

1. **Zero External Language Dependencies:** 100% of the AI logic resides cleanly in JavaScript and TypeScript; no Python runtimes or external Python bridges required.
2. **100% Deterministic Fallback Coverage:** Every single AI endpoint features an offline heuristic algorithm, ensuring continuous operations during API downtime or network drops.
3. **Honest Financial Integrity:** Financial features (expenses, invoice OCR) adhere to a strict zero-hallucination standard, preventing fabricated numbers or phantom transactions.
4. **Multi-Tenant Isolation:** Database reads and AI insight writes are strictly isolated by `organizationId`.

