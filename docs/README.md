# Nebula HUB â€” Enterprise Documentation Suite & Report Directory

**Project Title:** Nebula HUB â€” Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
**Academic Target:** Final-Year B.Tech Computer Science & Engineering Capstone Project Report  
**Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**Documentation Version:** 1.0 (Production Verified)  
**Compilation Date:** November 2026  

---

## 1. Executive Overview

This directory (`/docs`) contains the complete, report-grade technical documentation for the **Nebula HUB** project. The documentation has been produced via exhaustive static and runtime analysis of the entire codebase (Node.js Express backend, React 19 / TypeScript frontend, Python FastAPI AI microservice, and 110+ MongoDB Mongoose schemas). 

Every document is written in formal, rigorous academic English adhering to IEEE/ISO software documentation standards, structured with numbered headings, and accompanied by Mermaid architectural diagrams and data dictionaries to facilitate rapid translation into final-year engineering thesis chapters.

---

## 2. Master Document Index & Synopsis

| File Identifier | Document Title | Synopsis / Description |
|---|---|---|
| [`00_discovery_summary.md`](./00_discovery_summary.md) | **Discovery Summary & Codebase Audit** | High-level codebase folder tree, comprehensive inventory of all technologies and libraries with pinned versions, system-wide module discovery, and implementation status matrices. |
| [`01_project_overview.md`](./01_project_overview.md) | **Project Overview & Academic Abstract** | Academic abstract (180 words), industrial problem statement, operational objectives, project scope and limitations, target user personas, key engineering contributions, and architectural novelty. |
| [`02_requirements_specification.md`](./02_requirements_specification.md) | **Software Requirements Specification (SRS)** | IEEE 830-compliant functional requirements (`FR-CORE`, `FR-CRM`, `FR-REC`, `FR-EXP`, `FR-INV`, `FR-HRM`, `FR-AI`, `FR-ANA`), performance and security non-functional requirements, actor directory, and the dynamic 15-role permissions matrix. |
| [`03_system_architecture.md`](./03_system_architecture.md) | **System Architecture & Design** | Multi-tier topology diagram, 4-plane layered architecture, logical multi-tenant quarantine via `scopedFilter`, Node.js to Python AI inter-process communication (IPC) contracts, and architectural trade-off evaluations. |
| [`04_database_design.md`](./04_database_design.md) | **Database Design & Data Architecture** | Global and per-module Mermaid Entity-Relationship Diagrams (ERD), full data dictionary across all primary collections, indexing strategies, compound keys, and state enums across 110+ Mongoose models. |
| [`05_api_reference.md`](./05_api_reference.md) | **Comprehensive REST API Reference** | Complete endpoint catalogue grouped by module (Auth, Users, CRM, Recruitment, Expenses, Inventory, HRMS, Analytics) with HTTP methods, route paths, RBAC action gates, payloads, and response structures. |
| [`06_module_recruitment.md`](./06_module_recruitment.md) | **Recruitment & ATS Module Specification** | In-depth ATS specification: manpower requisition governance, public careers portal, resume parsing, interactive ATS Kanban pipeline, sealed interview scorecards, digital e-signatures, and the automated HRMS employee bridge. |
| [`07_module_expenses.md`](./07_module_expenses.md) | **Expenses & Spend Management Specification** | Deep-dive spend management specification: self-service claim ingestion, offline ONNX computer vision receipt OCR, natural language parsing, corporate policy engines, multi-tier approvals, and payment batch clearing. |
| [`08_module_inventory.md`](./08_module_inventory.md) | **Inventory, SCM & Procurement Specification** | SCM module specification: multi-warehouse bin tracking, immutable double-entry `StockLedger`, batch/serial tracking, procurement cycles (PR $\rightarrow$ PO $\rightarrow$ GRN), WAC/FIFO asset valuation, and predictive demand forecasting. |
| [`09_module_crm.md`](./09_module_crm.md) | **Customer Relationship Management (CRM) Spec** | CRM module specification: inbound lead capture, atomic conversion, interactive Kanban pipeline with 14-day stalled SLA alerts, mandatory lost reason capture, CPQ quoting with vector PDF export, and support tickets. |
| [`10_ai_features.md`](./10_ai_features.md) | **AI Architecture & Feature Catalogue** | Comprehensive catalogue of all 35 verified AI endpoints across CRM, Recruitment, Expenses, Inventory, and Analytics; Groq Cloud LPU acceleration (`openai/gpt-oss-120b`), prompt engineering, and self-healing JSON repair. |
| [`11_security_and_compliance.md`](./11_security_and_compliance.md) | **Security, Compliance & Data Governance** | Five-perimeter security model, dual-token JWT lifecycle, TOTP 2FA, `scopedFilter` row-level isolation, digital e-signature SHA-256 integrity, sealed scorecards, EEO data quarantine, and an objective security audit. |
| [`12_automation_and_integrations.md`](./12_automation_and_integrations.md) | **Automation, Integrations & Workflows** | Event-driven automation directory (Trigger $\rightarrow$ Action table), transactional email workflows, the automated ATS-to-HRMS onboarding bridge sequence, and streaming CSV data export engines. |
| [`13_testing_and_quality.md`](./13_testing_and_quality.md) | **Software Testing & Quality Assurance** | Quality assurance strategy, Pytest unit/integration test suites in `ai/tests/`, Node.js E2E lifecycle test suites in `Backend/src/scripts/`, manual test case matrices per module, and resolved engineering defects. |
| [`14_setup_and_deployment.md`](./14_setup_and_deployment.md) | **Setup, Configuration & Deployment Guide** | Host environment prerequisites, complete environment variable configuration guides (`Backend/.env` and `ai/.env`), step-by-step setup commands, database seed scripts, demo user credentials, and troubleshooting guide. |
| [`15_results_challenges_future_scope.md`](./15_results_challenges_future_scope.md) | **Results, Challenges & Future Scope** | Module-wise implementation achievements, technical engineering challenges and code solutions, system limitations, and clearly marked planned enhancements (hardware RFID scanning, WebRTC softphone, etc.). |
| [`16_user_manual.md`](./16_user_manual.md) | **User Manual & Operational Guide** | Role-wise operational walkthroughs for Sales Reps, Recruiters, Employees, Managers, Inventory Officers, and Super Administrators with UI screen hierarchy and screenshot placeholders. |
| [`17_glossary_and_references.md`](./17_glossary_and_references.md) | **Glossary & Academic References** | Alphabetical technical glossary defining 35+ architectural terms and formal academic references (IEEE standards, RFCs, research papers, and technical whitepapers). |
| [`18_report_mapping.md`](./18_report_mapping.md) | **University Project Report Mapping Guide** | Direct structural mapping connecting each documentation file to standard final-year B.Tech thesis chapters, accompanied by a consolidated master figure index (33 figures) and table index (12 tables). |

---

## 3. Recommended Reading Order

For technical evaluators, academic project guides, and software engineers, the following sequential reading order is recommended:

```mermaid
flowchart LR
    Start([Start]) --> Overview["01_project_overview.md<br/>(Scope, Abstract & Novelty)"]
    Overview --> Discovery["00_discovery_summary.md<br/>(Tech Stack & Code Inventory)"]
    Discovery --> Architecture["03_system_architecture.md<br/>& 04_database_design.md<br/>(System Topologies & ERD)"]
    Architecture --> Modules["06 to 09 Module Specs<br/>(CRM, ATS, Spend, SCM)"]
    Modules --> AI["10_ai_features.md<br/>(35 AI Endpoints & Groq LPU)"]
    AI --> Security["11_security_and_compliance.md<br/>(Multi-Tenancy & E-Sign)"]
    Security --> Verification["13_testing_and_quality.md<br/>& 14_setup_and_deployment.md<br/>(Tests & Execution)"]
    Verification --> Mapping["18_report_mapping.md<br/>(Report Assembly Guide)"]
    Mapping --> EndNode([Report Complete])
```

1. **Executive Context:** Begin with [`01_project_overview.md`](./01_project_overview.md) to grasp the core problem statement, objectives, and architectural novelty.
2. **Technical Grounding:** Review [`00_discovery_summary.md`](./00_discovery_summary.md) for the verified technology stack and dependency inventory.
3. **Core Engineering & Data Models:** Read [`03_system_architecture.md`](./03_system_architecture.md) and [`04_database_design.md`](./04_database_design.md) to understand multi-tenant isolation, inter-service IPC, and database schemas.
4. **Functional Module Deep-Dives:** Explore the module chapters:
   - [`06_module_recruitment.md`](./06_module_recruitment.md) (ATS & Hiring)
   - [`07_module_expenses.md`](./07_module_expenses.md) (Spend & Approvals)
   - [`08_module_inventory.md`](./08_module_inventory.md) (SCM & Stock Ledger)
   - [`09_module_crm.md`](./09_module_crm.md) (Sales & CPQ)
5. **Cognitive Services:** Inspect [`10_ai_features.md`](./10_ai_features.md) for the complete catalogue of 35 verified Groq Cloud AI capabilities.
6. **Governance & Execution:** Conclude with [`11_security_and_compliance.md`](./11_security_and_compliance.md), [`13_testing_and_quality.md`](./13_testing_and_quality.md), and [`14_setup_and_deployment.md`](./14_setup_and_deployment.md) for testing suites, setup instructions, and deployment topology.
7. **Academic Assembly:** Reference [`18_report_mapping.md`](./18_report_mapping.md) to assemble your thesis dissertation.

---

## 4. Documentation Coverage Report

This section documents the formal coverage and verification state of the codebase audit.

### 4.1 Fully Documented Subsystems (100% Code-Verified)
- **Multi-Tenant Authentication & Core Security:** Fully documented and verified against `authController.js`, `tenant.js`, `auth.js`, `User.js`, `Organization.js`, and `otplib` 2FA.
- **Dynamic RBAC & Permissions Engine:** Fully documented against `Permission.js`, `roles.js`, and `moduleAccess.js`.
- **CRM & Sales Operations:** Fully documented against `dealController.js`, `leadController.js`, `quoteController.js`, `KanbanBoard.tsx`, and `PipelinePage.tsx`.
- **Recruitment & Applicant Tracking System (ATS):** Fully documented against `candidateController.js`, `offerController.js`, `hiringHrmsBridgeController.js`, `RecruitmentKanban.tsx`, and `CandidateOfferSigningPage.tsx`.
- **Expenses & Spend Management:** Fully documented against `expenseClaimController.js`, `expenseApprovalController.js`, `policyEngineService.js`, and `RapidOCR` vision modules.
- **Inventory, Warehousing & Procurement:** Fully documented against `inventoryItemController.js`, `stockLedgerService.js`, `procurementController.js`, and `Warehouse.js`.
- **AI Microservice & Groq Integration:** Fully documented across all 35 endpoints in `ai/app/routers/*` and `aiPythonClient.js`.
- **Unified Analytics & Operational Telemetry:** Fully documented against `analyticsController.js`, `AiRun.js`, and `UnifiedAnalyticsPage.tsx`.

### 4.2 Partially Implemented Areas Marked `[Partial]` or `[Planned]`
- **Bank Gateway Rails (`[Planned]`):** Payment batch files generate compliant CSV/ACH manifests (`paymentBatchController.js`), but direct automated banking webhook execution is marked as `[Planned]`.
- **Hardware Barcode / RFID Scanning (`[Planned]`):** Barcode rendering utilizes Code128 format; direct hardware WebUSB/WebBluetooth driver integration is marked as `[Planned]`.
- **VoIP Telephony Softphone (`[Planned]`):** CRM call logging and task creation are fully functional; browser-based WebRTC dialing is marked as `[Planned]`.
- **Job Board Direct Multiposting (`[Planned]`):** External public careers portal is operational; direct two-way LinkedIn Recruiter API syndication is marked as `[Planned]`.

*All documentation files in this directory are synchronized, cross-referenced, and ready for academic submission.*
