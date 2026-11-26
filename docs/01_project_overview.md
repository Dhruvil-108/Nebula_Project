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
