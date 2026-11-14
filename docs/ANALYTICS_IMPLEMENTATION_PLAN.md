# Nebula HUB — Analytics Module Implementation Plan (Phase B)

**Document Version:** 1.0  
**Date:** November 14, 2026  
**Status:** Ready for Review (STOP & WAIT FOR APPROVAL)  
**Required Action:** Reply `APPROVED` to begin implementation.

---

## B1. Scope and Access Matrix

### 1. The Three Scopes
Nebula HUB Analytics delivers business intelligence across three hierarchical scopes:
1. **Tenant Scope (`tenant`):** Complete cross-company, cross-branch visibility for the current organization (`organizationId`). Only Tenant Admins (`admin`, `super_admin`) and enterprise Auditors (`auditor`) can access.
2. **Company / Entity Scope (`company`):** Scoped to a specific corporate account, branch, or subsidiary entity (`companyId` or `branchId`). Accessible to Company Admins, Branch Managers, Sales Directors, and Department Heads.
3. **User Scope (`user`):** Scoped strictly to the authenticated user's own performance, claims, assigned deals, closed tickets, and individual AI quota consumption. Any active user can access their personal analytics.

> **Platform / Super Admin View (`MasterUser`):**
> Nebula HUB already provides a dedicated cross-tenant platform console at `/master/dashboard` guarded by `requireMasterAuth` and IP whitelisting. Cross-tenant queries are **STRICTLY EXCLUDED** from the tenant-facing `/api/v1/analytics` endpoints to maintain absolute zero-leakage tenant boundaries.

### 2. Role × Scope × Module Visibility Matrix

| Role | Permitted Scopes | Allowed Modules | Visibility Restrictions |
| :--- | :--- | :--- | :--- |
| **`super_admin` / `admin`** | Tenant, Company, User | All 5 Modules + AI Usage + Executive Overview | Full organizational visibility; EEO aggregates ($k \ge 5$). |
| **`manager`** | Company, User | CRM, HRMS, Expenses, Inventory, AI Usage | Scoped to their branch/department and direct reporting hierarchy. |
| **`hr` / `recruiter`** | Tenant, Company, User | Recruitment, HRMS, AI Usage | Sourcing, pipeline, headcount; no CRM deal financials. |
| **`sales`** | Company, User | CRM, AI Usage | Assigned pipeline, revenue quota attainment, leaderboard. |
| **`finance`** | Tenant, Company, User | Expenses, CRM (Billing/Invoices), HRMS (Payroll), AI Usage | Budgets, spend, vendor payments, payroll burn rates. |
| **`inventory_manager`** | Tenant, Company, User | Inventory, Procurement, AI Usage | Stock valuation, aging, warehouse movements, supplier OTIF. |
| **`auditor`** | Tenant, Company | Expenses, Inventory, AI Usage, Compliance | Read-only compliance records and audit trails. |
| **`employee` / `intern`** | User only | Personal attendance, personal expenses, personal AI usage | Strictly their own records (`userId: req.user._id`). |

### 3. Sensitive Data & Privacy Rules
* **EEO & Diversity Compliance:** In accordance with EEOC guidelines and Nebula's existing `EeoSurvey` policy, diversity distributions (gender, ethnicity, veteran status) are only displayed as aggregated percentages when the cohort size $N \ge 5$. If $N < 5$, the group is redacted with the label `"Insufficient Cohort Size (< 5)"`.
* **Sealed Scorecards:** Interview scorecards marked as `isSealed: true` or prior to candidate hiring decisions are never unsealed in aggregate reporting.
* **Salary Band Privacy:** Individual candidate salary offers or employee compensation are masked behind statistical percentiles (p25, median, p75) and salary bands.

---

## B2. Metric Catalog Across All 5 Modules + AI Usage

```mermaid
mindmap
  root((Nebula Analytics))
    Executive Overview
      Blended Monthly Run Rate
      Net Operating Margin
      Active Headcount & Retention
      Unified AI ROI & Productivity
    Recruitment ATS
      Funnel Conversion Rate
      Time-to-Hire & Time-to-Fill
      Sourcing Channel ROI
      Offer Acceptance Rate
    CRM
      Pipeline Velocity
      Weighted Revenue Forecast
      Win/Loss Ratio & Competitor Analysis
      Rep Quota Attainment
    Expenses
      Budget Burn vs Allocation
      Spend by Category & Department
      Approval Cycle Latency
      Reimbursement Turnaround Time
    Inventory & SCM
      Total Stock Valuation
      Days Sales of Inventory DSI
      ABC/XYZ 9-Cell Classification
      Supplier OTIF Compliance
    HRMS
      Headcount Growth & Turnover Rate
      Attendance & Overtime Compliance
      Leave Utilization Rates
      Payroll Burn & Department Cost
    AI Usage & Operations
      Total Token Consumption
      Estimated Inference Cost USD
      Latency p50 / p95 Trends
      Task Breakdown & Fallback Rate
```

### Detailed Metrics Breakdown

1. **Executive Overview (Cross-Module):**
   * **Revenue vs. Spend Run Rate:** Monthly billable sales (CRM Invoices) vs. operational expenses (Expenses claims) vs. payroll (HRMS).
   * **Headcount Productivity:** Revenue per employee, sales closed per account executive.
   * **Enterprise Health Score:** Composite health score (0–100) calculated from sales velocity, OTIF fulfillment, budget adherence, and staff retention.

2. **Recruitment / ATS:**
   * **Pipeline Conversion Funnel:** Application $\to$ Screened $\to$ Interview $\to$ Offer $\to$ Hired.
   * **Velocity:** Mean days in each stage, average Time-to-Hire (posting to offer acceptance).
   * **Sourcing Efficiency:** Cost per hire by channel (LinkedIn, Referrals, Career Portal, Agencies).
   * **Offer Metrics:** Offer acceptance rate %, rejection reasons breakdown.

3. **CRM:**
   * **Pipeline Health:** Open deal value, weighted forecast value ($\sum \text{amount} \times \text{probability}$).
   * **Sales Velocity:** Deal cycle length (creation to close), conversion win-rate %.
   * **Rep Performance:** Quota vs. attainment leaderboard, average deal size.
   * **Customer Support:** Ticket resolution time, SLA breach rate %.

4. **Expenses:**
   * **Spend Analytics:** Total submitted vs. approved vs. reimbursed amount.
   * **Budget Adherence:** Department budget utilization %, budget overruns.
   * **Velocity & Compliance:** Average approval latency (hours), out-of-policy violation rate.
   * **Top Spending Categories:** Travel, SaaS, Hardware, Entertainment, Client Meals.

5. **Inventory & SCM:**
   * **Capital & Working Stock:** Total inventory valuation (FIFO/Moving Average), SKU count.
   * **Efficiency:** Inventory Turnover Ratio, Days Sales of Inventory (DSI).
   * **Classification:** ABC (Value) and XYZ (Demand Variability) 9-cell distribution.
   * **Procurement:** Supplier On-Time In-Full (OTIF) rate, Purchase Order fulfillment lead times.

6. **HRMS:**
   * **Workforce Dynamics:** Total active headcount, new hires, voluntary vs. involuntary exits, retention rate.
   * **Attendance & Time:** Presenteeism rate %, punctuality rate %, overtime hours, unauthorized absenteeism.
   * **Leave Balances:** Average leave utilization by leave type (Annual, Casual, Sick).
   * **Payroll Allocation:** Gross payroll cost by department, tax & deduction distributions.

7. **AI Usage & Telemetry:**
   * **Inference Consumption:** Prompt tokens, completion tokens, total tokens by model (`openai/gpt-oss-120b`).
   * **Cost Attribution:** Calculated cost in USD based on standard Groq token pricing ($0.59 / 1M prompt tokens, $0.79 / 1M completion tokens for 120b class).
   * **Performance & Reliability:** Latency p50, p90, p95 (ms), error/fallback rate %, cache hit rate.
   * **Feature Distribution:** AI calls by module (CRM lead scoring, OCR receipt scans, resume matching, inventory anomaly radar).

---

## B3. AI Usage Analytics Design

### 1. Data Model Enhancements
To fix the schema mismatch identified in Study A5/A8, we will make additive updates to `Backend/src/models/AiRun.js`:
```javascript
// Additive fields to AiRun schema:
tokens: {
  promptTokens: { type: Number, default: 0 },
  completionTokens: { type: Number, default: 0 },
  totalTokens: { type: Number, default: 0 },
},
costUsd: { type: Number, default: 0 },
status: {
  type: String,
  enum: ['success', 'fallback', 'error'],
  default: 'success',
  index: true,
},
provider: { type: String, default: 'groq' },
module: {
  type: String,
  enum: ['crm', 'recruitment', 'expenses', 'inventory', 'hrms', 'analytics', 'general'],
  default: 'general',
  index: true,
}
```

### 2. Cost Calculation Engine
Groq `openai/gpt-oss-120b` pricing parameters:
$$\text{Cost}_{\text{USD}} = \frac{\text{promptTokens} \times 0.59}{1{,}000{,}000} + \frac{\text{completionTokens} \times 0.79}{1{,}000{,}000}$$
* Auto-computed on insert or aggregated in queries.
* Pre-existing runs with `tokensUsed` will be normalized on query so historical runs are seamlessly represented.

### 3. Key Telemetry Endpoints
* `GET /api/v1/analytics/ai/overview`: Cumulative tokens, total cost, average latency, fallback percentage.
* `GET /api/v1/analytics/ai/timeline`: Daily/weekly token consumption and cost trends.
* `GET /api/v1/analytics/ai/by-feature`: Breakdown by task (`crm_lead_score`, `expense_receipt_scan`, etc.).
* `GET /api/v1/analytics/ai/by-user`: User-level consumption for quota and governance.

---

## B4. Data Architecture: Hybrid Real-Time & Rollup Model

```mermaid
flowchart TD
    subgraph Operational Data
        C[CRM Deals/Invoices]
        R[Recruitment Apps/Offers]
        E[Expense Claims]
        I[Stock Ledger/POs]
        H[Attendance/Payroll]
        A[AiRun Logs]
    end

    subgraph Analytical Query Layer
        Q[Analytics Service Engine]
        C & R & E & I & H & A -->|Single-day / Current week| LIVE[Real-Time Mongoose Aggregations]
        C & R & E & I & H & A -->|Historical trends > 30 days| ROLLUP[Daily Analytics Snapshot Collection]
    end

    LIVE --> API[Unified REST Analytics Endpoints]
    ROLLUP --> API
    API --> FE[Responsive React Frontend]
```

1. **Real-time Path ($< 30$ days):** Direct indexed Mongoose `$facet` and `$group` aggregations with `scopedFilter(req, ...)` enforcing tenant boundary.
2. **Rollup Path ($> 30$ days / Trend charts):** A new lightweight collection `AnalyticsDailyRollup` stores pre-aggregated daily summaries (`organizationId`, `date`, `module`, `metrics`). An automated nightly task summarizes completed days.
3. **Optimized Indexes:**
   * Compound indexes on `(organizationId, createdAt)` across all transactional collections.
   * Timezone-aware date truncation using `$dateTrunc` in MongoDB aggregation pipelines.

---

## B5. Backend Design: Routes, Controllers, and Services

### 1. Route Registry
Mount point in `Backend/src/app.js`:
```javascript
app.use('/api/v1/analytics', analyticsRoutes);
```

### 2. Endpoints Definition (`Backend/src/routes/analyticsRoutes.js`)
All endpoints are protected by `requireAuth` and `requireModuleAccess('analytics', 'view')`:

| Method | Path | Description | Allowed Scopes |
| :--- | :--- | :--- | :--- |
| `GET` | `/overview` | Executive multi-module KPI summary | `tenant`, `company` |
| `GET` | `/recruitment` | Full ATS pipeline, velocity, and sourcing ROI | `tenant`, `company`, `user` |
| `GET` | `/crm` | Revenue forecast, deal velocity, rep leaderboard | `tenant`, `company`, `user` |
| `GET` | `/expenses` | Spend breakdown, budget burn, approval latency | `tenant`, `company`, `user` |
| `GET` | `/inventory` | Valuation, DSI, ABC/XYZ, supplier OTIF | `tenant`, `company` |
| `GET` | `/hrms` | Headcount, attendance %, leave, payroll burn | `tenant`, `company`, `user` |
| `GET` | `/ai` | Token usage, USD cost, latency p50/p95, fallback rate | `tenant`, `company`, `user` |
| `POST` | `/ai-summary` | AI-generated executive narrative report (Groq) | `tenant`, `company` |
| `POST` | `/ai-ask` | Natural language business question answering (Groq) | `tenant`, `company`, `user` |
| `GET` | `/export/csv` | Stream CSV report for specified module & scope | All |
| `GET` | `/export/pdf` | Branded executive PDF summary | All |

### 3. Controller & Service Architecture
* `Backend/src/controllers/analyticsController.js`: Request validation (Zod schema checking for dates, scope, and entity IDs), permission checking, and response serialization.
* `Backend/src/services/analyticsService.js`: Business logic coordinating module aggregations, timezone calculations, and tenant isolation.
* `Backend/src/services/analyticsExportService.js`: CSV streaming and PDFKit document generation.

---

## B6. AI-Powered Analytics (3 Safe Groq Features in `ai/`)

We will add three safe, zero-fabrication AI capabilities into the Python AI microservice (`ai/`):

1. **Executive Narrative Digest (`/v1/analytics/executive-summary`):**
   * Computes hard mathematical aggregations in Python/Node.
   * Sends the structured KPI metrics to Groq `openai/gpt-oss-120b` to generate a 3-paragraph executive brief highlighting key wins, risks, and recommended actions.
   * Strictly adheres to Rule 1: code computes all numbers; LLM narrates only.
2. **Natural Language Analytics Copilot (`/v1/analytics/natural-language-query`):**
   * Translates natural language questions (e.g., *"What was our average deal size in Q3?"* or *"Which department has the highest leave utilization?"*) into deterministic analytical queries against a whitelisted metric schema.
   * Formats the final answer with source data citations.
3. **Metric Anomaly Explainer (`/v1/analytics/anomaly-explainer`):**
   * Evaluates statistical deviations ($z \ge 2.5$) in daily metrics (sudden drop in sales, surge in expense submissions, jump in candidate drop-off).
   * Generates root-cause hypotheses based on transactional metadata.

---

## B7. Frontend Design: Unified Analytics Hub

### 1. View Structure & Sub-Tabs
The unified page at `/dashboard/analytics` (`Frontend/src/pages/modules/AnalyticsPage.tsx`) will offer a tabbed interface:
* **Tab 1: Executive Overview** (High-level cross-module KPIs, blended run rate, enterprise health card).
* **Tab 2: CRM & Sales** (Pipeline funnel, revenue forecast, leaderboard).
* **Tab 3: Recruitment & ATS** (Recruitment funnel, time-to-hire, channel ROI, EEO compliance).
* **Tab 4: Expenses & Finance** (Budget vs. actual, department spend distribution, approval turnaround).
* **Tab 5: Inventory & Supply Chain** (Valuation, ABC/XYZ matrix, turnover, supplier OTIF).
* **Tab 6: HRMS & Workforce** (Headcount trends, attendance rate, leave utilization, payroll burn).
* **Tab 7: AI Usage & Operations** (Tokens, cost in USD, latency p50/p95, fallback breakdown).

### 2. Global Filter & Control Bar
* **Scope Selector:** Pill dropdown (`Tenant-Wide` | `Company / Branch` | `My Performance`).
* **Entity Selector:** Dynamic dropdown populated based on selected scope (Company list, Branch list, or User list).
* **Date Range Picker:** Presets (`Last 7 Days`, `Last 30 Days`, `This Quarter`, `Year to Date`, `Custom Range`).
* **Export Actions:** One-click `Export CSV` and `Download PDF Report`.
* **AI Summary Trigger:** `Generate AI Insights` button opening an executive modal.

### 3. Reusable Visualizations (Recharts)
* **AreaChart:** Cumulative revenue vs. expense burn over time.
* **BarChart:** Department-wise budget allocation vs. spend; Sourcing channel ROI.
* **Funnel Chart / Step Bar:** Recruitment and CRM pipeline conversion stages.
* **Pie/Donut Chart:** Expense category distribution, AI tokens by feature.
* **StatCard Components:** Top-row KPI tiles with percentage change badges and trend sparklines.

---

## B8. File Change List

### New Files to Create
1. **Backend:**
   * `Backend/src/routes/analyticsRoutes.js` (Express routing)
   * `Backend/src/controllers/analyticsController.js` (Route handlers)
   * `Backend/src/services/analyticsService.js` (Core multi-module aggregations)
   * `Backend/src/services/analyticsExportService.js` (CSV and PDFKit generation)
   * `Backend/src/models/AnalyticsDailyRollup.js` (Historical rollups)
2. **AI Microservice (`ai/`):**
   * `ai/routers/analytics.py` (FastAPI router for analytics narration and NLQ)
   * `ai/services/analytics_engine.py` (Executive narrative, anomaly interpretation)
   * `ai/schemas/analytics.py` (Pydantic request/response schemas)
3. **Frontend:**
   * `Frontend/src/pages/analytics/UnifiedAnalyticsPage.tsx` (Main container)
   * `Frontend/src/pages/analytics/components/AnalyticsFilterBar.tsx` (Global filter bar)
   * `Frontend/src/pages/analytics/components/ExecutiveOverviewTab.tsx`
   * `Frontend/src/pages/analytics/components/CrmAnalyticsTab.tsx`
   * `Frontend/src/pages/analytics/components/RecruitmentAnalyticsTab.tsx`
   * `Frontend/src/pages/analytics/components/ExpensesAnalyticsTab.tsx`
   * `Frontend/src/pages/analytics/components/InventoryAnalyticsTab.tsx`
   * `Frontend/src/pages/analytics/components/HrmsAnalyticsTab.tsx`
   * `Frontend/src/pages/analytics/components/AiUsageAnalyticsTab.tsx`
   * `Frontend/src/pages/analytics/components/AiSummaryModal.tsx`
   * `Frontend/src/services/analyticsApi.ts` (API client for analytics)

### Existing Files with Minimal Additive Hooks
1. `Backend/src/app.js`: Mount `app.use('/api/v1/analytics', analyticsRoutes);` (1 line).
2. `Backend/src/models/AiRun.js`: Add additive fields (`costUsd`, `status`, `provider`, `module`, `tokens`) with non-breaking defaults.
3. `Backend/src/services/aiPythonClient.js`: Ensure `module` is passed into `AiRun.create`.
4. `Frontend/src/pages/modules/AnalyticsPage.tsx`: Replace "Coming Soon" placeholder with `UnifiedAnalyticsPage`.
5. `ai/main.py`: Include `analytics.router` under `/v1/analytics`.

---

## B9. Phased Delivery Milestones (Phase C Implementation)

* **Milestone C1: Data Models & Backend Aggregation Service**
  * Update `AiRun.js` schema and create `AnalyticsDailyRollup.js`.
  * Implement `analyticsService.js` with secure `scopedFilter` queries across all 5 modules and AI logs.
* **Milestone C2: Analytics API Routes & Export Engine**
  * Implement `analyticsController.js` and `analyticsRoutes.js`.
  * Implement CSV streaming and PDFKit export in `analyticsExportService.js`.
* **Milestone C3: Python AI Microservice Analytics Features**
  * Add `ai/routers/analytics.py`, `ai/services/analytics_engine.py`, and Pydantic schemas for executive summaries and natural language queries.
* **Milestone C4: Frontend UI Components & Sub-Tabs**
  * Build the global filter bar (Tenant, Company, User scopes).
  * Build the 7 sub-tabs with Recharts visualizations, stat cards, and AI narrative modal.
* **Milestone C5: End-to-End Verification (Phase D) & Documentation (Phase E)**
  * Run tenant isolation tests, RBAC access tests, AI token tracking validation, and performance benchmarks.

---

## B10. Test Strategy

1. **Tenant Isolation Tests:**
   * Verify that Org A cannot query Org B's analytics under any parameter combination (`organizationId`, `companyId`, `userId`).
   * Test with valid tokens, mismatched tokens, and missing tokens.
2. **RBAC Scope Access Tests:**
   * Employee attempting to access `scope=tenant` must receive HTTP 403 Forbidden.
   * Sales rep attempting to view HRMS payroll data must receive HTTP 403 Forbidden.
   * Company manager can only view their designated branch/company.
3. **Data Integrity & Fallback Tests:**
   * Check zero-data states (new empty organization) to ensure no `NaN` or unhandled exceptions.
   * Verify deterministic fallbacks in AI narrative endpoints when Groq API is offline (`AI_MODE=offline`).
4. **EEO Diversity Protection Test:**
   * Query demographic distributions with sample sizes of $N = 3$ (must return redacted) and $N = 10$ (must return percentages).

---

## B11. Open Questions & Recommended Defaults

1. **Default Historical Lookback:**
   * *Recommendation:* Default to **Last 30 Days** (`lookbackDays=30`) for initial dashboard load to ensure snappy response times (< 300ms).
2. **Company Filter for Internal Modules:**
   * *Recommendation:* For HRMS, Expenses, and Inventory, which use internal structures rather than external client companies, the company filter maps to the user's branch location (`branchId`) or operating entity.
3. **AI Cost Currency:**
   * *Recommendation:* Display AI costs in USD ($), with an optional conversion to INR (₹) using Nebula's existing `FxRate` service.

---

## B12. Effort Estimates

| Workstream | Tasks | Est. Hours |
| :--- | :--- | :--- |
| **Backend Core** | Models, multi-module aggregations, controllers, RBAC | 8h |
| **Export Service** | CSV streaming, PDFKit layout & branding | 3h |
| **AI Layer (Python)** | FastAPI router, Groq prompt templates, Pydantic validation | 4h |
| **Frontend UI** | Filter bar, 7 module sub-tabs, Recharts, AI narrative modal | 10h |
| **Testing & Verification**| Isolation tests, RBAC tests, seed verification | 4h |
| **Total** | | **29h** |

---

Plan ready. Reply APPROVED to begin implementation, or tell me what to change.
