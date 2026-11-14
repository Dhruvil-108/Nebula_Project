# Nebula HUB — Analytics Module Architecture Study (Phase A)

**Document Version:** 1.0  
**Date:** November 14, 2026  
**Status:** Complete  
**Scope:** Architecture discovery and codebase inspection across Backend, Frontend, AI microservice, and database models.

---

## A1. Stack and Structure

### Frameworks, Folder Layout, Package Managers
* **Backend:** Node.js (v20+), Express `^4.19.2`, Mongoose `^8.4.1`, CommonJS module layout.
  * Root: `Backend/`
  * Entry point: `Backend/src/server.js`, Express app configured in `Backend/src/app.js`.
  * Dependencies: `express`, `mongoose`, `jsonwebtoken` (`^9.0.2`), `bcryptjs`, `cors`, `dotenv`, `pdfkit` (`^0.20.2`), `zod` (`^4.6.7`), `express-rate-limit`, `helmet`, `morgan`, `nodemailer`, `qrcode`, `swagger-ui-express`.
  * Package manager: npm / pnpm.
* **Frontend:** React `^19.0.0`, TypeScript `~5.7.2`, Vite `^6.2.0`, Tailwind CSS `^3.4.17`.
  * Root: `Frontend/`
  * Reusable visualization / charting: `recharts` (`^3.10.1`), `lucide-react` (`^1.16.0`), `framer-motion` (`^12.4.7`), `@tanstack/react-query` (`^5.102.8`).
* **AI Microservice:** Python 3.11+, FastAPI `^0.115.0`, Uvicorn, Pydantic v2, Groq SDK `groq` (model: `openai/gpt-oss-120b`), NumPy, Statsmodels, Scikit-learn, RapidOCR (`rapidocr-onnxruntime`), PyMuPDF (`pymupdf`).
  * Root: `ai/`
  * Entry point: `ai/main.py` listening on `http://127.0.0.1:8001`.
* **Database & ORM/ODM:** MongoDB with Mongoose ODM in Node.js. Python connects to no database directly; Node acts as the secure, authenticated data layer.
* **Caching, Queues, Cron:**
  * In-memory LRU / TTL caching in Python AI service (`ai/core/cache.py`).
  * Node.js scheduled tasks and background job processing (`Backend/src/services/queueService.js`, `Backend/src/services/crmWorkflowService.js`).
* **Environment & Config:**
  * Node: `Backend/.env` loaded via `dotenv`.
  * Python: `ai/.env` parsed via `pydantic-settings` (`ai/core/config.py`).
  * Frontend: `Frontend/.env` with `VITE_API_URL` targeting `http://localhost:5000/api/v1`.

---

## A2. Multi-Tenancy Model

Nebula HUB enforces a strict, hierarchical multi-tenancy model:

```mermaid
graph TD
    PlatformAdmin["Platform / Super Master (MasterUser)"] --> Tenant["Tenant / Organization (Organization)"]
    Tenant --> Company["Client Accounts / Operating Companies (Company)"]
    Tenant --> Branches["Branches / Operating Units (BranchLocation)"]
    Tenant --> Departments["Departments (Department)"]
    Company & Branches & Departments --> Employees["Employees / Users (User / Employee)"]
```

### 1. Tenant Boundary (`organizationId`)
* **Model:** `Backend/src/models/Organization.js`
* Every operational collection stores `organizationId: { type: ObjectId, ref: 'Organization', required: true, index: true }`.
* **Enforcement:** `Backend/src/middleware/tenant.js` exports `scopedFilter(req, extraFilter)`.
  * Throws an explicit error if `req.organizationId` is missing.
  * Injects `{ organizationId: req.organizationId }` into every Mongoose filter.
  * Verified in `crmAnalyticsController.js`, `recruitmentAnalyticsController.js`, `inventoryAnalyticsController.js`, `expenseSummaryController.js`, and `dashboardController.js`.
* **Suspension:** `Backend/src/middleware/auth.js` checks `Organization.isSuspended` upon every request and immediately returns HTTP 403 `ORG_SUSPENDED`.

### 2. Company / Operating Entity Scope (`companyId`)
* **Model:** `Backend/src/models/Company.js`
* In CRM, deals, quotes, contracts, invoices, and tickets belong to a `companyId` (client or account).
* In multi-branch operations, internal locations map to `BranchLocation` (`branchId`) and `Department` (`departmentId`).

### 3. User Scope (`userId` / `employeeId`)
* **Models:** `Backend/src/models/User.js` and `Backend/src/models/Employee.js`.
* Linked via `Employee.userId -> User._id`.
* Module documents store ownership fields such as `createdBy`, `assignedTo`, `employeeId`, `ownerId`.

### Multi-Tenancy Gaps Identified
1. **Aggregations across collections:** Some raw Mongoose aggregation pipelines manually assemble `$match` stages instead of using `scopedFilter`. Analytics aggregations must strictly include `{ $match: { organizationId: new mongoose.Types.ObjectId(req.organizationId) } }` as the first pipeline stage.
2. **Nullable Company IDs:** Not all entities (e.g., internal expense claims, warehouse stock movements) link to a client `Company`; for company-wise analytics, the company filter must target relevant CRM accounts or branch/department units depending on the module.

---

## A3. Auth and RBAC

### 1. Authentication Layer
* **JWT Token:** `Backend/src/utils/jwt.js` generates access tokens with claims `sub: user._id`, `orgId: user.organizationId`, `role: user.role`.
* **Middleware:** `Backend/src/middleware/auth.js` (`requireAuth`):
  * Verifies JWT signature and expiration.
  * Queries `User.findById(decoded.sub).lean()`.
  * Verifies `user.status === 'active'`.
  * Verifies `decoded.orgId === user.organizationId.toString()`.
  * Verifies `Organization.isSuspended === false`.
  * Sets `req.user` and `req.organizationId`.

### 2. Role-Based Access Control
* **Roles Enum:** `Backend/src/config/roles.js`:
  * `super_admin`: Tenant creator; full bypass on all module and role guards.
  * `admin`: Tenant administrator.
  * `manager`: Department or team lead.
  * `hr`, `recruiter`: Recruitment & workforce managers.
  * `sales`: CRM sales representatives.
  * `finance`: Accounts, expenses, and payroll.
  * `inventory_manager`, `inventory_admin`, `warehouse_manager`, `storekeeper`, `procurement_officer`: Inventory roles.
  * `auditor`: Read-only compliance auditor across expenses, inventory, and analytics.
  * `employee`, `intern`: Standard staff members.
* **Module Permissions Matrix:** `Backend/src/middleware/moduleAccess.js` checks the dynamic `Permission` model (`Backend/src/models/Permission.js`) with built-in fallbacks.
  * Notice: `analytics` is already registered as a core module in `moduleAccess.js` (line 59), granting `'view'` and `'export'` access to `admin`, `manager`, `sales`, `finance`, `inventory_manager`, and `auditor`.

---

## A4. Per-Module Inventory (All 5 Modules + Existing Analytics)

### Module 1: Recruitment (ATS)
* **Entities:** `JobOpening`, `Requisition`, `Candidate`, `Application`, `Interview`, `JobOffer`, `Scorecard`, `ScorecardTemplate`, `TalentPool`, `Referral`, `EeoSurvey`.
* **Key Fields & Statuses:**
  * Candidates: `stage` (`applied`, `screened`, `interviewing`, `offered`, `hired`, `rejected`), `rating`, `source` (`referral`, `portal`, `linkedin`, `agency`).
  * Offers: `status` (`draft`, `approved`, `sent`, `accepted`, `rejected`), `salaryOffered`, `acceptedAt`, `joiningDate`.
* **Existing Analytics:**
  * Backend: `Backend/src/controllers/recruitmentAnalyticsController.js` and `Backend/src/services/recruitmentAnalyticsService.js` (endpoints: `/overview`, `/funnel`, `/sources`, `/velocity`, `/offers`, `/dropoff`, `/cost-per-hire`).
  * Frontend: `Frontend/src/pages/recruitment/RecruitmentAnalyticsPage.tsx` and `EeoCompliancePage.tsx`.
* **Reusable Logic:** Conversion rates, average time-to-hire, funnel stages, sourcing ROI.

### Module 2: CRM
* **Entities:** `Lead`, `Deal`, `Contact`, `Company`, `Quote`, `SalesOrder`, `Invoice`, `Contract`, `Ticket`, `Campaign`, `Pipeline`, `SalesTarget`.
* **Key Fields & Statuses:**
  * Deals: `stage`, `amount`, `probability`, `expectedCloseDate`, `closedAt`, `winLossReason`, `assignedTo`.
  * Leads: `status` (`new`, `contacted`, `qualified`, `unqualified`), `source`, `score`, `ownerId`.
  * Tickets: `priority`, `status` (`open`, `in_progress`, `resolved`, `closed`), `slaBreached`.
* **Existing Analytics:**
  * Backend: `Backend/src/controllers/crmAnalyticsController.js` and `Backend/src/services/crmAnalyticsService.js` (endpoints: `/overview`, `/forecast`, `/quota`, `/funnel`, `/win-loss`, `/velocity`, `/leaderboard`).
  * Frontend: `Frontend/src/pages/crm/CrmAnalyticsPage.tsx`.
* **Reusable Logic:** Pipeline velocity, win/loss breakdowns, weighted revenue forecasts, rep attainment.

### Module 3: Expenses
* **Entities:** `ExpenseClaim`, `ExpenseCategory`, `ExpensePolicy`, `DepartmentBudget`, `CashAdvance`, `TravelRequest`, `PaymentBatch`.
* **Key Fields & Statuses:**
  * Claims: `status` (`draft`, `submitted`, `manager_approved`, `approved`, `reimbursed`, `rejected`, `cancelled`), `totalAmount`, `currency`, `departmentId`, `submittedAt`, `reimbursedAt`.
  * Budgets: `fiscalYear`, `quarter`, `allocatedAmount`, `utilizedAmount`.
* **Existing Analytics:**
  * Backend: `Backend/src/controllers/expenseSummaryController.js` and `expenseBudgetController.js`.
  * Frontend: `Frontend/src/pages/expenses/ExpenseBudgetsPage.tsx` and `ExpensesOverviewPage.tsx`.
* **Reusable Logic:** Spend by category/department, budget burn rates, approval cycle durations, reimbursement lag.

### Module 4: Inventory & Supply Chain
* **Entities:** `Item`, `ItemCategory`, `Warehouse`, `WarehouseBin`, `StockMovement`, `StockLedger`, `StockBatch`, `StockSerial`, `Supplier`, `PurchaseOrder`, `PurchaseRequisition`, `GoodsReceiptNote`, `InventoryAnomaly`.
* **Key Fields & Statuses:**
  * Stock: `unitCost`, `quantityOnHand`, `reorderPoint`, `abcClass` (A, B, C), `xyzClass` (X, Y, Z).
  * Orders: `status` (`draft`, `approved`, `issued`, `received`, `completed`, `cancelled`), `orderTotal`, `promisedDate`, `actualDeliveryDate`.
* **Existing Analytics:**
  * Backend: `Backend/src/controllers/inventoryAnalyticsController.js` and `Backend/src/services/inventoryAnalyticsService.js` (endpoints: `/overview`, `/valuation`, `/abc-xyz`, `/aging`, `/turnover-dsi`, `/fulfillment-otif`).
  * Frontend: `Frontend/src/pages/inventory/InventoryAnalyticsPage.tsx`.
* **Reusable Logic:** Inventory valuation, Days Sales of Inventory (DSI), ABC/XYZ classification, On-Time In-Full (OTIF) vendor compliance.

### Module 5: HRMS (The 5th Module)
* **Entities:** `Employee`, `AttendanceRecord`, `AttendanceRegularization`, `LeaveRequest`, `LeaveBalance`, `LeaveLedger`, `Holiday`, `Shift`, `Department`, `Designation`, `BranchLocation`, `PayrollRun`, `Payslip`, `PerformanceReview`, `Goal`.
* **Key Fields & Statuses:**
  * Attendance: `date`, `status` (`present`, `absent`, `half_day`, `leave`, `holiday`, `wfh`), `workedMinutes`, `isLate`, `isOvertime`.
  * Leave: `status` (`pending`, `approved`, `rejected`), `daysCount`, `leaveTypeId`.
  * Payroll: `netPay`, `totalGrossPay`, `totalDeductions`, `status` (`draft`, `approved`, `paid`).
  * Performance: `rating`, `reviewCycleId`, `status`.
* **Existing Analytics:**
  * Backend: `Backend/src/controllers/dashboardController.js` and `Backend/src/controllers/hrController.js`.
  * Frontend: `Frontend/src/pages/modules/HrmsPage.tsx`, `EmployeesPage.tsx`, `AttendancePage.tsx`.
* **Reusable Logic:** Headcount growth, turnover/retention rate, attendance compliance %, leave utilization, payroll burn.

---

## A5. AI Layer and AI Usage Tracking

### 1. Python Microservice Integration
* **Location:** `ai/` folder, running FastAPI on port 8001.
* **Model:** Groq API with `openai/gpt-oss-120b`.
* **Node.js Client:** `Backend/src/services/aiPythonClient.js`.
  * Dispatches POST requests with `X-Internal-Key`.
  * Sends `{ tenant: { organizationId, userId, roles, today }, payload: { ... } }`.
  * Receives `{ data: { ... }, meta: { task, provider, model, tokensIn, tokensOut, latencyMs, isFallback } }`.

### 2. Current AI Telemetry & Storage
* **Collection:** `Backend/src/models/AiRun.js`.
* **Current Fields in Model:** `organizationId`, `userId`, `task`, `promptVersion`, `model`, `inputHash`, `claimId`, `tokensUsed: { inputTokens, outputTokens, totalTokens }`, `latencyMs`, `resultSummary`, `userInteraction`, `timestamps`.
* **Interception Point:** `Backend/src/services/aiPythonClient.js` lines 76–101.
* **Identified Field Mismatch:** `aiPythonClient.js` currently inserts `tokens: { promptTokens, ... }` and `status: ...`, while `AiRun.js` schema defines `tokensUsed` and has strict Mongoose schema validation enabled. We must reconcile this schema cleanly to support comprehensive token and cost analytics.

---

## A6. Frontend Design System

* **Shell and Layout:** `Frontend/src/components/shell/AppShell.tsx`, `Sidebar.tsx`, `Topbar.tsx`.
* **Design Language:** Modern dark-mode enterprise UI:
  * Backgrounds: Deep slate/neutral (`#090d16`, `#0f172a`, `#1e293b`).
  * Primary Accent: Brand Orange/Coral (`#ff7a59`, `#ea580c`, `#f97316`).
  * Secondary Accents: Emerald (`#10b981`), Indigo (`#6366f1`), Amber (`#f59e0b`).
  * Borders: `border-slate-800`, `border-white/5`.
* **Chart Library:** `recharts` (`ResponsiveContainer`, `AreaChart`, `BarChart`, `PieChart`, `LineChart`, `Tooltip`, `XAxis`, `YAxis`, `CartesianGrid`, `Cell`).
* **Icons:** `lucide-react` icons throughout.
* **Current Route:** `/dashboard/analytics` is wired in `App.tsx` and renders `Frontend/src/pages/modules/AnalyticsPage.tsx` (the placeholder).

---

## A7. Cross-Cutting Patterns

* **Timezone:** Default timezone is `'Asia/Kolkata'` (or retrieved dynamically from `Organization.timezone`). All day-boundary aggregations must use timezone-aware date math via standard UTC offsets.
* **Pagination & Query Params:** Standard query params: `page`, `limit`, `startDate`, `endDate`, `scope` (`tenant` | `company` | `user`), `companyId`, `userId`, `branchId`.
* **Error Format:** Standard `{ success: false, error: string, code?: string }`.
* **Exporting:** Server-side CSV streaming using `Backend/src/services/exportService.js` and PDF report generation via `Backend/src/services/pdfService.js` (`pdfkit`).

---

## A8. Risks and Gaps

1. **Schema Mismatch in `AiRun.js`:** `AiRun.js` schema lacks `costUsd`, `status` enum, and has mismatched token field names (`tokensUsed` vs `tokens`). To display accurate AI usage analytics, `AiRun` should be extended additively.
2. **Missing Compound Indexes for Analytics:**
   * `AiRun`: Needs `{ organizationId: 1, createdAt: -1 }` and `{ organizationId: 1, userId: 1, createdAt: -1 }`.
   * `ExpenseClaim`: Needs `{ organizationId: 1, status: 1, createdAt: -1 }`.
   * `Deal`: Needs `{ organizationId: 1, stage: 1, closedAt: -1 }`.
3. **Data Anonymization / EEO Compliance:** Recruitment diversity data (`EeoSurvey`) and candidate salary expectations must NEVER be exposed at an individual level in analytics. Aggregations must enforce a minimum cohort size ($k \ge 5$) to prevent deanonymization.
4. **Tenant Isolation Verification:** All analytical queries must be rigorously validated to ensure they never leak data across tenants when filtering by company or user.
