# Chapter 10: Artificial Intelligence Architecture & Feature Catalogue

**Document Reference:** `DOC-10-AI-FEATURES`  
**Classification:** Academic Final-Year Project Report Specification  
**Architecture:** Decoupled Python FastAPI Microservice + Groq Cloud Acceleration + Offline ONNX Vision  
**Total Verified AI Endpoints:** 35 Endpoints  
**Primary Model:** `openai/gpt-oss-120b` (via Groq Cloud LPU) & `llama-3.3-70b-versatile`  
**System Name:** Nebula HUB  

---

## 10.1 Executive Overview & Zero-Fabrication Philosophy

Nebula HUB integrates artificial intelligence not as an external novelty chat widget, but as an **operational cognitive nervous system** embedded into transactional workflows. 

### The Zero-Fabrication Architecture
Prior enterprise ERP implementations often relied on heuristic "fake fallbacks" or static hardcoded templates when external AI providers timed out, producing misleading mock recommendations. Nebula HUB strictly enforces a **Zero-Fabrication Architecture**:
1. All generative cognitive features execute via **Groq Cloud hardware acceleration** (`openai/gpt-oss-120b`) utilizing high-speed LPUs (Language Processing Units) that achieve generation throughput exceeding 300 tokens/second.
2. All outputs must strictly validate against formal **Pydantic v2** (Python) and **Zod** (Node.js) schemas before reaching business logic.
3. If an upstream LLM API fails, exhausts quota, or times out, the system **never returns simulated or hardcoded fallback data**. Instead, it logs the operational failure into `AiRun` and returns an explicit, transparent HTTP `503 Service Unavailable` with a descriptive user-facing toast notification.

---

## 10.2 AI Subsystem Architecture & Technology Stack

```mermaid
flowchart TD
    subgraph ClientLayer["Presentation Layer (React 19 / TypeScript)"]
        UIComponent["UI Component (Drawer / Kanban / Modal)"]
        GlobalToast["React Toastify (Error & Status Notification)"]
        UIComponent --> GlobalToast
    end

    subgraph NodeGateway["Node.js Express Application Server"]
        AiClient["AI IPC Client (aiPythonClient.js)"]
        AiRunModel[("AiRun Collection (MongoDB Telemetry)")]
        AiClient --> AiRunModel
    end

    subgraph PythonMicroservice["Python FastAPI AI Microservice (Port 8001)"]
        FastAPIRouter["FastAPI Routers (/v1/crm, /v1/recruitment, etc.)"]
        Sanitizer["Prompt Injection Sanitizer (sanitizer.py)"]
        RateLimiter["Token Bucket Rate Limiter (ratelimit.py)"]
        PydanticValidator["Pydantic v2 Contract Validator"]
        JsonRepair["Self-Healing JSON Repair Engine (json_repair.py)"]
        
        FastAPIRouter --> Sanitizer
        Sanitizer --> RateLimiter
        RateLimiter --> PydanticValidator
        PydanticValidator --> JsonRepair
    end

    subgraph InferenceEngines["Cognitive & Computing Engines"]
        GroqSDK["Groq SDK Client (groq==0.18.0)"]
        GroqCloud[("Groq Cloud LPU Cluster (openai/gpt-oss-120b)")]
        LocalONNX["RapidOCR ONNX Runtime & PyMuPDF (fitz)"]
        MathEngines["NumPy / SciPy / Statsmodels (Time-Series)"]
        
        GroqSDK <--> GroqCloud
        FastAPIRouter --> GroqSDK
        FastAPIRouter --> LocalONNX
        FastAPIRouter --> MathEngines
    end

    UIComponent <==>|HTTP REST / JWT| AiClient
    AiClient <==>|HTTP IPC / X-Internal-Key| FastAPIRouter
```

*Figure 10.1: End-to-End Artificial Intelligence Subsystem Architecture.*

### Technology Breakdown
- **Inference Runtime:** Python 3.11+ running **FastAPI 0.115.8** on **Uvicorn 0.34.0**.
- **LLM Accelerator:** **Groq Cloud API** running `openai/gpt-oss-120b` (and `llama-3.3-70b-versatile`) with hardware-level JSON mode enforcement (`response_format={"type": "json_object"}`).
- **Document Text Extraction:** **PyMuPDF 1.25.3** and **pdfplumber 0.11.5** for high-fidelity text extraction from complex multi-column PDF resumes.
- **Computer Vision OCR:** **RapidOCR-ONNXRuntime 1.2.3** executing lightweight local neural network models to extract text from scanned receipts and supplier invoices without cloud data exposure.
- **Mathematical & Time Series Engines:** **NumPy 2.2.3**, **Pandas 2.2.3**, **SciPy 1.15.2**, and **Statsmodels 0.14.4** running exponential smoothing (Holt-Winters) and outlier detection.
- **Fuzzy String Matching:** **RapidFuzz 3.12.1** for high-speed Levenshtein entity deduplication.

---

## 10.3 Complete Catalogue of 35 Verified AI Features

### 10.3.1 CRM AI Features (13 Endpoints)

| Feature ID | Feature Name | Input Parameters | Output Structure | Model / Engine | Prompt & Schema Strategy | Source Files |
|---|---|---|---|---|---|---|
| `AI-CRM-01` | Lead Qualification Scorer | `LeadInput` (name, company, email, phone, source) | `LeadScoreOutput` (score 0-100, grade A-D, positiveFactors, riskFactors) | `openai/gpt-oss-120b` (Groq) | Few-shot B2B qualification rubric with strict schema enforcement. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-02` | Deal Risk & Stalled Diagnostic | `DealRiskInput` (dealName, amount, stage, daysInStage, history) | `DealRiskOutput` (winProbability, healthScore, isStalled, riskFlags) | `openai/gpt-oss-120b` (Groq) | Stage velocity heuristics combined with LLM sentiment analysis. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-03` | Next-Best-Action (NBA) Recommender | `NbaInput` (entityType, recordDetails, recentActivities) | `NextBestActionOutput` (action, priority, dueDate, rationale) | `openai/gpt-oss-120b` (Groq) | Contextual sales pipeline progression strategy prompt. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-04` | Email Outreach & Reply Assist | `EmailAssistInput` (recipient, intent, dealContext, tone) | `EmailAssistOutput` (subject, bodyText, callToAction) | `openai/gpt-oss-120b` (Groq) | Personalized B2B sales copy synthesis with clear CTA hooks. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-05` | Meeting Notes Action Item Parser | `MeetingNotesInput` (rawNotesText, dealContext) | `MeetingNotesOutput` (executiveSummary, actionItems, stageChange) | `openai/gpt-oss-120b` (Groq) | Unstructured note summarizer and actionable deliverable extractor. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-06` | "Ask CRM" Natural Language Search | `AskCrmInput` (naturalLanguageQuery, schemaCatalog) | `AskCrmOutput` (scopedFilter JSON, explanation, targetCollection) | `openai/gpt-oss-120b` (Groq) | Natural language to MongoDB query AST compiler with safety checks. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-07` | Duplicate Entity Resolution | `DuplicateInput` (candidateRecords: []) | `DuplicateSuggestionsOutput` (duplicatePairs, matchConfidence, mergePlan) | RapidFuzz + `gpt-oss-120b` | High-speed string distance followed by LLM entity resolution. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-08` | Automated Lead Enrichment | `LeadEnrichInput` (company, emailDomain, industry) | `LeadEnrichOutput` (inferredRevenueBand, techTags, profileCompleteness) | `openai/gpt-oss-120b` (Groq) | Firmographic data inference from domain and industry context. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-09` | Natural Language Quote Builder | `QuoteBuilderInput` (clientPrompt, productCatalog) | `QuoteBuilderOutput` (lineItems, quantities, discounts, terms) | `openai/gpt-oss-120b` (Groq) | Unstructured CPQ quote parsing against authorized price books. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-10` | Sales Forecast Narrative Generator| `ForecastInput` (openDeals: [], winRates, quotaTarget) | `ForecastNarrativeOutput` (executiveNarrative, bestCase, worstCase) | `openai/gpt-oss-120b` (Groq) | Probabilistic revenue synthesis with executive C-level commentary. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-11` | Account 360 Corporate Summary | `Account360Input` (companyDetails, deals, tickets, invoices) | `Account360Output` (relationshipHealth, openRisks, expansionOpps) | `openai/gpt-oss-120b` (Groq) | Cross-module customer health analysis and expansion synthesizer. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-12` | Executive Daily Briefing Widget | `DailyBriefingInput` (userId, assignedDeals, overdueTasks) | `DailyBriefingOutput` (morningChecklist, criticalAlerts, revenueMilestones) | `openai/gpt-oss-120b` (Groq) | Action-oriented morning agenda synthesis tailored to sales role. | `ai/app/routers/crm.py`, `crmAiService.js` |
| `AI-CRM-13` | Sales Copilot Interactive Assistant| `SalesCopilotInput` (userMessage, conversationHistory) | `SalesCopilotOutput` (replyText, suggestedActions, dataCitations) | `openai/gpt-oss-120b` (Groq) | RAG-enhanced conversational agent assisting with CRM navigation. | `ai/app/routers/crm.py`, `salesCopilotService.js` |

---

### 10.3.2 Recruitment & ATS AI Features (8 Endpoints)

| Feature ID | Feature Name | Input Parameters | Output Structure | Model / Engine | Prompt & Schema Strategy | Source Files |
|---|---|---|---|---|---|---|
| `AI-REC-01` | Intelligent Resume Parser | `ResumeParserInput` (rawResumeText / PDF) | `ResumeParserOutput` (fullName, email, phone, skills, experience, education) | PyMuPDF + `gpt-oss-120b` | Layout-aware document extraction mapped to strict candidate schema. | `ai/app/routers/recruitment.py`, `recruitmentAiController.js` |
| `AI-REC-02` | Candidate-Job Match Scorer | `CandidateMatchInput` (candidateData, jobSpec) | `CandidateMatchOutput` (overallScore 0-100, skillMatches, missingSkills) | `openai/gpt-oss-120b` (Groq) | Semantic comparison between applicant history and job rubrics. | `ai/app/routers/recruitment.py`, `recruitmentAiController.js` |
| `AI-REC-03` | Job Description Synthesizer | `JdSynthesizeInput` (jobTitle, department, level, mustHaves) | `JdSynthesizeOutput` (overview, responsibilities, qualifications, benefits) | `openai/gpt-oss-120b` (Groq) | Structured, bias-free job requisition synthesizer. | `ai/app/routers/recruitment.py`, `recruitmentAiController.js` |
| `AI-REC-04` | Interview Question Kit Builder | `InterviewKitInput` (jobTitle, requiredSkills, roundType) | `InterviewKitOutput` (questions: [{ category, question, rubric }]) | `openai/gpt-oss-120b` (Groq) | Role-tailored behavioral, situational, and technical question kits. | `ai/app/routers/recruitment.py`, `recruitmentAiController.js` |
| `AI-REC-05` | LinkedIn Social Post Generator | `SocialPostInput` (jobTitle, location, perks, culture) | `LinkedInPostOutput` (formattedPost, hashtags, callToAction) | `openai/gpt-oss-120b` (Groq) | Viral recruitment marketing copy generator for social channels. | `ai/app/routers/recruitment.py`, `recruitmentAiController.js` |
| `AI-REC-06` | Multi-Channel Social Formatter | `MultiChannelInput` (jobDetails, channels: ["Twitter", "Indeed"]) | `SocialPostsOutput` (channelPosts: { channel: content }) | `openai/gpt-oss-120b` (Groq) | Length-constrained multi-platform job opening broadcaster. | `ai/app/routers/recruitment.py`, `recruitmentAiController.js` |
| `AI-REC-07` | Recruiter Copilot Assistant | `RecruiterCopilotInput` (query, requisitionContext) | `RecruiterCopilotOutput` (answer, candidateShortlist, nextSteps) | `openai/gpt-oss-120b` (Groq) | Contextual talent sourcing and pipeline bottleneck assistant. | `ai/app/routers/recruitment.py`, `recruiterCopilotController.js` |
| `AI-REC-08` | Recruiter Copilot Real-Time Stream | `RecruiterCopilotInput` | Server-Sent Events (SSE) Token Stream | `openai/gpt-oss-120b` (Groq) | Real-time token streaming for responsive conversational UX. | `ai/app/routers/recruitment.py` |

---

### 10.3.3 Expenses & Spend AI Features (4 Endpoints)

| Feature ID | Feature Name | Input Parameters | Output Structure | Model / Engine | Prompt & Schema Strategy | Source Files |
|---|---|---|---|---|---|---|
| `AI-EXP-01` | Computer Vision Receipt OCR | `ReceiptOcrInput` (imageFile, mimeType) | `ReceiptOcrOutput` (merchant, transactionDate, netAmount, taxAmount) | RapidOCR (ONNX) + `gpt-oss-120b` | Offline neural text recognition combined with structured token parsing. | `ai/app/routers/expenses.py`, `expenseAiScanController.js` |
| `AI-EXP-02` | Natural Language Expense Parser | `NlParseInput` (naturalText, currency) | `ExpenseNlParseOutput` (category, amount, merchant, date, notes) | `openai/gpt-oss-120b` (Groq) | Conversational spend entry parser with automatic date normalization. | `ai/app/routers/expenses.py`, `expenseClaimController.js` |
| `AI-EXP-03` | Spend Copilot Assistant | `SpendCopilotInput` (query, budgetContext) | `SpendCopilotOutput` (answer, policyCitations, budgetStatus) | `openai/gpt-oss-120b` (Groq) | Conversational financial governance and policy guidance assistant. | `ai/app/routers/expenses.py`, `spendCopilotService.js` |
| `AI-EXP-04` | Spend Copilot Streaming Stream | `SpendCopilotInput` | Server-Sent Events (SSE) Token Stream | `openai/gpt-oss-120b` (Groq) | Low-latency token streaming for corporate spend queries. | `ai/app/routers/expenses.py` |

---

### 10.3.4 Inventory & Supply Chain AI Features (7 Endpoints)

| Feature ID | Feature Name | Input Parameters | Output Structure | Model / Engine | Prompt & Schema Strategy | Source Files |
|---|---|---|---|---|---|---|
| `AI-INV-01` | Predictive Demand Forecaster | `DemandForecastInput` (historicalUsage: [], lookbackDays) | `DemandForecastOutput` (forecastQty, stockoutDate, confidence) | Statsmodels + `gpt-oss-120b` | Holt-Winters time-series modeling with LLM narrative summary. | `ai/app/routers/inventory.py`, `inventoryForecastService.js` |
| `AI-INV-02` | Automated Requisition Builder | `RequisitionBuilderInput` (depletedItems: [], suppliers: []) | `RequisitionBuilderOutput` (purchaseRequisitionDraft: { items: [] }) | `openai/gpt-oss-120b` (Groq) | Translates predicted stockouts into formal purchase requisition items. | `ai/app/routers/inventory.py`, `inventoryAiController.js` |
| `AI-INV-03` | Supplier Document OCR Ingestion | `DocOcrInput` (challanFile / invoiceFile) | `DocOcrOutput` (invoiceNumber, lineItems: [], poReference) | RapidOCR + `gpt-oss-120b` | Automated invoice/challan scanning for GRN receiving reconciliation. | `ai/app/routers/inventory.py`, `inventoryOcrService.js` |
| `AI-INV-04` | Stock Movement Anomaly Explainer | `StockAnomalyInput` (ledgerHistory: [], flaggedMovement) | `StockAnomalyOutput` (anomalyType, severity, likelyCause, advice) | SciPy (Z-score) + `gpt-oss-120b` | Statistical variance analysis coupled with operational diagnostic. | `ai/app/routers/inventory.py`, `inventoryAnomalyService.js` |
| `AI-INV-05` | Supplier Reliability Scoring Digest | `SupplierScoreInput` (deliveryRecords: [], pricingHistory) | `SupplierScoreOutput` (overallRating 0-100, onTimeRate, qualityGrade) | `openai/gpt-oss-120b` (Groq) | Historical procurement KPI audit and vendor benchmarking. | `ai/app/routers/inventory.py`, `supplierScoringService.js` |
| `AI-INV-06` | Inventory Copilot Assistant | `InventoryCopilotInput` (query, warehouseContext) | `InventoryCopilotOutput` (answer, stockPositions, reorderAdvice) | `openai/gpt-oss-120b` (Groq) | Warehouse operations and inventory control conversational agent. | `ai/app/routers/inventory.py`, `inventoryCopilotService.js` |
| `AI-INV-07` | Inventory Copilot Streaming Stream | `InventoryCopilotInput` | Server-Sent Events (SSE) Token Stream | `openai/gpt-oss-120b` (Groq) | Real-time token streaming for supply chain operations. | `ai/app/routers/inventory.py` |

---

### 10.3.5 Unified Analytics & Executive AI Features (3 Endpoints)

| Feature ID | Feature Name | Input Parameters | Output Structure | Model / Engine | Prompt & Schema Strategy | Source Files |
|---|---|---|---|---|---|---|
| `AI-ANA-01` | Cross-Module Executive Digest | `ExecutiveSummaryInput` (crmMetrics, hrMetrics, spend, stock) | `ExecutiveSummaryOutput` (digestText, criticalRisks, strategicActions) | `openai/gpt-oss-120b` (Groq) | Cross-functional enterprise data aggregation and C-suite brief. | `ai/app/routers/analytics.py`, `analyticsController.js` |
| `AI-ANA-02` | Enterprise NL Query Engine | `NlQueryInput` (userQuestion, availableSchemas) | `NaturalLanguageQueryOutput` (dataAnswer, relevantKpi, chartType) | `openai/gpt-oss-120b` (Groq) | Translates ad-hoc executive business questions into visual charts. | `ai/app/routers/analytics.py`, `analyticsService.js` |
| `AI-ANA-03` | Cross-Module KPI Anomaly Explainer | `MetricAnomalyInput` (kpiName, expectedTrend, actualSpike) | `MetricAnomalyOutput` (rootCauseHypothesis, crossModuleCorrelation) | `openai/gpt-oss-120b` (Groq) | Correlates anomalies across domains (e.g., deal surge vs stock drop). | `ai/app/routers/analytics.py`, `analyticsService.js` |

---

## 10.4 Sequence Diagram for Representative AI Invocations

Figure 10.2 demonstrates the end-to-end execution of a typical AI capability: **Lead Qualification Scoring (`AI-CRM-01`)**.

```mermaid
sequenceDiagram
    autonumber
    actor SalesRep as Sales Representative (Browser)
    participant ClientHook as useCrm.ts (React Query)
    participant Gateway as Express Gateway (crmAiController.js)
    participant PythonClient as aiPythonClient.js
    participant FastAPISvc as FastAPI Router (ai/app/routers/crm.py)
    participant Sanitizer as Prompt Sanitizer (sanitizer.py)
    participant GroqEngine as Groq Cloud LPU (openai/gpt-oss-120b)
    participant MongoAudit as MongoDB (AiRun Collection)

    SalesRep->>ClientHook: Click "Analyze Lead" (leadId: "lead_42")
    ClientHook->>Gateway: POST /api/v1/crm/ai/lead-score { leadId: "lead_42" } (Bearer JWT)
    
    Gateway->>Gateway: Verify JWT, OrgId & requireModuleAccess('crm', 'view')
    Gateway->>PythonClient: AiPythonClient.call('/v1/crm/lead-score', { tenant, payload })
    
    PythonClient->>FastAPISvc: POST http://127.0.0.1:8001/v1/crm/lead-score (X-Internal-Key)
    FastAPISvc->>Sanitizer: sanitize_prompt_inputs(payload)
    Sanitizer-->>FastAPISvc: Cleaned Inputs (No Prompt Injection)
    
    FastAPISvc->>GroqEngine: groq.chat.completions.create(model="openai/gpt-oss-120b", response_format={"type": "json_object"})
    Note over GroqEngine: Sub-second inference on LPU:<br/>Tokens: 310 In / 125 Out<br/>Latency: 640ms
    GroqEngine-->>FastAPISvc: Raw JSON String Output
    
    FastAPISvc->>FastAPISvc: Validate & cast via Pydantic v2 (LeadScoreOutput)
    FastAPISvc-->>PythonClient: HTTP 200 { data: LeadScoreOutput, meta: TelemetryMeta }
    
    PythonClient->>MongoAudit: AiRun.create({ tenant, task: "lead_score", tokensIn: 310, tokensOut: 125, latencyMs: 640, status: "success" })
    PythonClient-->>Gateway: Return { data, meta }
    Gateway-->>ClientHook: HTTP 200 OK { score: 85, grade: "A", positiveDrivers: [...], riskFactors: [...] }
    ClientHook-->>SalesRep: Render LeadScoreCard with animation
```

*Figure 10.2: Lead Qualification Scoring End-to-End Sequence.*

---

## 10.5 Self-Healing JSON Repair & Schema Safety

Because LLM completions can occasionally terminate prematurely or include minor formatting deviations, the Python AI microservice integrates a **Self-Healing JSON Engine** (`ai/app/core/json_repair.py`):
1. **Markdown Fence Stripping:** Regex removes extraneous ````json ... ```` formatting blocks.
2. **Trailing Comma & Truncation Fixing:** Closes unclosed braces `{ ... }` and strips illegal trailing commas before parsing.
3. **Pydantic Validation:** The repaired JSON is parsed into the Pydantic model (`LeadScoreOutput`, `ResumeParserOutput`). If fields are missing, validation errors are logged immediately.

---

## 10.6 Telemetry & Computational Cost Modeling

Every AI request tracks exact hardware and financial metrics:
- **Token Accounting:** Records `tokensIn` and `tokensOut` as reported by Groq Cloud response headers.
- **Latency Monitoring:** Microsecond-precision timers compute round-trip latency (`latencyMs`), reporting P50 and P95 percentiles to the executive analytics hub.
- **Financial Attribution:** Cost is calculated dynamically per tenant based on published open-weights Groq rates:
  $$\text{Cost (USD)} = \left(\frac{\text{tokensIn}}{1,000,000} \times \$0.59\right) + \left(\frac{\text{tokensOut}}{1,000,000} \times \$0.79\right)$$
- **Tenant Quota Enforcement:** Prevents API cost overruns by enforcing a maximum daily inference budget per organization tier.
