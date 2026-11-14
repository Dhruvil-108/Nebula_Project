# Nebula HUB — Analytics Module Documentation (Final Module)

**Document Version:** 1.0  
**Release Date:** November 14, 2026  
**Module Code:** `ANALYTICS`  
**Target URL:** `/dashboard/analytics`  
**API Mount:** `/api/v1/analytics`  
**AI Microservice Routes:** `/v1/analytics/*`  

---

## 1. Executive Summary

The **Analytics Module** is the sixth and final core module of **Nebula HUB ERP**, providing real-time, cross-module business intelligence and operational AI telemetry.

It consolidates operational data across the five enterprise modules:
1. **Recruitment / ATS** (Funnel conversion, time-to-hire, sourcing ROI, EEO compliance)
2. **CRM & Sales** (Nominal and risk-weighted pipeline forecasts, sales velocity, rep quota attainment, support ticket SLAs)
3. **Expenses & Spend** (Direct category spend, department budget utilization, approval cycle latency)
4. **Inventory & Supply Chain** (Total stock valuation, Days Sales of Inventory (DSI), ABC/XYZ demand-value classification, supplier OTIF rates)
5. **HRMS & Workforce** (Active staff headcount, attendance rates, punctuality indices, leave utilization, payroll burn)
6. **AI Usage & Telemetry** (Inference token consumption, estimated inference cost in USD, p50/p95 latency metrics, and fallback rates across the 28 registered AI capabilities)

---

## 2. Multi-Tenancy & Security Enforcement

### Strict Multi-Tenant Isolation
* **Tenant Scoping:** All database aggregations strictly enforce `{ organizationId: new mongoose.Types.ObjectId(req.organizationId) }` at the root `$match` stage.
* **Server-Side Enforcement:** Clients can never tamper with `organizationId`; it is extracted exclusively from the authenticated user's verified JWT access token.
* **Three Hierarchical Scopes:**
  1. `tenant`: Complete cross-entity visibility for the tenant. Restricted to `super_admin`, `admin`, and `auditor`.
  2. `company`: Scoped to a specific corporate account, branch, or subsidiary (`companyId` or `branchId`).
  3. `user`: Strictly isolated to the authenticated user's own performance, claims, and AI quota consumption.

### Sensitive Data Protections
* **EEOC $k \ge 5$ Privacy Safeguard:** In `getRecruitmentAnalytics`, demographic statistics (gender, race/ethnicity, veteran status) are automatically redacted when the cohort size $N < 5$ to prevent deanonymization of job applicants.
* **Sealed Scorecards:** Interview candidate scorecards marked as sealed remain sealed and excluded from public drilldowns until the candidate offer stage concludes.

---

## 3. Role-Based Access Control (RBAC) Matrix

| Role | Permitted Scopes | Permitted Sub-Tabs | Export Access |
| :--- | :--- | :--- | :--- |
| **`super_admin` / `admin`** | Tenant, Company, User | All (Executive, CRM, Recruitment, Expenses, Inventory, HRMS, AI) | CSV, PDF |
| **`manager`** | Company, User | CRM, Expenses, Inventory, HRMS, AI | CSV, PDF |
| **`hr` / `recruiter`** | Tenant, Company, User | Recruitment, HRMS, AI | CSV, PDF |
| **`sales`** | Company, User | CRM, AI | CSV |
| **`finance`** | Tenant, Company, User | Expenses, CRM, HRMS, AI | CSV, PDF |
| **`inventory_manager`** | Tenant, Company, User | Inventory, AI | CSV, PDF |
| **`auditor`** | Tenant, Company | All (Read-Only) | CSV, PDF |
| **`employee` / `intern`** | User only | Personal Attendance, Personal Expenses, Personal AI | None |

---

## 4. API Endpoints Reference

All endpoints are mounted under `/api/v1/analytics` and require authentication (`requireAuth`) and `requireModuleAccess('analytics', 'view')`.

### 1. `GET /api/v1/analytics/overview`
Returns the cross-module Executive Overview and Enterprise Health Index.
* **Query Parameters:** `scope` (`tenant` | `company` | `user`), `startDate`, `endDate`, `companyId`.
* **Sample Response:**
```json
{
  "success": true,
  "scope": "tenant",
  "data": {
    "kpis": {
      "monthlyRunRate": 150000,
      "netOperatingMargin": 55000,
      "totalOperatingSpend": 95000,
      "activeHeadcount": 48,
      "openPipelineValue": 1425000,
      "wonRevenue": 395000,
      "enterpriseHealthScore": 85
    },
    "breakdowns": { ... }
  }
}
```

### 2. `GET /api/v1/analytics/recruitment`
Returns recruitment conversion funnel, time-to-hire, sourcing channel yields, and EEO aggregate compliance.

### 3. `GET /api/v1/analytics/crm`
Returns nominal vs. risk-weighted deal pipeline values, sales rep leaderboard, lead conversion rates, and ticket SLA metrics.

### 4. `GET /api/v1/analytics/expenses`
Returns total claimed vs. reimbursed amounts, category spend distribution, and department budget utilization.

### 5. `GET /api/v1/analytics/inventory`
Returns total inventory valuation, Days Sales of Inventory (DSI), ABC/XYZ 9-cell capital classification, and supplier OTIF delivery compliance.

### 6. `GET /api/v1/analytics/hrms`
Returns active workforce counts, retention rates, daily attendance roster distributions, and payroll gross/net timelines.

### 7. `GET /api/v1/analytics/ai`
Returns prompt and completion token counts, estimated inference cost in USD, p50/p95 latency metrics, and feature invocation breakdowns.

### 8. `POST /api/v1/analytics/ai-summary`
Dispatches structured KPI aggregates to the Python AI microservice (`/v1/analytics/executive-summary`) powered by Groq `openai/gpt-oss-120b` to generate a narrative executive performance brief.

### 9. `GET /api/v1/analytics/export/csv?module=:moduleName`
Streams RFC-4180 compliant CSV export for the selected tab.

### 10. `GET /api/v1/analytics/export/pdf`
Generates a branded, confidential executive PDF report using PDFKit.

---

## 5. AI Microservice Architecture (`ai/`)

The Python microservice implements three dedicated analytics capabilities:

1. **Executive Narrative Digest (`POST /v1/analytics/executive-summary`):**
   * Uses Groq model `openai/gpt-oss-120b` to synthesize high-level performance narratives, key positive milestones, operational risks, and tactical recommendations.
   * Adheres strictly to **Rule 1: Code computes all numbers; the LLM narrates only.**
2. **Natural Language Analytics Copilot (`POST /v1/analytics/natural-language-query`):**
   * Answers natural language business queries grounded in verified context metrics with supporting data citations.
3. **Metric Anomaly Explainer (`POST /v1/analytics/anomaly-explainer`):**
   * Analyzes statistical deviations ($z \ge 2.0$) and generates operational root-cause hypotheses and recommended actions.

---

## 6. Frontend Unified Analytics Hub

Located at `Frontend/src/pages/analytics/UnifiedAnalyticsPage.tsx`:
* **Global Filter Bar:** Controls Scope (Tenant, Company, User), Date Range Presets (7d, 30d, 90d, YTD), One-Click CSV Export, PDF Download, and AI Executive Brief Generation.
* **Sub-Tabs:**
  1. *Executive Overview* (Enterprise Health Score gauge, Run Rate vs. Spend, Headcount status donut).
  2. *CRM & Sales* (Pipeline nominal vs. weighted probability bar chart, Rep leaderboard).
  3. *Recruitment ATS* (Funnel conversion chart, Sourcing ROI table, EEO compliance card).
  4. *Expenses & Spend* (Category spend donut chart, Department budget burn bars).
  5. *Inventory & SCM* (ABC/XYZ 9-cell distribution, Supplier OTIF compliance scorecard).
  6. *HRMS & Workforce* (Department headcount bar chart, Attendance status roster).
  7. *AI Usage & Telemetry* (Token consumption by module, daily token timeline, top AI tasks table).
* **AI Summary Modal:** AnimatePresence dialog displaying the narrative executive brief with health status badges and bulleted action items.

---

## 7. Verification Results

* **Node.js Verification:** `node Backend/src/scripts/test_analytics.js` executed cleanly against real MongoDB data with active organization `PVF Pvt Ltd.`. All 9 test suites passed (Executive Overview, Recruitment ATS, CRM, Expenses, Inventory, HRMS, AI Usage, CSV Export, and PDFKit buffer generation).
* **Python AI Microservice Tests:** `pytest -v tests/integration/test_analytics_router.py` passed 4/4 integration tests (`test_analytics_unauthorized_without_key`, `test_executive_summary_endpoint`, `test_natural_language_query_endpoint`, `test_anomaly_explainer_endpoint`).
* **Frontend TypeScript Compilation:** `tsc -b` passed with 0 errors across all interfaces and components.
