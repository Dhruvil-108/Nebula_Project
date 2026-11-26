# Nebula HUB — Complete Project Documentation

**Enterprise Operations & Business Resource Planning (ERP) Platform**

---

## 1. Executive Overview

**Nebula HUB** is an enterprise-grade, multi-tenant Business Operations and Enterprise Resource Planning (ERP) platform. It provides subscribing organizations with an all-in-one unified workspace integrating **Customer Relationship Management (CRM)**, **Human Resource Management (HRMS)**, **Applicant Tracking & Recruitment (ATS)**, **Expenses & Spend Governance**, **Inventory, Warehousing & Supply Chain (SCM)**, **Cross-Module Unified Analytics (BI)**, and a dedicated **Master Platform Management Portal**.

Nebula HUB is built on a modern decoupled architecture: a **Node.js/Express REST API Gateway** for business transactions, a **Python FastAPI AI Microservice** powered by Groq Cloud Language Processing Units (LPUs) for zero-hallucination cognitive tasks and OCR, and a high-performance **React 19 + TypeScript SPA** client with tailorable role-wise dashboards.

| Specification | Details |
|---|---|
| **Project Name** | Nebula HUB — Multi-Tenant Enterprise Operations Platform |
| **System Classification** | Multi-Tenant Modular ERP & Operations Cloud |
| **Backend API Gateway** | Node.js 18+ / Express.js / MongoDB 6+ (Mongoose 8) — `Backend/` |
| **AI Intelligence Service**| Python 3.11 / FastAPI / Groq Cloud LPU (`openai/gpt-oss-120b`, `llama-3.3-70b-versatile`) — `ai/` |
| **Frontend Application** | React 19 / TypeScript / Vite 6 / Tailwind CSS 3 / TanStack Query 5 — `Frontend/` |
| **Multi-Tenancy** | Shared-database, shared-schema with programmatic row-level isolation (`scopedFilter`) |
| **Authentication** | Dual-token JWT (in-memory access token + rotated bcrypt refresh token) + RFC 6238 TOTP 2FA |
| **Interactive API Docs**| Swagger UI OpenAPI 3.0 at `/api/v1/docs` (JSON spec at `/api/v1/docs.json`) |

---

## 2. Multi-Tier Technology Stack

### 2.1 Backend API Gateway (`Backend/`)
- **Runtime & Web Framework:** Node.js (v18+) with Express.js (v4) modular architecture.
- **Data Persistence:** MongoDB (v6+) via Mongoose (v8) with schema validations, compound indexing, and transactional ACID sessions.
- **Authentication & Cryptography:** `jsonwebtoken` (dual-token), `bcryptjs` (12 salt rounds), `otplib` (TOTP MFA), `crypto` (secure tokens).
- **Security & Perimeter:** `helmet` (HTTP headers suite), origin-restricted `cors`, `express-rate-limit` (endpoint throttling).
- **Document Generation & Email:** `pdfkit` (server-side vector PDF rendering for payslips, offers, quotes), `nodemailer` (SMTP notifications).
- **Documentation:** `swagger-jsdoc` and `swagger-ui-express`.

### 2.2 AI & Cognitive Microservice (`ai/`)
- **Engine Framework:** Python 3.11 with FastAPI and Uvicorn ASGI server (Port 8001).
- **Hardware Acceleration:** Groq Cloud LPU SDK (`groq==0.18.0`) running `openai/gpt-oss-120b` and `llama-3.3-70b-versatile`.
- **Validation & Self-Healing:** Pydantic v2 data transfer schemas + `json_repair` for resilient JSON parsing with automatic schema degradation on LLM overload.
- **Computer Vision & OCR:** RapidOCR (ONNX runtime) and PyMuPDF (`fitz`) for local offline document and receipt parsing.
- **Statistical Analytics:** Statsmodels (Holt-Winters exponential smoothing), NumPy, and SciPy for demand forecasting and spend anomaly detection.
- **Prompt Safety:** AST-based prompt injection sanitizer (`sanitizer.py`).

### 2.3 Presentation Layer (`Frontend/`)
- **Core Library:** React 19 with strict TypeScript and Vite 6 bundler.
- **State Management & Caching:** TanStack React Query 5 (5-minute stale-time caching, automatic query invalidation, retry queues).
- **HTTP Client:** Axios with request token injection and silent 401 response interceptor.
- **Routing & Guards:** React Router 7 with route guards (`ProtectedRoute`, `PublicRoute`, `AdminRoute`, `AccountCreatorRoute`, `ModuleRoute`).
- **Styling & UI Components:** Tailwind CSS 3, Framer Motion animations, Lucide React icons, React Toastify notifications.
- **Drag & Drop:** `@dnd-kit/core` and `@dnd-kit/sortable` powering Kanban pipeline boards in CRM and Recruitment.

---

## 3. Core Architectural Modules

### 3.1 Platform Core, Multi-Tenancy & Security
- **Multi-Tenant Onboarding:** 5-step signup wizard provisioning Tenant Organization, Root Super Admin, and initial invites in an ACID MongoDB transaction.
- **Row-Level Data Quarantine (`scopedFilter`):** Every database mutation automatically scopes queries by `organizationId`.
- **Stateless In-Memory Access Token:** 15-minute access token retained strictly in browser memory (XSS-immune) + 7-day refresh token in `localStorage`.
- **Cryptographic Token Rotation:** Database stores only salted bcrypt hashes of refresh tokens; reuse attempts revoke the entire user session family.

### 3.2 Dynamic Hierarchical RBAC & Permissions Engine
- **Role Coverage:** 15 discrete system roles (`super_admin`, `admin`, `manager`, `hr`, `recruiter`, `sales`, `finance`, `inventory_manager`, `inventory_admin`, `warehouse_manager`, `storekeeper`, `procurement_officer`, `auditor`, `employee`, `intern`).
- **62 Total Configurable Modules:**
  - **7 Core Parent Modules:** `crm`, `hrms`, `recruitment`, `expenses`, `inventory`, `analytics`, `settings`.
  - **55 Child Sub-Modules:** Complete granular sub-module coverage across all operational domains.
- **Strict Parent-Child Dependency Condition:**
  > **Access Rule:** To access any Child Sub-Module, the role **MUST** have access to the Parent Module of that Child Sub-Module.
  - Disabling a Parent Module automatically revokes and disables all its child sub-modules for that role.
  - Enabling any Child Sub-Module automatically activates its parent module.
- **Interactive Accordion Tree UI:** Tree view featuring master parent switches, sub-module switches with `Allowed` / `Denied` status pills, sub-module action breakdown (`view`, `create`, `edit`, `delete`, `approve`), role tab filters, and real-time diff staging.

### 3.3 Role-Wise Dashboards
Personalized operational landing views tailored specifically for each user role:
- **Super Admin & Admin:** Full operational overview, tenant metrics, billing health, module launchers.
- **Manager:** Departmental approval queues, team attendance rosters, active requisitions, department spend vs. budget.
- **HR:** Workforce headcount, leave approvals, attendance punch monitoring, onboarding tasks, employee document expiry.
- **Recruiter:** ATS pipeline stages, upcoming candidate interviews, open job requisitions, pending offers.
- **Sales:** Active leads, deal pipeline velocity, quota achievement, customer contact follow-ups.
- **Finance:** Pending expense claims, reimbursement batches, payroll run approval, budget burn rate.
- **Inventory Manager:** Low-stock warnings, purchase order statuses, warehouse bin capacity, stock transfers.
- **Employee & Intern:** Personal attendance punch-in/out, leave balance counters, my expense claims, company holiday calendar.

### 3.4 Customer Relationship Management (CRM)
11 fully integrated sub-modules:
- **Leads:** Inbound lead qualification, source attribution, automated scoring, and 1-click lead-to-deal conversion.
- **Pipeline:** Visual drag-and-drop Kanban opportunity stages with deal probability weighting.
- **Contacts & Companies:** Comprehensive corporate account directory with Account 360° timeline.
- **Deals:** Deal negotiation tracking, milestone tracking, and salesperson assignments.
- **Quotes & Invoices:** Pricing quotation generation, line items, order confirmations, and invoices.
- **Workflows & Sequences:** Automated triggers, webhook stage transitions, and multi-step email cadences.
- **Support Tickets:** Customer ticket queue, SLA resolution tracking, priority escalation.
- **CRM Analytics & Forecasting:** Conversion velocity, win/loss ratios, pipeline revenue forecasting.
- **CRM Settings:** Custom fields, pipeline stages, lead routing rules.

### 3.5 Human Resource Management System (HRMS Enterprise Edition)
14 fully integrated sub-modules:
- **Dual-Key Personnel Dossier:** Unified `user` and `employee` records across statutory, bank, and career tabs.
- **Interactive Org Chart:** Collapsible hierarchical tree visualizer based on manager reporting lines.
- **Attendance & Rostering:** Live punch clock, multi-shift configurations, regularization approval workflow, comp-off credits.
- **Leave & Accruals Engine:** Multi-tier leave requests, sandwich policy detection, transactional `LeaveLedger`, accrual jobs.
- **Enterprise Payroll:** Grade-based salary structures (`L1`–`L7`), monthly batch payroll runs, loss-of-pay deductions, native PDF payslip generation.
- **Performance & OKRs:** Goal tracking with weighted key results, 360° reviews, 9-box calibration matrix, talent planning.
- **Lifecycle & Desk:** Onboarding asset checklists, promotions, department transfers (`JobHistory`), and exit clearances.
- **Departments & Holidays:** Organizational departments, cost centers, and auto-seeded holiday calendars.
- **Document Vault:** Employee credential uploads, contract storage, typed verification badges.
- **HR AI Copilot:** Natural language workforce query assistant, attrition risk radar.

### 3.6 Recruitment & Applicant Tracking System (ATS)
11 fully integrated sub-modules:
- **Job Requisitions:** Departmental headcount requests, compensation bands, budget approval workflows.
- **Job Postings & Careers Portal:** Public SEO-ready careers portal (`/careers/:tenantSlug`) with individual job listings (`/careers/:tenantSlug/jobs/:jobId`).
- **ATS Kanban Pipeline:** Visual applicant stage progression (Applied → Screening → Interview → Offer → Hired → Rejected).
- **Candidates & Talent Pools:** Parsed candidate resumes, talent pool tagging, past candidate archiving.
- **Employee Referrals:** Internal referral submissions, bonus eligibility tracking.
- **Interviews & Scorecards:** Structured interview scheduling, calendar sync, rubric-based scorecards.
- **Offer Letters & Digital E-Sign:** Formal offer generation with compensation breakdown and a candidate-facing e-signing portal (`/offers/sign/:token`).
- **Recruitment Analytics & Compliance:** Time-to-hire, channel ROI, EEO compliance survey isolation.
- **AI Social Multi-Channel Generator:** Automated job advertisement copy generation for LinkedIn, Naukri, Indeed, WhatsApp, and Twitter via Groq LLM.

### 3.7 Expenses & Corporate Spend Governance
4 fully integrated sub-modules:
- **My Claims:** Receipt image/PDF upload, OCR receipt parsing (merchant, date, currency, line items, tax), claim submission.
- **Approvals Queue:** Multi-level managerial and finance approvals, rejection feedback with dispute tracking.
- **Department Budgets:** Monthly/quarterly budget caps, real-time burn rate gauges, overspend prevention.
- **Categories & Policy:** Tax rates, expense category policies, receipt requirement thresholds.

### 3.8 Inventory, Warehousing & Supply Chain Management (SCM)
8 fully integrated sub-modules:
- **Items Catalog:** SKU tracking, multi-unit conversions, barcode/serial identifiers, reorder points.
- **Warehouses & Bins:** Multi-warehouse mapping, zone/aisle/bin storage location hierarchies.
- **Stock Movements & Ledger:** Immutable double-entry stock transactions (inward, outward, transfers, adjustments).
- **Procurement & Purchase Orders:** Purchase requisitions, RFQs, vendor PO generation, Goods Receipt Notes (GRN).
- **Assets & Equipment:** Corporate hardware tracking, serial numbers, maintenance schedules, employee assignments.
- **AI Stockout Radar & Demand Forecasting:** Exponential smoothing predictive inventory forecasts, reorder alerts.
- **Inventory Analytics:** Inventory valuation (FIFO/Weighted Average), dead stock audits, stock turnover.
- **Suppliers Directory:** Vendor database, payment terms, lead-time tracking, vendor performance ratings.

### 3.9 Unified Cross-Module Analytics (BI Hub)
7 analytical domains:
- **Executive BI Overview:** High-level enterprise KPIs across revenue, headcount, spend, and inventory valuation.
- **Domain BI Dashboards:** Dedicated deep analytics for CRM, HRMS, Recruitment, Expenses, and SCM.
- **AI Narrative Executive Brief:** Automated executive summary synthesis computing cross-module insights via Groq LPU with zero mathematical hallucinations.

### 3.10 Master Platform Management Portal
Dedicated platform-owner operations suite for the root hosting provider:
- **Access Control:** Isolated `MasterUser` schema with mandatory RFC 6238 TOTP Two-Factor Authentication.
- **CLI Provisioning:** Out-of-band master administrative account creation (`node scripts/createMasterUser.js`).
- **Tenant Workspace Operations:** Cross-organization oversight, workspace suspension/activation, primary focus module toggling.
- **Platform Telemetry:** Cross-tenant user counts, module utilization stats, audit event explorer.

---

## 4. Repository Structure

```
Nebula_Project/
├── ai/                                # Python FastAPI AI Microservice
│   ├── app/
│   │   ├── core/                      # Groq client, prompt manager, rate limiter, sanitizer
│   │   ├── engines/                   # Forecasting, anomaly detection, deduplication engines
│   │   ├── modules/                   # Adapters for CRM, Expenses, Inventory, Recruitment, Analytics
│   │   ├── routers/                   # FastAPI route endpoints (/v1/crm, /v1/recruitment, etc.)
│   │   ├── schemas/                   # Pydantic v2 data models and contracts
│   │   └── main.py                    # ASGI application root
│   ├── requirements.txt               # Pinned Python dependencies
│   └── Dockerfile                     # AI microservice container spec
│
├── Backend/                           # Node.js Express REST API Gateway
│   ├── src/
│   │   ├── config/                    # Database, roles, Swagger OpenAPI spec
│   │   ├── controllers/               # Express request controllers across all modules
│   │   ├── middleware/                # requireAuth, requireRole, requireModuleAccess, scopedFilter
│   │   ├── models/                    # Mongoose schemas (60+ models)
│   │   ├── routes/                    # Express route routers mounted under /api/v1/*
│   │   ├── scripts/                   # Seeding, migration, createMasterUser CLI scripts
│   │   ├── services/                  # Business services, PDFKit generators, AI IPC client
│   │   ├── utils/                     # Cryptography, JWT, audit, formatting utilities
│   │   ├── app.js                     # Express app configuration & middleware pipeline
│   │   └── server.js                  # HTTP server bootstrap
│   ├── package.json
│   └── nodemon.json
│
├── Frontend/                          # React 19 Single-Page Web Application
│   ├── src/
│   │   ├── components/                # Modular UI components
│   │   │   ├── shell/                 # AppShell, Sidebar, TopBar, QuickJumpModal
│   │   │   ├── permissions/           # PermissionAccordionView, PermissionGrid, PermissionCell
│   │   │   ├── crm/                   # Kanban boards, drawers, quotes, timelines
│   │   │   ├── hrms/                  # Org charts, attendance punch, leave modals
│   │   │   ├── recruitment/           # ATS Kanban, applicant drawers, scorecards
│   │   │   ├── expenses/              # Receipt dropzone, claim tables, budget gauges
│   │   │   └── inventory/             # Stock ledgers, bin maps, procurement wizards
│   │   ├── contexts/                  # AuthContext (Tenant), MasterAuthContext
│   │   ├── hooks/                     # Custom React Query data hooks
│   │   ├── lib/                       # Typed Axios clients (apiClient, masterApi, profileApi)
│   │   ├── pages/                     # Application pages
│   │   │   ├── DashboardPage.tsx      # Role-wise operational dashboard engine
│   │   │   ├── ManagePermissionsPage.tsx # Tree & Matrix permissions manager
│   │   │   ├── crm/                   # CRM sub-pages
│   │   │   ├── hrms/                  # HRMS sub-pages
│   │   │   ├── recruitment/           # ATS sub-pages + public careers portals
│   │   │   ├── expenses/              # Expense sub-pages
│   │   │   ├── inventory/             # Inventory sub-pages
│   │   │   ├── analytics/             # Unified BI pages
│   │   │   └── master/                # Master platform portal pages
│   │   ├── types/                     # TypeScript domain models and schemas
│   │   ├── App.tsx                    # Routing tree, QueryClient, ToastContainer
│   │   ├── main.tsx                   # React root entry point
│   │   └── index.css                  # Design system tokens and styling
│   ├── vite.config.ts                 # Vite configuration
│   ├── tailwind.config.js             # Theme tokens and color palettes
│   └── package.json
│
└── docs/                              # Detailed architectural plans and specifications
```

---

## 5. API Reference Summary

All Tenant API endpoints are routed under `http://localhost:5000/api/v1` and gated by JWT authentication and tenant scoping.

### 5.1 Authentication (`/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/auth/signup` | Public | Atomic tenant organization registration |
| `POST` | `/auth/login` | Public | Tenant user login (issues JWT pair) |
| `POST` | `/auth/refresh` | Public | Refresh token rotation and session renewal |
| `POST` | `/auth/logout` | Authenticated | Revokes active refresh token |

### 5.2 Permissions & RBAC (`/permissions`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/permissions/catalog` | Authenticated | Retrieves 62 modules, roles, and parent-child hierarchy |
| `GET` | `/permissions` | Authenticated | Retrieves organization's active permission matrix |
| `PUT` | `/permissions` | Super Admin | Bulk updates permissions with parent-child cascade |

### 5.3 Business Modules
- **CRM (`/crm`)**: `/leads`, `/contacts`, `/companies`, `/deals`, `/quotes`, `/workflows`, `/sequences`, `/tickets`, `/analytics`.
- **HRMS (`/hr`)**: `/employees`, `/org-chart`, `/attendance`, `/leaves`, `/payroll`, `/performance`, `/lifecycle`, `/departments`, `/holidays`, `/documents`.
- **Recruitment (`/recruitment`)**: `/requisitions`, `/jobs`, `/pipeline`, `/candidates`, `/interviews`, `/offers`, `/analytics`, `/compliance`, `/social-posts`.
- **Expenses (`/expenses`)**: `/claims`, `/my-claims`, `/approvals`, `/budgets`, `/categories`.
- **Inventory (`/inventory`)**: `/items`, `/warehouses`, `/movements`, `/procurement`, `/assets`, `/ai`, `/analytics`, `/suppliers`.
- **Analytics (`/analytics`)**: `/executive`, `/crm`, `/hrms`, `/recruitment`, `/expenses`, `/inventory`, `/ai-summary`.

### 5.4 Master Platform Management (`/master`)
- `/auth/login` — Master user credential validation.
- `/auth/verify-2fa` — RFC 6238 TOTP verification and Master JWT issue.
- `/organizations` — Cross-tenant listing, status mutation, focus configuration.
- `/audit` — Cross-tenant master audit trail.

---

## 6. Verification & System Health

1. **Frontend Compilation:** Verified via `tsc -b && vite build` (3,177 modules compiled with zero TypeScript errors).
2. **Backend API Server:** Node.js/Express verified active on Port 5000 with MongoDB connection pool.
3. **AI Cognitive Service:** Python FastAPI verified active on Port 8001 with Groq LPU connectivity.
