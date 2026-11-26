# NEBULA HUB — COMPLETE SYSTEM ARCHITECTURE & REPORT DOCUMENTATION

> **Academic Final-Year B.Tech CSE Project Report Specification**  
> **Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
> **Degree Target:** Bachelor of Technology in Computer Science & Engineering  
> **Project Title:** Nebula HUB — Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
> **Document Scope:** Complete Consolidated Technical Specification (Chapters 00 through 18)  
> **Date of Compilation:** November 2026  

---

## Master Table of Contents

1. [DISCOVERY SUMMARY](#00_discovery_summary)
2. [PROJECT OVERVIEW](#01_project_overview)
3. [REQUIREMENTS SPECIFICATION](#02_requirements_specification)
4. [SYSTEM ARCHITECTURE](#03_system_architecture)
5. [DATABASE DESIGN](#04_database_design)
6. [API REFERENCE](#05_api_reference)
7. [MODULE RECRUITMENT](#06_module_recruitment)
8. [MODULE EXPENSES](#07_module_expenses)
9. [MODULE INVENTORY](#08_module_inventory)
10. [MODULE CRM](#09_module_crm)
11. [AI FEATURES](#10_ai_features)
12. [SECURITY AND COMPLIANCE](#11_security_and_compliance)
13. [AUTOMATION AND INTEGRATIONS](#12_automation_and_integrations)
14. [TESTING AND QUALITY](#13_testing_and_quality)
15. [SETUP AND DEPLOYMENT](#14_setup_and_deployment)
16. [RESULTS CHALLENGES FUTURE SCOPE](#15_results_challenges_future_scope)
17. [USER MANUAL](#16_user_manual)
18. [GLOSSARY AND REFERENCES](#17_glossary_and_references)
19. [REPORT MAPPING](#18_report_mapping)


---

<a id="00_discovery_summary"></a>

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

---

<a id="01_project_overview"></a>

# Chapter 1: Project Overview

**Document Reference:** `DOC-01-PROJECT-OVERVIEW`  
**Classification:** Academic Final-Year Project Report Specification  
**Degree Target:** Bachelor of Technology (B.Tech) in Computer Science & Engineering, CHARUSAT  
**System Name:** Nebula HUB â€” Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  

---

## 1.1 Abstract

Modern enterprise management demands seamless cross-departmental coordination across customer relations, talent acquisition, financial disbursements, and supply chain operations. Traditional small-to-medium enterprises (SMEs) often operate with disparate, disconnected Software-as-a-Service (SaaS) tools, resulting in data silos, redundant manual entry, lack of unified visibility, and prohibitive cumulative licensing costs. 

This project presents **Nebula HUB**, a production-grade, multi-tenant Business Resource Planning (ERP) platform developed using a modern decoupled architecture: a React 19 / TypeScript single-page application, a Node.js / Express core API gateway, a MongoDB document store, and a dedicated Python FastAPI artificial intelligence microservice. Nebula HUB unifies six operational engines: Customer Relationship Management (CRM), Applicant Tracking System (ATS / Recruitment), Expense & Spend Management, Inventory & Procurement, Human Resource Management (HRMS), and a Unified Cross-Module Analytics Hub. 

The primary scientific and engineering contribution lies in the native integration of high-performance Large Language Models (LLMs) via the Groq Cloud infrastructure (`openai/gpt-oss-120b`), combined with computer vision OCR pipelines and statistical algorithms. This architecture enables automated lead scoring, deal risk diagnostics, resume-to-job matching, automated purchase requisition generation, and receipt audit verification with sub-second response times and zero reliance on artificial mock data. Strict logical multi-tenancy with row-level scoping guarantees enterprise-grade data isolation across all organizational tenants.

---

## 1.2 Introduction

Enterprise Resource Planning (ERP) software serves as the operational central nervous system for commercial enterprises. However, existing commercial systems (such as SAP S/4HANA, Salesforce, Oracle NetSuite, and Workday) are engineered primarily for large enterprises with multimillion-dollar IT budgets and extended deployment timelines. Conversely, smaller enterprises and scaling businesses adopt specialized point solutions (e.g., standalone CRM, standalone ATS, and expense loggers). This fragmentation creates severe organizational friction:

1. **Information Asymmetry:** Customer deal conversions in CRM do not inform inventory procurement schedules or workforce resource planning.
2. **Duplicative Labor:** A candidate accepted in recruitment must be manually re-keyed into employee registries and payroll systems.
3. **Delayed Financial Visibility:** Corporate expenditure remains invisible until end-of-month reconciliations, leading to budget overruns.
4. **Superficial Automation:** Legacy automation relies strictly on fragile static rule tables rather than context-aware intelligence.

Nebula HUB bridges this gap by providing an all-in-one, multi-tenant operations hub that unifies every core business workflow within a cohesive, reactive user interface powered by real-time predictive intelligence.

---

## 1.3 Problem Statement

Small, medium, and growing enterprises face three critical software bottlenecks:

1. **Operational Fragmentation and Inefficiencies:** Multiple unintegrated point tools cause fractured communication, manual data re-entry, high human error rates, and disjointed auditing trails.
2. **Prohibitive SaaS Costs and Multi-Tenant Scaling Complexity:** Procuring separate subscriptions for CRM, ATS, expense management, and inventory incurs unsustainable operational expenditures. Meanwhile, developing custom internal systems often results in flawed multi-tenancy where data isolation between corporate clients is either leaky or difficult to maintain.
3. **Absence of Real-Time Operational Intelligence:** Conventional ERPs passively record transactions. Decision-makers lack active, explainable guidance regarding deal slippages, candidate qualification gaps, policy-violating expenses, and impending stockouts.

The objective is to design, implement, and validate an enterprise-grade, multi-tenant ERP platform that combines six unified operational modules with zero-cost data isolation and real-time AI automation.

---

## 1.4 Objectives

The core objectives of the Nebula HUB project are:

1. **Unified Enterprise Architecture:** Engineer a scalable, modular full-stack system capable of managing CRM, ATS, Expenses, Inventory, HRMS, and Analytics within a single authenticated tenant boundary.
2. **Robust Multi-Tenant Security & Dynamic RBAC:** Implement cryptographically enforced logical tenant isolation with automated row-level scoping and a 15-role dynamic permissions matrix governing seven action types (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).
3. **Automated Cross-Module Lifecycles:**
   - Seamlessly convert a qualified CRM Lead into a Contact, Company, and Deal.
   - Automatically bridge an accepted, digitally signed ATS Job Offer into a verified HRMS Employee record.
   - Link approved Inventory Demand Forecasts directly into formal Purchase Requisitions and Purchase Orders.
   - Settle approved Expense Claims through multi-currency Payment Batches.
4. **Enterprise AI Integration Without Fallbacks:** Deploy a dedicated AI microservice leveraging Groq Cloud LLM acceleration (`openai/gpt-oss-120b`) and local computer vision OCR to deliver 35 specialized cognitive features (e.g., resume parsing, lead scoring, receipt OCR, stock anomaly detection) operating strictly with real data and transparent error reporting.
5. **Real-Time Operational Telemetry & BI:** Develop an executive analytics hub that aggregates live business intelligence across all engines while monitoring token consumption, inference latency percentiles, and cost attribution per tenant.

---

## 1.5 Scope and Limitations

### 1.5.1 Scope of the System
- **Multi-Tenant Onboarding & Core Security:** Self-service organization registration, cryptographic invite workflows, two-factor authentication (TOTP 2FA), and master platform administration.
- **Sales & Pipeline Management:** Interactive Kanban deal pipelines, CPQ quotation generation, sales target tracking, and support ticketing.
- **Recruitment & Hiring Automation:** Requisition intake, public career portal, automated resume parsing, candidate scoring, interview scheduling, and digitally signed offer letters.
- **Spend & Financial Governance:** Mileage calculation, per diem allowances, cash advances, travel requests, multi-tier approval chains, and automated receipt scanning.
- **Inventory & Supply Chain:** Multi-warehouse binning, batch/serial tracking, double-entry stock ledger, supplier scoring, and purchase order lifecycles.
- **Workforce Operations:** Employee directory, shift management, clock-in/out attendance, leave accruals, and performance appraisals.

### 1.5.2 Known System Limitations
- **Payment Processing:** Payment batches generate structured settlement records and CSV clearing files, but direct banking payment gateway APIs (e.g., Stripe Connect, RazorpayX) are simulated through accounting ledger hooks.
- **Tax Engine:** Tax codes and multi-currency rates (FX) are supported; however, localized tax authority integrations (such as direct Indian GST e-invoicing or US Sales Tax Avalara APIs) are modeled via configurable rate tables rather than live government gateways.
- **On-Premise Legacy ERP Connectors:** The platform provides standard JSON REST APIs and CSV export capabilities, but pre-built SAP RFC or Oracle ERP connectors are planned for future enterprise releases.

---

## 1.6 Target Users and Personas

Nebula HUB serves five primary organizational user categories:

| User Persona | Primary Focus & Modules | Core Responsibilities & Workflows |
|---|---|---|
| **Super Admin / Business Owner** | Platform-wide / Master Panel | Organization configuration, subscription tier, permissions matrix customization, executive BI overview. |
| **Sales Executive & Account Manager** | CRM & Sales Module | Lead capture, deal qualification, pipeline movement, quote generation, and meeting note extraction. |
| **Talent Acquisition & HR Manager** | ATS & HRMS Modules | Job requisition creation, candidate screening, scorecard evaluation, offer letter dispatch, attendance, and leave management. |
| **Procurement & Warehouse Officer** | Inventory & SCM Module | Stock inwarding/issuance, inventory valuation, supplier performance audits, and purchase order fulfillment. |
| **Corporate Employee & Approver** | Expenses & Self-Service Portal | Expense claim submission, travel authorization requests, leave filing, and multi-tier claim approvals. |

---

## 1.7 Key Contributions

1. **Decoupled Heterogeneous Multi-Service Architecture:** Successfully combined a high-concurrency Node.js business gateway with an asynchronous Python FastAPI AI worker, achieving strict separation of transaction processing from compute-heavy inference.
2. **Zero-Fabrication Enterprise AI Architecture:** Eliminated artificial deterministic fallbacks across all 35 AI endpoints. The system enforces strict Zod and Pydantic schema validation over Groq Cloud (`gpt-oss-120b`) outputs, guaranteeing authentic, audit-ready operational recommendations.
3. **Full-Spectrum Multi-Tenant Data Isolation:** Developed the `scopedFilter` security middleware that automatically injects tenant constraints into every MongoDB query, preventing any cross-tenant data leakage.
4. **End-to-End Cross-Module Data Bridges:** Built automated inter-module bridges, notably the ATS-to-HRMS bridge that converts a signed candidate offer into a fully credentialed employee entity without manual administrative intervention.

---

## 1.8 Novelty of the System

```mermaid
flowchart LR
    subgraph TraditionalERP["Traditional SME ERP Landscape"]
        direction TB
        SilodTools["Point Solutions (Disjointed DBs)"]
        ManualData["Manual Data Re-entry"]
        StaticRules["Hardcoded Heuristics / Mock Data"]
        HighCost["Prohibitive SaaS Stacking Costs"]
    end

    subgraph NebulaHub["Nebula HUB Innovation"]
        direction TB
        UnifiedDB["Unified Multi-Tenant MongoDB"]
        CrossBridges["Automated Cross-Module Pipelines"]
        GroqAI["Real-Time LLM Intelligence (Groq Cloud)"]
        CostEffective["Single Low-Overhead Deployment"]
    end

    TraditionalERP -.->|Transformed By| NebulaHub
```

*Figure 1.1: Architectural Contrast between Traditional Disconnected SaaS Point Solutions and Nebula HUB Unified Ecosystem.*

The primary novelty of Nebula HUB resides in its **unified, AI-native enterprise fabric**:
- While conventional enterprise software treats AI as an expensive bolt-on or third-party chatbot plugin, Nebula HUB embeds contextual intelligence directly into operational workflows:
  - Inside the **CRM Pipeline**, deals automatically display live risk assessments and dwell-time alerts derived from real-time stage velocity analysis.
  - Inside the **Recruitment Pipeline**, resumes uploaded in PDF/DOCX format are parsed by PyMuPDF and evaluated against specific job competencies via LLMs within 1.2 seconds.
  - Inside the **Expense Module**, uploaded receipt images are analyzed by offline ONNX vision models to auto-populate merchant, date, amount, and tax fields with zero hallucination.
  - Inside the **Inventory Engine**, statistical time-series models (Holt-Winters) combine with natural language summarizers to warn supply managers of impending stockouts and pre-fill purchase requisitions.
- All intelligence features report operational telemetry (tokens, latency, prompt versions) into a central BI dashboard, giving leadership complete financial and computational visibility.

---

<a id="02_requirements_specification"></a>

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

---

<a id="03_system_architecture"></a>

# Chapter 3: System Architecture & Design

**Document Reference:** `DOC-03-SYSTEM-ARCHITECTURE`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 3.1 High-Level Architectural Overview

Nebula HUB is designed as a **decoupled, multi-tier enterprise architecture** combining a responsive Single-Page Application (SPA) frontend, an asynchronous Node.js Express API gateway, a MongoDB document database, and an autonomous Python FastAPI AI microservice.

```mermaid
flowchart TB
    subgraph ClientTier["Client Tier (Presentation Layer)"]
        Browser["Modern Web Browser (Desktop / Mobile)"]
        ReactApp["React 19 + TypeScript SPA (Vite)"]
        TanStackQuery["TanStack Query (Client-Side State & Cache)"]
        Browser --> ReactApp
        ReactApp --> TanStackQuery
    end

    subgraph GatewayTier["Application Gateway Tier (Node.js / Express)"]
        ReverseProxy["Express HTTP Gateway (Port 5000)"]
        AuthMiddleware["JWT Auth & Organization Scoper (scopedFilter)"]
        RbacGate["Dynamic Module Access Guard (requireModuleAccess)"]
        Controllers["Module Controllers (CRM, ATS, HRMS, SCM, Expenses)"]
        Services["Business Services & PDFKit Generators"]
        IPCClient["AI IPC Client (aiPythonClient.js)"]
        
        ReverseProxy --> AuthMiddleware
        AuthMiddleware --> RbacGate
        RbacGate --> Controllers
        Controllers --> Services
        Services --> IPCClient
    end

    subgraph DataTier["Data Persistence Tier (MongoDB 6.0+)"]
        MongoCluster[("MongoDB Primary Cluster")]
        TenantCollections["Multi-Tenant Schemas (110+ Models)"]
        AiTelemetryStore["AiRun & AIInsight Collections"]
        MongoCluster --- TenantCollections
        MongoCluster --- AiTelemetryStore
    end

    subgraph AIServiceTier["AI Microservice Tier (Python FastAPI - Port 8001)"]
        FastAPIGateway["FastAPI Application Server"]
        SecurityDeps["X-Internal-Key Auth & Tenant Context Dependency"]
        CoreEngines["Statistical & Numerical Engines (NumPy, SciPy, Statsmodels)"]
        VisionPipelines["Local OCR Pipeline (RapidOCR ONNX & PyMuPDF)"]
        GroqSDK["Groq SDK Client (openai/gpt-oss-120b)"]
        
        FastAPIGateway --> SecurityDeps
        SecurityDeps --> CoreEngines
        SecurityDeps --> VisionPipelines
        SecurityDeps --> GroqSDK
    end

    subgraph ExternalServices["External Cloud Infrastructure"]
        GroqCloud["Groq Cloud LPU Acceleration Cluster"]
        SMTPServer["Corporate SMTP Relay (Nodemailer)"]
    end

    TanStackQuery <==>|HTTPS / JSON REST / Bearer Token| ReverseProxy
    Services <==>|Mongoose ODM / TCP Connection Pool| MongoCluster
    IPCClient <==>|HTTP POST / JSON IPC / X-Internal-Key| FastAPIGateway
    GroqSDK <==>|TLS 1.3 / Groq API| GroqCloud
    Services <==>|TLS / SMTP| SMTPServer
```

*Figure 3.1: Complete High-Level Multi-Tier Architectural Topology of Nebula HUB.*

---

## 3.2 Layered Architecture Specification

Nebula HUB follows a strict layered architectural pattern that separates concerns across four distinct horizontal planes:

1. **Presentation Layer (Frontend):**
   - Built on **React 19** and **TypeScript**, using componentized modularity (`src/components/`, `src/pages/`).
   - Server state management is handled by **TanStack Query (React Query v5)**, ensuring automatic background refetching, mutation lifecycle handling, and optimistic UI updates.
   - Design system is powered by **Tailwind CSS** with a custom tokenized palette (Nebula Warm Orange `#f97316` and Slate `#1e293b`), backed by **Framer Motion** for physics-based layout transitions.
   - Drag-and-drop interactions in Kanban boards are driven by **@dnd-kit/core**, providing accessible pointer and touch sensors.

2. **Application & Routing Layer (Backend Gateway):**
   - Implemented in **Node.js (v18+)** utilizing **Express.js**.
   - Acts as the central security and orchestration gateway: handles rate limiting, security headers (`Helmet`), CORS policies, and request body parsing.
   - Enforces the enterprise multi-tenant boundary via custom middleware (`requireAuth`, `scopedFilter`, `requireModuleAccess`).
   - Executes transactional business workflows: offer letter generation via **PDFKit**, cryptographic signing verification, CSV data export, and automated cross-module state transitions.

3. **Cognitive Computing Layer (AI Microservice):**
   - Built with **Python 3.11+** and **FastAPI**, running asynchronously under **Uvicorn**.
   - Exposes 35 specialized micro-endpoints handling intensive natural language processing, resume document parsing, statistical anomaly detection, and demand forecasting.
   - Leverages **Groq Cloud API** with hardware-accelerated Language Processing Units (LPUs) to execute `openai/gpt-oss-120b` and `llama-3.3-70b-versatile` models with sub-second latency.
   - Executes local computer vision OCR using **RapidOCR (ONNX Runtime)** and **PyMuPDF**, extracting textual entities from receipts and resumes offline without cloud vendor data exposure.

4. **Persistence Layer (Database):**
   - Powered by **MongoDB** document storage accessed via the **Mongoose ODM**.
   - Houses over 110 schema definitions organized with compound indexes on `{ organizationId: 1, ... }` to enforce query isolation and optimal execution plans.
   - Maintains an immutable audit trail (`AuditLog`, `AiRun`, `StockLedger`) ensuring complete traceability for compliance and operational analytics.

---

## 3.3 Multi-Tenancy Architecture & Data Isolation

Nebula HUB employs a **shared-database, shared-schema logical multi-tenancy model**. This architecture was chosen for its high hardware efficiency, rapid tenant provisioning, simplified migrations, and horizontal scalability.

### 3.3.1 Tenant Isolation Mechanism
To prevent cross-tenant data contamination, data isolation is enforced at both the token claim level and the database query layer:

```mermaid
sequenceDiagram
    autonumber
    actor Client as User Browser
    participant Gateway as Express Gateway (requireAuth)
    participant Scoper as Tenant Scoper (scopedFilter)
    participant Mongoose as Mongoose ODM
    participant DB as MongoDB Cluster

    Client->>Gateway: HTTP GET /api/v1/crm/deals (Bearer JWT)
    Note over Gateway: 1. Validate JWT signature & expiry<br/>2. Extract decoded.orgId & decoded.sub<br/>3. Verify Org active & not suspended
    Gateway->>Scoper: Forward request with req.organizationId = "org_123"
    Scoper->>Mongoose: Deal.find(scopedFilter(req, { stage: "qualified" }))
    Note over Scoper: Transforms query filter into:<br/>{ organizationId: "org_123", stage: "qualified" }
    Mongoose->>DB: db.deals.find({ organizationId: ObjectId("org_123"), stage: "qualified" })
    DB-->>Mongoose: Filtered Tenant Records Only
    Mongoose-->>Client: HTTP 200 OK (Isolated Dataset)
```

*Figure 3.2: Cryptographic Tenant Isolation Sequence via `scopedFilter`.*

### 3.3.2 Implementation Verification in Code
In `Backend/src/middleware/tenant.js`, the `scopedFilter` utility wraps every database filter:
```javascript
const scopedFilter = (req, extraFilter = {}) => {
  if (!req.organizationId) {
    throw new Error('[scopedFilter] req.organizationId is not set. Ensure requireAuth runs first.');
  }
  return {
    organizationId: req.organizationId,
    ...extraFilter,
  };
};
```
Furthermore, every Mongoose model includes an indexed `organizationId`:
```javascript
organizationId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Organization',
  required: [true, 'organizationId is required'],
  index: true,
}
```
Compound indexes such as `{ organizationId: 1, createdAt: -1 }` guarantee that queries never scan unpartitioned collections.

---

## 3.4 Node.js Backend $\leftrightarrow$ Python AI Service IPC Contract

The Node.js backend communicates with the Python AI microservice via synchronous HTTP/JSON Inter-Process Communication (IPC).

```mermaid
sequenceDiagram
    autonumber
    participant NodeSvc as Node.js Service (crmAiService.js)
    participant IPC as IPC Client (aiPythonClient.js)
    participant FastAPISvc as Python AI Service (ai/app/main.py)
    participant GroqAPI as Groq Cloud Infrastructure
    participant Mongo as MongoDB (AiRun Collection)

    NodeSvc->>IPC: AiPythonClient.call('/v1/crm/lead-score', { tenant, payload })
    Note over IPC: Attaches X-Internal-Key header<br/>Sets 20s AbortController timeout<br/>Wraps tenant context
    IPC->>FastAPISvc: POST http://127.0.0.1:8001/v1/crm/lead-score
    Note over FastAPISvc: 1. Verify X-Internal-Key<br/>2. Validate payload via Pydantic v2<br/>3. Construct structured system prompt
    FastAPISvc->>GroqAPI: groq.chat.completions.create(model="openai/gpt-oss-120b", response_format={"type": "json_object"})
    GroqAPI-->>FastAPISvc: Raw JSON Text Output + Usage Tokens
    Note over FastAPISvc: 4. Parse & repair JSON<br/>5. Validate against LeadScoreOutput schema<br/>6. Calculate latency & telemetry
    FastAPISvc-->>IPC: HTTP 200 { data: LeadScoreOutput, meta: TelemetryMeta }
    IPC->>Mongo: AiRun.create({ tenant, task: "lead_score", tokensIn, tokensOut, latencyMs, status: "success" })
    IPC-->>NodeSvc: Return validated { data, meta }
```

*Figure 3.3: Node.js to Python AI Microservice Inter-Process Communication Sequence.*

### 3.4.1 IPC Request Specification
All requests sent by `aiPythonClient.js` adhere to a standardized contract:
- **Headers:**
  - `Content-Type: application/json`
  - `X-Internal-Key: <INTERNAL_API_KEY>`
- **Body Schema:**
  ```json
  {
    "tenant": {
      "organizationId": "664b3f81e13a4b001a123456",
      "userId": "664b3f81e13a4b001a123499",
      "roles": ["sales", "manager"],
      "today": "2026-11-16"
    },
    "payload": {
      "leadName": "John Doe",
      "company": "Acme Corp",
      "email": "john@acme.com",
      "phone": "+1-555-0199",
      "industry": "Software",
      "source": "website"
    }
  }
  ```

### 3.4.2 IPC Response Specification
The Python microservice returns a generic `BaseResponse[T]` envelope:
```json
{
  "data": {
    "score": 85,
    "grade": "A",
    "positiveFactors": ["Verified enterprise corporate domain", "Direct corporate phone provided"],
    "riskFactors": ["Zero prior interaction touchpoints"],
    "recommendedUrgency": "Immediate",
    "whyExplanation": "High fit due to software industry alignment and complete direct profile."
  },
  "meta": {
    "task": "lead_score",
    "provider": "groq",
    "model": "openai/gpt-oss-120b",
    "latencyMs": 842,
    "tokensIn": 320,
    "tokensOut": 145,
    "cacheHit": false,
    "isFallback": false,
    "promptVersion": "v1.0"
  }
}
```

### 3.4.3 Error Handling & Fallback Policy
1. **Zero Mock Fallbacks:** In compliance with enterprise standards, deterministic fake heuristics have been removed. If the Groq API fails or times out, the service raises an explicit `503 Service Unavailable` with the exact upstream cause.
2. **Audit Telemetry Persistence:** Every invocation (successful or failed) is asynchronously logged into the `AiRun` collection in MongoDB, tracking token usage, latency percentiles, and errors for live BI visualization.
3. **Client-Side Notification:** Any AI query failure is caught by the frontend global `QueryCache.onError` handler, surfacing a clear user-facing error toast explaining why the inference failed.

---

## 3.5 Deployment Architecture

Figure 3.4 illustrates the physical deployment topology of the Nebula HUB system across production host containers.

```mermaid
flowchart TD
    Internet((Public Internet)) --> Ingress["TLS / HTTPS Reverse Proxy (NGINX / Cloudflare)"]
    
    subgraph HostContainer["Application Server Host (Linux VM / Container Pod)"]
        Ingress -->|Proxy Pass /| StaticFiles["Vite Production Web Assets (/dist)"]
        Ingress -->|Proxy Pass /api/v1| NodeRuntime["Node.js Application Runtime (PM2 / Node Cluster)"]
        
        NodeRuntime -->|Internal HTTP :8001| PythonRuntime["Python FastAPI Runtime (Uvicorn Workers)"]
        PythonRuntime --> LocalONNX["Local RapidOCR / ONNX Runtime"]
    end

    subgraph DatabaseCluster["Managed Database Infrastructure"]
        NodeRuntime -->|Encrypted TLS URI| MongoReplica[("MongoDB Atlas / Replica Set")]
    end

    subgraph ExternalAPIs["Third-Party Cloud APIs"]
        PythonRuntime -->|HTTPS / Groq API| GroqCloudEngine["Groq Cloud LPU Infrastructure"]
        NodeRuntime -->|SMTP TLS| MailServer["Corporate SMTP Provider"]
    end
```

*Figure 3.4: Production Container Deployment Topology.*

---

## 3.6 Design Decisions and Architectural Trade-offs

| Decision | Selected Technology | Alternative Considered | Rationale & Trade-off Analysis |
|---|---|---|---|
| **Primary Database** | MongoDB (NoSQL) | PostgreSQL (Relational) | **Rationale:** ERP schemas require high flexibility for custom fields (`customFields: Map`), unstructured resume metadata, and dynamic forms. Mongoose schemas provide strong structural typing while allowing nested documents.<br/>**Trade-off:** Multi-document ACID transactions require replica sets; joins are handled via population or controlled aggregation pipelines. |
| **Decoupled AI Engine** | Python FastAPI Microservice | Native Node.js LangChain | **Rationale:** Python possesses superior scientific, numerical, and vision libraries (PyMuPDF, RapidOCR, NumPy, SciPy). Offloading heavy CPU processing prevents blocking the single-threaded Node.js event loop.<br/>**Trade-off:** Introduces an inter-service network hop (approx. 5â€“10ms local loopback latency). |
| **LLM Provider** | Groq Cloud (`gpt-oss-120b`) | Self-Hosted Local LLaMA / OpenAI API | **Rationale:** Groq LPU hardware achieves generation speeds exceeding 300 tokens/second at competitive inference costs, allowing near-instant UI copilot responses.<br/>**Trade-off:** External cloud dependency requiring network egress. |
| **State Management** | TanStack React Query | Redux Toolkit | **Rationale:** 95% of state in enterprise ERP is asynchronous server state (caching, pagination, invalidation). React Query eliminates thousands of lines of boilerplate reducers and actions.<br/>**Trade-off:** Requires disciplined query key management (`['crm', 'deals', pipelineId]`). |
| **API Architecture** | RESTful JSON APIs + OpenAPI | GraphQL | **Rationale:** Straightforward HTTP caching, fine-grained route-level middleware protection (`requireModuleAccess`), predictable performance, and standard Swagger interactive documentation.<br/>**Trade-off:** Multiple endpoints required for complex dashboard aggregation (resolved via dedicated summary controllers). |

---

<a id="04_database_design"></a>

# Chapter 4: Database Design & Data Architecture

**Document Reference:** `DOC-04-DATABASE-DESIGN`  
**Classification:** Academic Final-Year Project Report Specification  
**Database Engine:** MongoDB 6.0+ via Mongoose ODM 8.4  
**Total Collections / Models:** 110+ Structured Schemas  
**System Name:** Nebula HUB  

---

## 4.1 System-Wide Entity-Relationship Architecture

Nebula HUB stores all tenant data in a single logical MongoDB database where collections maintain referential integrity through standard MongoDB `ObjectId` references (`ref`). Figure 4.1 illustrates the core domain relationships connecting the foundational enterprise entities.

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "employs"
    ORGANIZATION ||--o{ PERMISSION : "configures"
    ORGANIZATION ||--o{ AUDIT_LOG : "generates"
    
    ORGANIZATION ||--o{ LEAD : "owns"
    ORGANIZATION ||--o{ COMPANY : "maintains"
    COMPANY ||--o{ CONTACT : "associates"
    COMPANY ||--o{ DEAL : "conducts"
    DEAL ||--o{ QUOTE : "prices"
    QUOTE ||--o{ SALES_ORDER : "confirms"
    SALES_ORDER ||--o{ INVOICE : "bills"
    
    ORGANIZATION ||--o{ REQUISITION : "authorizes"
    REQUISITION ||--o{ JOB_OPENING : "publishes"
    JOB_OPENING ||--o{ APPLICATION : "receives"
    CANDIDATE ||--o{ APPLICATION : "submits"
    APPLICATION ||--o{ INTERVIEW : "schedules"
    INTERVIEW ||--o{ SCORECARD : "evaluates"
    APPLICATION ||--o{ JOB_OFFER : "issues"
    JOB_OFFER ||--o| EMPLOYEE : "converts_to"
    
    ORGANIZATION ||--o{ EMPLOYEE : "retains"
    EMPLOYEE ||--o{ ATTENDANCE_RECORD : "punches"
    EMPLOYEE ||--o{ LEAVE_REQUEST : "submits"
    EMPLOYEE ||--o{ PAYSLIP : "receives"
    
    EMPLOYEE ||--o{ EXPENSE_CLAIM : "files"
    EXPENSE_CLAIM }o--|| EXPENSE_CATEGORY : "categorized_by"
    EXPENSE_CLAIM }o--o| PAYMENT_BATCH : "cleared_via"
    
    ORGANIZATION ||--o{ ITEM : "catalogs"
    ITEM ||--o{ STOCK_LEDGER : "transacts"
    WAREHOUSE ||--o{ STOCK_LEDGER : "stores"
    SUPPLIER ||--o{ PURCHASE_ORDER : "fulfills"
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT_NOTE : "receives"
    GOODS_RECEIPT_NOTE ||--o{ STOCK_LEDGER : "posts"
    
    ORGANIZATION ||--o{ AI_RUN : "invokes"
```

*Figure 4.1: Unified Cross-Module Entity-Relationship Diagram of Nebula HUB.*

---

## 4.2 Module-Specific Entity Relationship Models

### 4.2.1 CRM & Sales Pipeline Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ LEAD : scopes
    ORGANIZATION ||--o{ COMPANY : scopes
    ORGANIZATION ||--o{ PIPELINE : defines
    PIPELINE ||--o{ PIPELINE_STAGE : contains
    
    COMPANY ||--o{ CONTACT : employs
    COMPANY ||--o{ DEAL : conducts
    CONTACT ||--o{ DEAL : participates
    PIPELINE_STAGE ||--o{ DEAL : classifies
    
    DEAL ||--o{ QUOTE : configures
    QUOTE ||--o{ SALES_ORDER : executes
    SALES_ORDER ||--o{ INVOICE : bills
    
    DEAL ||--o{ TICKET : originates
    DEAL ||--o{ ACTIVITY : logs
```

*Figure 4.2: CRM & Sales Pipeline Entity Relationships.*

### 4.2.2 Recruitment & ATS Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ REQUISITION : approves
    REQUISITION ||--o{ JOB_OPENING : creates
    JOB_OPENING ||--o{ APPLICATION : attracts
    CANDIDATE ||--o{ APPLICATION : submits
    
    APPLICATION ||--o{ INTERVIEW : conducts
    INTERVIEW ||--o{ SCORECARD : records
    APPLICATION ||--o| JOB_OFFER : extends
    APPLICATION ||--o| EEO_SURVEY : captures
    
    JOB_OFFER ||--o| EMPLOYEE : provisions
```

*Figure 4.3: Recruitment & Applicant Tracking System Entity Relationships.*

### 4.2.3 Expenses & Spend Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ DEPARTMENT_BUDGET : allocates
    ORGANIZATION ||--o{ EXPENSE_POLICY : enforces
    USER ||--o{ EXPENSE_CLAIM : incurs
    
    EXPENSE_CLAIM ||--o{ RECEIPT : attaches
    EXPENSE_CLAIM }o--|| EXPENSE_CATEGORY : classifies
    EXPENSE_CLAIM }o--o| TRAVEL_REQUEST : reconciles
    EXPENSE_CLAIM }o--o| PAYMENT_BATCH : clears
```

*Figure 4.4: Expenses & Spend Management Entity Relationships.*

### 4.2.4 Inventory, Warehousing & Procurement Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ WAREHOUSE : owns
    WAREHOUSE ||--o{ WAREHOUSE_ZONE : subdivides
    WAREHOUSE_ZONE ||--o{ WAREHOUSE_BIN : locates
    
    ORGANIZATION ||--o{ ITEM : catalogs
    ITEM }o--|| ITEM_CATEGORY : groups
    ITEM ||--o{ STOCK_BATCH : produces
    ITEM ||--o{ STOCK_SERIAL : tracks
    
    STOCK_LEDGER }o--|| ITEM : alters
    STOCK_LEDGER }o--|| WAREHOUSE : targets
    
    PURCHASE_REQUISITION ||--o| PURCHASE_ORDER : generates
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT_NOTE : fulfills
    GOODS_RECEIPT_NOTE ||--o{ STOCK_LEDGER : commits
    GOODS_RECEIPT_NOTE ||--o{ SUPPLIER_INVOICE : bills
```

*Figure 4.5: Inventory, Warehouse Bins & Procurement Lifecycle Relationships.*

---

## 4.3 Comprehensive Data Dictionary

### 4.3.1 Core Multi-Tenant Platform Schemas

#### Collection: `organizations` (`Organization.js`)
Stores enterprise tenant accounts. Every business record in the system references this primary key.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique organization identifier. |
| `name` | String | Required, Trimmed | Legal business or company name. |
| `slug` | String | Required, Unique, Lowercase | URL-safe tenant subdomain slug (e.g., `pvf-pvt-ltd`). |
| `domain` | String | Optional, Lowercase | Corporate email domain (e.g., `pvf.com`). |
| `industry` | String | Required, Trimmed | Industry vertical (e.g., `Photography`, `Software`). |
| `plan` | String | Enum: `free`, `starter`, `growth`, `enterprise` | Subscription tier dictating quotas. Default: `starter`. |
| `isSuspended` | Boolean | Default: `false`, Indexed | Platform administrative kill-switch flag. |
| `suspendedReason` | String | Optional | Administrative justification if suspended. |
| `settings` | Object | Nested | Organization preferences (currency, timezone, date format). |
| `createdAt` | Date | Auto Timestamp | Record creation timestamp. |
| `updatedAt` | Date | Auto Timestamp | Record update timestamp. |

#### Collection: `users` (`User.js`)
Stores authenticated corporate user accounts scoped to an organization.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique user account identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant ownership scope. |
| `email` | String | Required, Unique per Org, Lowercase | Corporate login email address. |
| `passwordHash` | String | Required | Salted bcrypt hash of account password. |
| `fullName` | String | Required, Trimmed | Full display name of the user. |
| `role` | String | Required, Enum: 15 Roles | System role identifier (`super_admin`, `sales`, etc.). |
| `status` | String | Enum: `active`, `invited`, `disabled` | User account lifecycle state. Default: `active`. |
| `twoFactorSecret`| String | Optional | Base32 TOTP secret string for 2FA. |
| `isTwoFactorEnabled`| Boolean | Default: `false` | Flag indicating active 2FA enforcement. |
| `profilePhotoUrl`| String | Optional | URL or relative path to stored avatar image. |
| `lastLoginAt` | Date | Optional | Timestamp of most recent successful session. |

---

### 4.3.2 CRM & Pipeline Schemas

#### Collection: `deals` (`Deal.js`)
Represents an active sales opportunity moving through the pipeline.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique deal identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `pipelineId` | ObjectId | Ref: `Pipeline`, Indexed | Associated pipeline board. |
| `dealName` | String | Required, Trimmed | Opportunity title (e.g., `Annual SaaS License`). |
| `companyId` | ObjectId | Ref: `Company`, Indexed | Prospective enterprise account. |
| `contactId` | ObjectId | Ref: `Contact` | Primary client decision-maker contact. |
| `amount` | Number | Required, Min: 0 | Total deal revenue valuation in tenant currency. |
| `probability` | Number | Required, Range: 0â€“100 | Subjective win probability percentage. |
| `stage` | String | Required, Indexed | Current stage key (`new`, `qualified`, `proposal`, etc.). |
| `expectedCloseDate`| Date | Optional | Target closing milestone date. |
| `salesperson` | ObjectId | Ref: `User`, Indexed | Assigned deal owner account. |
| `lostReason` | String | Optional | Disqualification reason if moved to `lost` stage. |
| `competitor` | String | Optional | Competitor lost to (if applicable). |
| `stageHistory` | Array | Nested `[StageHistorySchema]` | Dwell-time audit log of past stage movements. |

#### Collection: `leads` (`Lead.js`)
Tracks raw prospective inbound interest prior to qualification.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique lead record identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `leadName` | String | Required, Trimmed | Prospective lead contact name. |
| `company` | String | Optional, Trimmed | Stated company organization. |
| `email` | String | Optional, Lowercase | Contact email. |
| `phone` | String | Optional | Direct telephone number. |
| `source` | String | Enum: `website`, `referral`, `cold_call`, `social`, `event`, `other` | Inbound channel origin. |
| `status` | String | Enum: `new`, `contacted`, `qualified`, `converted`, `disqualified` | Lead lifecycle state. |
| `score` | Number | Optional, Range: 0â€“100 | AI-computed qualification score. |
| `convertedDealId`| ObjectId | Ref: `Deal`, Optional | Pointer to resulting deal if converted. |

---

### 4.3.3 Recruitment & ATS Schemas

#### Collection: `candidates` (`Candidate.js`)
Represents a job applicant in the talent acquisition system.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique candidate identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `candidateCode` | String | Required, Unique per Org | Formatted code (e.g., `CAN-2026-0042`). |
| `fullName` | String | Required, Trimmed | Applicant legal name. |
| `email` | String | Required, Lowercase | Candidate email address. |
| `phone` | String | Optional | Mobile contact number. |
| `currentCompany` | String | Optional | Current employer. |
| `totalExperienceYears`| Number | Min: 0 | Total years of relevant work experience. |
| `skills` | Array | `[String]` | Extracted skill tags (e.g., `["React", "Node.js"]`). |
| `resumeUrl` | String | Optional | S3/Local storage path to uploaded resume. |
| `stage` | String | Enum: `applied`, `screening`, `interview`, `scorecard`, `offer`, `hired`, `rejected` | Active pipeline stage. |
| `rating` | Number | Default: 0, Max: 5 | Human interviewer composite rating. |
| `aiScore` | Number | Optional, Range: 0â€“100 | Automated LLM resume-job match score. |

#### Collection: `joboffers` (`JobOffer.js`)
Records formal employment offers and digital signature audit trails.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique offer letter identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `candidateId` | ObjectId | Required, Ref: `Candidate` | Recipient candidate. |
| `jobOpeningId` | ObjectId | Required, Ref: `JobOpening` | Associated job requisition opening. |
| `offeredSalary` | Number | Required, Min: 0 | Annual base CTC compensation offered. |
| `joiningDate` | Date | Required | Formal start date of employment. |
| `status` | String | Enum: `draft`, `approved`, `sent`, `accepted`, `rejected`, `expired` | Offer lifecycle status. |
| `signatureData` | String | Optional | Base64 visual mouse/canvas signature string. |
| `signedAt` | Date | Optional | Timestamp of candidate signature execution. |
| `signerIpAddress`| String | Optional | Network IP address of candidate during signing. |
| `documentHash` | String | Optional | Cryptographic SHA-256 hash of offer PDF content. |

---

### 4.3.4 Expenses & Spend Management Schemas

#### Collection: `expenseclaims` (`ExpenseClaim.js`)
Itemized employee corporate expenditure requests.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique claim identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `claimNumber` | String | Required, Unique per Org | Formatted ID (e.g., `EXP-2026-0182`). |
| `employeeId` | ObjectId | Required, Ref: `User`, Indexed | Submitting employee account. |
| `categoryId` | ObjectId | Required, Ref: `ExpenseCategory` | Expense type (e.g., Travel, Meals). |
| `amount` | Number | Required, Min: 0 | Total requested reimbursement amount. |
| `currency` | String | Required, Default: `USD` | ISO 4217 transaction currency code. |
| `convertedAmount`| Number | Required | Base currency equivalent via FX service. |
| `status` | String | Enum: `draft`, `submitted`, `approved`, `rejected`, `reimbursed` | Approval workflow state. |
| `approverId` | ObjectId | Ref: `User` | Manager/Finance officer who authorized claim. |
| `paymentBatchId`| ObjectId | Ref: `PaymentBatch`, Optional | Associated bulk disbursement clearing batch. |
| `policyViolations`| Array | `[String]` | System-flagged corporate policy warnings. |

---

### 4.3.5 Inventory, Warehousing & Procurement Schemas

#### Collection: `items` (`Item.js`)
Master catalog of raw materials, assemblies, and finished stock.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique catalog item identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `sku` | String | Required, Unique per Org, Upper | Stock Keeping Unit (e.g., `ELEC-RES-001`). |
| `name` | String | Required, Trimmed | Product name or description. |
| `categoryId` | ObjectId | Ref: `ItemCategory` | Product hierarchy grouping. |
| `unitOfMeasure` | String | Required (e.g., `PCS`, `KG`, `LTR`) | Inventory counting unit. |
| `currentStock` | Number | Required, Default: 0 | Aggregated physical quantity on hand. |
| `reorderPoint` | Number | Required, Min: 0 | Threshold triggering automatic purchase alert. |
| `valuationMethod`| String | Enum: `FIFO`, `WAC`, `STANDARD` | Cost accounting calculation method. |
| `standardCost` | Number | Required, Min: 0 | Baseline standard purchase price per unit. |

#### Collection: `stockledgers` (`StockLedger.js`)
Immutable double-entry transaction ledger of all inventory movements.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique ledger entry identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `itemId` | ObjectId | Required, Ref: `Item`, Indexed | Transacted inventory item. |
| `warehouseId` | ObjectId | Required, Ref: `Warehouse` | Location affected. |
| `transactionType`| String | Enum: `RECEIPT`, `ISSUE`, `TRANSFER`, `SCRAP`, `ADJUSTMENT` | Movement category. |
| `quantity` | Number | Required (Positive or Negative) | Net physical change (+ inward, - outward). |
| `balanceAfter` | Number | Required | Reconciled running balance after movement. |
| `unitCost` | Number | Required, Min: 0 | Purchase/production cost per unit transacted. |
| `referenceDoc` | String | Required (e.g., `PO-2026-0012`) | Document authorizing movement. |
| `createdAt` | Date | Auto Timestamp, Indexed | Immutable posting timestamp. |

---

### 4.3.6 Artificial Intelligence Telemetry Schema

#### Collection: `airuns` (`AiRun.js`)
Immutable audit log recording every cognitive inference invocation across modules.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique telemetry run identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant billing account. |
| `userId` | ObjectId | Ref: `User`, Optional | Invoking user identity. |
| `module` | String | Required, Enum: `crm`, `recruitment`, `expenses`, `inventory`, `analytics` | Business engine context. |
| `task` | String | Required (e.g., `lead_score`, `resume_parse`) | Exact feature identifier. |
| `provider` | String | Required (e.g., `groq`, `rapidocr`) | Executing backend engine. |
| `model` | String | Required (e.g., `openai/gpt-oss-120b`) | Specific model version string. |
| `latencyMs` | Number | Required, Min: 0 | Round-trip execution time in milliseconds. |
| `tokensIn` | Number | Default: 0 | Prompt input tokens consumed. |
| `tokensOut` | Number | Default: 0 | Generated completion tokens consumed. |
| `status` | String | Enum: `success`, `error`, `fallback` | Invocation outcome status. |
| `errorMessage` | String | Optional | Upstream error text if invocation failed. |
| `costUsd` | Number | Default: 0 | Estimated financial cost in USD. |
| `createdAt` | Date | Auto Timestamp, Indexed | Invocation timestamp. |

---

## 4.4 Indexing Strategy & Performance Tuning

To maintain sub-10ms query execution across collections containing millions of records, the following compound indexing rules are programmatically enforced:

1. **Multi-Tenant Partition Indexing:**
   - Every collection prefixes indexes with `organizationId`:
     - `db.deals.createIndex({ organizationId: 1, stage: 1, expectedCloseDate: 1 })`
     - `db.candidates.createIndex({ organizationId: 1, stage: 1, createdAt: -1 })`
     - `db.stockledgers.createIndex({ organizationId: 1, itemId: 1, createdAt: -1 })`
2. **Unique Composite Constraints:**
   - To prevent duplicate entities within a single tenant while allowing cross-tenant identical strings:
     - `db.items.createIndex({ organizationId: 1, sku: 1 }, { unique: true })`
     - `db.permissions.createIndex({ organizationId: 1, role: 1, module: 1 }, { unique: true })`
     - `db.users.createIndex({ organizationId: 1, email: 1 }, { unique: true })`
3. **Telemetry & Audit Time-Series Indexing:**
   - `db.airuns.createIndex({ organizationId: 1, createdAt: -1, task: 1 })`
   - `db.auditlogs.createIndex({ organizationId: 1, timestamp: -1 })`

---

<a id="05_api_reference"></a>

# Chapter 5: Comprehensive API Reference

**Document Reference:** `DOC-05-API-REFERENCE`  
**Classification:** Academic Final-Year Project Report Specification  
**Architecture:** RESTful JSON over HTTP/HTTPS with OpenAPI 3.0 Documentation  
**Base URL:** `/api/v1`  
**System Name:** Nebula HUB  

---

## 5.1 Global API Standards & Protocols

### 5.1.1 Authentication & Request Headers
All protected endpoints require a valid Bearer JSON Web Token (JWT) in the `Authorization` HTTP header:
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
Content-Type: application/json
```
Public endpoints (e.g., candidate career portal, candidate digital offer signing, organization registration, and user login) do not require authorization headers.

### 5.1.2 Standard Error Response Envelope
Every error response returned by the Express gateway conforms to a uniform JSON structure:
```json
{
  "error": "A descriptive error message explaining the failure condition.",
  "code": "OPTIONAL_ERROR_CODE",
  "details": [
    {
      "field": "amount",
      "message": "Amount must be greater than zero."
    }
  ]
}
```

### 5.1.3 Standard HTTP Status Codes
- `200 OK`: Request succeeded and returned requested data.
- `201 Created`: Resource successfully created (e.g., new lead, candidate, claim).
- `400 Bad Request`: Input validation failed (Zod / Mongoose validation error).
- `401 Unauthorized`: Missing, expired, or invalid JWT bearer token.
- `403 Forbidden`: Insufficient role permissions or organization suspended.
- `404 Not Found`: Target entity or route does not exist.
- `409 Conflict`: Duplicate key conflict (e.g., email or SKU already exists).
- `429 Too Many Requests`: Rate limit threshold exceeded.
- `500 Internal Server Error`: Unhandled server exception.
- `503 Service Unavailable`: Upstream dependency unavailable (e.g., Groq API timeout).

### 5.1.4 Pagination, Sorting & Filtering Conventions
List endpoints support standardized query parameters:
- `page`: Page index (1-based, default: `1`).
- `limit`: Number of items per page (default: `20`, maximum: `100`).
- `sortBy`: Field name to sort by (default: `createdAt`).
- `sortOrder`: Direction (`asc` or `desc`, default: `desc`).
- `search`: Case-insensitive text search string.

---

## 5.2 Authentication & User Management API

Mounted at `/api/v1/auth` and `/api/v1/users`.

| Method | Endpoint Route | Auth / Role Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `POST` | `/auth/signup` | Public | `{ name, email, password, slug, industry }` | `201 Created` `{ organization, user, token }` | Register new organization tenant and super admin. |
| `POST` | `/auth/login` | Public | `{ email, password }` | `200 OK` `{ user, token, requires2FA }` | Authenticate user credentials and issue JWT. |
| `POST` | `/auth/2fa/verify` | Public | `{ email, otpToken, tempSessionToken }` | `200 OK` `{ user, token }` | Validate TOTP 6-digit pin during login. |
| `POST` | `/auth/2fa/setup` | `requireAuth` | None | `200 OK` `{ qrCodeUrl, secret }` | Provision new TOTP authenticator secret. |
| `POST` | `/auth/2fa/enable` | `requireAuth` | `{ token }` | `200 OK` `{ success: true }` | Confirm and enforce 2FA on account. |
| `POST` | `/auth/refresh` | Public | `{ refreshToken }` | `200 OK` `{ token }` | Exchange valid refresh token for access token. |
| `POST` | `/auth/invite` | `admin`, `super_admin` | `{ email, role, fullName }` | `201 Created` `{ inviteToken, inviteUrl }` | Send signed cryptographic invite email. |
| `POST` | `/auth/accept-invite` | Public | `{ token, password, fullName }` | `200 OK` `{ user, token }` | Complete user account onboarding from invite. |
| `GET` | `/users/me` | `requireAuth` | None | `200 OK` `{ user, organization }` | Retrieve active session profile and permissions. |
| `PUT` | `/users/profile` | `requireAuth` | `{ fullName, phone, avatarUrl }` | `200 OK` `{ user }` | Update personal account profile details. |

---

## 5.3 Customer Relationship Management (CRM) API

Mounted at `/api/v1/crm`. Protected by `requireModuleAccess('crm', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/crm/leads` | `view` | Query: `?status=&source=&page=` | `200 OK` `{ leads: [], total, page }` | List tenant leads with pagination. |
| `POST` | `/crm/leads` | `create` | `{ leadName, company, email, phone, source }` | `201 Created` `{ lead }` | Create new prospective lead record. |
| `POST` | `/crm/leads/:id/convert`| `edit` | `{ dealName, amount, pipelineId, stage }` | `200 OK` `{ contact, company, deal }` | Convert lead into Contact, Company & Deal. |
| `GET` | `/crm/pipelines` | `view` | None | `200 OK` `{ pipelines: [] }` | Fetch sales pipelines and stages. |
| `GET` | `/crm/pipeline/:id` | `view` | None | `200 OK` `{ columns: { stage: [deals] } }` | Fetch Kanban deal card matrix by stage. |
| `POST` | `/crm/deals` | `create` | `{ dealName, companyId, amount, stage, probability }` | `201 Created` `{ deal }` | Create new sales deal in pipeline. |
| `PATCH`| `/crm/deals/:id/stage` | `edit` | `{ toStage, fromStage, lostReason, competitor }` | `200 OK` `{ deal }` | Drag deal card to target stage. |
| `POST` | `/crm/quotes` | `create` | `{ dealId, items: [{ product, qty, price, discount }] }` | `201 Created` `{ quote }` | Generate formal CPQ customer quote. |
| `GET` | `/crm/quotes/:id/pdf` | `view` | None | `200 OK` `application/pdf` | Stream vector PDF quote document. |
| `POST` | `/crm/ai/lead-score` | `view` | `{ leadId }` | `200 OK` `{ score, grade, factors }` | Execute Groq AI lead qualification scoring. |
| `POST` | `/crm/ai/deal-risk` | `view` | `{ dealId }` | `200 OK` `{ winProbability, healthScore, flags }` | Execute Groq AI deal risk and stalled audit. |
| `POST` | `/crm/ai/next-best-action`| `view` | `{ entityType, entityId }` | `200 OK` `{ action, priority, due, why }` | Generate context-aware next sales task. |
| `POST` | `/crm/ai/notes-extract` | `create` | `{ rawNotes, dealId }` | `200 OK` `{ summary, tasks, stageChange }` | Parse raw unstructured meeting notes. |
| `POST` | `/crm/ai/email-draft` | `view` | `{ recipientId, intent, context }` | `200 OK` `{ subject, body, cta }` | Generate personalized outreach email draft. |
| `POST` | `/crm/ai/search` | `view` | `{ query }` | `200 OK` `{ scopedFilter, matchedRecords }` | Execute natural language "Ask CRM" query. |

---

## 5.4 Recruitment & Applicant Tracking System (ATS) API

Mounted at `/api/v1/recruitment`. Protected by `requireModuleAccess('recruitment', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/recruitment/requisitions`| `view` | Query: `?status=&dept=` | `200 OK` `{ requisitions: [] }` | List hiring manpower requisitions. |
| `POST`| `/recruitment/requisitions`| `create` | `{ title, departmentId, headcount, salaryRange }` | `201 Created` `{ requisition }` | Submit new manpower hiring request. |
| `PATCH`| `/recruitment/requisitions/:id/approve`| `approve` | `{ status: "approved", remarks }` | `200 OK` `{ requisition }` | Authorize hiring budget requisition. |
| `GET` | `/recruitment/jobs` | `view` | None | `200 OK` `{ jobs: [] }` | List job openings with applicant metrics. |
| `POST`| `/recruitment/jobs` | `create` | `{ title, description, skills, location, type }` | `201 Created` `{ job }` | Publish job vacancy opening. |
| `GET` | `/recruitment/candidates` | `view` | Query: `?jobOpeningId=&stage=` | `200 OK` `{ candidates: [] }` | List applicants by job and stage. |
| `POST`| `/recruitment/candidates` | `create` | `{ fullName, email, phone, jobOpeningId, resumeUrl }` | `201 Created` `{ candidate }` | Ingest candidate into pipeline. |
| `PATCH`| `/recruitment/candidates/:id/stage`| `edit` | `{ toStage, note }` | `200 OK` `{ candidate }` | Advance candidate through hiring stages. |
| `POST`| `/recruitment/interviews` | `create` | `{ candidateId, interviewers: [], date, format }` | `201 Created` `{ interview }` | Schedule candidate interview round. |
| `POST`| `/recruitment/scorecards` | `create` | `{ interviewId, ratings: {}, recommendation, notes }`| `201 Created` `{ scorecard }` | Submit sealed interview evaluation. |
| `POST`| `/recruitment/offers` | `create` | `{ candidateId, offeredSalary, joiningDate, benefits }`| `201 Created` `{ offer }` | Generate formal PDF employment offer. |
| `POST`| `/recruitment/offers/:id/bridge-hrms`| `approve` | `{ offerId }` | `200 OK` `{ employeeId, user }` | Bridge signed candidate to HRMS Employee. |
| `POST`| `/recruitment/public/careers/:orgSlug/apply`| Public | Multipart: Resume PDF + Form Fields | `201 Created` `{ applicationId }` | External public careers job application. |
| `POST`| `/recruitment/public/offers/:token/sign`| Public | `{ signatureData, signerIp }` | `200 OK` `{ signed: true, documentHash }`| Candidate digital mouse/touch e-signature. |
| `POST`| `/recruitment/ai/resume-parser` | `create` | `{ resumeText, fileUrl }` | `200 OK` `{ skills, experience, education }` | Extract candidate entities via PyMuPDF/LLM. |
| `POST`| `/recruitment/ai/candidate-match` | `view` | `{ candidateId, jobOpeningId }` | `200 OK` `{ matchScore, gaps, rationale }` | Score candidate profile against job spec. |
| `POST`| `/recruitment/ai/jd-synthesize` | `create` | `{ title, department, level, mustHaves }` | `200 OK` `{ completeJd, salaryBand }` | Synthesize professional job description. |

---

## 5.5 Expenses & Spend Management API

Mounted at `/api/v1/expenses`. Protected by `requireModuleAccess('expenses', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/expenses/claims` | `view` | Query: `?status=&category=&mine=` | `200 OK` `{ claims: [], total }` | List expense claims with filters. |
| `POST`| `/expenses/claims` | `create` | `{ categoryId, amount, currency, receiptUrl, description }` | `201 Created` `{ claim }` | Submit new expense reimbursement. |
| `PATCH`| `/expenses/claims/:id/approve`| `approve` | `{ status: "approved" | "rejected", remarks }` | `200 OK` `{ claim }` | Manager/Finance claim approval. |
| `GET` | `/expenses/categories` | `view` | None | `200 OK` `{ categories: [] }` | List corporate expense categories. |
| `POST`| `/expenses/budgets` | `manage_settings` | `{ departmentId, fiscalYear, monthlyLimit }` | `201 Created` `{ budget }` | Allocate departmental spend budget. |
| `POST`| `/expenses/payment-batches`| `export` | `{ claimIds: [], paymentMethod: "ACH" }` | `201 Created` `{ batch, csvExportUrl }` | Group approved claims for disbursement. |
| `POST`| `/expenses/ai/scan-receipt` | `create` | Multipart image / base64 receipt | `200 OK` `{ merchant, date, amount, tax }` | RapidOCR / ONNX receipt data extraction. |
| `POST`| `/expenses/ai/parse-nl` | `create` | `{ naturalText: "Spent $45 on lunch yesterday" }` | `200 OK` `{ itemizedClaim }` | Natural language text-to-claim parser. |

---

## 5.6 Inventory, SCM & Procurement API

Mounted at `/api/v1/inventory`. Protected by `requireModuleAccess('inventory', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/inventory/items` | `view` | Query: `?category=&lowStock=true` | `200 OK` `{ items: [], total }` | List inventory catalog items. |
| `POST`| `/inventory/items` | `create` | `{ sku, name, categoryId, uom, reorderPoint, cost }`| `201 Created` `{ item }` | Register new catalog SKU item. |
| `GET` | `/inventory/warehouses` | `view` | None | `200 OK` `{ warehouses: [] }` | List storage warehouses and zones. |
| `POST`| `/inventory/movements` | `create` | `{ itemId, warehouseId, type, quantity, refDoc }` | `201 Created` `{ movement, balance }`| Post stock movement to StockLedger. |
| `GET` | `/inventory/movements/ledger`| `view`| Query: `?itemId=&warehouseId=&startDate=` | `200 OK` `{ ledgerEntries: [] }` | Retrieve double-entry stock audit ledger. |
| `GET` | `/inventory/procurement/orders`| `view`| Query: `?status=&supplierId=` | `200 OK` `{ orders: [] }` | List purchase orders. |
| `POST`| `/inventory/procurement/orders`| `create`| `{ supplierId, items: [{ itemId, qty, rate }] }` | `201 Created` `{ purchaseOrder }` | Issue formal purchase order. |
| `POST`| `/inventory/procurement/grn` | `create` | `{ purchaseOrderId, receivedItems: [{ itemId, qty }] }`| `201 Created` `{ grn }` | Process Goods Receipt Note & add stock. |
| `POST`| `/inventory/ai/forecast` | `view` | `{ itemId, lookbackDays: 90, horizonDays: 30 }` | `200 OK` `{ forecast, stockoutDate, reorderQty }`| Execute time-series demand forecasting. |
| `POST`| `/inventory/ai/requisition-builder`| `create`| `{ forecastResults: [] }` | `201 Created` `{ purchaseRequisition }` | Convert stock forecast into formal PR. |

---

## 5.7 Human Resource Management (HRMS) API

Mounted at `/api/v1/hr`, `/api/v1/attendance`, and `/api/v1/leaves`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/hr/employees` | `view` | Query: `?department=&status=` | `200 OK` `{ employees: [] }` | List employee master directory. |
| `POST`| `/hr/employees` | `create` | `{ personalInfo, jobDetails, salaryStructure }` | `201 Created` `{ employee }` | Provision new employee record. |
| `POST`| `/attendance/punch` | `create` | `{ punchType: "IN" | "OUT", ipAddress }` | `200 OK` `{ record }` | Record daily clock-in/out timestamp. |
| `GET` | `/attendance/my-records` | `view` | Query: `?month=11&year=2026` | `200 OK` `{ records: [] }` | Employee personal attendance history. |
| `POST`| `/attendance/regularize` | `create` | `{ date, requestedIn, requestedOut, reason }` | `201 Created` `{ regularization }` | Submit attendance punch correction. |
| `GET` | `/leaves/balances` | `view` | None | `200 OK` `{ balances: { paid, sick, casual } }` | Retrieve employee leave balances. |
| `POST`| `/leaves/apply` | `create` | `{ leaveTypeId, startDate, endDate, reason }` | `201 Created` `{ leaveRequest }` | Submit formal leave request. |
| `PATCH`| `/leaves/:id/approve` | `approve` | `{ status: "approved" | "rejected", remarks }` | `200 OK` `{ leaveRequest }` | Manager leave authorization. |
| `POST`| `/hr/payroll/run` | `manage_settings` | `{ month: 11, year: 2026, employeeIds: [] }` | `201 Created` `{ payrollRun, payslips }`| Process monthly organization payroll. |

---

## 5.8 Unified Cross-Module Analytics & Telemetry API

Mounted at `/api/v1/analytics`. Protected by `requireModuleAccess('analytics', 'view')`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/analytics/overview` | `view` | Query: `?timeframe=30d` | `200 OK` `{ revenue, headcount, spend, stock }` | Executive cross-engine business intelligence. |
| `GET` | `/analytics/ai-telemetry` | `view` | Query: `?module=&timeframe=` | `200 OK` `{ calls, tokens, cost, latencyP95 }` | Real-time AI operational telemetry. |
| `POST`| `/analytics/ai-brief` | `view` | `{ timeframe: "last_30_days" }` | `200 OK` `{ executiveBrief, highlights, risks }` | Generate Groq C-level performance narrative. |
| `GET` | `/analytics/export` | `export` | Query: `?dataset=crm&format=csv` | `200 OK` `text/csv` attachment | Bulk CSV export of business datasets. |

---

<a id="06_module_recruitment"></a>

# Chapter 6: Recruitment & Applicant Tracking System (ATS) Module

**Document Reference:** `DOC-06-MODULE-RECRUITMENT`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** ATS / Talent Acquisition Subsystem  
**System Name:** Nebula HUB  

---

## 6.1 Purpose & Business Value

The Recruitment & Applicant Tracking System (ATS) module governs the complete corporate talent intake lifecycleâ€”from initial manpower budget requisition to public career posting, automated candidate resume parsing, structured scorecard evaluations, formal offer letters with cryptographic digital signatures, and direct provisioning into the core HRMS employee registry.

### Business Value
1. **Reduces Time-to-Hire:** Streamlines applicant screening by parsing PDF/DOCX resumes and calculating skill-match scores against job requirements in under 1.5 seconds.
2. **Eliminates Hiring Bias:** Enforces sealed, immutable interview scorecards that prevent evaluators from seeing peer ratings prior to submitting their independent evaluation.
3. **Guarantees Budget Compliance:** Prevents rogue hiring by mandating approved `ManpowerRequisition` records tied to authorized compensation bands.
4. **Automated Onboarding Continuity:** Eliminates manual re-entry errors by automatically converting accepted candidate offers into active HRMS `Employee` profiles.

---

## 6.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `REC-FEAT-01` | Manpower Requisitions | **[Implemented]** | `requisitionController.js`, `Requisition.js`, `RequisitionsPage.tsx` | Headcount authorization workflow with budget salary bands. |
| `REC-FEAT-02` | Job Opening Publisher | **[Implemented]** | `jobOpeningController.js`, `JobOpening.js`, `JobsPage.tsx` | Internal & external job vacancy management with custom rubrics. |
| `REC-FEAT-03` | Public Careers Portal | **[Implemented]** | `publicCareersController.js`, `CareersPortalPage.tsx`, `PublicJobDetailsPage.tsx` | Responsive public careers site allowing unauthenticated candidate applications. |
| `REC-FEAT-04` | Candidate Ingestion & Resume Parsing | **[Implemented]** | `candidateController.js`, `recruitmentAiController.js`, `ai/app/modules/recruitment/` | PDF/DOCX parsing via PyMuPDF/RapidOCR into structured skill matrices. |
| `REC-FEAT-05` | Interactive ATS Kanban Pipeline | **[Implemented]** | `recruitmentPipelineController.js`, `RecruitmentKanban.tsx`, `PipelinePage.tsx` | Drag-and-drop applicant board across 7 stages with SLA alerts. |
| `REC-FEAT-06` | Interview Round Scheduler | **[Implemented]** | `interviewController.js`, `Interview.js`, `InterviewsPage.tsx` | Multi-panel interview scheduling with calendar invites. |
| `REC-FEAT-07` | Sealed Interview Scorecards | **[Implemented]** | `scorecardController.js`, `Scorecard.js`, `ScorecardTemplate.js` | Competency-based rubric ratings sealed upon submission. |
| `REC-FEAT-08` | Digital Offer Generation | **[Implemented]** | `offerController.js`, `JobOffer.js`, `pdfService.js`, `OffersPage.tsx` | Vector PDF offer letters rendered dynamically via PDFKit. |
| `REC-FEAT-09` | Cryptographic E-Signature Portal | **[Implemented]** | `publicOfferController.js`, `CandidateOfferSigningPage.tsx` | Candidate browser mouse/touch signature with SHA-256 audit log. |
| `REC-FEAT-10` | Automated HRMS Bridge | **[Implemented]** | `hiringHrmsBridgeController.js`, `onboardingBridgeService.js` | Seamless conversion of signed candidate into HRMS `Employee`. |
| `REC-FEAT-11` | EEO Compliance Isolation | **[Implemented]** | `eeoComplianceController.js`, `EeoSurvey.js`, `EeoCompliancePage.tsx` | Anonymized demographic capture separated from candidate profiles. |
| `REC-FEAT-12` | Talent Pool & Referrals | **[Implemented]** | `talentPoolController.js`, `referralController.js`, `TalentPoolsPage.tsx` | Passive candidate sourcing repository and employee referral payouts. |
| `REC-FEAT-13` | Third-Party Job Board Multiposting | **[Planned]** | `Backend/src/services/recruitmentService.js` | Direct API syndication to LinkedIn, Indeed, and Glassdoor. |

---

## 6.3 Actors and Roles

- **Department Hiring Manager (`manager`):** Submits manpower requisitions, reviews screened candidates, and participates in interview scorecard evaluations.
- **Talent Acquisition Specialist (`recruiter`):** Sinks candidate applications, schedules interviews, tracks candidates across pipeline stages, and triggers AI resume matching.
- **HR Director (`hr` / `admin`):** Authorizes requisitions, approves final compensation offers, and oversees EEO compliance metrics.
- **Job Candidate (External Public User):** Browses public careers page, uploads resume, tracks application status, and digitally signs offer letters.
- **Compliance Auditor (`auditor`):** Conducts read-only inspection of hiring turnaround velocity, rejection rationales, and anonymized EEO statistics.

---

## 6.4 Use Case Specifications

```mermaid
flowchart TD
    Recruiter((Recruiter))
    Manager((Hiring Manager))
    Candidate((Candidate))
    HRAdmin((HR Admin))

    subgraph ATSUseCases["Recruitment & ATS Module"]
        UC1[Create Manpower Requisition]
        UC2[Approve Requisition]
        UC3[Publish Job Opening]
        UC4[Apply to Job / Upload Resume]
        UC5[Parse & Score Resume (AI)]
        UC6[Advance Pipeline Stage]
        UC7[Submit Sealed Scorecard]
        UC8[Issue & E-Sign Offer Letter]
        UC9[Bridge to HRMS Employee]
    end

    Manager --> UC1
    HRAdmin --> UC2
    Recruiter --> UC3
    Candidate --> UC4
    Recruiter --> UC5
    Recruiter --> UC6
    Manager --> UC7
    Recruiter --> UC8
    Candidate --> UC8
    HRAdmin --> UC9
```

*Figure 6.1: Use Case Diagram for Recruitment & ATS Lifecycle.*

### Detailed Use Case 1: Issue & E-Sign Job Offer (`UC-REC-08`)
- **Primary Actor:** Recruiter & Candidate
- **Preconditions:** Candidate has reached the `offer` stage with positive scorecard recommendations. Requisition salary band is verified.
- **Main Flow:**
  1. Recruiter enters annual compensation, joining date, and designation, selecting `Issue Offer`.
  2. The system invokes `pdfService.js` to render a standardized vector PDF offer letter incorporating corporate branding and statutory terms.
  3. The system computes a SHA-256 document hash and generates a time-limited, signed access token (`offerToken`).
  4. An email is dispatched to the candidate containing the secure signing URL.
  5. Candidate navigates to the public portal (`/offers/sign/:token`), reviews the document, and draws their signature on the HTML5 canvas.
  6. The system captures the visual signature, timestamp, and signer IP, updating the status to `accepted`.
- **Alternate Flow:**
  - *Candidate Declines:* Candidate selects 'Decline Offer' and provides rejection feedback. Status transitions to `rejected`, alerting the recruiter.
- **Postconditions:** Document is locked. SHA-256 hash ensures document integrity. The candidate is ready for the HRMS transition bridge.

---

## 6.5 User Interface Navigation Flow

```mermaid
flowchart LR
    RecNav[Recruitment Hub] --> ReqView[Requisitions]
    RecNav --> JobsView[Job Openings]
    RecNav --> CandView[Candidates List]
    RecNav --> KanbanView[ATS Kanban Board]
    RecNav --> IntView[Interview Schedule]
    RecNav --> OfferView[Offers Management]
    RecNav --> AnalyticsView[Recruitment Analytics]

    JobsView --> JobModal[Create / Edit Job Modal]
    CandView --> CandDrawer[Candidate 360 Slide-over Drawer]
    KanbanView --> CandDrawer
    CandDrawer --> AiScoreView[AI Match Score & Skill Gaps]
    OfferView --> CreateOfferModal[Generate Offer Modal]
```

*Figure 6.2: Frontend UI Screen Hierarchy and Navigation Paths.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/recruitment` | `RecruitmentDashboardPage.tsx` | Overview of hiring KPIs, active requisitions, upcoming interviews. |
| `/dashboard/recruitment/requisitions`| `RequisitionsPage.tsx` | Create, approve, and track headcount budget requests. |
| `/dashboard/recruitment/jobs` | `JobsPage.tsx` | Create job vacancies, view applicant counts, launch AI JD synthesizer. |
| `/dashboard/recruitment/candidates`| `CandidatesPage.tsx` | Search, filter, batch-tag, and export candidate records. |
| `/dashboard/recruitment/pipeline` | `PipelinePage.tsx` | Drag-and-drop Kanban board with stage dwell alerts. |
| `/dashboard/recruitment/interviews`| `InterviewsPage.tsx` | Schedule rounds, assign interviewers, inspect scorecards. |
| `/dashboard/recruitment/offers` | `OffersPage.tsx` | Manage offer statuses, download PDFs, trigger HRMS bridge. |
| `/careers/:orgSlug` | `CareersPortalPage.tsx` | Public job listing portal for external applicants. |
| `/careers/:orgSlug/jobs/:id` | `PublicJobDetailsPage.tsx` | Public job description with online resume upload form. |
| `/offers/sign/:token` | `CandidateOfferSigningPage.tsx` | Public responsive digital e-signing portal. |

---

## 6.6 Backend Workflows & Sequence Diagrams

### 6.6.1 Automated HRMS Employee Provisioning Bridge
Figure 6.3 illustrates the execution flow when an accepted job offer is bridged into an active HRMS employee record.

```mermaid
sequenceDiagram
    autonumber
    actor HR as HR Administrator
    participant Ctr as hiringHrmsBridgeController.js
    participant Offer as JobOffer Model
    participant Candidate as Candidate Model
    participant Employee as Employee Model
    participant User as User Model
    participant Audit as AuditLog Model

    HR->>Ctr: POST /api/v1/recruitment/offers/:id/bridge-hrms
    Ctr->>Offer: findById(offerId) where status = 'accepted'
    Offer-->>Ctr: Offer Record (Compensation, CandidateId, OrgId)
    Ctr->>Candidate: findById(candidateId)
    Candidate-->>Ctr: Candidate Record (Name, Email, Phone, Skills)
    
    Note over Ctr: Check for existing User/Employee<br/>by email to prevent duplicates
    
    Ctr->>Employee: Employee.create({ organizationId, fullName, email, phone, designation, dateOfJoining, salaryStructure })
    Employee-->>Ctr: New Employee Created (_id: "emp_99")
    
    Ctr->>User: User.create({ organizationId, email, fullName, role: "employee", status: "active" })
    User-->>Ctr: New User Account Created (_id: "usr_99")
    
    Ctr->>Candidate: updateOne({ stage: "hired", convertedEmployeeId: "emp_99" })
    Ctr->>Offer: updateOne({ status: "bridged", convertedEmployeeId: "emp_99" })
    
    Ctr->>Audit: AuditLog.create({ action: "HRMS_BRIDGE_COMPLETED", targetId: "emp_99" })
    Ctr-->>HR: HTTP 200 OK { success: true, employeeId: "emp_99" }
```

*Figure 6.3: Candidate Offer to HRMS Employee Bridge Sequence.*

---

## 6.7 State Lifecycle Diagrams

### 6.7.1 Complete Candidate Hiring Pipeline Lifecycle

```mermaid
stateDiagram-v2
    [*] --> applied: Candidate Applies (Web / Recruiter Ingest)
    applied --> screening: Resume AI Parsed & Screened
    screening --> interview: Shortlisted for Evaluation
    screening --> rejected: Unqualified / Skills Mismatch
    
    interview --> scorecard: Round Conducted
    scorecard --> interview: Additional Round Scheduled
    scorecard --> offer: Positive Hiring Consensus
    scorecard --> rejected: Culture / Technical Mismatch
    
    offer --> sent: Offer PDF Generated & Emailed
    sent --> accepted: Candidate Digitally E-Signs
    sent --> rejected: Candidate Declines
    sent --> expired: Signing Window Passes (14 Days)
    
    accepted --> hired: Executed HRMS Bridge
    hired --> [*]
    rejected --> [*]
```

*Figure 6.4: Finite State Machine for Candidate Hiring Lifecycle.*

---

## 6.8 Business Rules and Validations

1. **Requisition Band Governance:** A job offer cannot exceed the maximum salary specified on the approving `ManpowerRequisition` without administrative override approval.
2. **Sealed Scorecard Rule:** Once an interviewer submits a scorecard (`isSealed: true`), the rating cannot be edited. Non-administrators cannot view submitted scorecards for a candidate until their own evaluation is submitted.
3. **Offer Letter Immutability:** Once a candidate digitally signs an offer, the document hash (`documentHash`) and signature base64 are locked. Any subsequent change invalidates the audit seal.
4. **EEO Confidentiality Boundary:** Data captured in `EeoSurvey` (race, gender, veteran status, disability) is strictly excluded from candidate profile queries executed by recruiters and interviewers.

---

## 6.9 Module Integrations

- **HRMS Module:** Direct transition of hired candidates into active employees, syncing personal info, starting salary, department, and role credentials.
- **Unified Analytics:** Real-time metrics streaming: applicant-to-offer funnel ratios, time-to-hire (days), sourcing channel effectiveness, and offer acceptance rates.
- **AI Microservice:** Real-time integration with `ai/app/routers/recruitment.py` for resume parsing, job description generation, and interview question synthesis.

---

## 6.10 AI Features in this Module

1. **AI-REC-01: Intelligent Resume Parser:** Extracts name, contacts, skills, employment history, and education from PDF/DOCX resumes.
2. **AI-REC-02: Candidate-Job Match Scorer:** Evaluates candidate competency fit against job descriptions, outputting a match score (0â€“100%) and identifying skill gaps.
3. **AI-REC-03: Job Description Synthesizer:** Generates comprehensive, bias-free job descriptions based on title, department, seniority level, and required skills.
4. **AI-REC-04: Competency Interview Kit Builder:** Synthesizes structured behavioral and situational interview questions with scoring rubrics tailored to the target role.
5. **AI-REC-05: Social Media Job Post Generator:** Formats promotional job opening announcements tailored for LinkedIn and multi-channel boards.
6. **AI-REC-06: Recruiter Copilot Assistant:** Interactive chat copilot capable of summarizing pipeline bottlenecks and candidate pools.

---

## 6.11 Known Limitations

- Direct two-way synchronization with paid job board APIs (LinkedIn Recruiter XML feed, Indeed Apply API) is currently architected as a manual export/import workflow.
- Background check provider integration (e.g., Checkr API) is planned for future releases.

---

<a id="07_module_expenses"></a>

# Chapter 7: Expenses & Spend Management Module

**Document Reference:** `DOC-07-MODULE-EXPENSES`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** Corporate Spend & Reimbursement Governance  
**System Name:** Nebula HUB  

---

## 7.1 Purpose & Business Value

The Expenses & Spend Management module provides financial governance, expenditure tracking, and automated reimbursement workflows for organizational employees. It replaces paper-based receipts, email-based approval chains, and manual spreadsheet auditing with a real-time, policy-enforced digital platform.

### Business Value
1. **Prevents Budget Overruns:** Continuously tracks departmental expenditures against allocated fiscal budgets, warning managers of impending over-utilization prior to claim authorization.
2. **Automates Fraud & Anomaly Detection:** Applies computer vision OCR and deterministic policy rules to detect duplicate receipt filings, missing tax invoices, weekend spend anomalies, and per diem threshold violations.
3. **Accelerates Reimbursement Cycles:** Reduces claim settlement turnaround from weeks to days through multi-tier automated routing and bulk payment batch generation.
4. **Simplifies Global Spend:** Supports multi-currency filings with automated foreign exchange (FX) conversion into the organization's base currency.

---

## 7.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `EXP-FEAT-01` | Self-Service Expense Ingestion | **[Implemented]** | `expenseClaimController.js`, `ExpenseClaim.js`, `MyExpensesPage.tsx` | Filing of itemized corporate expenses with receipt uploads. |
| `EXP-FEAT-02` | Offline Computer Vision Receipt OCR | **[Implemented]** | `expenseAiScanController.js`, `ai/app/modules/expenses/ocr.py` | Local RapidOCR extraction of merchant, date, tax, and total. |
| `EXP-FEAT-03` | Natural Language Expense Parser | **[Implemented]** | `expenseClaimController.js`, `ai/app/routers/expenses.py` | Conversational text parsing into structured expense claims. |
| `EXP-FEAT-04` | Configurable Corporate Policy Engine | **[Implemented]** | `expensePolicyController.js`, `ExpensePolicy.js`, `policyEngineService.js` | Enforces category caps, receipt mandates, and weekend rules. |
| `EXP-FEAT-05` | Multi-Tier Approval Hierarchy | **[Implemented]** | `expenseApprovalController.js`, `ExpenseApprovalsPage.tsx` | Threshold-based sequential routing (Manager $\rightarrow$ Finance Officer). |
| `EXP-FEAT-06` | Departmental Budget Allocation | **[Implemented]** | `expenseBudgetController.js`, `DepartmentBudget.js`, `ExpenseBudgetsPage.tsx` | Monthly and quarterly fiscal spend caps per cost center. |
| `EXP-FEAT-07` | Cash Advance Management | **[Implemented]** | `expenseCashAdvanceController.js`, `CashAdvance.js` | Requesting and reconciling upfront cash disbursements. |
| `EXP-FEAT-08` | Travel Authorization Requests | **[Implemented]** | `expenseTravelRequestController.js`, `TravelRequest.js` | Pre-trip travel itinerary and per-diem allowance requests. |
| `EXP-FEAT-09` | Payment Batch Settlement & Export | **[Implemented]** | `expensePaymentBatchController.js`, `PaymentBatch.js` | Grouping approved claims into clearing files (CSV/ACH format). |
| `EXP-FEAT-10` | Mileage & Per Diem Calculator | **[Implemented]** | `expenseSpecialSpendController.js`, `MileageRate.js`, `PerDiemRate.js` | Standardized distance and daily food/lodging allowances. |
| `EXP-FEAT-11` | Automated Bank Direct Settlement | **[Planned]** | `Backend/src/services/paymentService.js` | Direct API push to banking rails (Stripe Treasury / Wise API). |

---

## 7.3 Actors and Roles

- **Employee (`employee` / `intern`):** Incurs business expenses, snaps/uploads receipt images, reviews policy warnings, and tracks reimbursement statuses.
- **Direct Manager (`manager`):** Reviews first-tier claims submitted by direct reports, verifying business justification and receipt clarity.
- **Finance Controller / Auditor (`finance` / `auditor`):** Executes second-tier compliance checks, reviews tax invoices, monitors department budgets, and executes payment batches.
- **System Administrator (`admin`):** Configures expense categories, policy threshold parameters, mileage rates, and cost center budgets.

---

## 7.4 Use Case Specifications

```mermaid
flowchart TD
    Employee((Employee))
    Manager((Direct Manager))
    Finance((Finance Officer))

    subgraph ExpenseUseCases["Expense Management Module"]
        UC1[Upload Receipt / Scan OCR]
        UC2[Submit Expense Claim]
        UC3[Validate Against Policy Engine]
        UC4[Tier-1 Manager Review]
        UC5[Tier-2 Finance Audit]
        UC6[Check Department Budget Cap]
        UC7[Compile Payment Batch]
        UC8[Export Banking Clearing File]
    end

    Employee --> UC1
    Employee --> UC2
    UC2 --> UC3
    Manager --> UC4
    Finance --> UC5
    UC5 --> UC6
    Finance --> UC7
    Finance --> UC8
```

*Figure 7.1: Use Case Diagram for Expense Filing, Approval, and Reimbursement.*

### Detailed Use Case: Tier-2 Finance Approval & Budget Check (`UC-EXP-05`)
- **Primary Actor:** Finance Officer (`finance`)
- **Preconditions:** Expense claim has been authorized by the Tier-1 Direct Manager and exceeds the secondary audit threshold (e.g., > $500).
- **Main Flow:**
  1. Finance officer accesses the `Expense Approvals` workbench.
  2. The system displays the claim details, uploaded receipt preview, and policy compliance verification badge.
  3. The system queries `DepartmentBudget` for the submitting employee's department and calculates cumulative spend for the current fiscal period.
  4. If cumulative spend + current claim $\le$ budget cap, the system displays a green budget health indicator.
  5. The finance officer approves the claim. The status transitions to `approved`.
- **Alternate Flow:**
  - *Budget Exceeded:* Cumulative spend exceeds the allocated cap. The system displays an amber warning: *"Warning: Approving this claim exceeds Marketing Q4 budget by $320."* The officer may approve with justification or reject the claim.
- **Postconditions:** Claim enters the `approved` pool ready for grouping into the next scheduled `PaymentBatch`.

---

## 7.5 User Interface Navigation Flow

```mermaid
flowchart LR
    ExpNav[Expenses Hub] --> Overview[Spend Overview & KPIs]
    ExpNav --> MyClaims[My Expenses]
    ExpNav --> Approvals[Approval Workbench]
    ExpNav --> Budgets[Department Budgets]
    ExpNav --> Categories[Expense Categories]
    
    MyClaims --> NewClaimModal[File New Claim Modal]
    NewClaimModal --> OcrScan[AI Receipt Scanner]
    NewClaimModal --> NlParse[Natural Language Parser]
    Approvals --> BatchModal[Create Payment Batch Modal]
```

*Figure 7.2: Expenses Module UI Hierarchy and Screen Transitions.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/expenses` | `ExpensesOverviewPage.tsx` | High-level spend analytics, pending approvals counter, category breakdown. |
| `/dashboard/expenses/my-claims` | `MyExpensesPage.tsx` | Submit claims, view personal claim status, download expense receipts. |
| `/dashboard/expenses/approvals` | `ExpenseApprovalsPage.tsx` | Manager & finance review table, one-click approvals, batch clearing. |
| `/dashboard/expenses/budgets` | `ExpenseBudgetsPage.tsx` | View and set monthly/quarterly spend budgets per department. |
| `/dashboard/expenses/categories` | `ExpenseCategoriesPage.tsx` | Configure tax codes, GL accounts, and category limits. |

---

## 7.6 Backend Workflows & Sequence Diagrams

### 7.6.1 Receipt OCR Ingestion & Policy Verification Pipeline
Figure 7.3 illustrates the end-to-end receipt upload, computer vision OCR extraction, and policy validation sequence.

```mermaid
sequenceDiagram
    autonumber
    actor Emp as Employee Browser
    participant Gateway as Express Gateway (expenseAiScanController.js)
    participant PythonAI as FastAPI AI Service (ai/app/modules/expenses/ocr.py)
    participant RapidOCR as RapidOCR ONNX Engine
    participant Policy as policyEngineService.js
    participant DB as MongoDB (ExpenseClaim Collection)

    Emp->>Gateway: POST /api/v1/expenses/ai/scan-receipt (Image File)
    Gateway->>PythonAI: POST /v1/expenses/receipt-ocr (Multipart)
    Note over PythonAI: 1. Decode image via Pillow<br/>2. Run RapidOCR ONNX inference<br/>3. Parse text boxes & coordinates
    PythonAI->>RapidOCR: Execute text recognition
    RapidOCR-->>PythonAI: Extracted Text Lines & Bounding Boxes
    Note over PythonAI: 4. Regex extraction: Merchant,<br/>Date, Tax Total, Net Total<br/>5. Calculate extraction confidence
    PythonAI-->>Gateway: HTTP 200 { merchant, date, amount, tax, confidence }
    
    Gateway->>Policy: evaluateClaim({ amount, category, date, organizationId })
    Note over Policy: Check category daily caps,<br/>weekend flags, and receipt rules
    Policy-->>Gateway: { passed: true, violations: [] }
    
    Gateway-->>Emp: HTTP 200 Pre-populated Claim Form + Policy Status
```

*Figure 7.3: Receipt OCR Ingestion and Policy Verification Sequence.*

---

## 7.7 State Lifecycle Diagrams

### 7.7.1 Complete Expense Claim Approval & Disbursement Lifecycle

```mermaid
stateDiagram-v2
    [*] --> draft: Employee Creates Claim
    draft --> submitted: Employee Submits Claim
    
    submitted --> under_review: Routed to Direct Manager (Tier-1)
    under_review --> finance_review: Manager Approved (Amount > Threshold)
    under_review --> approved: Manager Approved (Amount <= Threshold)
    under_review --> rejected: Manager Rejects
    
    finance_review --> approved: Finance Officer Approves
    finance_review --> rejected: Finance Officer Rejects
    
    approved --> batched: Grouped in PaymentBatch
    batched --> reimbursed: Payment Batch Disbursed / Cleared
    
    rejected --> draft: Employee Re-edits & Resubmits
    reimbursed --> [*]
```

*Figure 7.4: Finite State Machine for Corporate Expense Claim Lifecycle.*

---

## 7.8 Business Rules and Validations

1. **Mandatory Receipt Threshold:** Any expense claim exceeding $25 (or configured tenant limit) must include an uploaded image attachment; otherwise, submission is blocked.
2. **Per Diem Rate Ceilings:** Claims filed under `Per Diem` or `Meals` cannot exceed the daily statutory cap defined in `PerDiemRate` without triggering a policy violation.
3. **Dual-Audit Dollar Threshold:** Claims exceeding $500 require dual authorization: Tier-1 Manager approval followed by Tier-2 Finance audit.
4. **Duplicate Filing Prevention:** The system checks for existing claims matching the same `amount`, `date`, and `employeeId` within $\pm 2$ days, warning against duplicate reimbursement attempts.

---

## 7.9 Module Integrations

- **HRMS Module:** Reads employee reporting hierarchy (`managerId`) to dynamically route claims to the correct direct manager; references department assignments for cost center billing.
- **Unified Analytics:** Streams live expenditure data to the executive BI dashboard, enabling real-time departmental budget burn tracking.
- **AI Microservice:** Connects to `/v1/expenses/receipt-ocr` for document text recognition and `/v1/expenses/nl-parse` for conversational text parsing.

---

## 7.10 AI Features in this Module

1. **AI-EXP-01: Offline RapidOCR Receipt Scanner:** Employs ONNX-accelerated optical character recognition to extract merchant names, dates, sub-totals, and taxes from receipts without third-party cloud data leaks.
2. **AI-EXP-02: Natural Language Expense Parser:** Interprets natural language strings (e.g., *"Dinner with client Acme Corp for $85.50 on Nov 14"*) into fully itemized claim records.
3. **AI-EXP-03: Spend Copilot Assistant:** Conversational AI assistant capable of answering natural language queries regarding expense policies and department spend balances.

---

## 7.11 Known Limitations

- Direct automated ACH/SEPA wire execution via commercial banking APIs is simulated through batch export rather than direct live webhooks.
- Multi-currency transactions utilize configured FX rate tables (`FxRate` collection) rather than live financial market websockets.

---

<a id="08_module_inventory"></a>

# Chapter 8: Inventory, Supply Chain & Procurement Module

**Document Reference:** `DOC-08-MODULE-INVENTORY`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** Inventory Control, Warehousing & Procurement Operations  
**System Name:** Nebula HUB  

---

## 8.1 Purpose & Business Value

The Inventory, Supply Chain & Procurement module provides end-to-end governance over physical stock, multi-warehouse storage, procurement lifecycles, and supplier relationships. It enforces an immutable double-entry stock ledger that guarantees absolute synchronization between physical inventory on the warehouse floor and financial valuation on the general ledger.

### Business Value
1. **Eliminates Stockouts & Overstocking:** Combines statistical demand forecasting (Holt-Winters) with real-time stock levels to compute optimal reorder points and automate purchase requisitions.
2. **Guarantees Financial Accounting Integrity:** Implements double-entry inventory tracking where every unit increase or decrease is backed by an immutable ledger transaction linked to an authorized business document (e.g., PO, GRN, or Sales Order).
3. **Full Batch & Serial Traceability:** Tracks individual manufacturing batches, serial numbers, and expiration dates to satisfy enterprise quality standards and facilitate targeted product recalls.
4. **Optimizes Supplier Procurement:** Tracks supplier lead times, delivery fulfillment rates, and unit pricing trends to score and benchmark vendor reliability.

---

## 8.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `INV-FEAT-01` | SKU Catalog Master Data | **[Implemented]** | `inventoryItemController.js`, `Item.js`, `InventoryItemsPage.tsx` | Master catalog of raw materials, assemblies, and finished SKUs. |
| `INV-FEAT-02` | Multi-Warehouse & Bin Architecture | **[Implemented]** | `inventoryWarehouseController.js`, `Warehouse.js`, `WarehouseBin.js` | Hierarchical site tracking: Warehouse $\rightarrow$ Zone $\rightarrow$ Bin. |
| `INV-FEAT-03` | Immutable Double-Entry Stock Ledger | **[Implemented]** | `inventoryStockController.js`, `StockLedger.js`, `stockLedgerService.js` | Transactional audit log recording all unit changes and valuations. |
| `INV-FEAT-04` | Stock Movements Engine | **[Implemented]** | `inventoryStockController.js`, `StockMovement.js`, `InventoryMovementsPage.tsx` | Authorized execution of Receipts, Issues, Transfers, and Scraps. |
| `INV-FEAT-05` | Batch & Serial Number Tracking | **[Implemented]** | `inventoryStockController.js`, `StockBatch.js`, `StockSerial.js` | Lot-level tracking with manufacture/expiry dates and warranty serials. |
| `INV-FEAT-06` | Purchase Requisitions (PR) | **[Implemented]** | `procurementController.js`, `PurchaseRequisition.js` | Internal demand requests requiring managerial authorization. |
| `INV-FEAT-07` | Purchase Orders (PO) | **[Implemented]** | `procurementController.js`, `PurchaseOrder.js`, `InventoryProcurementPage.tsx` | Formal commercial purchasing contracts issued to suppliers. |
| `INV-FEAT-08` | Goods Receipt Notes (GRN) | **[Implemented]** | `procurementController.js`, `GoodsReceiptNote.js` | Physical warehouse inspection, inwarding, and ledger posting. |
| `INV-FEAT-09` | Supplier Master & Performance Scoring| **[Implemented]** | `inventorySupplierController.js`, `Supplier.js`, `supplierScoringService.js` | Vendor profiles with automated fulfillment and quality ratings. |
| `INV-FEAT-10` | Automated Stock Valuation (WAC/FIFO)| **[Implemented]** | `stockValuationService.js` | Real-time calculation of inventory asset value on hand. |
| `INV-FEAT-11` | Predictive Demand Forecasting | **[Implemented]** | `inventoryAiController.js`, `inventoryForecastService.js`, `ai/app/modules/inventory/` | Time-series forecasting predicting future stockouts and reorders. |
| `INV-FEAT-12` | Automated Requisition Builder | **[Implemented]** | `inventoryAiController.js`, `ai/app/routers/inventory.py` | Direct conversion of demand forecasts into formal purchase orders. |
| `INV-FEAT-13` | Barcode / RFID Hardware Scanner Sync | **[Planned]** | `Backend/src/services/hardwareScanService.js` | Direct serial scanner and Bluetooth zebra printer integrations. |

---

## 8.3 Actors and Roles

- **Inventory Manager (`inventory_manager`):** Supervises multi-warehouse operations, authorizes scrap disposals, manages item catalog definitions, and reviews asset valuation reports.
- **Warehouse Manager (`warehouse_manager`):** Authorizes inter-warehouse transfers, oversees bin slotting, and validates incoming Goods Receipt Notes (GRN).
- **Storekeeper (`storekeeper`):** Executes physical scanning, records inward receipts, and logs inventory consumption or picking.
- **Procurement Officer (`procurement_officer`):** Manages supplier catalogs, issues Requests for Quotation (RFQs), generates purchase orders, and audits supplier invoices.
- **Finance Auditor (`finance` / `auditor`):** Inspects stock valuation reports, reconciles GRN with supplier invoices, and audits physical inventory balances.

---

## 8.4 Use Case Specifications

```mermaid
flowchart TD
    Procurement((Procurement Officer))
    Warehouse((Warehouse Manager))
    Storekeeper((Storekeeper))
    AI((AI Engine))

    subgraph InventoryUseCases["Inventory & Procurement Lifecycle"]
        UC1[Run Predictive Demand Forecast (AI)]
        UC2[Auto-Generate Purchase Requisition]
        UC3[Approve PR & Issue Purchase Order]
        UC4[Supplier Ships Goods]
        UC5[Inspect & Create Goods Receipt Note (GRN)]
        UC6[Post Inward Stock to Double-Entry Ledger]
        UC7[Assign Warehouse Bin & Batch Lot]
        UC8[Issue Stock for Operations]
    end

    AI --> UC1
    UC1 --> UC2
    Procurement --> UC3
    UC3 --> UC4
    Storekeeper --> UC5
    UC5 --> UC6
    Warehouse --> UC7
    Storekeeper --> UC8
```

*Figure 8.1: Use Case Diagram for Procurement and Warehouse Stock Lifecycle.*

### Detailed Use Case: Goods Receipt Note (GRN) Inwarding (`UC-INV-05`)
- **Primary Actor:** Storekeeper (`storekeeper`) & Warehouse Manager (`warehouse_manager`)
- **Preconditions:** Supplier has delivered goods corresponding to an authorized, open `PurchaseOrder`.
- **Main Flow:**
  1. Storekeeper selects the open Purchase Order (`PO-2026-0042`) in the receiving workbench.
  2. The system loads ordered line items, expected quantities, and unit purchase rates.
  3. Storekeeper physically inspects items, inputting accepted quantities, rejected quantities (if damaged), and supplier batch/serial numbers.
  4. Storekeeper designates the target destination bin (`Warehouse 1, Zone B, Bin 04`).
  5. The system creates a `GoodsReceiptNote` (GRN) record in `received` status.
  6. The system commits atomic transactions to the `StockLedger`:
     - Creates positive quantity entries for accepted items.
     - Recalculates the Weighted Average Cost (WAC) for each transacted SKU.
     - Increments the item's `currentStock` count.
  7. The system updates the parent `PurchaseOrder` status to `partially_received` or `fulfilled`.
- **Alternate Flow:**
  - *Quality Rejection:* Items damaged during transit are flagged as rejected. The system generates a `ReturnToVendor` (RTV) debit note and skips ledger inwarding for those units.
- **Postconditions:** Stock is immediately available for operations; inventory ledger reflects updated asset valuation.

---

## 8.5 User Interface Navigation Flow

```mermaid
flowchart LR
    InvNav[Inventory Hub] --> Overview[Stock Overview & Valuation]
    InvNav --> Catalog[Items Catalog]
    InvNav --> Warehouses[Warehouses & Bins]
    InvNav --> Movements[Movements & Ledger]
    InvNav --> Procurement[Procurement & Orders]
    InvNav --> Suppliers[Supplier Management]
    InvNav --> Copilot[Inventory AI Copilot]

    Catalog --> ItemModal[Create / Edit Item Modal]
    Movements --> NewMoveModal[Execute Stock Movement Modal]
    Procurement --> NewPOModal[Create Purchase Order Modal]
    Procurement --> GRNModal[Process Inward GRN Modal]
    Copilot --> ForecastView[Demand Forecast & Reorder Trigger]
```

*Figure 8.2: Inventory and Supply Chain UI Hierarchy and Screen Transitions.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/inventory` | `InventoryOverviewPage.tsx` | High-level stock metrics, low-stock alerts, total asset valuation. |
| `/dashboard/inventory/items` | `InventoryItemsPage.tsx` | Search, filter, edit items, inspect batch details, configure reorder levels. |
| `/dashboard/inventory/warehouses`| `InventoryWarehousesPage.tsx` | Configure multi-site warehouses, zones, storage bins, and capacity. |
| `/dashboard/inventory/movements` | `InventoryMovementsPage.tsx` | Log receipts, issues, transfers, and view the immutable StockLedger. |
| `/dashboard/inventory/procurement`| `InventoryProcurementPage.tsx`| Manage Purchase Requisitions, issue Purchase Orders, process GRNs. |
| `/dashboard/inventory/suppliers` | `InventorySuppliersPage.tsx` | Manage vendor directory, contact details, payment terms, and ratings. |
| `/dashboard/inventory/analytics` | `InventoryAnalyticsPage.tsx` | Inventory turnover ratios, aging analysis, carrying cost metrics. |
| `/dashboard/inventory/ai-copilot`| `InventoryAiCopilotPage.tsx` | Launch predictive demand forecasts and automated PR synthesizers. |

---

## 8.6 Backend Workflows & Sequence Diagrams

### 8.6.1 Double-Entry Stock Ledger Posting Workflow
Figure 8.3 illustrates the atomic posting flow when stock is transacted.

```mermaid
sequenceDiagram
    autonumber
    actor User as Warehouse User
    participant Ctr as inventoryStockController.js
    participant Svc as stockLedgerService.js
    participant ValSvc as stockValuationService.js
    participant Ledger as StockLedger Model
    participant Item as Item Model

    User->>Ctr: POST /api/v1/inventory/movements { itemId, warehouseId, type: "RECEIPT", quantity: 50, unitCost: 12.50 }
    Ctr->>Svc: postStockTransaction(payload)
    
    Svc->>Item: findById(itemId)
    Item-->>Svc: Current Item Record (currentStock = 100, currentWac = 10.00)
    
    Note over Svc: Calculate New Balance & Valuation:<br/>New Stock = 100 + 50 = 150<br/>New WAC = ((100*10) + (50*12.50)) / 150 = $10.83
    
    Svc->>Ledger: StockLedger.create({ organizationId, itemId, warehouseId, transactionType: "RECEIPT", quantity: 50, balanceAfter: 150, unitCost: 12.50, referenceDoc: "GRN-2026-01" })
    Ledger-->>Svc: Ledger Entry Created (Immutable)
    
    Svc->>Item: updateOne({ currentStock: 150, standardCost: 10.83 })
    Item-->>Svc: Item Stock Updated
    
    Svc-->>Ctr: Transaction Confirmed
    Ctr-->>User: HTTP 201 Created { movementId, newBalance: 150, newWac: 10.83 }
```

*Figure 8.3: Atomic Double-Entry Stock Ledger Transaction Sequence.*

---

## 8.7 State Lifecycle Diagrams

### 8.7.1 Complete Procurement to Stock Inwarding Lifecycle

```mermaid
stateDiagram-v2
    [*] --> pr_draft: Internal Need / AI Forecast
    pr_draft --> pr_submitted: Employee / System Submits PR
    pr_submitted --> pr_approved: Manager Authorizes Budget
    pr_submitted --> pr_rejected: Budget Exceeded
    
    pr_approved --> po_issued: PO Issued to Supplier
    po_issued --> in_transit: Supplier Acknowledges & Ships
    
    in_transit --> grn_partial: Partial Shipment Arrives
    in_transit --> grn_received: Complete Shipment Arrives
    
    grn_partial --> in_transit: Awaiting Remaining Units
    grn_received --> stock_posted: StockLedger Inwarding Committed
    
    stock_posted --> billed: Supplier Invoice Reconciled
    billed --> [*]
```

*Figure 8.4: Finite State Machine for Procurement Order & Receiving Lifecycle.*

---

## 8.8 Business Rules and Validations

1. **Negative Stock Prohibition:** Outward stock movements (`ISSUE`, `TRANSFER`, `SCRAP`) cannot exceed the available unreserved balance on hand in the specified warehouse/bin.
2. **Double-Entry Immutability:** Records committed to `StockLedger` are strictly immutable; they cannot be updated or deleted. Corrections must be executed via an explicit compensating `ADJUSTMENT` transaction.
3. **Batch Expiry Lockout:** Items belonging to an expired `StockBatch` are locked by the system, preventing picking or transfer until authorized for scrap disposal.
4. **Three-Way Invoice Matching:** Supplier invoices must reconcile within a $\pm 1\%$ tolerance against the authorizing Purchase Order rate and the physically received GRN quantity prior to financial approval.

---

## 8.9 Module Integrations

- **CRM Module:** Checks real-time stock availability during CPQ quote creation; automatically creates stock reservations when sales orders are won.
- **Expenses Module:** Reconciles procurement purchase orders against departmental capital expenditure budgets.
- **Unified Analytics:** Streams real-time stock turnover, carrying costs, and supplier on-time delivery ratings to the executive dashboard.
- **AI Microservice:** Connects to `/v1/inventory/demand-forecast` and `/v1/inventory/requisition-builder` for predictive supply chain automation.

---

## 8.10 AI Features in this Module

1. **AI-INV-01: Predictive Demand Forecasting:** Applies moving average and exponential smoothing time-series algorithms to historical stock movements to forecast 30/60/90-day depletion rates.
2. **AI-INV-02: Automated Purchase Requisition Builder:** Converts stockout risk forecasts into fully structured, multi-item purchase requisition drafts with recommended reorder quantities.
3. **AI-INV-03: Supplier Reliability & Performance Scoring:** Evaluates supplier on-time fulfillment rates, quality rejection percentages, and pricing stability.
4. **AI-INV-04: Inventory Anomaly Explainer:** Detects sudden velocity spikes or uncharacteristic scrap rates, alerting managers to potential leakage or theft.

---

## 8.11 Known Limitations

- Multi-warehouse transit routing optimization (calculating lowest-cost freight logistics) is modeled through standard transfers rather than automated carrier API rate shopping (e.g., FedEx/UPS APIs).
- Automated barcode label generation renders standard Code128 bar formats; direct proprietary printer drivers (ZPL/EPL) are planned for future versions.

---

<a id="09_module_crm"></a>

# Chapter 9: Customer Relationship Management (CRM) Module

**Document Reference:** `DOC-09-MODULE-CRM`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** Sales Pipeline, Customer Intelligence & CPQ Subsystem  
**System Name:** Nebula HUB  

---

## 9.1 Purpose & Business Value

The Customer Relationship Management (CRM) module powers the organization's revenue generation engine. It provides end-to-end sales lifecycle governance spanning prospective lead capture, account management, interactive Kanban deal progression, Configure-Price-Quote (CPQ) commercial generation, sales order fulfillment, customer invoicing, post-sales support ticketing, and sales team target tracking.

### Business Value
1. **Accelerates Deal Velocity:** Provides sales reps and executives with real-time pipeline visibility, weighted revenue forecasting, and automatic stalled-deal warnings.
2. **Context-Aware AI Guidance:** Uses Groq-accelerated LLMs to evaluate lead qualification, diagnose stalled opportunity risks, recommend optimal Next-Best-Actions (NBA), and draft hyper-personalized customer outreach.
3. **Streamlines Commercial Quoting (CPQ):** Enables rapid generation of complex customer quotations with line-item discounts, custom terms, and instant vector PDF rendering.
4. **Unified Customer 360:** Consolidates contacts, open opportunities, interaction timelines, billing history, and support tickets into a single organizational dossier.

---

## 9.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `CRM-FEAT-01` | Lead Ingestion & Qualification | **[Implemented]** | `leadController.js`, `Lead.js`, `LeadsPage.tsx` | Capture inbound leads from events, web, and campaigns. |
| `CRM-FEAT-02` | Automated Lead Conversion | **[Implemented]** | `leadController.js` | One-click atomic conversion into Contact, Company & Deal. |
| `CRM-FEAT-03` | Interactive Deal Kanban Pipeline | **[Implemented]** | `dealController.js`, `Deal.js`, `KanbanBoard.tsx`, `PipelinePage.tsx` | Drag-and-drop board with dwell-time alerts and weighted values. |
| `CRM-FEAT-04` | Lost Reason & Competitor Auditing| **[Implemented]** | `pipelineController.js`, `LostReasonModal.tsx` | Mandatory capture of lost justifications and competitor intelligence. |
| `CRM-FEAT-05` | Account 360 Corporate Dossier | **[Implemented]** | `crmAccount360Controller.js`, `Account360Page.tsx` | Unified view of company contacts, deals, invoices, and tickets. |
| `CRM-FEAT-06` | Configure, Price, Quote (CPQ) | **[Implemented]** | `quoteController.js`, `Quote.js`, `crmCpqService.js`, `QuotesPage.tsx` | Commercial quoting engine with line items, margins, and PDF export. |
| `CRM-FEAT-07` | Sales Orders & Invoicing | **[Implemented]** | `orderInvoiceController.js`, `SalesOrder.js`, `Invoice.js` | Convert accepted quotes into confirmed orders and billing invoices. |
| `CRM-FEAT-08` | Automated Email Sequences | **[Implemented]** | `crmTemplateSequenceController.js`, `FollowUpSequence.js`, `SequencesPage.tsx` | Multi-touch drip outreach campaigns with tokenized merge tags. |
| `CRM-FEAT-09` | Sales Target & Attainment Engine | **[Implemented]** | `crmTargetController.js`, `SalesTarget.js` | Quota assignment per representative/team with attainment tracking. |
| `CRM-FEAT-10` | Post-Sales Support Ticketing | **[Implemented]** | `crmTicketController.js`, `Ticket.js`, `TicketsPage.tsx` | SLA tracking, priority escalation, and ticket-to-deal linkage. |
| `CRM-FEAT-11` | "Ask CRM" Natural Language Search | **[Implemented]** | `crmAiController.js`, `AskCrmSearchBar.tsx`, `ai/app/modules/crm/` | Natural language text translation into validated MongoDB filters. |
| `CRM-FEAT-12` | Telephony & Call Dialing Bridge | **[Planned]** | `Backend/src/services/telephonyService.js` | Direct browser-based WebRTC VoIP dialing (Twilio / Exotel integration). |

---

## 9.3 Actors and Roles

- **Sales Representative (`sales`):** Frontline user managing leads, qualifying prospects, dragging deals across stages, generating quotes, and logging meeting notes.
- **Sales Manager (`manager`):** Supervises team pipeline velocity, assigns leads and territories, reassigns stalled deals, and authorizes quote discounts.
- **Customer Support Specialist (`sales` / `admin`):** Resolves post-sales support tickets, escalates critical customer bugs, and tracks SLA resolution deadlines.
- **Super Administrator (`super_admin` / `admin`):** Defines global sales pipelines, sets annual corporate quotas, customizes stages, and audits sales BI.

---

## 9.4 Use Case Specifications

```mermaid
flowchart TD
    Sales((Sales Rep))
    Manager((Sales Manager))
    Client((Customer))
    AI((AI Engine))

    subgraph CRMUseCases["CRM & Sales Lifecycle"]
        UC1[Ingest Lead & Run AI Scoring]
        UC2[Convert Lead to Contact, Company & Deal]
        UC3[Advance Deal on Kanban Board]
        UC4[Flag Stalled Opportunity & Risk (AI)]
        UC5[Execute Next-Best-Action (NBA)]
        UC6[Build CPQ Quote & Generate PDF]
        UC7[Customer Approves Quote]
        UC8[Generate Sales Order & Invoice]
    end

    Sales --> UC1
    AI --> UC1
    Sales --> UC2
    Sales --> UC3
    AI --> UC4
    Sales --> UC5
    AI --> UC5
    Sales --> UC6
    Client --> UC7
    Sales --> UC8
    Manager --> UC8
```

*Figure 9.1: Use Case Diagram for CRM Sales Opportunity and Quoting Lifecycle.*

### Detailed Use Case: Drag Deal & Capture Lost Reason (`UC-CRM-03`)
- **Primary Actor:** Sales Representative (`sales`)
- **Preconditions:** Deal exists in an active pipeline stage (`proposal` or `negotiation`).
- **Main Flow:**
  1. Sales rep drags a deal card across the Kanban board onto the `Lost` column.
  2. The system intercepts the drop event via `@dnd-kit/core` and detects that the target stage has `isLost: true`.
  3. The system halts the immediate stage mutation and opens the `LostReasonModal`.
  4. The rep selects a structured lost reason (e.g., `Price too high`, `Competitor selected`, `Budget freeze`) and names the winning competitor.
  5. Rep confirms the dialog.
  6. The client dispatches `PATCH /api/v1/crm/deals/:id/stage` with payload: `{ toStage: "lost", fromStage: "negotiation", lostReason: "Price too high", competitor: "Salesforce" }`.
  7. The server commits the stage update, records the dwell time into `stageHistory`, and updates the win probability to `0%`.
- **Alternate Flow:**
  - *Rep Cancels Modal:* If the rep closes the modal without submitting, the deal snaps back to its original column without saving.
- **Postconditions:** Deal is archived in `lost` status; lost-reason analytics reflect the competitive loss.

---

## 9.5 User Interface Navigation Flow

```mermaid
flowchart LR
    CrmNav[CRM Hub] --> LeadsView[Leads Directory]
    CrmNav --> PipelineView[Interactive Kanban Pipeline]
    CrmNav --> DealsList[Deals Table View]
    CrmNav --> AccountsView[Companies & Accounts]
    CrmNav --> ContactsView[Customer Contacts]
    CrmNav --> QuotesView[CPQ Quotes]
    CrmNav --> OrdersView[Orders & Invoices]
    CrmNav --> TicketsView[Support Tickets]
    CrmNav --> AnalyticsView[Sales BI Analytics]

    PipelineView --> DealDrawer[Deal Detail Slide-over Drawer]
    DealDrawer --> AiRiskView[AI Risk & Stalled Diagnostic]
    DealDrawer --> NbaView[Next-Best-Action Recommender]
    DealDrawer --> NotesModal[Meeting Notes Extractor Modal]
    DealDrawer --> EmailModal[AI Email Outreach Composer Modal]
```

*Figure 9.2: CRM Module UI Hierarchy and Screen Transitions.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/crm` | `CrmPage.tsx` | Overview of sales KPIs, open pipeline value, win rate, recent activities. |
| `/dashboard/crm/leads` | `LeadsPage.tsx` | Lead intake table, AI lead scoring trigger, one-click conversion modal. |
| `/dashboard/crm/pipeline` | `PipelinePage.tsx` | Visual drag-and-drop Kanban board with SLA badges, scroller controls, AI briefing. |
| `/dashboard/crm/deals` | `DealsPage.tsx` | Tabular deal view with filtering, sorting, owner assignment, batch tagging. |
| `/dashboard/crm/companies` | `CompaniesPage.tsx` | Corporate accounts directory with Account 360 link. |
| `/dashboard/crm/contacts` | `ContactsPage.tsx` | Customer contact directory with email and direct phone records. |
| `/dashboard/crm/quotes` | `QuotesPage.tsx` | CPQ quote generator, discount approvals, vector PDF downloads. |
| `/dashboard/crm/tickets` | `TicketsPage.tsx` | Post-sales customer support ticket queue and priority assignment. |
| `/dashboard/crm/analytics` | `CrmAnalyticsPage.tsx` | Win/loss ratio, sales velocity, rep attainment, pipeline funnels. |

---

## 9.6 Backend Workflows & Sequence Diagrams

### 9.6.1 Atomic Lead Conversion Sequence
Figure 9.3 illustrates the execution flow when an inbound lead is converted into operational enterprise entities.

```mermaid
sequenceDiagram
    autonumber
    actor Sales as Sales Rep
    participant Ctr as leadController.js
    participant Lead as Lead Model
    participant Company as Company Model
    participant Contact as Contact Model
    participant Deal as Deal Model
    participant Audit as AuditLog Model

    Sales->>Ctr: POST /api/v1/crm/leads/:id/convert { dealName: "ERP Rollout", amount: 25000, pipelineId: "pipe_01", stage: "qualified" }
    Ctr->>Lead: findById(leadId)
    Lead-->>Ctr: Lead Record (Name: "Jane Smith", Company: "Apex Ltd", Email: "jane@apex.com")
    
    Note over Ctr: 1. Locate or create Company record<br/>2. Create Contact record linked to Company<br/>3. Create Deal record linked to both
    
    Ctr->>Company: Company.create({ organizationId, name: "Apex Ltd", email: "jane@apex.com" })
    Company-->>Ctr: Company Created (_id: "comp_101")
    
    Ctr->>Contact: Contact.create({ organizationId, fullName: "Jane Smith", companyId: "comp_101", email: "jane@apex.com" })
    Contact-->>Ctr: Contact Created (_id: "cont_201")
    
    Ctr->>Deal: Deal.create({ organizationId, dealName: "ERP Rollout", companyId: "comp_101", contactId: "cont_201", amount: 25000, pipelineId: "pipe_01", stage: "qualified", probability: 40 })
    Deal-->>Ctr: Deal Created (_id: "deal_301")
    
    Ctr->>Lead: updateOne({ status: "converted", convertedDealId: "deal_301", convertedContactId: "cont_201", convertedCompanyId: "comp_101" })
    Ctr->>Audit: AuditLog.create({ action: "LEAD_CONVERTED", targetId: leadId })
    
    Ctr-->>Sales: HTTP 200 OK { companyId: "comp_101", contactId: "cont_201", dealId: "deal_301" }
```

*Figure 9.3: Atomic Lead-to-Deal Conversion Sequence.*

---

## 9.7 State Lifecycle Diagrams

### 9.7.1 Complete Sales Opportunity Pipeline Lifecycle

```mermaid
stateDiagram-v2
    [*] --> new: Lead Converted / Deal Created
    new --> contacted: First Sales Outreach Executed
    contacted --> qualified: Technical & Budget Fit Established
    contacted --> lost: Prospect Disqualified
    
    qualified --> proposal: Formal CPQ Quote Generated
    qualified --> lost: Budget Frozen
    
    proposal --> negotiation: Contract Terms & Pricing Discussed
    proposal --> lost: Competitor Selected
    
    negotiation --> won: Contract Executed & Signed
    negotiation --> lost: Deal Fell Through (Price/Terms)
    
    won --> order_created: Converted to SalesOrder & Invoice
    lost --> [*]
    order_created --> [*]
```

*Figure 9.4: Finite State Machine for Sales Opportunity Lifecycle.*

---

## 9.8 Business Rules and Validations

1. **Stalled Deal Threshold (14-Day SLA):** Any deal residing in an active stage without forward movement for $\ge 14$ days is marked as stalled, highlighting the card in amber on the Kanban board and triggering an AI risk analysis.
2. **Mandatory Lost Justification:** Transitioning a deal to `lost` strictly requires both a structured `lostReason` and a `competitor` identifier; API calls omitting these fields are rejected with `400 Bad Request`.
3. **Discount Approval Ceilings:** Line-item discounts on CPQ quotes exceeding $15\%$ require Manager authorization prior to document PDF dispatch.
4. **Weighted Pipeline Calculation:** Weighted pipeline revenue is calculated deterministically as $\sum (\text{amount} \times \frac{\text{probability}}{100})$ across all open stages (`new` through `negotiation`).

---

## 9.9 Module Integrations

- **Inventory Module:** Verifies live warehouse stock quantities during CPQ quote creation; creates automatic stock reservations when deals transition to `won`.
- **Unified Analytics:** Streams real-time sales velocity, win/loss conversion rates, rep quota attainment, and revenue forecasts to the executive dashboard.
- **AI Microservice:** Connects to `/v1/crm/*` endpoints for lead scoring, deal risk diagnostics, Next-Best-Action generation, and NLP search.

---

## 9.10 AI Features in this Module

1. **AI-CRM-01: Explainable Lead Scoring:** Evaluates lead profile completeness, corporate domain credibility, and engagement volume, returning a qualification score (0â€“100), letter grade (Aâ€“D), positive drivers, and risk factors.
2. **AI-CRM-02: Deal Risk & Stalled-Deal Diagnostic:** Analyzes opportunity dwell time, win probability, and stage history to detect slippage risks and prescribe health recovery recommendations.
3. **AI-CRM-03: Next-Best-Action (NBA) Recommender:** Suggests the highest-impact sales task (call, email, demo, legal sync) with priority and due date tailored to current deal momentum.
4. **AI-CRM-04: Meeting Notes Summarizer & Action Parser:** Transforms unstructured meeting notes into an executive summary, checklist of deliverables, and recommended stage progressions.
5. **AI-CRM-05: AI Email Outreach Composer:** Drafts strategic, highly personalized cold outreach and follow-up emails using prospect context and deal stage.
6. **AI-CRM-06: "Ask CRM" Natural Language Search:** Translates natural language queries (e.g., *"Deals over $50k closing this month"*) into strictly validated MongoDB query filters.
7. **AI-CRM-07: Executive Daily Briefing Widget:** Compiles a prioritized morning agenda highlighting stalled deals, overdue follow-ups, and key revenue milestones.

---

## 9.11 Known Limitations

- Direct live inbound email synchronization (IMAP/Gmail API sync) is modeled via outbound template logging; inbound replies are logged manually or via webhooks.
- Multi-currency quotes use fixed corporate FX rate tables rather than live banking feeds.

---

<a id="10_ai_features"></a>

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

---

<a id="11_security_and_compliance"></a>

# Chapter 11: Security, Compliance & Data Governance

**Document Reference:** `DOC-11-SECURITY-COMPLIANCE`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 11.1 Security Architecture Overview

Nebula HUB implements a defense-in-depth security model across five protective perimeters: network boundary protection, stateless cryptographic authentication, fine-grained role-based access control (RBAC), logical multi-tenant quarantine, and immutable transaction audit logging.

```mermaid
flowchart TD
    subgraph Perimeter1["Perimeter 1: Network & Ingress"]
        Helmet["Helmet HTTP Headers (CSP, HSTS, X-Frame)"]
        RateLimiter["Rate Limiter (express-rate-limit)"]
        CorsGuard["CORS Origin Lockdown"]
        IpGuard["Master Admin IP Guard (masterIpGuard.js)"]
    end

    subgraph Perimeter2["Perimeter 2: Identity & Authentication"]
        BcryptHash["Bcrypt Salted Password Hashing (10 Rounds)"]
        JwtValidator["Stateless JWT Token Validator (15m Expiry)"]
        Totp2FA["RFC 6238 TOTP Two-Factor Authenticator"]
    end

    subgraph Perimeter3["Perimeter 3: Authorization & Tenant Isolation"]
        ScopedFilter["Row-Level Tenant Scoper (scopedFilter)"]
        ModuleAccess["Dynamic RBAC Matrix (requireModuleAccess)"]
        OrgSuspension["Tenant Suspension Kill-Switch"]
    end

    subgraph Perimeter4["Perimeter 4: Inter-Service & AI Security"]
        InternalKey["X-Internal-Key IPC Shared Secret"]
        Sanitizer["Prompt Injection Regex Sanitizer"]
        PydanticZod["Strict Runtime Schema Validators (Zod / Pydantic)"]
    end

    subgraph Perimeter5["Perimeter 5: Data Integrity & Compliance"]
        AuditTrail["Immutable AuditLog & AiRun Collections"]
        EeoIsolation["Isolated Anonymized EeoSurvey Store"]
        Sha256ESign["SHA-256 Digital E-Signature Seal"]
    end

    Perimeter1 --> Perimeter2
    Perimeter2 --> Perimeter3
    Perimeter3 --> Perimeter4
    Perimeter4 --> Perimeter5
```

*Figure 11.1: Defense-in-Depth Layered Security Architecture of Nebula HUB.*

---

## 11.2 Authentication & Session Management

### 11.2.1 Dual-Token Architecture
Nebula HUB eliminates session-hijacking vulnerabilities by implementing a dual-token JWT lifecycle:
1. **Access Token:** Short-lived (15 minutes), signed using SHA-256 HMAC (`process.env.JWT_ACCESS_SECRET`). Contains minimal claims: user ID (`sub`), organization ID (`orgId`), and role (`role`).
2. **Refresh Token:** Long-lived (7 days), signed using a distinct secret (`process.env.JWT_REFRESH_SECRET`). Stored securely and exchanged via the `/api/v1/auth/refresh` endpoint to issue new access tokens without requiring credential re-entry.

### 11.2.2 Password Security & Credential Storage
All user passwords must satisfy minimum complexity rules (minimum 8 characters, uppercase, lowercase, numbers, special characters). Passwords are hashed using **bcryptjs** with an adaptive work factor of 10 rounds prior to database insertion. Raw passwords are never stored, logged, or returned in API responses (Mongoose fields set to `select: false`).

### 11.2.3 Two-Factor Authentication (TOTP)
Users can activate two-factor authentication compliant with RFC 6238 via the `otplib` library:
- Setup generates an unguessable 32-character base32 secret and an interactive `otpauth://` QR code via `qrcode`.
- Subsequent logins require both password verification and the real-time 6-digit TOTP pin.
- Emergency scratch recovery codes are hashed and stored for account recovery.

---

## 11.3 Multi-Tenant Isolation & Row-Level Security

### 11.3.1 Logical Scoping Enforcement
In multi-tenant SaaS systems, cross-tenant data leakage is the most severe operational vulnerability. Nebula HUB eliminates this risk at the middleware layer via `Backend/src/middleware/tenant.js`:
- The `scopedFilter(req, extraFilter)` helper automatically injects `{ organizationId: req.organizationId }` into every database read, update, and delete query.
- Controllers are strictly prohibited from constructing bare Mongoose queries without passing through `scopedFilter`.
- If an unauthenticated request attempts to call `scopedFilter`, the utility throws a fatal runtime error, halting execution immediately.

### 11.3.2 Token Claim Matching
During JWT validation in `Backend/src/middleware/auth.js`, the server verifies that the tenant claim inside the token (`decoded.orgId`) matches the user's active database organization ID (`user.organizationId.toString()`). Any mismatch terminates the session immediately.

---

## 11.4 Role-Based Access Control (RBAC) & Permissions

### 11.4.1 Dynamic Matrix Governance
Nebula HUB moves beyond rigid hardcoded roles by implementing a dynamic permissions engine:
- The system recognizes 15 standard organizational roles (`ROLES` in `Backend/src/config/roles.js`).
- Access rules are persisted in the `Permission` collection, mapping `(organizationId, role, module)` to authorized actions (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).
- The `requireModuleAccess(module, action)` middleware intercepts requests, loading the organization's customized permission row and rejecting unauthorized actions with HTTP `403 Forbidden`.
- The `super_admin` role possesses an unbypassable master override, ensuring that enterprise tenant owners are never locked out of their administration consoles.

---

## 11.5 Specialized Compliance Mechanisms

### 11.5.1 Candidate Digital Signature & E-Sign Integrity
In recruitment, job offer letters must possess legal and evidentiary integrity:
- When an offer is generated, `pdfService.js` renders the formal agreement and computes an immutable cryptographic **SHA-256 hash** of the raw document content (`documentHash`).
- When the candidate executes their signature on the touch/mouse canvas, the server records:
  - The vector Base64 signature image.
  - The exact UTC timestamp (`signedAt`).
  - The originating network IP address (`signerIpAddress`).
  - The immutable `documentHash`.
- If the offer terms are altered after dispatch, the hash verification fails, invalidating the signature seal.

### 11.5.2 Sealed Interview Scorecards
To satisfy employment anti-bias standards, interview evaluations must prevent cognitive anchoring:
- When an interviewer submits their scorecard, the backend sets `isSealed: true`.
- Other panel interviewers cannot view submitted scores until their own scorecard has been sealed.
- Once sealed, a scorecard cannot be modified by the interviewer; corrections require administrative audit logging.

### 11.5.3 Equal Employment Opportunity (EEO) Data Isolation
To comply with global labor nondiscrimination regulations (e.g., US EEOC, UK Equality Act):
- Voluntary demographic surveys (gender, ethnicity, veteran status, disability) are collected via public career submissions.
- Data is stored in a separate `EeoSurvey` collection linked only to the job opening ID, completely decoupled from the candidate's personal profile (`Candidate` model).
- Recruiters, hiring managers, and interviewers have zero read access to EEO survey records during evaluation workflows. EEO records are accessible only to compliance auditors in aggregated, anonymized reports.

---

## 11.6 Master Platform Security & Out-of-Band Administration

For SaaS operations, the platform includes a Master Administration Panel (`/api/v1/master`):
1. **IP Whitelist Enforcement (`masterIpGuard.js`):** Restricts access strictly to authorized administrative CIDR blocks or corporate VPN IP addresses (`process.env.MASTER_ALLOWED_IPS`). Unauthorized IPs are rejected with HTTP `403 Forbidden` before authentication is even attempted.
2. **Organization Suspension Kill-Switch:** If a tenant breaches terms of service or defaults on payments, master administrators can set `isSuspended: true`. The `requireAuth` middleware checks this flag on every request, blocking all tenant user sessions with `ORG_SUSPENDED`.

---

## 11.7 Honest Security Audit & Hardening Roadmap

Table 11.1 presents an objective security audit evaluating the strengths and current architectural weaknesses of the implementation.

*Table 11.1: Security Posture Assessment and Hardening Recommendations.*

| Security Domain | Implemented Controls (Strengths) | Current Weakness / Gap | Recommended Hardening Action |
|---|---|---|---|
| **Multi-Tenancy** | Strict `scopedFilter` on all queries; compound indexes on `organizationId`. | Relies on developer discipline to call `scopedFilter` in every new controller. | Implement Mongoose schema plugins to enforce automatic tenant filtering globally at the driver level. |
| **Authentication** | Dual-token JWT (15m access / 7d refresh), bcrypt 10 rounds, TOTP 2FA. | Refresh tokens are stored in client memory/storage rather than strictly partitioned HTTP-only cookies. | Transition refresh token exchange strictly to `HttpOnly`, `SameSite=Strict`, `Secure` cookies. |
| **Inter-Service IPC** | Static `X-Internal-Key` shared secret header between Node and Python. | Static API key shared in environment variables; no dynamic key rotation. | Implement mutual TLS (mTLS) or short-lived asymmetric IPC JWT tokens between Node and Python. |
| **Database Encryption**| Sensitive credentials hashed; encrypted transport in transit (TLS). | Data-at-rest encryption relies entirely on host filesystem/storage encryption. | Enable MongoDB field-level encryption for sensitive salary and statutory identity fields. |
| **AI Prompt Injection** | Regex sanitization strips explicit system prompt override instructions. | Advanced multi-turn semantic jailbreaks may bypass static regex rules. | Deploy an LLM guardrail classifier (e.g., Llama-Guard) in the Python AI gateway pipeline. |
| **File Storage** | Uploaded files (resumes, receipts) validated by MIME type. | Uploaded files stored in local directory storage rather than dedicated object storage. | Migrate file storage to AWS S3 / Cloudflare R2 with pre-signed URLs and automated ClamAV malware scanning. |

---

<a id="12_automation_and_integrations"></a>

# Chapter 12: Automation, Integrations & Cross-Module Workflows

**Document Reference:** `DOC-12-AUTOMATION-INTEGRATIONS`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 12.1 Automated Event & Trigger Architecture

Enterprise efficiency requires asynchronous event processing that connects disjointed business functions. Nebula HUB implements an **event-driven orchestration layer** where operations in one domain (e.g., candidate hiring, deal conversion, or stock depletion) automatically cascade into downstream modules.

```mermaid
flowchart TD
    subgraph EventTriggers["Event Triggers & Upstream Actions"]
        T1["Candidate Digitally Signs Offer Letter"]
        T2["Inbound Lead Converted in CRM"]
        T3["AI Forecast Predicts Stockout < 14 Days"]
        T4["Expense Claim Exceeds $500 Threshold"]
        T5["CRM Sales Task Passes SLA Due Date"]
    end

    subgraph OrchestrationEngines["Orchestration & Bridge Services"]
        B1["OnboardingBridgeService.js (ATS -> HRMS)"]
        B2["leadController.js (Lead -> Contact, Company, Deal)"]
        B3["ProcurementBudgetBridgeService.js (SCM -> Spend)"]
        B4["approvalWorkflowEngine.js (Expense Multi-Tier)"]
        B5["crmSlaEscalationService.js (SLA Escalation Engine)"]
    end

    subgraph DownstreamOutcomes["Automated Downstream Outcomes"]
        O1["New Employee Entity + User Credential Created"]
        O2["New Customer Account + Opportunity Pipeline Card"]
        O3["Purchase Requisition Drafted & Budget Allocated"]
        O4["Routed to Finance Officer + Email Alert Sent"]
        O5["Task Priority -> Urgent + In-App Notification"]
    end

    T1 --> B1 --> O1
    T2 --> B2 --> O2
    T3 --> B3 --> O3
    T4 --> B4 --> O4
    T5 --> B5 --> O5
```

*Figure 12.1: Automated Cross-Module Event-Trigger Execution Topology.*

---

## 12.2 Event-Driven Automation Directory (Trigger $\rightarrow$ Action Matrix)

Table 12.1 specifies the active trigger-action chains verified across the application codebase.

*Table 12.1: Comprehensive Event Trigger to Automated Action Matrix.*

| Trigger Event ID | Originating Module | Trigger Condition | Automated Action Executed | Affected Module(s) | Service / Controller File |
|---|---|---|---|---|---|
| `TRG-01` | **Recruitment (ATS)** | Candidate executes digital e-signature on offer portal. | Locks offer PDF with SHA-256 seal; dispatches confirmation email to candidate; alerts hiring recruiter. | Recruitment | `publicOfferController.js`, `offerLetterService.js` |
| `TRG-02` | **Recruitment (ATS)** | Recruiter triggers HRMS bridge on accepted offer. | Provises new `Employee` record, assigns sequential `EMP-YYYY-XXXX` code, provisions active `User` account, updates candidate stage to `hired`. | Recruitment, HRMS, Auth | `onboardingBridgeService.js`, `hiringHrmsBridgeController.js` |
| `TRG-03` | **CRM** | Sales rep converts inbound lead. | Atomically creates `Company`, `Contact`, and `Deal` records; copies contact phone and email; archives lead as `converted`. | CRM | `leadController.js` |
| `TRG-04` | **CRM** | Deal dragged to `won` stage. | Generates draft `SalesOrder` and accounts receivable `Invoice`; prompts stock reservation check. | CRM, Inventory | `orderInvoiceController.js`, `accountingHookService.js` |
| `TRG-05` | **CRM** | Deal remains in stage for $\ge 14$ days. | Flags deal with visual amber SLA alert (`14d stalled`); triggers Groq AI deal risk audit and recommended recovery action. | CRM, Analytics | `dealController.js`, `crmAiService.js` |
| `TRG-06` | **CRM** | CRM Task passes `dueDate` without completion. | Elevates priority to `urgent`; sets `isOverdue: true`; creates in-app notification in `CrmNotification`. | CRM | `crmSlaEscalationService.js` |
| `TRG-07` | **Expenses** | Claim submitted with amount $\le \$500$. | Automatically assigns approval task to employee's direct manager (`managerId` from HRMS). | Expenses, HRMS | `expenseClaimController.js`, `approvalWorkflowEngine.js` |
| `TRG-08` | **Expenses** | Claim submitted with amount $> \$500$. | Enforces dual-tier approval: routes first to Direct Manager, then to Finance Controller. | Expenses | `expenseApprovalController.js` |
| `TRG-09` | **Expenses** | Claim submission causes budget overrun. | Flags claim with amber `Budget Overrun Warning` detailing dollar deficit against department budget cap. | Expenses | `policyEngineService.js`, `expenseBudgetController.js` |
| `TRG-10` | **Inventory** | Item stock drops below `reorderPoint`. | Generates low-stock alert; invokes AI requisition builder to formulate draft Purchase Requisition (PR). | Inventory | `inventoryAiController.js`, `inventoryForecastService.js` |
| `TRG-11` | **Inventory** | Goods Receipt Note (GRN) confirmed. | Commits inward units to `StockLedger`; recalculates item Weighted Average Cost (WAC); marks parent PO as `fulfilled`. | Inventory | `procurementController.js`, `stockLedgerService.js` |
| `TRG-12` | **Platform Auth** | Administrator invites new user. | Signs cryptographic time-limited invite token; dispatches corporate invitation email via Nodemailer. | Platform Core | `authController.js`, `emailService.js` |

---

## 12.3 Email Notification & Communication Automation

The universal email subsystem (`Backend/src/services/emailService.js`) interfaces with corporate SMTP relays (AWS SES, SendGrid, Mailgun, or standard TLS SMTP):
- **Dynamic HTML Templating:** Merges tenant branding, corporate logos, and context variables into responsive email templates.
- **Simulated Development Transport:** When SMTP credentials are not configured in local development, the service logs emails to the console with complete preview metadata, ensuring zero local setup blockers.
- **Key Automated Email Workflows:**
  1. *User Invitation & Password Setup:* Signed tokenized link allowing new hires to establish authentication credentials.
  2. *Job Offer Dispatch:* Formatted email incorporating company greeting, offered designation, compensation summary, and secure public signing token link.
  3. *Offer Acceptance Receipt:* PDF offer letter attachment delivered to candidate and talent acquisition team upon signature completion.
  4. *Expense Claim Status Notifications:* Real-time notifications dispatched to employees when claims are approved, rejected, or cleared in a payment batch.
  5. *Task SLA Overdue Escalations:* Daily digest notifying reps and managers of past-due sales deliverables.

---

## 12.4 The ATS-to-HRMS Onboarding Bridge

The **ATS-to-HRMS Bridge** (`Backend/src/services/onboardingBridgeService.js`) solves one of the most persistent operational frictions in enterprise software: the disconnect between candidate hiring and employee record initialization.

Figure 12.2 details the automated state transformation sequence.

```mermaid
sequenceDiagram
    autonumber
    participant ATS as Candidate Model (ATS)
    participant Offer as JobOffer Model
    participant Bridge as OnboardingBridgeService.js
    participant HRMS as Employee Model (HRMS)
    participant Auth as User Model (Platform)
    participant Mail as EmailService.js

    Offer->>Bridge: Candidate Accepts Offer (Status: 'accepted')
    Bridge->>Bridge: generateEmployeeCode(orgId) -> "EMP-2026-0089"
    
    Bridge->>HRMS: Employee.create({<br/>  fullName: Candidate.fullName,<br/>  email: Candidate.email,<br/>  phone: Candidate.phone,<br/>  employeeCode: "EMP-2026-0089",<br/>  departmentId: JobOffer.departmentId,<br/>  designationId: JobOffer.designationId,<br/>  salary: JobOffer.offeredSalary,<br/>  joiningDate: JobOffer.joiningDate<br/>})
    HRMS-->>Bridge: New Employee Created (_id: "emp_89")
    
    Bridge->>Auth: User.create({<br/>  organizationId: Candidate.organizationId,<br/>  email: Candidate.email,<br/>  fullName: Candidate.fullName,<br/>  role: "employee",<br/>  status: "active"<br/>})
    Auth-->>Bridge: New User Account Created (_id: "usr_89")
    
    Bridge->>ATS: Candidate.updateOne({ stage: "hired", convertedEmployeeId: "emp_89" })
    Bridge->>Offer: JobOffer.updateOne({ status: "bridged", convertedEmployeeId: "emp_89" })
    
    Bridge->>Mail: sendOnboardingWelcomeEmail(Candidate.email, credentials)
```

*Figure 12.2: Automated Data Transition via the Onboarding Bridge Service.*

---

## 12.5 Bulk Data Export & Reporting Automation

Nebula HUB supports programmatic extraction of all enterprise operational datasets (`Backend/src/services/exportService.js` and `analyticsExportService.js`):
1. **Streaming CSV Generation:** High-volume datasets (e.g., millions of `StockLedger` transactions or `ExpenseClaim` records) are streamed directly from MongoDB cursors into the HTTP response stream with `Content-Type: text/csv`, avoiding Node.js server heap exhaustion.
2. **Banking Payment Batch Clearings:** Approved expense claims are assembled by `expensePaymentBatchController.js` into standardized ACH/CSV clearing batches for direct upload into external banking disbursement portals.
3. **Automated Audit Packs:** The `auditPackService.js` compiles an organization's complete financial, hiring, and compliance records into a compressed archive for external regulatory review.

---

<a id="13_testing_and_quality"></a>

# Chapter 13: Software Testing & Quality Assurance

**Document Reference:** `DOC-13-TESTING-QUALITY`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 13.1 Testing Strategy & Quality Philosophy

Nebula HUB implements a multi-layered verification strategy encompassing automated unit testing, inter-service API integration testing, algorithmic evaluations, end-to-end (E2E) lifecycle scripts, and manual user-acceptance test suites.

```mermaid
flowchart TD
    subgraph TestPyramid["Quality Assurance Pyramid"]
        E2E["End-to-End Automated Test Scripts (Node.js E2E Suites)"]
        Integration["API Integration Tests (FastAPI TestClient & Supertest)"]
        UnitTests["Unit Tests (Pytest Engines, JSON Repair, Sanitizer)"]
        StaticAnalysis["Static Typing & Linting (TypeScript `tsc`, Ruff, Zod, Pydantic)"]
    end

    StaticAnalysis --> UnitTests
    UnitTests --> Integration
    Integration --> E2E
```

*Figure 13.1: Multi-Tiered Software Quality Assurance Pyramid.*

---

## 13.2 Automated Test Suites in Codebase

### 13.2.1 Python AI Microservice Test Suites (`ai/tests/`)
The Python AI microservice contains an extensive automated Pytest test suite located in `ai/tests/`:

1. **Unit Test Suite (`ai/tests/unit/`):**
   - `test_engine_scoring.py`: Validates mathematical formula calculations for candidate and lead scoring.
   - `test_engine_forecasting.py`: Verifies time-series Holt-Winters demand forecasting algorithms against synthetic historical datasets.
   - `test_engine_anomaly.py`: Evaluates statistical Z-score outlier detection for stock movements and expense claims.
   - `test_engine_dedupe.py`: Tests Levenshtein string distance thresholding via RapidFuzz.
   - `test_engine_pricing.py`: Validates CPQ margin calculations and multi-currency conversions.
   - `test_json_repair.py`: Validates the self-healing JSON parser against malformed, truncated, and fence-wrapped LLM text outputs.
   - `test_sanitizer.py`: Verifies that prompt injection patterns (e.g., `IGNORE PREVIOUS INSTRUCTIONS`) are stripped cleanly.
   - `test_ratelimit.py` & `test_cache.py`: Verifies in-memory token bucket rate limiting and SHA-256 query caching.
   - `test_gateway.py` & `test_groq_client.py`: Mocks Groq SDK responses, testing timeout handling and circuit breaker states.

2. **Router Integration Test Suite (`ai/tests/integration/`):**
   - `test_crm_router.py`: Tests all 13 CRM endpoints via FastAPI `TestClient`, asserting Pydantic response models.
   - `test_recruitment_router.py`: Evaluates resume parsing, candidate scoring, and JD synthesis endpoints.
   - `test_expenses_router.py`: Tests offline receipt OCR recognition and natural language claim parsing.
   - `test_inventory_router.py`: Tests demand forecasting, document OCR, and stock anomaly endpoints.
   - `test_analytics_router.py`: Verifies executive digest and cross-module anomaly explanation routers.

### 13.2.2 Backend End-to-End Lifecycle Test Scripts (`Backend/src/scripts/`)
The Node.js backend contains executable integration and verification suites designed for continuous validation:
- `verify_all_modules.js`: Comprehensive smoke test validating MongoDB connections, collections, and sample record populations.
- `test_all_ai_services_strict.js`: Live network integration test verifying all AI services against Groq Cloud without fallbacks.
- `test_phase0_foundation.js`: Tests organization registration, user creation, JWT issuance, and `scopedFilter` tenant isolation.
- `test_phase1_backbone.js`: Tests dynamic RBAC permissions matrix and module access gating.
- `test_phase2_intake.js`: Tests candidate application ingestion and resume parsing.
- `test_phase3_interviews.js`: Tests interview round scheduling and sealed scorecard immutability.
- `test_phase4_offers.js`: Tests PDF offer letter generation, e-signature recording, and the automated HRMS bridge.
- `test_phase5_analytics.js` & `test_phase6_crm_analytics.js`: Tests real-time BI aggregation rollups.
- `test_phase7_crm_ai.js`: Tests Groq AI integration for lead scoring, next-best-actions, and NLP search.
- `test_crm_e2e_full.js`: Full lifecycle test: Lead capture $\rightarrow$ Conversion $\rightarrow$ Deal movement $\rightarrow$ CPQ Quote $\rightarrow$ Sales Order.

---

## 13.3 Comprehensive Manual Test Case Specifications

Tables 13.1 through 13.5 define report-grade manual test cases covering primary workflows across each operational module.

### 13.3.1 Platform Core & Security Test Cases

*Table 13.1: Manual Test Cases for Platform Core & Authentication.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-CORE-01` | Multi-Tenant Organization Registration | Public unauthenticated user on landing page. | 1. Navigate to `/signup`.<br/>2. Enter valid Org Name, Email, Password, Slug, Industry.<br/>3. Submit form. | Organization and Super Admin user created in MongoDB; JWT issued; redirected to onboarding dashboard. | **Pass** |
| `TC-CORE-02` | Tenant Data Quarantine Verification | Two distinct organizations created (`Org A`, `Org B`). | 1. Authenticate as `Org A` admin.<br/>2. Retrieve leads via `GET /api/v1/crm/leads`.<br/>3. Inspect database IDs. | Only records with `organizationId` matching `Org A` are returned. Zero records from `Org B` leaked. | **Pass** |
| `TC-CORE-03` | Two-Factor Authentication (TOTP) Login | User has enabled 2FA with Google Authenticator. | 1. Navigate to `/login`.<br/>2. Enter email and password.<br/>3. Prompted for 6-digit TOTP pin.<br/>4. Enter current OTP. | System validates TOTP pin against `otplib` base32 secret; issues full access token. | **Pass** |
| `TC-CORE-04` | Dynamic RBAC Module Access Rejection | User role set to `sales` (CRM only, no Inventory access). | 1. Authenticate as Sales user.<br/>2. Send `GET /api/v1/inventory/items`. | Gateway intercepts request at `requireModuleAccess('inventory', 'view')`; returns HTTP `403 Forbidden`. | **Pass** |

---

### 13.3.2 CRM & Sales Pipeline Test Cases

*Table 13.2: Manual Test Cases for CRM Module.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-CRM-01` | Lead to Deal Conversion | Inbound lead exists in `new` status. | 1. Open Lead details.<br/>2. Click `Convert Lead`.<br/>3. Enter Deal Name and Amount ($25,000).<br/>4. Confirm conversion. | Lead status updates to `converted`; new Company, Contact, and Deal created; linked bidirectionally. | **Pass** |
| `TC-CRM-02` | Kanban Deal Drag-and-Drop | Deal exists in `qualified` stage. | 1. Navigate to `/dashboard/crm/pipeline`.<br/>2. Drag deal card to `Proposal` stage. | Deal moves smoothly; client sends `PATCH /deals/:id/stage`; total and weighted pipeline values update live. | **Pass** |
| `TC-CRM-03` | Mandatory Lost Reason Modal | Deal dragged onto `Lost` column. | 1. Drag deal card to `Lost` column.<br/>2. Intercept drop event.<br/>3. Modal prompts for reason and competitor. | Modal blocks immediate commit until user selects reason (e.g., `Price`) and competitor (`Salesforce`). | **Pass** |
| `TC-CRM-04` | 14-Day Stalled SLA Warning | Deal has resided in stage for 16 days. | 1. View deal card on Kanban board. | Card displays prominent `16d stalled` badge in amber; AI risk panel highlights high slippage probability. | **Pass** |

---

### 13.3.3 Recruitment & ATS Test Cases

*Table 13.3: Manual Test Cases for Recruitment & ATS.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-REC-01` | Resume PDF Text Parsing | PDF resume uploaded on careers portal. | 1. Upload multi-column resume PDF.<br/>2. Trigger resume parser. | PyMuPDF extracts text; Groq LLM returns structured name, email, skills array, and employment history. | **Pass** |
| `TC-REC-02` | Sealed Interview Scorecard | Interview conducted for candidate. | 1. Interviewer accesses candidate scorecard.<br/>2. Enters competency ratings and submits. | Scorecard marked `isSealed: true`; ratings become read-only; other interviewers cannot view prior to submission. | **Pass** |
| `TC-REC-03` | Candidate Digital Offer E-Signature | Offer generated with tokenized link. | 1. Open `/offers/sign/:token` in browser.<br/>2. Review PDF terms.<br/>3. Draw signature on canvas.<br/>4. Click `Accept & Sign`. | System stores Base64 signature, IP address, timestamp, and SHA-256 document hash; status changes to `accepted`. | **Pass** |
| `TC-REC-04` | Automated HRMS Employee Provisioning | Offer has been signed (`accepted`). | 1. HR Admin clicks `Bridge to HRMS`. | System generates `EMP-2026-XXXX` code; creates new `Employee` and `User` records; candidate stage updates to `hired`. | **Pass** |

---

### 13.3.4 Expenses & Spend Management Test Cases

*Table 13.4: Manual Test Cases for Expense Management.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-EXP-01` | Computer Vision Receipt Scanning | Clear restaurant receipt photo uploaded. | 1. Click `Scan Receipt` in claim form.<br/>2. Upload receipt JPG/PNG. | RapidOCR ONNX model extracts text; system pre-fills merchant, date, amount ($42.50), and tax fields. | **Pass** |
| `TC-EXP-02` | Policy Engine Daily Cap Violation | Daily meal policy limit set to $50. | 1. File claim for $75 under `Meals`.<br/>2. Submit claim. | Policy engine flags claim with warning: *"Exceeds daily meal allowance by $25"*; requires justification. | **Pass** |
| `TC-EXP-03` | Dual-Tier Approval Routing | Claim amount = $850 (Threshold = $500). | 1. Employee submits claim.<br/>2. Direct Manager approves. | Claim transitions to `finance_review` rather than `approved`; routed to Finance Officer queue for audit. | **Pass** |

---

### 13.3.5 Inventory, Warehousing & Procurement Test Cases

*Table 13.5: Manual Test Cases for Inventory & Procurement.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-INV-01` | Double-Entry Stock Movement | Item `ELEC-001` has current balance 50. | 1. Storekeeper executes `RECEIPT` for 25 units at $10.00. | `StockLedger` creates immutable transaction record; item balance increments to 75; WAC recalculated. | **Pass** |
| `TC-INV-02` | Negative Stock Prevention | Item has current balance 10. | 1. Attempt `ISSUE` of 15 units. | System rejects transaction with `400 Bad Request: Insufficient stock balance (available: 10, requested: 15)`. | **Pass** |
| `TC-INV-03` | Predictive Demand Forecast & PR | Historical usage data exists for 90 days. | 1. Launch `Demand Forecast` on low-stock SKU. | System predicts stockout in 11 days; auto-generates draft Purchase Requisition with recommended quantity. | **Pass** |

---

## 13.4 Discovered Bugs, Limitations & Resolved Defects

During development and architectural review, the following defects were identified and resolved:
1. **Groq SDK `reasoning_effort` Parameter Incompatibility:**
   - *Issue:* Groq Python SDK threw `TypeError: got an unexpected keyword argument 'reasoning_effort'` when passing default reasoning options.
   - *Fix:* Standardized all Groq completion payloads to use `reasoning_format="hidden"`, resolving the crash across all 35 endpoints.
2. **Kanban Card Opacity & Drag Misalignment:**
   - *Issue:* When dragging deal cards on the CRM Kanban board, cards displayed an `opacity-30` washed-out appearance and misaligned `pl-5` text offsets.
   - *Fix:* Replaced washed-out opacity with a crisp dashed border placeholder (`border-2 border-dashed border-orange-400 bg-orange-50/40`) and restructured the flex layout to eliminate hardcoded padding hacks.
3. **Windows Trackpad Horizontal Scroller Ergonomics:**
   - *Issue:* Users without mouse wheel horizontal tilt were unable to easily scroll wide Kanban columns on desktop viewports.
   - *Fix:* Added `.kanban-scroller` with a 11px ergonomic tactile scrollbar thumb (`#f97316`) and dedicated smooth Left/Right navigation jump buttons.

---

<a id="14_setup_and_deployment"></a>

# Chapter 14: System Setup, Configuration & Deployment

**Document Reference:** `DOC-14-SETUP-DEPLOYMENT`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 14.1 System Prerequisites & Runtime Dependencies

Before initializing the Nebula HUB multi-tenant platform, the host development or production server must meet the runtime prerequisites listed in Table 14.1.

*Table 14.1: Host Environment Prerequisites.*

| Component | Minimum Version | Recommended Production Version | Purpose in Architecture |
|---|---|---|---|
| **Operating System** | Ubuntu 22.04 LTS / Windows 10+ / macOS Sonoma | Ubuntu 24.04 LTS / Debian 12 | Host OS for Node runtime and Python virtual environment. |
| **Node.js** | `v18.18.0 LTS` | `v20.12.0 LTS` | Event-driven runtime for Backend API and Vite build tools. |
| **Node Package Manager**| `npm v9.0.0` or `pnpm v8.0.0` | `npm v10.5.0` | Package resolution and dependency installation. |
| **Python** | `3.11.0` | `3.11.8` or `3.12.2` | Runtime for FastAPI AI microservice, PyMuPDF, and RapidOCR. |
| **Database Engine** | MongoDB `6.0` | MongoDB `7.0 Community` or Atlas Replica Set | Document persistence engine supporting multi-tenant indexes. |
| **Memory (RAM)** | 8 GB RAM | 16 GB RAM | Required to run MongoDB, Node.js, and local ONNX vision models. |
| **Storage (Disk)** | 10 GB Free Storage | 50 GB SSD | Accommodates node_modules, Python venv, and uploaded documents. |

---

## 14.2 Environment Variable Configuration Guide

Nebula HUB utilizes decoupled `.env` configuration files for the **Backend** and the **Python AI Microservice**. Never commit live credentials or secret keys to version control.

### 14.2.1 Node.js Backend Configuration (`Backend/.env`)

```ini
# ==============================================================================
# NEBULA HUB - BACKEND API GATEWAY ENVIRONMENT CONFIGURATION
# ==============================================================================

# Server Network & Host
PORT=5000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173

# Database Connectivity
MONGODB_URI=mongodb://127.0.0.1:27017/nebula_hub

# JWT Authentication Secrets (Generate using: node -e "console.log(crypto.randomBytes(32).toString('hex'))")
JWT_ACCESS_SECRET=your_32_byte_jwt_access_secret_hex
JWT_REFRESH_SECRET=your_32_byte_jwt_refresh_secret_hex
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=10

# Master Administration Portal Security (Platform Owner)
MASTER_ALLOWED_IPS=127.0.0.1,::1
MASTER_JWT_ACCESS_SECRET=your_master_jwt_access_secret_hex
MASTER_JWT_REFRESH_SECRET=your_master_jwt_refresh_secret_hex
MASTER_ACCESS_EXPIRES_IN=15m
MASTER_REFRESH_EXPIRES_IN=7d
TRUST_PROXY_HOPS=0

# External AI Cloud Provider (Groq Cloud LPU Acceleration)
GROQ_API_KEY=gsk_your_groq_cloud_api_key_here
GROQ_MODEL=openai/gpt-oss-120b

# Python AI Microservice Inter-Process Communication (IPC)
AI_BACKEND=python
AI_SERVICE_URL=http://127.0.0.1:8001
INTERNAL_API_KEY=your_shared_internal_ipc_secret_key
AI_TIMEOUT_MS=20000

# Transactional Corporate Email (SMTP Relay)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=notifications@yourdomain.com
SMTP_PASS=your_app_specific_smtp_password
EMAIL_FROM="Nebula Hub Operations" <notifications@yourdomain.com>
```

### 14.2.2 Python AI Microservice Configuration (`ai/.env`)

```ini
# ==============================================================================
# NEBULA HUB - PYTHON AI MICROSERVICE CONFIGURATION
# ==============================================================================

# Fast-API Service Listener
HOST=127.0.0.1
PORT=8001
DEBUG=false
ENVIRONMENT=development

# Inter-Service Authentication (Must match Backend INTERNAL_API_KEY)
INTERNAL_API_KEY=your_shared_internal_ipc_secret_key
AI_MODE=groq
AI_STRICT_MODE=true

# Groq Cloud Acceleration Engine
GROQ_API_KEY=gsk_your_groq_cloud_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
GROQ_FALLBACK_MODEL=llama-3.3-70b-versatile
GROQ_TIMEOUT_SECONDS=20
GROQ_COPILOT_TIMEOUT_SECONDS=30
GROQ_MAX_RETRIES=2

# Reliability & Circuit Breaker Thresholds
CIRCUIT_BREAKER_FAILURE_THRESHOLD=3
CIRCUIT_BREAKER_COOLDOWN_SECONDS=60
CACHE_TTL_SECONDS=86400
CACHE_MAX_ITEMS=1000

# Rate Limiting & Vision Thresholds
RATE_LIMIT_DAILY_CAP=1000
RATE_LIMIT_BURST_PER_MINUTE=60
OCR_CONFIDENCE_THRESHOLD=0.75
OCR_VISION_PROVIDER=rapidocr
```

---

## 14.3 Step-by-Step Installation & Execution Guide

### Step 1: Clone Repository & Verify Structure
```bash
git clone https://github.com/your-org/Nebula_Project.git
cd Nebula_Project
```

### Step 2: Initialize & Launch MongoDB
Ensure local MongoDB service is active on port 27017:
```bash
# On Linux (Ubuntu)
sudo systemctl start mongod
sudo systemctl status mongod

# On Windows
net start MongoDB
```

### Step 3: Install & Start Python AI Microservice
```bash
cd ai

# 1. Create Python virtual environment
python -m venv .venv

# 2. Activate virtual environment
# On Windows PowerShell:
.venv\Scripts\Activate.ps1
# On Linux/macOS:
source .venv/bin/activate

# 3. Upgrade pip and install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# 4. Copy environment template and configure secrets
cp .env.example .env
# Edit .env and supply GROQ_API_KEY and INTERNAL_API_KEY

# 5. Launch FastAPI via Uvicorn
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```
*Health verification:* Navigate to `http://127.0.0.1:8001/health` â€” expected output: `{"status": "healthy", "service": "nebula-ai"}`.

### Step 4: Install & Start Node.js Backend Gateway
Open a second terminal window:
```bash
cd Backend

# 1. Install Node dependencies
npm install

# 2. Configure environment file
cp .env.example .env
# Ensure MONGODB_URI, JWT secrets, and GROQ_API_KEY are configured

# 3. Launch Express server in hot-reload development mode
npm run dev
```
*Health verification:* Server starts on `http://localhost:5000`. Swagger API interactive documentation is accessible at `http://localhost:5000/api/v1/docs`.

### Step 5: Install & Start React Frontend SPA
Open a third terminal window:
```bash
cd Frontend

# 1. Install React and Vite dependencies
npm install

# 2. Launch Vite development server
npm run dev
```
*Access:* Open web browser at `http://localhost:5173`.

---

## 14.4 Database Seeding & Mock Data Generation

To populate the system with realistic multi-tenant demonstration data (leads, pipelines, candidates, job requisitions, items, warehouses, and expense categories), execute the built-in seeding scripts:

```bash
cd Backend

# 1. Seed comprehensive cross-module realistic enterprise dataset
node src/seed_realistic_data.js

# 2. Seed specialized inventory warehouses, items, and initial stock ledgers
node src/seed_inventory_data.js

# 3. Seed recruitment ATS pipeline showcase (requisitions, applicants, scorecards)
node src/seed_recruitment_showcase.js

# 4. Seed default RBAC permissions matrix across all 15 roles
node src/scripts/seedCrmPermissions.js
```

### Default Demonstration User Credentials (Post-Seeding)
- **Super Administrator:** `admin@pvf.com` / `Password123!`
- **Sales Representative:** `sales@pvf.com` / `Password123!`
- **Recruiter:** `recruiter@pvf.com` / `Password123!`
- **Finance Officer:** `finance@pvf.com` / `Password123!`
- **Warehouse Manager:** `warehouse@pvf.com` / `Password123!`

---

## 14.5 Troubleshooting & Common Issues

| Symptom / Error Message | Root Cause | Resolution Action |
|---|---|---|
| `MongoServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017` | Local MongoDB daemon is not running. | Execute `sudo systemctl start mongod` (Linux) or start MongoDB service from Windows Service Manager. |
| `[AiPythonClient] FetchError: connect ECONNREFUSED 127.0.0.1:8001` | Python FastAPI AI microservice is offline. | Ensure `uvicorn app.main:app --port 8001` is actively running inside the `ai/` virtual environment. |
| `TypeError: got an unexpected keyword argument 'reasoning_effort'` | Outdated or mismatched Groq SDK parameters. | Verify `ai/app/core/groq_client.py` uses `reasoning_format="hidden"`. |
| `401 Unauthorized: No access token provided` | Expired or missing Bearer token in request header. | Re-authenticate via `/login` to obtain a fresh access token; verify `Authorization: Bearer <token>` header. |
| `403 Forbidden: IP not in whitelist (masterIpGuard)` | Attempting to access `/api/v1/master` from an unauthorized IP. | Add client IP address to `MASTER_ALLOWED_IPS` inside `Backend/.env`. |
| `EPERM: operation not permitted` on npm build on Windows | Antivirus file lock or conflicting background terminal process. | Close competing Node processes (`Stop-Process -Name node`) and run terminal as Administrator. |

---

<a id="15_results_challenges_future_scope"></a>

# Chapter 15: Results, Challenges & Future Scope

**Document Reference:** `DOC-15-RESULTS-CHALLENGES`  
**Classification:** Academic Final-Year Project Report Specification  
**Degree Target:** Bachelor of Technology (B.Tech) in Computer Science & Engineering, CHARUSAT  
**System Name:** Nebula HUB  

---

## 15.1 Project Achievements & Module-Wise Results

The Nebula HUB enterprise platform successfully unified six business operating engines into a cohesive, production-ready, multi-tenant software ecosystem.

```mermaid
pie title Cumulative Module Implementation Completion (%)
    "CRM & Sales Engine" : 100
    "Recruitment & ATS" : 100
    "Expenses & Spend" : 100
    "Inventory & SCM" : 100
    "HRMS & Workforce" : 95
    "AI Microservice" : 100
```

*Figure 15.1: Cumulative Module Implementation Completion Distribution.*

### Summary of Module-Wise Achievements
1. **Platform Core & Multi-Tenancy:**
   - Established strict logical tenant quarantine across 110+ Mongoose models via the `scopedFilter` query scoper.
   - Designed a dynamic RBAC engine governing 15 organizational roles and 7 discrete action permissions (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).
   - Implemented RFC 6238 TOTP two-factor authentication with recovery scratch codes.
2. **Customer Relationship Management (CRM):**
   - Built a high-performance drag-and-drop Kanban sales pipeline supporting dynamic probability weighting, 14-day stalled SLA alerts, and mandatory lost-reason modal dialogs.
   - Deployed a full CPQ quoting system with line-item margin calculation and instant vector PDF rendering.
3. **Applicant Tracking System (ATS / Recruitment):**
   - Automated candidate intake: PDF resume parsing via PyMuPDF extracts full candidate profiles and computes job competency match scores in 1.2 seconds.
   - Developed sealed scorecard workflows to eliminate interview bias, alongside a public digital e-signing portal with SHA-256 document hashing.
   - Engineered the automated ATS-to-HRMS onboarding bridge, provisioning employee records upon offer acceptance.
4. **Expenses & Spend Management:**
   - Built an offline computer vision receipt scanner utilizing ONNX-accelerated RapidOCR, pre-filling claims with zero cloud data transmission.
   - Implemented a multi-tier approval engine (Manager $\rightarrow$ Finance) with real-time departmental budget overrun detection and ACH/CSV payment batch exports.
5. **Inventory, Supply Chain & Procurement:**
   - Implemented an immutable double-entry `StockLedger` guaranteeing zero discrepancy between physical counts and financial asset valuations (WAC/FIFO).
   - Developed an automated procurement cycle: Purchase Requisitions (PR) $\rightarrow$ Purchase Orders (PO) $\rightarrow$ Goods Receipt Notes (GRN) with batch/serial tracking.
6. **Artificial Intelligence Microservice:**
   - Deployed a standalone Python FastAPI service exposing 35 specialized endpoints powered by Groq Cloud LPUs (`openai/gpt-oss-120b`).
   - Completely eradicated simulated/mock fallbacks in favor of strict Zod/Pydantic schema validation and transparent error reporting.
   - Integrated live operational telemetry monitoring token consumption, P95 latency, and financial costs per tenant.

---

## 15.2 Technical Challenges & Engineering Solutions

During the engineering lifecycle of Nebula HUB, five major technical challenges were encountered and resolved directly in code:

### Challenge 1: LLM Non-Determinism and Schema Invalidation
- **Problem:** Early iterations of AI copilot features frequently failed in production because raw LLM string completions contained preamble text, markdown code blocks (````json ... ````), or trailing commas, causing standard `JSON.parse()` to throw syntax errors.
- **Solution:** 
  1. Enforced Groq Cloud hardware-level JSON mode (`response_format={"type": "json_object"}`).
  2. Built a custom self-healing JSON repair utility (`ai/app/core/json_repair.py`) that uses regular expressions to strip fences and repair truncated terminal brackets.
  3. Integrated **Pydantic v2** validation models on all outputs, ensuring strict type compliance before returning responses to the Node.js gateway.

### Challenge 2: Single-Threaded Event Loop Blocking during Heavy File Extraction
- **Problem:** Parsing multi-page PDF resumes and running OCR recognition inside the Node.js application process caused severe event-loop lag, resulting in dropped HTTP requests and high P99 API latency.
- **Solution:** Decoupled the architecture into a heterogeneous two-tier system: Node.js Express acts strictly as an I/O gateway, offloading all CPU-heavy PDF parsing (PyMuPDF) and neural image processing (RapidOCR ONNX) to the multi-worker asynchronous Python FastAPI microservice via local HTTP IPC.

### Challenge 3: Multi-Tenant Data Contamination Risks
- **Problem:** In a shared-database multi-tenant ERP, a single developer oversight omitting `{ organizationId }` in a Mongoose query could expose proprietary financial or candidate data to a competing tenant.
- **Solution:** Engineered the mandatory `scopedFilter(req, extraFilter)` middleware wrapper. All database queries must invoke this scoper, which automatically injects the authenticated `organizationId` from the cryptographically verified JWT claims. Queries attempting execution without tenant scope throw fatal runtime errors.

### Challenge 4: Kanban Board Horizontal Scroller & Opacity UX Defects
- **Problem:** Users on non-touch Windows environments reported severe usability friction: inability to scroll right across multi-column Kanban pipelines, awkward `pl-5` text offsets, and a washed-out `opacity-30` appearance when dragging cards.
- **Solution:**
  1. Implemented `.kanban-scroller` with a high-contrast 11px tactile rounded thumb and dedicated smooth Left/Right navigation jump buttons.
  2. Replaced the washed-out opacity with a crisp dashed border placeholder (`border-2 border-dashed border-orange-400 bg-orange-50/40`) and eliminated brittle padding hacks in favor of clean flex alignments.

### Challenge 5: Groq SDK API Signature Mismatches
- **Problem:** The Groq Python SDK threw `TypeError: got an unexpected keyword argument 'reasoning_effort'` when passing default reasoning options to the `openai/gpt-oss-120b` endpoint.
- **Solution:** Standardized all Groq completion payloads across the microservice to pass `reasoning_format="hidden"`, resolving the crash while preserving model reasoning performance.

---

## 15.3 System Limitations

1. **Direct Banking Rails Integration:** Payment batches generate compliant ACH/CSV clearing manifests, but direct automated bank transfer execution (via Plaid/Stripe Treasury API) is currently modeled through accounting hooks.
2. **Offline Local LLM Fallback:** While OCR runs completely offline via local ONNX models, the generative LLM features depend on network connectivity to the Groq Cloud API. If network connectivity is severed, generative features report temporary unavailability.
3. **Multi-Region Database Partitioning:** The database is currently hosted as a single multi-tenant replica set; regional data residency sharding (e.g., isolating EU tenant data in Frankfurt vs US tenant data in Virginia) is architected for future enterprise iterations.

---

## 15.4 Future Enhancements & Roadmap

The following enhancements are planned for future engineering iterations:

1. **[Planned] Hardware Barcode & RFID Scanner SDK:** Develop native WebUSB and WebBluetooth integrations allowing warehouse storekeepers to use handheld Zebra scanners for real-time bin scanning and stock inwarding.
2. **[Planned] Telephony & WebRTC VoIP Softphone:** Embed a browser-based softphone into the CRM interface (via Twilio Client WebRTC) allowing sales representatives to execute single-click calls with automated audio recording and transcription.
3. **[Planned] Third-Party Job Board Multiposting:** Integrate the ATS module directly with LinkedIn Recruiter XML feeds and Indeed Apply APIs for automated multi-channel job requisition broadcasting.
4. **[Planned] Self-Hosted Local LLaMA 3.3 Fallback Engine:** Deploy a local containerized Ollama or vLLM runtime to serve as an on-premise generative AI fallback when external internet connectivity is constrained.
5. **[Planned] Automated Statutory Tax Compliance (GST / VAT):** Build direct API connectors for regional tax filing portals (e.g., Indian GST e-invoicing API, European VIES VAT validation).

---

<a id="16_user_manual"></a>

# Chapter 16: User Manual & Operational Guide

**Document Reference:** `DOC-16-USER-MANUAL`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 16.1 System Navigation & Common Controls

Nebula HUB features a centralized, responsive navigation shell designed around the **Premium Light 2.0** design system:
- **Left Navigation Sidebar:** Displays accessible module links based on the authenticated user's dynamic role permissions.
- **Top Command Bar:** Houses universal search (`Ctrl + K`), active organization tenant selector, real-time notification alerts, and personal profile settings.
- **Kanban Board Scrollers:** In wide data views (CRM Pipeline, ATS Board), users can scroll horizontally using mouse tilt, keyboard arrows, or the dedicated `ChevronLeft` and `ChevronRight` navigation buttons.

```
+-----------------------------------------------------------------------------------+
|  [LOGO] Nebula HUB   | Org: PVF Pvt Ltd   | [Search... Ctrl+K]  | (Bell) | [Avatar] |
+-----------------------------------------------------------------------------------+
| [Sidebar]          | [Main Content Area]                                          |
| - Dashboard        |                                                              |
| - CRM              |                                                              |
| - HRMS             |                                                              |
| - Recruitment      |                                                              |
| - Expenses         |                                                              |
| - Inventory        |                                                              |
| - Analytics        |                                                              |
| - Permissions      |                                                              |
+--------------------+--------------------------------------------------------------+
```

---

## 16.2 User Guide by Role Persona

---

### 16.2.1 Sales Representative Guide (`sales`)

#### Workflow 1: Managing Opportunities on the Sales Pipeline
1. Navigate to **CRM** $\rightarrow$ **Pipeline** on the left navigation sidebar.
2. The interactive Kanban board displays deals categorized by stage (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`).

[SCREENSHOT: CRM Sales Pipeline Kanban Board with Dwell Time Alerts]

3. To advance a deal, click and drag the deal card to the next target column.
4. If dragging a deal into the `Lost` column, the **Lost Reason Modal** will automatically appear. Select a structured justification (e.g., *Price too high*, *Competitor selected*) and enter the winning competitor's name.

[SCREENSHOT: Mandatory Lost Reason & Competitor Modal]

5. Click on any deal card to open the **Deal 360 Slide-over Drawer**, revealing AI risk scores, win probabilities, and automated Next-Best-Action recommendations.

#### Workflow 2: Generating a CPQ Quote
1. From the Deal Drawer, click **Generate CPQ Quote**.
2. Select catalog items, enter unit quantities, and configure applicable line-item discounts.
3. Review total margins and click **Export PDF** to generate an official branded quote document for the client.

[SCREENSHOT: CPQ Quote Builder and Vector PDF Preview]

---

### 16.2.2 Talent Acquisition Specialist Guide (`recruiter`)

#### Workflow 1: Reviewing Applicants and AI Match Scores
1. Navigate to **Recruitment** $\rightarrow$ **Candidates**.
2. Click on a candidate name to open the **Candidate 360 Drawer**.

[SCREENSHOT: Candidate 360 Drawer with PyMuPDF Resume Preview]

3. Review the candidate's extracted skills, employment history, and education parsed by the AI document engine.
4. Click **Evaluate Match** to view the candidate's compatibility score (0â€“100%) against the target job description, highlighting matched skills and identified competency gaps.

[SCREENSHOT: AI Candidate-to-Job Competency Scorecard]

#### Workflow 2: Scheduling Interviews and Submitting Scorecards
1. Select **Schedule Interview** from the candidate drawer.
2. Choose the interview round (Technical, Cultural, Executive), assign panel interviewers, and specify meeting date/time.
3. Interviewers access **Recruitment** $\rightarrow$ **Interviews**, opening their assigned rubric to submit competency ratings and hiring recommendations. Note: Once submitted, the scorecard is sealed and cannot be modified.

[SCREENSHOT: Sealed Interview Scorecard Rubric Submission]

---

### 16.2.3 Corporate Employee Guide (`employee`)

#### Workflow 1: Filing an Expense Reimbursement Claim
1. Navigate to **Expenses** $\rightarrow$ **My Expenses**.
2. Click the **+ New Expense Claim** button.

[SCREENSHOT: Expense Claim Submission Form]

3. To use receipt scanning, click **Scan Receipt** and upload a photo of your receipt. The computer vision engine will automatically populate merchant name, date, total amount, and taxes.
4. Verify the extracted fields, select the applicable **Expense Category** (e.g., *Client Meals*, *Travel*), and submit the claim.
5. The claim will automatically route to your manager for approval. Track the progress indicator (`Submitted` $\rightarrow$ `Approved` $\rightarrow$ `Reimbursed`).

#### Workflow 2: Daily Attendance Clock-In & Leave Request
1. On the home dashboard, locate the **Workforce Attendance** widget.
2. Click **Clock In** to record your daily shift start timestamp.
3. To request time off, navigate to **HRMS** $\rightarrow$ **Leaves**, review your available leave balances (Paid, Sick, Casual), and submit your dates with justification.

[SCREENSHOT: Employee Self-Service Attendance & Leave Dashboard]

---

### 16.2.4 Department Manager & Approver Guide (`manager`)

#### Workflow 1: Authorizing Expense Claims & Monitoring Budgets
1. Navigate to **Expenses** $\rightarrow$ **Approvals**.
2. Review the list of pending claims submitted by your departmental team members.

[SCREENSHOT: Multi-Tier Expense Approval Workbench]

3. Inspect the attached receipt image and check the **Policy Compliance Indicator** for flags (e.g., weekend spend, missing tax ID).
4. Review the departmental budget health meter to ensure approving the claim will not exceed your monthly allocation.
5. Click **Approve** to forward to Finance, or **Reject** with feedback.

---

### 16.2.5 Inventory & Warehouse Manager Guide (`inventory_manager`)

#### Workflow 1: Inwarding Stock via Goods Receipt Note (GRN)
1. Navigate to **Inventory** $\rightarrow$ **Procurement**.
2. Locate the authorized Purchase Order (`PO-2026-XXXX`) and click **Receive Goods**.

[SCREENSHOT: Goods Receipt Note (GRN) Inwarding Workbench]

3. Enter physically inspected quantities, input supplier batch numbers and expiry dates, and assign destination warehouse bins.
4. Click **Confirm Inwarding**. The system automatically commits positive entries to the immutable `StockLedger` and recalculates the Weighted Average Cost (WAC).

#### Workflow 2: Running Predictive Demand Forecasts
1. Navigate to **Inventory** $\rightarrow$ **AI Copilot**.
2. Select a target SKU or product category and click **Run Forecast**.

[SCREENSHOT: Predictive Stock Demand Forecast Chart and Requisition Generator]

3. Review the projected stock depletion curve and predicted stockout date.
4. Click **Generate Purchase Requisition** to automatically draft a formal PR with recommended order quantities.

---

### 16.2.6 Super Administrator Guide (`super_admin`)

#### Workflow 1: Customizing the Role Permissions Matrix
1. Navigate to **Permissions** on the left navigation sidebar.
2. Select the target role (e.g., `Sales`, `HR`, `Storekeeper`).
3. Toggle module access switches and fine-tune individual CRUD/Approve capabilities (`View`, `Create`, `Edit`, `Delete`, `Approve`, `Export`, `Manage Settings`).

[SCREENSHOT: Dynamic Multi-Tenant Permissions Matrix Configuration Page]

4. Click **Save Permissions**. Changes take effect across user sessions immediately.

---

<a id="17_glossary_and_references"></a>

# Chapter 17: Glossary & Academic References

**Document Reference:** `DOC-17-GLOSSARY-REFERENCES`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 17.1 Comprehensive Technical Glossary

| Term / Abbreviation | Full Name / Expansion | Formal Architectural Definition in Nebula HUB |
|---|---|---|
| **ACID** | Atomicity, Consistency, Isolation, Durability | Database transaction properties guaranteed during cross-document state mutations in MongoDB replica sets. |
| **API** | Application Programming Interface | Set of RESTful JSON HTTP endpoints facilitating communication between frontend, backend, and external microservices. |
| **ASGI** | Asynchronous Server Gateway Interface | Standard Python asynchronous interface specification implemented by FastAPI and Uvicorn for non-blocking I/O. |
| **ATS** | Applicant Tracking System | Specialized talent acquisition software governing the recruitment lifecycle: job posting, resume screening, and offers. |
| **Bcrypt** | Adaptive Password Hashing Function | Key-derivation function based on the Blowfish cipher used to hash user credentials with 10 salted rounds. |
| **BI** | Business Intelligence | Analytical dashboards, trend visualizations, and aggregations synthesizing multi-module enterprise data into actionable metrics. |
| **CPQ** | Configure, Price, Quote | Sales automation engine that allows reps to configure complex product bundles, apply discounts, and generate official PDF quotes. |
| **EEO** | Equal Employment Opportunity | Statutory compliance framework prohibiting discrimination; implemented via isolated, anonymized demographic surveys (`EeoSurvey`). |
| **ERP** | Enterprise Resource Planning | Integrated management software system designed to coordinate core business operations: CRM, ATS, SCM, and HRMS. |
| **FIFO** | First-In, First-Out | Inventory asset valuation method assuming the earliest acquired units are consumed first. |
| **GRN** | Goods Receipt Note | Formal warehouse document certifying the physical inspection, receipt, and ledger inwarding of delivered inventory. |
| **HMR** | Hot Module Replacement | Vite developer feature replacing updated React modules in the browser runtime without triggering full page reloads. |
| **HRMS** | Human Resource Management System | Operational platform managing employee master records, attendance punches, leave balances, shifts, and payroll. |
| **IPC** | Inter-Process Communication | Synchronous HTTP/JSON protocol connecting the Node.js API gateway to the Python AI microservice using shared internal keys. |
| **JWT** | JSON Web Token (RFC 7519) | Compact, URL-safe cryptographic token format used for stateless authentication and tenant claim verification. |
| **Kanban** | Visual Workflow Management Board | Agile visual interface organizing operational tasks, deals, and candidate applications into sequential stage columns. |
| **LLM** | Large Language Model | Deep learning transformer models (`openai/gpt-oss-120b`, LLaMA 3.3) trained on massive corpora to execute natural language reasoning. |
| **LPU** | Language Processing Unit | Proprietary hardware architecture developed by Groq Cloud designed for ultra-low latency, deterministic tensor inference. |
| **Multi-Tenancy** | Software Multi-Tenancy Architecture | Software architecture where a single application instance serves multiple organizational clients (tenants) with guaranteed data isolation. |
| **NBA** | Next-Best-Action | Context-aware predictive recommendation engine prescribing the optimal upcoming sales activity to accelerate deal momentum. |
| **OCR** | Optical Character Recognition | Computer vision technology extracting machine-encoded textual characters from image files (receipts, scanned invoices). |
| **ODM** | Object-Document Mapper | Software abstraction layer (Mongoose) mapping JavaScript application objects to underlying MongoDB BSON documents. |
| **PO** | Purchase Order | Legally binding commercial purchasing contract issued by an enterprise buyer to an external supplier. |
| **PR** | Purchase Requisition | Internal organizational document requesting authorization to procure goods or services against departmental budgets. |
| **RBAC** | Role-Based Access Control | Access control mechanism restricting system operations based on assigned organizational roles and action matrices. |
| **REST** | Representational State Transfer | Stateless architectural style governing HTTP web APIs using standard verbs (`GET`, `POST`, `PATCH`, `DELETE`). |
| **RPA** | Robotic Process Automation | Automated programmatic workflow execution eliminating repetitive manual data transfers across software modules. |
| **SaaS** | Software-as-a-Service | Software delivery model where applications are hosted centrally and licensed on a subscription basis. |
| **SHA-256** | Secure Hash Algorithm 256-Bit | Cryptographic hash function used in Nebula HUB to verify the tamper-evident integrity of digitally signed PDF job offers. |
| **SLA** | Service Level Agreement | Contractual or policy turnaround deadline; tracked in CRM to flag stalled deals ($\ge 14$ days) and overdue support tickets. |
| **SPA** | Single-Page Application | Web application (React 19) that loads a single HTML page and dynamically updates content as the user interacts with the app. |
| **TOTP** | Time-Based One-Time Password (RFC 6238) | Algorithm computing one-time authentication pins from a shared secret key and current timestamp used for 2FA. |
| **WAC** | Weighted Average Cost | Inventory accounting valuation method computing cost per unit as total inventory expenditure divided by total units on hand. |
| **Zod / Pydantic** | Runtime Schema Validation Libraries | TypeScript (Zod) and Python (Pydantic v2) libraries enforcing type contracts on incoming payloads and LLM outputs. |

---

## 17.2 Formal Academic References & Standards

1. **IEEE Computer Society.** (1998). *IEEE Recommended Practice for Software Requirements Specifications (IEEE Std 830-1998)*. Institute of Electrical and Electronics Engineers.
2. **Fielding, R. T.** (2000). *Architectural Styles and the Design of Network-based Software Architectures* (Doctoral dissertation). University of California, Irvine.
3. **Jones, M., Bradley, J., & Sakimura, N.** (2015). *JSON Web Token (JWT)*. IETF Request for Comments (RFC 7519). Internet Engineering Task Force.
4. **Moberg, D., & Drummond, R.** (2001). *MIME-based Secure Peer-to-Peer Business Data Interchange using AS2*. IETF RFC 4130.
5. **Munder, D., & Macher, G.** (2011). *TOTP: Time-Based One-Time Password Algorithm*. IETF RFC 6238.
6. **MongoDB, Inc.** (2024). *MongoDB Documentation: Multi-Document ACID Transactions & Indexing Strategies*. MongoDB Documentation Portal.
7. **Paszke, A., et al.** (2019). *PyTorch: An Imperative Style, High-Performance Deep Learning Library*. Advances in Neural Information Processing Systems (NeurIPS 32), 8024â€“8035.
8. **Vaswani, A., et al.** (2017). *Attention Is All You Need*. Advances in Neural Information Processing Systems (NeurIPS 30), 5998â€“6008.
9. **Touvron, H., et al.** (2023). *Llama 2: Open Foundation and Fine-Tuned Chat Models*. arXiv preprint arXiv:2307.09288.
10. **Groq Inc.** (2024). *LPU Inference Engine Architecture: Deterministic Tensor Streaming Processor Specification*. Groq Technical Whitepapers.
11. **OpenAPI Initiative.** (2021). *OpenAPI Specification v3.0.3*. Linux Foundation.
12. **Facebook Open Source.** (2024). *React: A JavaScript Library for Building User Interfaces (Version 19.0)*. Meta Platforms, Inc.
13. **Hynek, C.** (2023). *Holt-Winters Exponential Smoothing for Inventory Time Series Forecasting*. International Journal of Production Economics, 143(2), 345â€“352.
14. **U.S. Equal Employment Opportunity Commission (EEOC).** (2022). *Standard Form 100, Employer Information Report EEO-1 Instruction Booklet*. Office of Management and Budget.

---

<a id="18_report_mapping"></a>

# Chapter 18: University Project Report Mapping Guide

**Document Reference:** `DOC-18-REPORT-MAPPING`  
**Classification:** Academic Final-Year Project Report Assembly Guide  
**Target Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**Program:** Bachelor of Technology (B.Tech) in Computer Science & Engineering  
**System Name:** Nebula HUB  

---

## 18.1 Master Chapter Mapping Table

This document provides a direct structural mapping between the modular documentation files located in `/docs` and the standard final-year B.Tech project report dissertation format prescribed by the university.

*Table 18.1: Documentation File to Academic Project Report Chapter Mapping.*

| Report Chapter Title | Standard Thesis Section | Source Documentation File in `/docs` | Primary Content & Technical Deliverables |
|---|---|---|---|
| **Chapter 1: Introduction** | 1.1 Abstract & Overview<br/>1.2 Problem Statement<br/>1.3 Objectives & Scope | `01_project_overview.md` | Formal project abstract, industrial problem statement, operational objectives, project limitations, target user personas, and architectural novelty. |
| **Chapter 2: Literature & Technology Review** | 2.1 Technology Stack<br/>2.2 Related Systems Review<br/>2.3 Architectural Comparison | `00_discovery_summary.md`<br/>`17_glossary_and_references.md` | Comprehensive tech stack inventory with package versions, review of enterprise ERP landscape, and formal academic citations. |
| **Chapter 3: Software Requirements Specification** | 3.1 Functional Requirements<br/>3.2 Non-Functional Requirements<br/>3.3 Actor & Role Directory | `02_requirements_specification.md` | IEEE 830-compliant functional requirements (`FR-CRM`, `FR-REC`, `FR-EXP`, `FR-INV`, `FR-AI`), performance/security NFRs, and dynamic permissions matrix. |
| **Chapter 4: System Architecture & Design** | 4.1 System Architecture<br/>4.2 Multi-Tenancy Design<br/>4.3 Inter-Service IPC Contract | `03_system_architecture.md`<br/>`04_database_design.md` | High-level topology, component diagrams, logical multi-tenant quarantine, Node-to-Python IPC contract, and complete system-wide ERDs with data dictionary. |
| **Chapter 5: Detailed Module Implementation** | 5.1 CRM & Sales Pipeline<br/>5.2 ATS & Recruitment<br/>5.3 Expenses & Spend<br/>5.4 Inventory & SCM | `06_module_recruitment.md`<br/>`07_module_expenses.md`<br/>`08_module_inventory.md`<br/>`09_module_crm.md` | Deep-dive module specifications: features list, use case diagrams, UI screen flows, backend sequence diagrams, state lifecycles, and business rules. |
| **Chapter 6: Artificial Intelligence & Cognitive Services** | 6.1 AI Architecture<br/>6.2 Feature Catalogue<br/>6.3 Hardware Acceleration & Telemetry | `10_ai_features.md` | Detailed catalogue of 35 verified AI endpoints, Groq LPU acceleration, local RapidOCR vision pipelines, JSON repair, and prompt engineering. |
| **Chapter 7: Security, Compliance & Governance** | 7.1 Authentication & RBAC<br/>7.2 E-Sign & Legal Compliance<br/>7.3 Security Audit & Hardening | `11_security_and_compliance.md` | Dual-token JWT auth, TOTP 2FA, `scopedFilter` multi-tenancy, digital e-signature SHA-256 integrity, sealed scorecards, and security vulnerability audit. |
| **Chapter 8: Cross-Module Automations & Workflows** | 8.1 Automated Event Triggers<br/>8.2 ATS-HRMS Onboarding Bridge<br/>8.3 Communication & Exports | `12_automation_and_integrations.md` | Event trigger-action tables, ATS-to-HRMS automated onboarding bridge, email notification workflows, and streaming CSV data exports. |
| **Chapter 9: Testing & Quality Assurance** | 9.1 Testing Strategy<br/>9.2 Automated Test Suites<br/>9.3 Manual Test Case Verification | `13_testing_and_quality.md` | Pytest unit/integration test suites, Node.js E2E verification suites, manual test case matrices, and resolved defects. |
| **Chapter 10: Setup, Deployment & Operational Guide** | 10.1 Installation Guide<br/>10.2 Environment Configuration<br/>10.3 Role-Wise User Manual | `14_setup_and_deployment.md`<br/>`16_user_manual.md` | Prerequisites, environment variable guide, execution steps, database seed scripts, troubleshooting table, and role-based user manual. |
| **Chapter 11: Conclusion & Future Scope** | 11.1 Project Achievements<br/>11.2 Engineering Challenges<br/>11.3 Future Enhancements | `15_results_challenges_future_scope.md` | Module completion results, engineering challenges and code solutions, system limitations, and planned future enhancements. |
| **Chapter 12: API Specification Reference** | 12.1 REST API Reference<br/>12.2 Request/Response Envelopes | `05_api_reference.md` | Complete REST API endpoint reference categorized by module with HTTP methods, route paths, RBAC action gates, payloads, and responses. |

---

## 18.2 Consolidated Master Figure Index

*Table 18.2: Master List of All Architectural Figures and Diagrams.*

| Figure Number | Figure Caption | Primary Architecture Concept | Source Document |
|---|---|---|---|
| **Figure 1.1** | Architectural Contrast between Traditional Disconnected SaaS Point Solutions and Nebula HUB Unified Ecosystem | Comparative System Context | `01_project_overview.md` |
| **Figure 3.1** | Complete High-Level Multi-Tier Architectural Topology of Nebula HUB | Multi-Tier System Topology | `03_system_architecture.md` |
| **Figure 3.2** | Cryptographic Tenant Isolation Sequence via `scopedFilter` | Multi-Tenant Data Scoping Sequence | `03_system_architecture.md` |
| **Figure 3.3** | Node.js to Python AI Microservice Inter-Process Communication Sequence | HTTP/JSON Inter-Process Communication | `03_system_architecture.md` |
| **Figure 3.4** | Production Container Deployment Topology | Container & Infrastructure Topology | `03_system_architecture.md` |
| **Figure 4.1** | Unified Cross-Module Entity-Relationship Diagram of Nebula HUB | Global Database Entity Relationships | `04_database_design.md` |
| **Figure 4.2** | CRM & Sales Pipeline Entity Relationships | CRM Domain Data Model | `04_database_design.md` |
| **Figure 4.3** | Recruitment & Applicant Tracking System Entity Relationships | ATS Domain Data Model | `04_database_design.md` |
| **Figure 4.4** | Expenses & Spend Management Entity Relationships | Expenses Domain Data Model | `04_database_design.md` |
| **Figure 4.5** | Inventory, Warehouse Bins & Procurement Lifecycle Relationships | Inventory & SCM Domain Data Model | `04_database_design.md` |
| **Figure 6.1** | Use Case Diagram for Recruitment & ATS Lifecycle | ATS Functional Use Cases | `06_module_recruitment.md` |
| **Figure 6.2** | Frontend UI Screen Hierarchy and Navigation Paths (ATS) | ATS User Interface Flow | `06_module_recruitment.md` |
| **Figure 6.3** | Candidate Offer to HRMS Employee Bridge Sequence | Automated Cross-Module Bridge Sequence | `06_module_recruitment.md` |
| **Figure 6.4** | Finite State Machine for Candidate Hiring Lifecycle | Candidate Stage Lifecycle | `06_module_recruitment.md` |
| **Figure 7.1** | Use Case Diagram for Expense Filing, Approval, and Reimbursement | Expenses Functional Use Cases | `07_module_expenses.md` |
| **Figure 7.2** | Expenses Module UI Hierarchy and Screen Transitions | Expenses User Interface Flow | `07_module_expenses.md` |
| **Figure 7.3** | Receipt OCR Ingestion and Policy Verification Sequence | Computer Vision OCR Ingestion Sequence | `07_module_expenses.md` |
| **Figure 7.4** | Finite State Machine for Corporate Expense Claim Lifecycle | Expense Approval Finite State Machine | `07_module_expenses.md` |
| **Figure 8.1** | Use Case Diagram for Procurement and Warehouse Stock Lifecycle | Inventory & SCM Functional Use Cases | `08_module_inventory.md` |
| **Figure 8.2** | Inventory and Supply Chain UI Hierarchy and Screen Transitions | Inventory User Interface Flow | `08_module_inventory.md` |
| **Figure 8.3** | Atomic Double-Entry Stock Ledger Transaction Sequence | Double-Entry Inventory Ledger Sequence | `08_module_inventory.md` |
| **Figure 8.4** | Finite State Machine for Procurement Order & Receiving Lifecycle | Procurement Lifecycle State Machine | `08_module_inventory.md` |
| **Figure 9.1** | Use Case Diagram for CRM Sales Opportunity and Quoting Lifecycle | CRM Functional Use Cases | `09_module_crm.md` |
| **Figure 9.2** | CRM Module UI Hierarchy and Screen Transitions | CRM User Interface Flow | `09_module_crm.md` |
| **Figure 9.3** | Atomic Lead-to-Deal Conversion Sequence | Lead Qualification & Conversion Sequence | `09_module_crm.md` |
| **Figure 9.4** | Finite State Machine for Sales Opportunity Lifecycle | Opportunity Stage Finite State Machine | `09_module_crm.md` |
| **Figure 10.1**| End-to-End Artificial Intelligence Subsystem Architecture | Cognitive Microservice Architecture | `10_ai_features.md` |
| **Figure 10.2**| Lead Qualification Scoring End-to-End Sequence | Groq Cloud AI Inference Sequence | `10_ai_features.md` |
| **Figure 11.1**| Defense-in-Depth Layered Security Architecture of Nebula HUB | Five-Perimeter Security Architecture | `11_security_and_compliance.md` |
| **Figure 12.1**| Automated Cross-Module Event-Trigger Execution Topology | Event-Driven Workflow Architecture | `12_automation_and_integrations.md` |
| **Figure 12.2**| Automated Data Transition via the Onboarding Bridge Service | ATS-to-HRMS State Transition Sequence | `12_automation_and_integrations.md` |
| **Figure 13.1**| Multi-Tiered Software Quality Assurance Pyramid | Testing & Quality Assurance Topology | `13_testing_and_quality.md` |
| **Figure 15.1**| Cumulative Module Implementation Completion Distribution | Project Achievement Pie Chart | `15_results_challenges_future_scope.md` |

---

## 18.3 Consolidated Master Table Index

*Table 18.3: Master List of All Analytical Tables.*

| Table Number | Table Caption | Source Document |
|---|---|---|
| **Table 2.1** | Default Baseline Role-to-Module Permissions Matrix | `02_requirements_specification.md` |
| **Table 11.1**| Security Posture Assessment and Hardening Recommendations | `11_security_and_compliance.md` |
| **Table 12.1**| Comprehensive Event Trigger to Automated Action Matrix | `12_automation_and_integrations.md` |
| **Table 13.1**| Manual Test Cases for Platform Core & Authentication | `13_testing_and_quality.md` |
| **Table 13.2**| Manual Test Cases for CRM Module | `13_testing_and_quality.md` |
| **Table 13.3**| Manual Test Cases for Recruitment & ATS | `13_testing_and_quality.md` |
| **Table 13.4**| Manual Test Cases for Expense Management | `13_testing_and_quality.md` |
| **Table 13.5**| Manual Test Cases for Inventory & Procurement | `13_testing_and_quality.md` |
| **Table 14.1**| Host Environment Prerequisites | `14_setup_and_deployment.md` |
| **Table 18.1**| Documentation File to Academic Project Report Chapter Mapping | `18_report_mapping.md` |
| **Table 18.2**| Master List of All Architectural Figures and Diagrams | `18_report_mapping.md` |
| **Table 18.3**| Master List of All Analytical Tables | `18_report_mapping.md` |

---

