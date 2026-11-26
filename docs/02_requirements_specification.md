# Chapter 2: Software Requirements Specification (SRS)

**Document Reference:** `DOC-02-SRS`  
**Classification:** Academic Final-Year Project Report Specification  
**Standard:** Adapted from IEEE Std 830-1998 (Recommended Practice for Software Requirements Specifications)  
**System Name:** Nebula HUB  

---

## 2.1 Introduction & Scope

This Software Requirements Specification (SRS) formally defines the functional and non-functional requirements for the Nebula HUB enterprise platform. The system encompasses six core operational modules, a platform administration tier, and an embedded artificial intelligence microservice. All requirements are verified against the active codebase.

---

## 2.2 Actor and Role Directory

Nebula HUB supports 15 standardized system roles configured within `Backend/src/config/roles.js`.

| Role Identifier | Role Display Name | Description and Operational Scope |
|---|---|---|
| `super_admin` | Super Administrator | Primary organization tenant owner. Complete, unbypassable access across all modules, settings, and billing. |
| `admin` | Administrator | System administrator delegated by the super admin. Manages organizational settings, users, and all functional modules. |
| `manager` | General Manager | Departmental leadership. High-level approval authority across CRM, ATS, Expenses, Inventory, and HRMS. |
| `hr` | HR Manager | Human resources administrator managing employee records, attendance, leave requests, payroll, and company policies. |
| `recruiter` | Talent Acquisition / Recruiter | Hiring specialist managing requisitions, candidate sourcing, applicant tracking, interviews, and offer letters. |
| `sales` | Sales Representative | Frontline sales officer managing leads, contacts, customer accounts, deals, pipeline progression, and quotes. |
| `finance` | Finance Officer | Financial auditor managing corporate budgets, expense reimbursement clearing, payment batches, and invoice reconciliation. |
| `inventory_manager` | Inventory Manager | Operations head managing warehouse configurations, stock valuation, supplier contracts, and purchase approvals. |
| `inventory_admin` | Inventory Administrator | Logistics manager managing catalog master data, batch numbers, bin assignments, and movement records. |
| `warehouse_manager` | Warehouse Manager | Site-level supervisor overseeing physical stock movements, receipt verification (GRN), and scrap authorization. |
| `storekeeper` | Storekeeper | Physical handler executing inward, outward, and inter-bin stock transfers on the warehouse floor. |
| `procurement_officer` | Procurement Officer | Purchasing specialist issuing purchase requisitions, RFQs, purchase orders, and supplier performance audits. |
| `auditor` | Compliance Auditor | Read-only compliance officer auditing financial records, hiring EEO compliance, and system audit logs. |
| `employee` | General Employee | Standard corporate employee utilizing self-service functions: attendance, leave filing, and expense logging. |
| `intern` | Intern / Temporary Staff | Restricted access user limited strictly to basic self-service clock-in, leave application, and assigned personal tasks. |

---

## 2.3 Dynamic Permissions Matrix (Role x Module x Action)

Nebula HUB implements a granular permissions engine (`Permission` model and `requireModuleAccess` middleware). Organizations can customize access per role. Table 2.1 details the default baseline authorization matrix across modules and actions (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).

*Table 2.1: Default Baseline Role-to-Module Permissions Matrix.*

| System Role | CRM | ATS / Recruitment | Expenses & Spend | Inventory & SCM | HRMS Core | Unified Analytics |
|---|---|---|---|---|---|---|
| `super_admin` | Full (All Actions) | Full (All Actions) | Full (All Actions) | Full (All Actions) | Full (All Actions) | Full (All Actions) |
| `admin` | Full (All Actions) | Full (All Actions) | Full (All Actions) | Full (All Actions) | Full (All Actions) | Full (All Actions) |
| `manager` | View, Create, Edit, Approve, Export | View, Create, Edit, Approve, Export | View, Create, Edit, Approve, Export | View, Create, Edit, Approve, Export | View, Create, Edit, Approve, Export | View, Export |
| `hr` | None | Full (All Actions) | View, Create, Edit (Own) | None | Full (All Actions) | View (HR / ATS) |
| `recruiter` | None | View, Create, Edit, Export | View, Create, Edit (Own) | None | View (Directory only) | View (ATS only) |
| `sales` | View, Create, Edit, Export | None | View, Create, Edit (Own) | View (Stock Check) | View (Directory only) | View (CRM only) |
| `finance` | View (Invoices/Quotes) | View (Offers/Salaries) | Full (Approve, Pay, Export) | View (Valuation/Invoices) | View (Payroll/Claims) | View (Finance) |
| `inventory_manager` | None | None | View, Create (Own) | Full (All Actions) | View (Directory only) | View (Inventory) |
| `inventory_admin` | None | None | View, Create (Own) | View, Create, Edit, Export | View (Directory only) | View (Inventory) |
| `warehouse_manager` | None | None | View, Create (Own) | View, Create, Edit, Approve | View (Directory only) | View (Stock) |
| `storekeeper` | None | None | View, Create (Own) | View, Create (Movements) | View (Directory only) | None |
| `procurement_officer`| View (Suppliers) | None | View, Create (Own) | View, Create, Edit (Procurement)| View (Directory only) | View (Purchasing)|
| `auditor` | View, Export | View, Export (EEO) | View, Export | View, Export | View, Export | View, Export |
| `employee` | None | None | View, Create (Own) | None | View, Create (Self-Service) | None |
| `intern` | None | None | View, Create (Own) | None | View, Create (Self-Service) | None |

---

## 2.4 Functional Requirements (FR)

### 2.4.1 Platform Core & Multi-Tenancy (FR-CORE)
- **FR-CORE-01: Multi-Tenant Organization Registration:** The system shall allow new enterprise tenants to register with an organization name, domain, industry, and default administrator credentials.
- **FR-CORE-02: Cryptographic Tenant Isolation:** Every database operation must programmatically filter by `organizationId`. Cross-tenant data retrieval must be strictly impossible.
- **FR-CORE-03: Two-Factor Authentication (TOTP):** The system shall support optional RFC 6238 TOTP two-factor authentication with QR code provisioning and recovery scratch tokens.
- **FR-CORE-04: User Invitation & Activation:** Administrators shall invite users via signed, time-limited cryptographic email tokens (`Invite` model).
- **FR-CORE-05: Dynamic Permissions Engine:** The platform shall enable tenant administrators to toggle module-level access and individual CRUD/Approve capabilities for any non-super-admin role.
- **FR-CORE-06: Master Administration Gateway:** The platform shall provide an out-of-band administrative interface (`/api/v1/master`) restricted by IP address whitelist (`masterIpGuard`) for global system monitoring and tenant suspension.

### 2.4.2 Customer Relationship Management (FR-CRM)
- **FR-CRM-01: Lead Lifecycle & Automatic Conversion:** The system shall manage inbound leads and support one-click conversion into related Contact, Company, and Deal entities.
- **FR-CRM-02: Interactive Sales Pipeline Kanban:** The system shall render deals across customizable pipeline stages with drag-and-drop capability, calculating total and weighted pipeline values dynamically.
- **FR-CRM-03: Stage Velocity & Stalled-Deal Detection:** Deals remaining in an active stage for 14 or more days shall automatically trigger visual stalled SLA alerts (`14d stalled`).
- **FR-CRM-04: Configure, Price, Quote (CPQ) Engine:** The system shall generate structured customer quotations with multi-tier line items, percentage discounts, payment milestones, and PDF export.
- **FR-CRM-05: Sales Target Tracking:** Administrators shall define revenue and deal targets per salesperson or team, tracking real-time attainment against won deals.
- **FR-CRM-06: Customer Support Ticketing:** The system shall manage post-sales customer support tickets with SLA priorities, assignment rules, and status tracking.

### 2.4.3 Applicant Tracking System / Recruitment (FR-REC)
- **FR-REC-01: Manpower Requisition Governance:** Hiring managers shall create job requisitions specifying headcount, budget salary bands, and job specifications requiring administrative approval prior to opening.
- **FR-REC-02: Multi-Stage Candidate Pipeline:** The system shall track applicants across standardized stages (`applied`, `screening`, `interview`, `offer`, `hired`, `rejected`) with stage dwell indicators.
- **FR-REC-03: Sealed Interview Scorecards:** Interviewers shall submit competency scores and hiring recommendations. Scorecards must remain sealed and immutable once submitted to prevent bias.
- **FR-REC-04: Digital Offer Letter & E-Signature:** The system shall generate formal PDF offer letters with cryptographic SHA-256 verification, allowing candidates to review and digitally sign via touch/mouse canvas.
- **FR-REC-05: Automated HRMS Employee Bridge:** Upon acceptance of a digital offer, the system shall provide automated transition of the candidate record into a live HRMS `Employee` profile.
- **FR-REC-06: EEO & Compliance Auditing:** The system shall capture voluntary Equal Employment Opportunity demographic data in an isolated, anonymized survey model (`EeoSurvey`) inaccessible during candidate evaluation.

### 2.4.4 Expenses & Spend Management (FR-EXP)
- **FR-EXP-01: Expense Claim Ingestion:** Employees shall file claims with date, expense category, receipt attachments, tax breakdowns, and multi-currency conversion.
- **FR-EXP-02: Automated Policy Engine:** The system shall validate submitted claims against configurable corporate policy rules (e.g., maximum daily meal limits, mandatory receipt thresholds).
- **FR-EXP-03: Multi-Tier Approval Workflows:** Claims exceeding threshold amounts shall automatically route through hierarchical approval chains (Manager $\rightarrow$ Finance Controller).
- **FR-EXP-04: Corporate Budget Allocation:** Administrators shall allocate monthly/quarterly spend budgets to departments and cost centers, flagging claims that cause budget overruns.
- **FR-EXP-05: Cash Advance & Travel Request Tracking:** Employees shall request advance disbursements and travel authorizations, with automatic reconciliation against subsequent expense claims.
- **FR-EXP-06: Payment Batch Clearing:** Finance officers shall group approved claims into structured payment batches for bulk disbursement and CSV export for external banking clearing.

### 2.4.5 Inventory, Supply Chain & Procurement (FR-INV)
- **FR-INV-01: Multi-Warehouse & Bin Architecture:** The system shall track items across multiple physical warehouses, storage zones, and bin locations.
- **FR-INV-02: Double-Entry Stock Ledger:** All inventory changes (inward, outward, scrap, internal transfer) must write immutable transaction entries to the `StockLedger` guaranteeing zero discrepancy between physical count and financial valuation.
- **FR-INV-03: Batch & Serial Number Traceability:** The system shall record manufacturing batches, expiry dates, and individual unit serial numbers for strict quality compliance and recalls.
- **FR-INV-04: Procurement Order Cycle:** The system shall execute the procurement lifecycle: Purchase Requisition (PR) $\rightarrow$ Purchase Order (PO) $\rightarrow$ Goods Receipt Note (GRN) $\rightarrow$ Supplier Invoice matching.
- **FR-INV-05: Inventory Valuation Models:** The platform shall calculate asset valuation dynamically using Weighted Average Cost (WAC) and First-In, First-Out (FIFO) methods.
- **FR-INV-06: Supplier Performance Scoring:** The system shall maintain supplier master records and evaluate delivery speed, quality compliance, and price stability.

### 2.4.6 Human Resource Management (FR-HRM)
- **FR-HRM-01: Employee Master Directory:** The system shall maintain complete personnel records, emergency contacts, statutory identity documents, job history, and department mappings.
- **FR-HRM-02: Attendance Logging & Regularization:** Employees shall record clock-in/out timestamps with IP verification, with a formal regularization request workflow for missed punches.
- **FR-HRM-03: Leave Ledger & Accrual Engine:** The system shall calculate monthly leave entitlements, deduct approved leaves, support compensatory off grants, and handle year-end encashment.
- **FR-HRM-04: Shift Rostering:** Administrators shall define recurring work shifts with flexible grace periods and assign employees to fixed or rotational schedules.
- **FR-HRM-05: Performance Objectives (OKRs) & Reviews:** The system shall track employee goals and support annual/quarterly 360-degree appraisal cycles with manager ratings.
- **FR-HRM-06: Basic Payroll Run Processing:** The system shall compute monthly salary structures, deductions, and gross-to-net earnings, generating itemized digital payslips.

### 2.4.7 Artificial Intelligence & Machine Learning (FR-AI)
- **FR-AI-01: Groq Cloud LLM Acceleration:** All text-based intelligence tasks shall communicate with Groq Cloud inference infrastructure running `openai/gpt-oss-120b` or `llama-3.3-70b-versatile` with sub-second token generation.
- **FR-AI-02: Zero-Fabrication Architecture:** The system must strictly reject artificial mock/heuristic data fallbacks. If an external AI provider fails or rate-limits, the API shall return an explicit error code with a descriptive toast notification.
- **FR-AI-03: Intelligent Resume Parsing:** The AI service shall extract candidate name, email, phone, skills, experience history, and education from PDF/DOCX files into structured JSON.
- **FR-AI-04: Explainable Lead Scoring:** The CRM AI shall analyze lead profiles and return a score (0â€“100), letter grade (Aâ€“D), positive drivers, and risk factors with transparent reasoning.
- **FR-AI-05: Next-Best-Action Recommendation:** The system shall recommend the optimal next interaction for open leads and deals with predicted priority, due date, and conversion impact.
- **FR-AI-06: Computer Vision Receipt OCR:** Uploaded receipt images shall be parsed by local ONNX/Tesseract pipelines to extract merchant names, transaction dates, tax totals, and itemized amounts.
- **FR-AI-07: Statistical Demand Forecasting:** The inventory engine shall apply moving averages and Holt-Winters time-series algorithms to historical stock movements to predict future stockouts.

### 2.4.8 Unified Analytics & BI (FR-ANA)
- **FR-ANA-01: Cross-Module KPI Dashboard:** The system shall aggregate real-time metrics spanning sales pipeline value, hiring velocity, departmental expense burn, and stock turnover.
- **FR-ANA-02: AI Operational Telemetry:** The platform shall log every AI invocation, tracking tokens consumed (input/output), latency (P50/P95), model identifier, and financial cost in USD/INR.
- **FR-ANA-03: Executive Report Generation:** The system shall compile instant executive summaries and provide CSV and PDF exports of business reports.

---

## 2.5 Non-Functional Requirements (NFR)

### 2.5.1 Security Requirements (NFR-SEC)
1. **NFR-SEC-01 (Transport Security):** All client-to-server and inter-service communications must be encrypted using TLS 1.3 in transit.
2. **NFR-SEC-02 (Credential Hashing):** All user passwords must be hashed using `bcryptjs` with an adaptive work factor of $\ge 10$ rounds. Plaintext passwords must never be logged or persisted.
3. **NFR-SEC-03 (Token Security):** Access tokens must be signed using SHA-256 HMAC (JWT) with an expiration window of 15 minutes. Refresh tokens must be stored in secure HTTP-only cookies or encrypted headers with a maximum 7-day lifespan.
4. **NFR-SEC-04 (Internal Service IPC Auth):** Communication between the Node.js backend and Python AI microservice must be authenticated using the shared secret `X-Internal-Key`.
5. **NFR-SEC-05 (Prompt Injection Defense):** All natural language inputs entering the AI service must pass through regex sanitizers (`ai/app/core/sanitizer.py`) to neutralize instruction override attacks.

### 2.5.2 Performance Requirements (NFR-PERF)
1. **NFR-PERF-01 (API Response Latency):** Standard database CRUD endpoints must respond with P95 latency under 200 milliseconds under normal operating load (100 concurrent requests).
2. **NFR-PERF-02 (AI Inference Latency):** LLM generation tasks via Groq Cloud must deliver first-token latency under 600 milliseconds and total response time under 2.5 seconds.
3. **NFR-PERF-03 (Client Bundle Optimization):** The production React frontend bundle must be code-split into asynchronous chunks with total initial load transfer size under 1.2 MB gzipped.

### 2.5.3 Reliability & Availability (NFR-REL)
1. **NFR-REL-01 (System Availability):** The platform architecture shall target 99.9% uptime during business operating hours, excluding scheduled maintenance windows.
2. **NFR-REL-02 (Atomic Transactions):** Cross-document state mutations (e.g., converting a lead into a deal, or stock ledger double-entry transfers) must execute within MongoDB multi-document transactions where replica sets are active.

### 2.5.4 Multi-Tenancy & Scalability (NFR-SCA)
1. **NFR-SCA-01 (Horizontal Stateless Scaling):** The Node.js application server and Python AI microservice must remain strictly stateless, delegating all persistent session state to signed tokens and database collections.
2. **NFR-SCA-02 (Tenant Data Quarantine):** Every business query must pass through the `scopedFilter` wrapper, guaranteeing that no database operation can return or mutate records belonging to a different `organizationId`.

### 2.5.5 Usability & Ergonomics (NFR-USA)
1. **NFR-USA-01 (Responsive UI Design System):** The frontend interface must render adaptively across viewport resolutions ranging from mobile screens (375px) to ultra-wide desktop monitors (1920px+).
2. **NFR-USA-02 (Ergonomic Horizontal Scrolling):** All Kanban boards and multi-column data matrices must include dedicated left/right jump controls and tactile, high-contrast scrollbars (`.kanban-scroller`) for non-touch mouse environments.
