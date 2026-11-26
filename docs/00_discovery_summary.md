# Nebula HUB â€” Comprehensive Discovery Summary & Codebase Audit

**Document Reference:** `DOC-00-DISCOVERY`  
**Classification:** Technical Architecture Specification / University Project Report Preparation  
**Academic Target:** B.Tech Computer Science & Engineering, Final-Year Capstone Project, CHARUSAT  
**Audit Timestamp:** November 2026  
**Auditor:** Senior Software Architect & Technical Documentation Lead  

---

## 1. Executive Codebase Structure

The Nebula HUB enterprise repository is structured into three primary application tiers: a **Node.js/Express backend**, a **React/TypeScript single-page frontend**, and a **Python/FastAPI AI microservice**, supported by documentation, migration scripts, and test suites.

```
Nebula_Project/
â”œâ”€â”€ ai/                                # Python FastAPI AI Microservice (High-throughput inference, OCR, stats)
â”‚   â”œâ”€â”€ app/                           # Application core, schemas, engines, routers, and modules
â”‚   â”‚   â”œâ”€â”€ core/                      # Gateway, Groq client, prompt manager, rate limiter, cache, telemetry
â”‚   â”‚   â”œâ”€â”€ engines/                   # Specialized math engines (anomaly, forecasting, pricing, dedupe)
â”‚   â”‚   â”œâ”€â”€ modules/                   # Module adapters (crm, expenses, inventory, recruitment, analytics)
â”‚   â”‚   â”œâ”€â”€ routers/                   # FastAPI route controllers (/v1/crm, /v1/recruitment, etc.)
â”‚   â”‚   â”œâ”€â”€ schemas/                   # Pydantic v2 data transfer schemas and contracts
â”‚   â”‚   â”œâ”€â”€ config.py                  # Environment configuration and settings validator
â”‚   â”‚   â”œâ”€â”€ deps.py                    # FastAPI dependency injection (security, telemetry, tenant context)
â”‚   â”‚   â””â”€â”€ main.py                    # ASGI application factory and middleware configuration
â”‚   â”œâ”€â”€ tests/                         # Pytest test suites (unit, integration, model evaluations)
â”‚   â”œâ”€â”€ Dockerfile                     # Container definition for containerized deployment
â”‚   â”œâ”€â”€ pyproject.toml                 # Modern Python packaging and dependency declarations
â”‚   â””â”€â”€ requirements.txt              # Pinned Python package dependencies
â”œâ”€â”€ Backend/                           # Node.js Express Core API Gateway & Business Engine
â”‚   â”œâ”€â”€ src/                           # Backend application source code
â”‚   â”‚   â”œâ”€â”€ config/                    # Database connection, Swagger OpenAPI spec, RBAC role definitions
â”‚   â”‚   â”œâ”€â”€ controllers/               # Express request handlers across all business modules
â”‚   â”‚   â”œâ”€â”€ middleware/                # Auth, RBAC, tenant isolation, IP guard, and module gate middleware
â”‚   â”‚   â”œâ”€â”€ models/                    # 110+ Mongoose schemas (CRM, HRMS, ATS, Expenses, Inventory, Core)
â”‚   â”‚   â”œâ”€â”€ routes/                    # Express modular route definitions
â”‚   â”‚   â”œâ”€â”€ scripts/                   # Data seeding, migration, schema backfills, and E2E test scripts
â”‚   â”‚   â”œâ”€â”€ services/                  # Business logic services, workflow engines, IPC client, and PDF generators
â”‚   â”‚   â”œâ”€â”€ utils/                     # Cryptography, JWT generation, OTP validation, and date formatters
â”‚   â”‚   â”œâ”€â”€ app.js                     # Express application configuration and middleware pipeline
â”‚   â”‚   â””â”€â”€ server.js                  # HTTP server listener and database bootstrap
â”‚   â”œâ”€â”€ package.json                   # Node.js dependencies and script entries
â”‚   â””â”€â”€ nodemon.json                   # Local development hot-reload configuration
â”œâ”€â”€ Frontend/                          # Modern React 19 Single-Page Web Application
â”‚   â”œâ”€â”€ src/                           # Client source code
â”‚   â”‚   â”œâ”€â”€ components/                # Modular UI components (CRM, HRMS, Expenses, Inventory, Shell, Common)
â”‚   â”‚   â”œâ”€â”€ contexts/                  # React Context providers (Tenant Auth, Master Auth)
â”‚   â”‚   â”œâ”€â”€ data/                      # Navigation definitions, static presets, and fallback fixtures
â”‚   â”‚   â”œâ”€â”€ hooks/                     # Custom React Query hooks (useCrm, useRecruitment, useExpenses, etc.)
â”‚   â”‚   â”œâ”€â”€ lib/                       # Typed Axios HTTP API clients and utility functions
â”‚   â”‚   â”œâ”€â”€ pages/                     # Routed view components organized by business module
â”‚   â”‚   â”œâ”€â”€ types/                     # TypeScript domain models and API interface declarations
â”‚   â”‚   â”œâ”€â”€ App.tsx                    # Root routing tree, QueryClient configuration, and toast container
â”‚   â”‚   â”œâ”€â”€ index.css                  # Tailored design system, CSS variables, ergonomic scrollbars
â”‚   â”‚   â””â”€â”€ main.tsx                   # React DOM application mount entry point
â”‚   â”œâ”€â”€ package.json                   # Frontend dependencies (React 19, Vite, Tailwind CSS, TanStack Query)
â”‚   â”œâ”€â”€ tailwind.config.js             # Tailwind design tokens, colors, breakpoints, animations
â”‚   â”œâ”€â”€ tsconfig.json                  # TypeScript compiler settings and project paths
â”‚   â””â”€â”€ vite.config.ts                 # Vite bundler plugins and proxy rules
â”œâ”€â”€ docs/                              # Project documentation, module specifications, and implementation plans
â””â”€â”€ scripts/                           # Repository-level maintenance scripts
```

---

## 2. Technology Stack Inventory

All versions and packages are identified directly from verified configuration manifests (`package.json`, `requirements.txt`, `pyproject.toml`).

| Layer / Subsystem | Technology | Version | Purpose in Nebula HUB |
|---|---|---|---|
| **Client UI Framework** | React | `^19.0.0` | Declarative component hierarchy and state-driven interface |
| **Client Type Safety** | TypeScript | `~5.7.2` | Compile-time typing across all API interfaces and models |
| **Client Bundler** | Vite | `^6.2.0` | Ultra-fast HMR and optimized production rollup bundler |
| **Styling & Design System** | Tailwind CSS | `^3.4.17` | Utility-first responsive design tokens and themed variables |
| **Client Animations** | Framer Motion | `^12.4.7` | Smooth layout transitions, slide-over drawers, and card motion |
| **Client Data Fetching** | TanStack Query (React Query) | `^5.102.8` | Server state caching, optimistic updates, and query invalidation |
| **Drag & Drop Engine** | @dnd-kit/core | `^6.3.1` | Accessible Kanban drag-and-drop for CRM and ATS pipelines |
| **Visual Charts & Metrics** | Recharts | `^3.10.1` | SVG/Canvas analytics charts, trend lines, and funnel diagrams |
| **HTTP Transport (Client)** | Axios | `^1.20.0` | Client-side HTTP requests with interceptors and auth tokens |
| **Application Server** | Node.js | `>= 18.0.0` | Asynchronous event-driven JavaScript server runtime |
| **Backend Web Framework** | Express.js | `^4.19.2` | RESTful API routing, middleware chaining, and error handling |
| **Database Engine** | MongoDB | `>= 6.0` | Scalable NoSQL document store for multi-tenant ERP entities |
| **Database ODM** | Mongoose | `^8.4.1` | Schema modeling, relationship population, and index validation |
| **Authentication & Tokens** | JSON Web Tokens (`jsonwebtoken`) | `^9.0.2` | Stateless signed access and refresh token claims |
| **Password Hashing** | bcryptjs | `^2.4.3` | Salted adaptive hashing for user password credentials |
| **Two-Factor Auth (2FA)** | otplib & qrcode | `^13.5.0` / `^1.5.4` | RFC 6238 TOTP authenticators and QR onboarding codes |
| **HTTP Security Headers** | Helmet | `^7.1.0` | Defense-in-depth security headers (XSS, HSTS, frameguard) |
| **API Rate Limiting** | express-rate-limit | `^7.3.1` | Endpoint brute-force and DDoS throttling |
| **PDF Document Generation** | PDFKit | `^0.20.2` | Programmatic vector PDF rendering for job offers and invoices |
| **Email Transport** | Nodemailer | `^10.1.3` | SMTP transaction mailer for invites, notifications, and alerts |
| **API Documentation** | Swagger UI Express / swagger-jsdoc | `^5.0.1` / `^6.3.0` | Interactive OpenAPI 3.0 interactive API documentation |
| **Schema Validation (Node)** | Zod | `^4.6.7` | Runtime type validation for incoming payloads and AI outputs |
| **AI Server Framework** | FastAPI | `0.115.8` | High-performance Python ASGI web service for AI microservices |
| **ASGI Server** | Uvicorn | `0.34.0` | Production ASGI web server running FastAPI |
| **Schema Validation (Python)**| Pydantic v2 | `2.10.6` | Data validation, JSON parsing, and contract enforcement |
| **LLM Inference Provider** | Groq Cloud SDK | `0.18.0` | Ultra-low latency LLM inference (`openai/gpt-oss-120b`, LLaMA 3.3) |
| **Document OCR Engine** | RapidOCR-ONNXRuntime & PyTesseract | `1.2.3` / `0.3.13` | Local offline OCR for receipt extraction and invoice scanning |
| **PDF & Text Extraction** | PyMuPDF (fitz) & pdfplumber | `1.25.3` / `0.11.5` | Precise text, coordinate, and layout extraction from resumes |
| **Numerical & Time Series** | NumPy, Pandas, SciPy, Statsmodels | `2.2.3` / `1.15.2` | Time-series forecasting, statistical outlier detection, run-rates |
| **Fuzzy Matching** | RapidFuzz | `3.12.1` | High-speed string distance for duplicate detection and scoring |

---

## 3. Discovered Business & Platform Modules

The codebase contains six full business modules, one platform administration tier, and an enterprise multi-tenant core:

```mermaid
flowchart TD
    subgraph PlatformCore["Enterprise Platform Core"]
        AuthModule["Authentication & 2FA"]
        TenantModule["Tenant Scoping & Multi-Tenancy"]
        RbacModule["Dynamic RBAC & Permissions Matrix"]
        MasterModule["Master Admin Portal (Super Platform Owner)"]
    end

    subgraph BusinessEngines["Enterprise Business Modules"]
        CRM["Customer Relationship Management (CRM)"]
        Recruitment["Applicant Tracking System (ATS / Recruitment)"]
        Expenses["Expenses & Spend Management"]
        Inventory["Inventory, SCM & Procurement"]
        HRMS["HRMS & Workforce Operations"]
        Analytics["Unified Analytics Hub & Executive BI"]
    end

    subgraph AIService["AI & Intelligence Subsystem"]
        PythonService["Python FastAPI AI Microservice (ai/)"]
        NodeGateway["Node.js AI Service Orchestrator (Backend/)"]
        GroqEngine["Groq Cloud LLM API (gpt-oss-120b)"]
        LocalVision["RapidOCR / ONNX Document Engine"]
    end

    PlatformCore --> BusinessEngines
    BusinessEngines <--> NodeGateway
    NodeGateway <--> PythonService
    PythonService --> GroqEngine
    PythonService --> LocalVision
```

1. **Authentication & Multi-Tenant Core**:
   - Organization signup, user onboarding via cryptographically secure invitations.
   - Dual-token JWT architecture (short-lived access token + rotating refresh token).
   - Strict row-level data isolation via `scopedFilter` on MongoDB `organizationId`.
   - Comprehensive RBAC supporting 15 discrete system roles and fine-grained per-module action permissions (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).

2. **Customer Relationship Management (CRM)**:
   - Full sales cycle: Leads, Contacts, Companies, Deals, Pipelines, Quotes (CPQ), Sales Orders, Invoices, Sequences, Workflows, and Support Tickets.
   - Interactive Kanban pipeline with real-time probability weighting, dwell-time SLA alerts, and lost-reason capture.
   - AI capabilities: Lead scoring, deal risk diagnostics, Next-Best-Action recommendations, NLP search, email outreach composer, and meeting notes extractor.

3. **Recruitment & Applicant Tracking System (ATS)**:
   - Requisition approvals, multi-channel job postings, candidate resume ingestion, candidate pipelines, scorecard evaluations, and offer workflows.
   - Candidate offer generation with digital signature capture and cryptographic audit trail.
   - Automated bridge from accepted offer to core HRMS employee profile and identity.
   - AI capabilities: Resume parser, candidate-job match scoring, job description synthesizer, and interview question kit builder.

4. **Expenses & Spend Management**:
   - Expense filing, multi-tier approval chains, policy violation checks, corporate budgets, cash advances, and travel authorizations.
   - Per diem calculations, multi-currency conversion (FX rates), and payment batch settlements.
   - AI capabilities: Receipt OCR data extraction and natural language expense parsing.

5. **Inventory, Supply Chain & Procurement**:
   - Items catalog, multi-warehouse stock management, batch/serial tracking, stock movements (receipt, issue, transfer, scrap).
   - Procurement lifecycle: Purchase Requisitions, Purchase Orders, Goods Receipt Notes (GRN), and Supplier Invoices.
   - Stock valuation (FIFO, Weighted Average) and double-entry stock ledger.
   - AI capabilities: Predictive demand forecasting, stock anomaly detection, supplier scoring, and automated purchase requisition generation.

6. **HRMS & Workforce Management**:
   - Core employee directory, organizational chart, departments, designations, shifts, attendance tracking (check-in/out, regularization).
   - Leave management (balances, requests, encashment, accruals), holiday calendars, performance goals, reviews, and payroll processing.

7. **Unified Analytics Hub & Executive BI**:
   - Cross-module KPI rollups, revenue metrics, recruitment funnel velocity, expense burn analysis, and inventory turnover.
   - Real-time AI operational telemetry monitoring token consumption, latency percentiles, and prompt versioning.

8. **Master Admin Portal**:
   - Out-of-band platform administration interface reserved for the SaaS provider.
   - IP-restricted (`masterIpGuard`), multi-tenant health oversight, organization suspension, and global audit logging.

---

## 4. Module Implementation Status Matrix

| Module | Architectural Status | Key Backend Files | Key Frontend Files | Verification Notes |
|---|---|---|---|---|
| **Platform Auth & Multi-Tenancy** | **[Implemented]** | `authController.js`, `tenant.js`, `auth.js`, `User.js`, `Organization.js` | `SignInPage.tsx`, `SignUpPage.tsx`, `AuthContext.tsx` | Strict tenant separation with JWT verification and active organization checks. |
| **Role-Based Access Control (RBAC)** | **[Implemented]** | `permissionController.js`, `moduleAccess.js`, `Permission.js`, `roles.js` | `ManagePermissionsPage.tsx`, `usePermissions.ts`, `useModuleAccess.ts` | 15 roles, customizable per-tenant module-action matrix with super-admin bypass. |
| **CRM & Sales Pipeline** | **[Implemented]** | `dealController.js`, `leadController.js`, `crmAiService.js`, `crmRoutes.js` | `PipelinePage.tsx`, `KanbanBoard.tsx`, `LeadsPage.tsx`, `DealsPage.tsx` | Full Kanban with drag-and-drop, SLA alerts, and Groq-powered sales AI. |
| **Recruitment (ATS)** | **[Implemented]** | `candidateController.js`, `offerController.js`, `hiringHrmsBridgeController.js` | `RecruitmentKanban.tsx`, `CandidatesPage.tsx`, `CandidateOfferSigningPage.tsx` | Complete intake-to-hire lifecycle, scorecard sealing, and digital e-signatures. |
| **Expenses & Spend** | **[Implemented]** | `expenseClaimController.js`, `expenseApprovalController.js`, `policyEngineService.js` | `ExpensesOverviewPage.tsx`, `MyExpensesPage.tsx`, `ExpenseApprovalsPage.tsx` | Multi-tier approvals, policy validation, receipt OCR, and payment batching. |
| **Inventory & Procurement** | **[Implemented]** | `inventoryItemController.js`, `procurementController.js`, `stockLedgerService.js` | `InventoryItemsPage.tsx`, `InventoryMovementsPage.tsx`, `InventoryProcurementPage.tsx` | Dual-entry stock ledger, warehouse binning, PO/GRN matching, and demand forecasting. |
| **HRMS & Workforce** | **[Implemented]** | `employeeController.js`, `attendanceController.js`, `leaveController.js`, `payrollController.js` | `EmployeesPage.tsx`, `AttendancePage.tsx`, `LeavePage.tsx`, `PayrollPage.tsx` | Comprehensive employee records, attendance logging, leave ledgers, and basic payroll. |
| **Unified Analytics Hub** | **[Implemented]** | `analyticsController.js`, `analyticsService.js`, `analyticsRoutes.js` | `UnifiedAnalyticsPage.tsx`, `AiUsageAnalyticsTab.tsx`, `ExecutiveOverviewTab.tsx` | Real-time BI across all 5 operational engines and real-time AI usage monitoring. |
| **Python AI Microservice** | **[Implemented]** | `ai/app/main.py`, `ai/app/routers/*`, `ai/app/core/groq_client.py` | Integrated via Node client `aiPythonClient.js` | 35 dedicated AI endpoints powered by Groq (`gpt-oss-120b`) and RapidOCR. |
| **Master Admin Portal** | **[Implemented]** | `masterController.js`, `masterRoutes.js`, `masterIpGuard.js` | `MasterShell.tsx`, `MasterOrganizations.tsx`, `MasterAudit.tsx` | Platform-level management interface with dedicated authentication and IP filtering. |

---

## 5. Architectural Findings & Code Verification Notes

1. **Dual AI Gateway Topology**:
   - The primary production AI path routes through `aiPythonClient.js` to the FastAPI service at `http://127.0.0.1:8001` with `X-Internal-Key` authentication.
   - A native JavaScript AI orchestrator exists in `Backend/src/services/ai/aiService.js` and `crmAiService.js` as an instant fail-safe or standalone mode controlled by `process.env.AI_BACKEND`.
   - Both pathways strictly interface with the **Groq API** utilizing the advanced open-weights model `openai/gpt-oss-120b` (and `llama-3.3-70b-versatile`).
   - All deterministic heuristic fallbacks have been removed in favor of strict, transparent error logging and user toast reporting.

2. **Database Isolation Strategy**:
   - The database is a single logical MongoDB instance where every business document possesses an indexed `organizationId` foreign key.
   - All controller queries execute through the `scopedFilter(req, query)` helper, preventing multi-tenant data leakage.

3. **Digital Signature Integrity**:
   - Candidate job offer letters rendered via PDFKit store a cryptographic SHA-256 hash alongside signer IP, timestamp, and visual canvas signatures in the `JobOffer` collection.

*The discovery phase confirms the architecture is fully implemented, consistent, and ready for chapter-level documentation.*
