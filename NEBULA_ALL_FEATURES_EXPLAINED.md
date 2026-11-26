# Nebula HUB — Complete Project Features Catalog
## Academic Viva & External Faculty Examination Reference Guide

> **Project Title:** Nebula HUB — Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
> **Course:** B.Tech Computer Science & Engineering (Semester 7 — Minor Project)  
> **Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
> **Core Architecture:** Decoupled Multi-Tenant Architecture (React 19 + Node.js/Express + MongoDB + Python/FastAPI + Groq LLM)  
> **Purpose:** Comprehensive feature catalog explaining every single functional and technical capability in exactly two concise lines with simple, standard computer science and software engineering terms for external faculty evaluation.

---

### Executive Technology Stack Overview

| Subsystem | Technologies & Frameworks | Key Technical Role |
|---|---|---|
| **Frontend UI** | React 19, TypeScript, Vite, Tailwind CSS, Framer Motion | Single-Page Application (SPA) with reactive component hierarchy and animations |
| **Client State & Cache** | TanStack React Query 5, Axios Interceptors, React Context | Server-state caching, automatic query re-fetching, and silent JWT token refresh |
| **Backend REST API** | Node.js (v18+), Express.js, CommonJS modular architecture | Central RESTful API Gateway, route middleware chains, and business logic controllers |
| **Database & ODM** | MongoDB 6+, Mongoose 8 (with native transactions & indexing) | Document-oriented NoSQL storage with strict row-level multi-tenant data scoping |
| **Security & Auth** | JSON Web Tokens (JWT), bcryptjs, otplib (TOTP 2FA), Helmet | Stateless dual-token authentication, cryptographic hashing, and HTTP security headers |
| **AI Microservice** | Python 3.11, FastAPI, Uvicorn, Pydantic v2, Groq SDK | Asynchronous high-throughput AI microservice running `openai/gpt-oss-120b` |
| **Vision & Math Engines** | RapidOCR (ONNX), PyMuPDF, Statsmodels, NumPy, RapidFuzz | Offline document OCR, resume parsing, time-series forecasting, and fuzzy deduplication |
| **Reporting & Export** | PDFKit, Nodemailer, Swagger-UI (OpenAPI 3.0) | Server-side vector PDF streaming, transactional email dispatch, and live API documentation |

---

## Table of Contents

1. [Module 1: Platform Core, Multi-Tenancy & Security Architecture](#module-1-platform-core-multi-tenancy--security-architecture)
2. [Module 2: Master Admin Portal (Platform Owner Operations)](#module-2-master-admin-portal-platform-owner-operations)
3. [Module 3: Human Resource Management System (HRMS) & Workforce Operations](#module-3-human-resource-management-system-hrms--workforce-operations)
4. [Module 4: Customer Relationship Management (CRM) & Sales Pipeline](#module-4-customer-relationship-management-crm--sales-pipeline)
5. [Module 5: Recruitment & Applicant Tracking System (ATS)](#module-5-recruitment--applicant-tracking-system-ats)
6. [Module 6: Expenses, Corporate Spend & Travel Management](#module-6-expenses-corporate-spend--travel-management)
7. [Module 7: Inventory, Supply Chain & Procurement Management](#module-7-inventory-supply-chain--procurement-management)
8. [Module 8: Unified Cross-Module Analytics & Business Intelligence Hub](#module-8-unified-cross-module-analytics--business-intelligence-hub)
9. [Module 9: AI & Machine Learning Intelligence Microservice](#module-9-ai--machine-learning-intelligence-microservice)
10. [Module 10: Enterprise Cross-Cutting Technical Services](#module-10-enterprise-cross-cutting-technical-services)
11. [Examiner Quick-Reference: Top Technical Questions & Answers](#examiner-quick-reference-top-technical-questions--answers)

---

## Module 1: Platform Core, Multi-Tenancy & Security Architecture

#### 1. Multi-Tenant Organization Onboarding Wizard
- **Line 1 (Functionality):** Provides a multi-step guided registration interface that captures corporate organization metadata, industry verticals, administrator credentials, and initial team invitations.
- **Line 2 (Technical Mechanism):** Communicates with backend endpoints that validate business unique identifiers and initialize tenant-specific schemas without requiring separate physical database instances.

#### 2. Atomic Transactional Signup Engine
- **Line 1 (Functionality):** Guarantees that organization creation, root super-admin account provisioning, and invitation generation succeed together or fail completely with zero orphaned records.
- **Line 2 (Technical Mechanism):** Employs MongoDB two-phase commit transactions via Mongoose sessions (`session.withTransaction`) to enforce ACID consistency across isolated database collections.

#### 3. Stateless In-Memory Access Token Architecture
- **Line 1 (Functionality):** Authenticates incoming client requests using short-lived JSON Web Tokens (15-minute lifespan) containing user identity and tenant scope.
- **Line 2 (Technical Mechanism):** Stores the access token purely in JavaScript application memory rather than localStorage or cookies, completely mitigating Cross-Site Scripting (XSS) credential theft.

#### 4. Cryptographic Refresh Token Rotation
- **Line 1 (Functionality):** Maintains persistent user login sessions securely by issuing a long-lived token (7-day lifespan) that is destroyed and replaced upon every single renewal cycle.
- **Line 2 (Technical Mechanism):** Persists only a salted bcrypt hash of the active refresh token in MongoDB, immediately revoking the entire user session tree if reuse or token hijacking is detected.

#### 5. Transparent Axios Response Interceptor (Silent Session Restore)
- **Line 1 (Functionality):** Seamlessly restores user authentication across page reloads and refreshes expired tokens in the background without interrupting user interface operations.
- **Line 2 (Technical Mechanism):** Employs an Axios HTTP response interceptor that catches HTTP 401 Unauthorized errors, pauses pending requests in a promise queue, exchanges the refresh token, and re-dispatches the original calls.

#### 6. Row-Level Multi-Tenant Database Isolation (`scopedFilter`)
- **Line 1 (Functionality):** Completely isolates business data between distinct subscribing companies so that no tenant can ever view or manipulate another company's records.
- **Line 2 (Technical Mechanism):** Enforces a centralized query middleware helper that automatically injects indexed `{ organizationId: req.user.organizationId }` constraints into every MongoDB find, update, and delete operation.

#### 7. 62-Module Hierarchical Parent-Child Permission Matrix (Granular RBAC)
- **Line 1 (Functionality):** Regulates fine-grained access permissions across 62 system modules (7 Parent Modules: CRM, HRMS, Recruitment, Expenses, Inventory, Unified Analytics, Administration + 55 Child Sub-Modules) with strict parent-child cascading dependency (access to any child sub-module strictly requires access to its parent module) rendered through an interactive Accordion Tree UI with granular action drawer (View, Create, Edit, Delete, Export, Approve).
- **Line 2 (Technical Mechanism):** Evaluates actions against a per-tenant MongoDB `Permission` collection supporting discrete action flags cached in memory and enforced via `useModuleAccess`, `useCrmModuleAccess`, and backend `requireModuleAccess` middleware.

#### 8. Role-Wise Tailored Dashboards & Super-Admin Governance
- **Line 1 (Functionality):** Provides distinct, tailored KPI dashboards customized for 9 corporate roles (Super Admin, Admin, Manager, HR, Recruiter, Sales, Finance, Employee, Intern) alongside primary organization creator unrestricted administrative governance.
- **Line 2 (Technical Mechanism):** Renders dedicated client-side dashboard engines (`ManagerDashboard`, `EmployeeDashboard`, `HRDashboard`, `RecruiterDashboard`, `SalesDashboard`, `FinanceDashboard`, `ExecutiveDashboard`) with role-scoped metric aggregation endpoints, paired with an early-return authorization check in `requireRole` and `requireModuleAccess` Express middleware chains.

#### 9. Two-Factor Authentication (2FA via RFC 6238 TOTP)
- **Line 1 (Functionality):** Provides secondary login verification requiring an ephemeral 6-digit passcode generated by mobile authenticator applications like Google Authenticator.
- **Line 2 (Technical Mechanism):** Generates base-32 cryptographically secure shared secrets rendered into QR codes via `otplib` and validates incoming time-based one-time passwords within strict clock-drift windows.

#### 10. Security HTTP Headers Suite (Helmet Defense)
- **Line 1 (Functionality):** Shields the client application and server endpoints against common web vulnerabilities, clickjacking, MIME sniffing, and cross-site protocol downgrades.
- **Line 2 (Technical Mechanism):** Integrates the `helmet` Express middleware to configure strict HTTP headers including Strict-Transport-Security (HSTS), X-Content-Type-Options, X-Frame-Options, and Content Security Policies.

#### 11. Origin-Restricted Cross-Origin Resource Sharing (CORS)
- **Line 1 (Functionality):** Restricts HTTP API access strictly to authorized frontend origins, rejecting unauthorized cross-site domain requests at the network perimeter.
- **Line 2 (Technical Mechanism):** Configures Express CORS middleware with dynamic origin reflection matching validated environment domain whitelists and pre-flight `OPTIONS` caching.

#### 12. Tiered Rate Limiting & Brute-Force Throttling
- **Line 1 (Functionality):** Protects authentication gateways and API resources from brute-force password guessing, credential stuffing, and Distributed Denial of Service (DDoS) traffic spikes.
- **Line 2 (Technical Mechanism):** Utilizes `express-rate-limit` with segmented IP memory stores, enforcing strict 5 req/15 min thresholds on auth endpoints and 200 req/15 min across standard business routes.

#### 13. Centralized User Account Provisioning & Role Delegation
- **Line 1 (Functionality):** Enables administrators and HR personnel to create corporate accounts, assign job titles, bind official email addresses, and delegate system operational roles.
- **Line 2 (Technical Mechanism):** Validates creator role authority in Express controllers, generates random initial credential salts, and sends cryptographically hashed activation links via SMTP.

#### 14. User Profile & Digital Avatar Management
- **Line 1 (Functionality):** Allows individual employees to view personal dossiers, update contact preferences, manage notification channels, and upload personal profile photos.
- **Line 2 (Technical Mechanism):** Processes multipart image uploads via Multer, validates MIME signatures and file size caps, and persists optimized graphic paths mapped to user document records.

#### 15. Immutable Platform Security Audit Logger
- **Line 1 (Functionality):** Records an unalterable forensic event log of critical administrative actions, permission overrides, credential changes, and authentication attempts.
- **Line 2 (Technical Mechanism):** Asynchronously writes structured log documents to a dedicated capped MongoDB `AuditLog` collection capturing actor IDs, IP addresses, HTTP user-agents, and JSON diffs.

---

## Module 2: Master Admin Portal (Platform Owner Operations)

#### 16. Out-of-Band Master Platform Authentication
- **Line 1 (Functionality):** Provides a specialized, isolated authentication interface reserved exclusively for the SaaS application owners to manage the entire multi-tenant infrastructure.
- **Line 2 (Technical Mechanism):** Operates on dedicated `/api/v1/master/auth` endpoints with distinct credential hashing mechanisms and master JWT signatures completely separated from tenant user collections.

#### 17. IP-Whitelisted Network Perimeter (`masterIpGuard`)
- **Line 1 (Functionality):** Restricts access to master administration panels strictly to pre-authorized corporate IP addresses, blocking unauthorized connection attempts globally.
- **Line 2 (Technical Mechanism):** Intercepts inbound master HTTP requests via Express network middleware, resolving client IP headers (`X-Forwarded-For`) against static CIDR whitelists before executing route logic.

#### 18. Multi-Tenant Fleet Health & Resource Monitor
- **Line 1 (Functionality):** Displays live operational metrics across all registered tenant organizations, including total active user counts, storage utilization, and database document volumes.
- **Line 2 (Technical Mechanism):** Executes optimized MongoDB aggregation pipelines across multi-tenant collections, returning consolidated system metrics displayed on real-time administrative dashboards.

#### 19. Organization Lifecycle Governance & Suspension Controls
- **Line 1 (Functionality):** Allows platform owners to provision new corporate tenants, adjust subscription limits, or instantly suspend non-compliant or delinquent organizations with a single switch.
- **Line 2 (Technical Mechanism):** Updates organization status flags in the database (`active`, `suspended`, `terminated`), causing the tenant authentication middleware to immediately reject token verification for all associated users.

#### 20. Cross-Tenant Global Audit Explorer
- **Line 1 (Functionality):** Equips platform engineers to search, filter, and inspect security events and operational errors across the entire multi-tenant customer base from one unified interface.
- **Line 2 (Technical Mechanism):** Provides indexed search over global audit collections with regex filtering by tenant ID, actor identity, date ranges, and HTTP response error codes.

#### 21. Global Feature Flag & System Settings Manager
- **Line 1 (Functionality):** Enables or disables beta features, third-party integrations, and AI microservice capabilities globally or on a per-tenant tier basis without redeploying code.
- **Line 2 (Technical Mechanism):** Stores configuration key-value pairs in a central database schema consumed by backend services through an in-memory TTL caching layer for instant propagation.

---

## Module 3: Human Resource Management System (HRMS) & Workforce Operations

#### 22. Dual-Key Employee Dossier & Identity Mapping
- **Line 1 (Functionality):** Maintains a comprehensive 360-degree personnel file organizing statutory tax data, bank details, emergency contacts, and academic history across 6 tabbed views.
- **Line 2 (Technical Mechanism):** Implements a bi-directional relational mapping pattern linking authentication `User` records with operational `Employee` documents using indexed Mongoose foreign keys.

#### 23. Historical Career Progression & Promotion Timeline (`JobHistory`)
- **Line 1 (Functionality):** Chronologically records every employee promotion, internal lateral transfer, department realignment, reporting manager change, and salary grade revision.
- **Line 2 (Technical Mechanism):** Appends immutable snapshot records to an embedded or referenced `JobHistory` sub-document array whenever administrative employee update mutations are executed.

#### 24. Multi-Branch Physical Location Directory
- **Line 1 (Functionality):** Configures and manages multiple physical corporate offices, campus branches, and geographic headquarters with custom timezones and local working calendars.
- **Line 2 (Technical Mechanism):** Stores location geospatial coordinates and operational metadata in the `BranchLocation` schema, providing location references for localized shift rosters and holidays.

#### 25. Standardized Enterprise Pay Grade Bands (L1–L7)
- **Line 1 (Functionality):** Defines organizational hierarchy and compensation structures by categorizing job roles into standardized competency and salary bands from junior to executive levels.
- **Line 2 (Technical Mechanism):** Connects designation schemas to integer-ranked pay scale bands (`L1` to `L7`), enforcing automated validation rules during job offer creation and salary revisions.

#### 26. Interactive Zoomable Organizational Command Tree (`OrgChartPage`)
- **Line 1 (Functionality):** Renders an interactive, visual hierarchy tree showing corporate reporting structures, direct reports, managerial spans of control, and departmental groupings.
- **Line 2 (Technical Mechanism):** Computes recursive employee hierarchy trees in backend aggregations and renders vector-based zoomable and collapsible SVG nodes using client-side layout engines.

#### 27. Multi-Shift Configuration & Rotational Rostering
- **Line 1 (Functionality):** Establishes flexible work shifts with defined start/end timings, lunch intervals, grace period tolerances, and rotational team scheduling rosters.
- **Line 2 (Technical Mechanism):** Maps shift configuration documents to employee assignments, enabling backend attendance engines to dynamically evaluate punctuality against assigned shift rules.

#### 28. Real-Time Geofenced Attendance Punch Bar
- **Line 1 (Functionality):** Enables employees to record daily check-ins, lunch breaks, and check-outs directly from the web header with real-time timers and geographic coordinate validation.
- **Line 2 (Technical Mechanism):** Employs browser HTML5 Geolocation APIs to transmit GPS coordinates to Express controllers, verifying distances against branch coordinates using Haversine formulas.

#### 29. Attendance Regularization & Missed Punch Dispute Workflow
- **Line 1 (Functionality):** Allows employees to submit formal dispute requests for missed or erroneous attendance punches with explanatory notes for managerial review and approval.
- **Line 2 (Technical Mechanism):** Dispatches approval notifications through a state machine (`pending` → `approved` / `rejected`), updating the canonical attendance punch record atomically upon managerial approval.

#### 30. Overtime-to-Compensatory Off (Comp-Off) Credit Engine
- **Line 1 (Functionality):** Automatically calculates overtime work performed during weekends or gazetted holidays and grants earned compensatory leave credits to the employee.
- **Line 2 (Technical Mechanism):** Analyzes verified attendance records exceeding shift durations on non-working calendar days and increments the employee's compensatory balance in the `CompOff` ledger.

#### 31. Multi-Tier Leave Request & Approval Pipeline
- **Line 1 (Functionality):** Empowers staff to apply for vacation, medical, or casual leave, routing requests through designated line managers and HR departments for approval.
- **Line 2 (Technical Mechanism):** Verifies leave entitlement availability, validates date intervals against existing bookings, and locks requested days in a pending state to prevent double-booking.

#### 32. Automated Sandwich Leave Detection Policy
- **Line 1 (Functionality):** Enforces corporate HR policies where weekends or public holidays falling between applied leave days are automatically counted as consumed leave.
- **Line 2 (Technical Mechanism):** Executes calendar parsing algorithms on backend leave applications that detect contiguous non-working days bordered by leave dates and adjusts day counts accordingly.

#### 33. Double-Entry Leave Balance Transaction Ledger (`LeaveLedger`)
- **Line 1 (Functionality):** Maintains a fully auditable accounting ledger recording every leave credit, deduction, cancellation, and year-end balance adjustment.
- **Line 2 (Technical Mechanism):** Applies double-entry debit/credit ledger patterns to the `LeaveLedger` collection, preventing state drift and providing an immutable audit history for every leave transaction.

#### 34. Pro-Rata Monthly Leave Accrual & Encashment Engine
- **Line 1 (Functionality):** Automatically credits monthly earned leaves based on employee tenure and enables departing or eligible staff to encash unused balances into monetary payouts.
- **Line 2 (Technical Mechanism):** Executes scheduled cron routines computing tenure-based pro-rata additions and integrates encashment formulas with the monthly payroll processing pipeline.

#### 35. Grade-Aware Dynamic Salary Structure Designer
- **Line 1 (Functionality):** Configures detailed compensation packages breaking down Gross Pay into Basic, House Rent Allowance (HRA), Special Allowances, and statutory Provident Fund deductions.
- **Line 2 (Technical Mechanism):** Stores percentage and fixed-value mathematical formulas in `SalaryStructure` schemas, allowing real-time client preview calculations and backend payroll computation.

#### 36. Batch Monthly Payroll Processing Engine
- **Line 1 (Functionality):** Processes company-wide monthly payroll runs in batch mode, generating itemized compensation line items across all active employees simultaneously.
- **Line 2 (Technical Mechanism):** Iterates over employee rosters, queries approved salary structures, aggregates approved reimbursement claims, and saves drafts ready for executive disbursement approval.

#### 37. Loss-of-Pay (LOP) Dynamic Calculation Algorithm
- **Line 1 (Functionality):** Automatically calculates salary deductions for unapproved absences, late arrivals exceeding grace limits, or unpaid leave taken during the billing cycle.
- **Line 2 (Technical Mechanism):** Correlates monthly attendance records with approved leave ledgers to determine unauthorized absent days and computes per-day salary deductions using standard calendar division formulas.

#### 38. Server-Side Vector PDF Payslip Streaming (`pdfkit`)
- **Line 1 (Functionality):** Allows employees to download cryptographically verifiable, publication-quality monthly payslips rendered with company branding, tax breakdowns, and net pay figures.
- **Line 2 (Technical Mechanism):** Dynamically draws vector graphics, tables, and typography server-side using the `pdfkit` library, streaming binary PDF buffers directly to the client browser without temporary disk storage.

#### 39. Measurable OKRs & Goal Tracking System
- **Line 1 (Functionality):** Aligns corporate strategy by allowing teams to set high-level Objectives connected to quantitative Key Results with weighted progress tracking bars.
- **Line 2 (Technical Mechanism):** Updates aggregate Objective completion percentages dynamically in MongoDB using weighted arithmetic rollups whenever individual Key Result values are modified.

#### 40. 360-Degree Performance Appraisal Review Cycles
- **Line 1 (Functionality):** Conducts comprehensive annual or quarterly performance reviews incorporating self-appraisals, line-manager evaluations, and anonymous peer feedback questionnaires.
- **Line 2 (Technical Mechanism):** Manages multi-evaluator review workflows through state-locked questionnaire schemas, aggregating qualitative comments and numeric scores into unified performance summaries.

#### 41. 9-Box Talent Calibration Matrix (Performance vs. Potential)
- **Line 1 (Functionality):** Visualizes the company workforce across a 3x3 grid plotting historical performance against leadership potential to identify high-performers and succession candidates.
- **Line 2 (Technical Mechanism):** Maps normalized evaluation scores onto Cartesian grid coordinates, enabling drag-and-drop talent reassignment and instant compensation increment modeling.

#### 42. Predictive Workforce Attrition Risk Radar
- **Line 1 (Functionality):** Alerts HR leadership to employees displaying elevated flight risk based on tenure milestones, compensation ratios, overtime spikes, and leave consumption patterns.
- **Line 2 (Technical Mechanism):** Computes multi-factor risk scores through statistical backend services and triggers automated retention review workflows for flagged profiles.

#### 43. Natural Language HR AI Copilot
- **Line 1 (Functionality):** Provides HR managers with an intelligent conversational assistant to query corporate policies, draft performance improvement plans, and summarize workforce demographics.
- **Line 2 (Technical Mechanism):** Routes natural language prompts through the Python FastAPI microservice, utilizing Groq's high-speed inference engine (`openai/gpt-oss-120b`) with contextual employee data injection.

#### 44. Centralized Digital Document Vault with Verification Badges
- **Line 1 (Functionality):** Stores identity proofs, academic degrees, tax declarations, and contracts in a secure repository featuring verified/rejected status badges.
- **Line 2 (Technical Mechanism):** Handles document uploads with strict MIME validation, attaches cryptographic checksums, and manages role-restricted download authorization via Express endpoints.

#### 45. Dynamic Organization Holiday Calendar
- **Line 1 (Functionality):** Publishes official paid public holidays and optional floating cultural holidays across different corporate branch locations.
- **Line 2 (Technical Mechanism):** Exposes calendar query endpoints consumed by both the frontend calendar dashboard and backend payroll/attendance calculation algorithms.

---

## Module 4: Customer Relationship Management (CRM) & Sales Pipeline

#### 46. Multi-Stage Sales Lead Pipeline Management
- **Line 1 (Functionality):** Captures prospective sales leads, tracks qualification statuses, assigns dedicated sales reps, and records lead acquisition channels (such as referral, web, or cold call).
- **Line 2 (Technical Mechanism):** Implements stateful pipeline progression (`new` → `contacted` → `qualified` → `proposal` → `won` / `lost`) backed by MongoDB indexing on lead source and assignment keys.

#### 47. Direct Web-to-Lead Ingestion Endpoint & Form Capture
- **Line 1 (Functionality):** Automatically ingests incoming website customer inquiries and landing page submissions directly into the CRM database in real time.
- **Line 2 (Technical Mechanism):** Exposes public, rate-limited REST endpoints (`/api/v1/crm/web-to-lead`) with CORS authorization and input sanitization that create new Lead documents automatically.

#### 48. One-Click Lead-to-Customer Account Conversion
- **Line 1 (Functionality):** Converts a qualified sales lead into a verified permanent Contact, corporate Company record, and active sales Deal with a single click without data re-entry.
- **Line 2 (Technical Mechanism):** Executes an atomic MongoDB database transaction copying lead attributes into new `Contact`, `Company`, and `Deal` collections while soft-deleting or marking the lead as converted.

#### 49. 360-Degree Contact & Company Master Directory
- **Line 1 (Functionality):** Organizes individual business contacts and corporate customer accounts with comprehensive dossiers tracking deal history, communication logs, and billing details.
- **Line 2 (Technical Mechanism):** Uses Mongoose population to aggregate related deals, support tickets, and activity logs into consolidated JSON responses powering the interactive `Account360Page` view.

#### 50. Drag-and-Drop Deal Pipeline Kanban Board
- **Line 1 (Functionality):** Visualizes open sales opportunities across customizable pipeline stages, allowing sales reps to advance deals smoothly via intuitive drag-and-drop.
- **Line 2 (Technical Mechanism):** Implements an accessible client-side drag-and-drop interface via `@dnd-kit/core`, dispatching optimistic UI updates while firing PATCH requests to persist stage transitions.

#### 51. Dynamic Win-Probability Weighting & Pipeline Forecasting
- **Line 1 (Functionality):** Calculates projected corporate sales revenue by multiplying total deal values by stage-specific historical closing probabilities.
- **Line 2 (Technical Mechanism):** Runs aggregation pipelines calculating mathematical expected monetary values ($\sum \text{Deal Amount} \times \text{Stage Probability}$) displayed on live revenue charts.

#### 52. Deal Stagnation & Dwell-Time SLA Breach Alerts
- **Line 1 (Functionality):** Highlights neglected sales deals that have lingered in a pipeline stage beyond acceptable threshold durations to prevent pipeline bottlenecks.
- **Line 2 (Technical Mechanism):** Evaluates `stageEnteredAt` timestamp deltas against configured stage SLA limits, dynamically displaying visual amber/red warning badges on Kanban cards.

#### 53. Configure, Price, Quote (CPQ) Proposal Engine
- **Line 1 (Functionality):** Empowers sales agents to build professional commercial quotations featuring multi-item line products, custom volume discounts, and localized tax calculations.
- **Line 2 (Technical Mechanism):** Stores itemized pricing arrays in `Quote` schemas, calculates mathematical subtotals, VAT, and discounts, and serializes finalized proposals into downloadable vector PDFs.

#### 54. Multi-Tier Product Catalog & Standard Price Books
- **Line 1 (Functionality):** Manages standard corporate product and service catalogs with support for tiered volume pricing, regional currencies, and seasonal discount schedules.
- **Line 2 (Technical Mechanism):** Maps `Product` items to specific `PriceBook` collections, allowing quotes and invoices to query current price schedules dynamically.

#### 55. Commercial Sales Orders & Client Invoice Generation
- **Line 1 (Functionality):** Converts accepted customer quotations into legally binding Sales Orders and generates commercial accounting invoices with payment tracking statuses.
- **Line 2 (Technical Mechanism):** Duplicates quotation line items into `Order` and `Invoice` schemas with status tracking flags (`draft`, `sent`, `partially_paid`, `paid`, `overdue`), linking directly to payment reconciliation.

#### 56. Automated Multi-Step Sales Email Sequences
- **Line 1 (Functionality):** Executes automated cold outreach campaigns that send personalized multi-step email follow-ups to prospective leads based on pre-defined delay schedules.
- **Line 2 (Technical Mechanism):** Stores sequence steps and timing intervals in database schemas, queuing automated email dispatches via background schedulers that halt immediately if a prospect replies.

#### 57. Trigger-Based Sales Automation Workflow Engine
- **Line 1 (Functionality):** Automates repetitive sales tasks such as auto-assigning high-value leads to senior reps or notifying account executives when deals cross revenue thresholds.
- **Line 2 (Technical Mechanism):** Implements an Event-Condition-Action (ECA) rule evaluation engine in Express middleware that listens for database mutation events and executes assigned action webhooks.

#### 58. Multi-Channel Customer Support Helpdesk & Ticketing
- **Line 1 (Functionality):** Tracks customer complaints and technical inquiries with priority levels (low, medium, high, urgent), ticket assignment, resolution SLAs, and customer communication threads.
- **Line 2 (Technical Mechanism):** Manages `Ticket` schemas with threaded comment arrays, SLA breach countdown timers, and automated customer status notification dispatches via email.

#### 59. Sales Quota & Rep Performance Target Tracking
- **Line 1 (Functionality):** Assigns monthly and quarterly revenue targets to individual sales representatives and visualizes individual quota attainment percentages.
- **Line 2 (Technical Mechanism):** Aggregates won deal values closed by each sales user within specified date ranges, computing percentage attainment metrics displayed on competitive team leaderboards.

#### 60. Geographic & Account Sales Territory Routing
- **Line 1 (Functionality):** Automatically routes incoming leads to specific sales teams based on geographic territories, industry sectors, or corporate revenue bands.
- **Line 2 (Technical Mechanism):** Matches incoming lead attributes against polygon or attribute boundary rules defined in `Territory` schemas during lead intake controllers.

#### 61. Custom Field Schema Builder for CRM Entities
- **Line 1 (Functionality):** Allows organization administrators to dynamically append custom data fields (text, dropdown, date, boolean) to Leads, Contacts, and Deals without modifying source code.
- **Line 2 (Technical Mechanism):** Persists dynamic key-value dictionaries within a flexible MongoDB `customFields` object, dynamically rendering matching form inputs on the React frontend.

#### 62. Bulk CSV/XLSX Entity Data Import & Export Engine
- **Line 1 (Functionality):** Enables businesses to migrate existing spreadsheets into Nebula CRM or export filtered records into CSV or Excel files for external reporting.
- **Line 2 (Technical Mechanism):** Streams incoming files through CSV/Excel parsers, validates column mappings against Mongoose schemas, executes bulk upsert operations, and streams exported CSV buffers back.

#### 63. AI-Powered Lead Scoring & Prioritization
- **Line 1 (Functionality):** Analyzes lead attributes, company scale, budget indicators, and interaction history to generate a predictive 0–100 quality score and qualification summary.
- **Line 2 (Technical Mechanism):** Forwards lead JSON payloads to the Python AI microservice, utilizing Groq LLM inference to evaluate conversion likelihood and save scores directly to lead records.

#### 64. AI Deal Health Diagnostics & Win/Loss Risk Analyzer
- **Line 1 (Functionality):** Scans deal timelines, client communication sentiment, and inactivity gaps to evaluate closing risks and identify hidden deal obstacles.
- **Line 2 (Technical Mechanism):** Prompts the Groq `openai/gpt-oss-120b` engine with deal activity timelines to generate risk classifications (low, medium, high) alongside concrete mitigation recommendations.

#### 65. AI Next-Best-Action (NBA) Sales Recommendations
- **Line 1 (Functionality):** Guides sales representatives on the optimal next step to advance a stalled deal, such as proposing a product demo, revising quote terms, or offering a trial.
- **Line 2 (Technical Mechanism):** Employs LLM few-shot reasoning models within the AI service that analyze current pipeline stage and activity context to generate actionable sales suggestions.

#### 66. AI Generative Sales Email & Follow-Up Drafter
- **Line 1 (Functionality):** Automatically generates professional, highly personalized sales outreach emails and meeting follow-up messages tailored to prospect industry and company pain points.
- **Line 2 (Technical Mechanism):** Combines customer persona variables into specialized LLM prompt templates, returning structured email subject lines and body copy ready for one-click dispatch.

#### 67. AI Unstructured Meeting Notes Action-Item Extractor
- **Line 1 (Functionality):** Transforms messy, unstructured raw sales call notes into organized summaries highlighting customer objections, budget limits, and concrete follow-up tasks.
- **Line 2 (Technical Mechanism):** Sends text transcripts to the FastAPI NLP parser, enforcing Pydantic schema validation to return structured JSON containing key decisions and assigned tasks.

---

## Module 5: Recruitment & Applicant Tracking System (ATS)

#### 68. Job Requisition Creation & Executive Approval Chain
- **Line 1 (Functionality):** Allows department heads to formally request new headcount openings with budget allocations, routing requests through finance and executive approval steps.
- **Line 2 (Technical Mechanism):** Enforces a multi-stage approval workflow (`draft` → `pending_approval` → `approved`) stored in the `JobRequisition` collection before public job creation is permitted.

#### 69. Multi-Department Job Opening Publisher
- **Line 1 (Functionality):** Configures job openings with detailed role descriptions, skill requirements, compensation ranges, employment types (full-time, remote), and hiring deadlines.
- **Line 2 (Technical Mechanism):** Persists job posting schemas with unique URL slug generators, indexing openings by department, location, and active status for fast public discovery.

#### 70. Public White-Label Careers Portal & Application Gateway
- **Line 1 (Functionality):** Provides a public-facing corporate careers web page where prospective candidates can explore open vacancies, read job specifications, and submit job applications.
- **Line 2 (Technical Mechanism):** Renders public, unauthenticated React view routes (`/careers/:orgSlug`) fetching active job listings and submitting multipart application forms directly to backend controllers.

#### 71. Candidate Profile Ingestion & Duplicate Detection
- **Line 1 (Functionality):** Creates unified candidate profiles from direct applications or manual recruiter entry while automatically flagging duplicate applicant submissions.
- **Line 2 (Technical Mechanism):** Utilizes RapidFuzz string distance algorithms and normalized email/phone hashing to identify existing candidate records and prevent duplicate pipeline entries.

#### 72. Drag-and-Drop Candidate Stage Kanban Pipeline
- **Line 1 (Functionality):** Visualizes applicant hiring funnels across distinct stages (`applied` → `screened` → `interviewing` → `offered` → `hired`), allowing smooth drag-and-drop progression.
- **Line 2 (Technical Mechanism):** Leverages `@dnd-kit/core` on the client and fires optimistic API updates to persist candidate stage transitions with audit timestamps.

#### 73. Multi-Stage Interview Scheduling & Calendar Invites
- **Line 1 (Functionality):** Schedules screening calls, technical rounds, and cultural interviews with designated internal interview panels and candidate notification emails.
- **Line 2 (Technical Mechanism):** Generates RFC 5545 `.ics` calendar invitation payloads dispatched via Nodemailer SMTP to both interviewers and candidates with embedded video conference links.

#### 74. Structured Interview Scorecards with Weighted Rubrics
- **Line 1 (Functionality):** Equips interviewers with standardized evaluation rubrics to score candidates across technical competencies, communication skills, and problem-solving abilities.
- **Line 2 (Technical Mechanism):** Stores numeric rating matrices and qualitative review comments in `Scorecard` schemas, calculating weighted composite scores for objective candidate comparisons.

#### 75. Sealed Interview Feedback Evaluation Mechanism
- **Line 1 (Functionality):** Keeps submitted interviewer feedback private and unviewable by other panel members until all interviewers have submitted their scorecards to prevent evaluation bias.
- **Line 2 (Technical Mechanism):** Restricts scorecard read permissions in Express controllers based on round submission counts, revealing full evaluations to hiring managers only once the round is sealed.

#### 76. Formal Job Offer Letter Builder & Revisions Tracker
- **Line 1 (Functionality):** Drafts official job offer proposals detailing joining dates, annual CTC breakdowns, equity grants, probation terms, and formal expiration deadlines.
- **Line 2 (Technical Mechanism):** Manages `JobOffer` schemas through versioned revisions (`draft`, `sent`, `accepted`, `declined`, `expired`), supporting real-time compensation adjustments.

#### 77. Public Candidate Offer Signing Portal with Digital Canvas
- **Line 1 (Functionality):** Provides candidates with a secure web page to review their official offer letter, inspect salary breakdowns, and sign digitally using a touch/mouse canvas.
- **Line 2 (Technical Mechanism):** Serves an isolated, tokenized public signing page (`/offers/:signingToken`) capturing base64 vector canvas signature drawings alongside candidate confirmation checkboxes.

#### 78. Cryptographic Offer Verification (SHA-256 Audit Trail)
- **Line 1 (Functionality):** Protects signed job offers against post-signing document tampering by embedding an unforgeable cryptographic verification badge and timestamp.
- **Line 2 (Technical Mechanism):** Computes a SHA-256 cryptographic hash over the candidate signature, signer IP address, browser user-agent, and offer terms, embedding the hash in the generated offer PDF.

#### 79. Automated Candidate-to-Employee HRMS Onboarding Bridge
- **Line 1 (Functionality):** Automatically converts an accepted candidate into a full active employee profile in the HRMS module without manual data entry upon offer signature.
- **Line 2 (Technical Mechanism):** Executes backend bridge logic (`hiringHrmsBridgeController.js`) copying candidate biodata, contact numbers, and compensation terms into new `User` and `Employee` documents.

#### 80. Talent Pool Candidate Repository & Passive Sourcing
- **Line 1 (Functionality):** Categorizes promising past candidates, silver medalists, and passive prospects into searchable talent pools for rapid rediscovery during future hiring cycles.
- **Line 2 (Technical Mechanism):** Connects candidate records to taggable, multi-criteria `TalentPool` collections supporting full-text keyword indexing across past skills and notes.

#### 81. Employee Job Referral Portal & Reward Tracker
- **Line 1 (Functionality):** Allows existing company staff to refer external colleagues for open positions and track their referred candidates' progress and referral bonuses.
- **Line 2 (Technical Mechanism):** Links referral application submissions to the referring employee's ID, automatically firing milestone notifications and bonus authorization requests upon candidate hiring.

#### 82. Equal Employment Opportunity (EEO) Compliance Analytics
- **Line 1 (Functionality):** Anonymously aggregates applicant demographic metrics to monitor diversity benchmarks and ensure compliance with fair hiring regulations.
- **Line 2 (Technical Mechanism):** Stores voluntary applicant demographic responses in decoupled schemas separated from candidate identification fields to guarantee blind, bias-free reporting.

#### 83. AI Resume Parser & Structured Field Extractor
- **Line 1 (Functionality):** Ingests raw candidate resumes in PDF or Word formats, automatically extracting candidate names, contact details, work history, and core technical skills.
- **Line 2 (Technical Mechanism):** Extracts raw text via PyMuPDF/pdfplumber in the FastAPI AI service and prompts Groq's LLM to return strictly validated Pydantic JSON structures.

#### 84. AI Candidate-to-Job Requisition Semantic Match Scorer
- **Line 1 (Functionality):** Evaluates candidate resumes against job opening requirements, generating a 0–100% semantic compatibility match score alongside strengths and missing qualifications.
- **Line 2 (Technical Mechanism):** Performs semantic cross-comparison using Groq LLM inference, evaluating work experience depth, education alignment, and core competencies against job criteria.

#### 85. AI Job Description Synthesizer & Role Generator
- **Line 1 (Functionality):** Automatically generates compelling, comprehensive, and gender-neutral job descriptions based on simple inputs like job title, experience level, and key skills.
- **Line 2 (Technical Mechanism):** Sends prompt templates to the LLM microservice, which formats standardized job descriptions complete with role overviews, key responsibilities, and required credentials.

#### 86. AI Tailored Interview Question Kit Generator
- **Line 1 (Functionality):** Formulates tailored technical and behavioral interview questions targeted specifically to probe the candidate's resume claims and skill gaps.
- **Line 2 (Technical Mechanism):** Compares the candidate resume text against the target job requisition in the AI microservice, generating structured question kits with ideal answer rubrics for interviewers.

#### 87. Conversational Recruiter AI Copilot
- **Line 1 (Functionality):** Equips talent acquisition teams with an interactive AI assistant to draft candidate rejection notes, summarize candidate dossiers, and plan hiring strategies.
- **Line 2 (Technical Mechanism):** Exposes streaming chat completion endpoints connected to Groq's high-speed API, injecting real-time candidate and opening context into conversation memory.

---

## Module 6: Expenses, Corporate Spend & Travel Management

#### 88. Multi-Item Expense Claim Filing & Receipts Capture
- **Line 1 (Functionality):** Allows employees to submit reimbursement claims containing multiple itemized expenses, categorizing costs (meals, transport, hotel) and attaching receipt proofs.
- **Line 2 (Technical Mechanism):** Manages `ExpenseClaim` schemas with nested line-item arrays, validating currency denominations and handling image/PDF attachment uploads via Multer.

#### 89. Multi-Level Departmental Approval Hierarchy
- **Line 1 (Functionality):** Routes submitted expense claims through hierarchical approval tiers (Direct Line Manager → Department Head → Finance Audit) based on claim amounts.
- **Line 2 (Technical Mechanism):** Implements an asynchronous approval state machine checking approval thresholds and updating approval records (`pending`, `approved`, `rejected`) sequentially.

#### 90. Real-Time Corporate Expense Policy Violation Engine
- **Line 1 (Functionality):** Automatically checks submitted expenses against company spending rules (such as alcohol exclusions, meal caps, and receipt requirements) to flag violations instantly.
- **Line 2 (Technical Mechanism):** Evaluates incoming line items against rules defined in the `ExpensePolicy` collection in backend controllers, attaching violation warnings to claims automatically.

#### 91. Multi-Departmental Budget Quotas & Over-Spend Caps
- **Line 1 (Functionality):** Establishes departmental and quarterly spending limits, warning managers or blocking new expense approvals when cumulative expenditures breach budgets.
- **Line 2 (Technical Mechanism):** Queries real-time approved expenditure sums against `ExpenseBudget` allocations using MongoDB aggregation pipelines, computing remaining balance margins.

#### 92. Hierarchical Cost Center Financial Tracking
- **Line 1 (Functionality):** Categorizes corporate spending by internal project codes, business units, or client accounts for accurate financial auditing and cost accounting.
- **Line 2 (Technical Mechanism):** Binds each expense line item to indexed `CostCenter` document keys, enabling financial controllers to run cross-departmental spending rollups.

#### 93. Real-Time Multi-Currency Engine & FX Rate Conversion
- **Line 1 (Functionality):** Supports international business expenses filed in foreign currencies, automatically converting amounts into the organization's base reporting currency.
- **Line 2 (Technical Mechanism):** Stores historical foreign exchange rate tables in the database, computing normalized base-currency values at the time of claim filing or transaction dates.

#### 94. Formal Employee Travel Authorization & Itinerary Workflow
- **Line 1 (Functionality):** Requires staff to request pre-travel approval for corporate trips, detailing flight itineraries, hotel estimates, and expected travel purposes before booking.
- **Line 2 (Technical Mechanism):** Manages dedicated `TravelRequest` schemas with approval workflows, allowing approved travel budgets to be linked directly to subsequent expense claims.

#### 95. Corporate Cash Advance Requests & Ledger Settlement
- **Line 1 (Functionality):** Enables employees to request upfront cash disbursements for business travel and reconcile actual expenses against the advance balance upon return.
- **Line 2 (Technical Mechanism):** Tracks cash advance balances in `CashAdvance` ledgers, automatically deducting verified expense claim totals and calculating remaining employee/company refund dues.

#### 96. Standardized Per Diem Daily Allowance Calculator
- **Line 1 (Functionality):** Automatically calculates flat daily subsistence allowances for traveling employees based on travel destinations, trip durations, and corporate tier rules.
- **Line 2 (Technical Mechanism):** Multiplies verified trip calendar days by destination rate tables configured in expense settings, generating pre-validated per-diem claim items.

#### 97. Vehicle Mileage Rate Distance Reimbursement Calculator
- **Line 1 (Functionality):** Reimburses employees for corporate vehicle travel by multiplying odometer readings or entered kilometer/mile distances by approved company fuel rates.
- **Line 2 (Technical Mechanism):** Computes financial reimbursement totals dynamically from distance values multiplied by configured vehicle fuel type constants (`ratePerKm`).

#### 98. Multi-Category Claim Cost Splitting
- **Line 1 (Functionality):** Allows a single unified invoice or credit card charge to be divided across multiple departments, projects, or cost centers.
- **Line 2 (Technical Mechanism):** Persists divided cost allocation arrays inside expense line-item schemas, verifying that the sum of split allocations matches the gross receipt total.

#### 99. Automated Financial Reimbursement & Payment Batch Run
- **Line 1 (Functionality):** Bundles all approved, unpaid expense claims into structured payment batches for direct bank transfer settlement and accounting export.
- **Line 2 (Technical Mechanism):** Groups approved claims into `PaymentBatch` documents, transitioning claim statuses to `paid` and generating standard NACHA/CSV bank disbursement files.

#### 100. Local Computer Vision Receipt OCR Scanning Engine
- **Line 1 (Functionality):** Automatically reads uploaded receipt photos, extracting merchant names, transaction dates, tax totals, and invoice amounts without manual typing.
- **Line 2 (Technical Mechanism):** Processes receipt images through RapidOCR with ONNX runtime in the Python AI microservice, utilizing computer vision bounding boxes and regular expressions.

#### 101. AI Natural Language Expense Itemization Parser
- **Line 1 (Functionality):** Allows employees to type natural phrases (e.g., "Spent 45 dollars on lunch with client Acme Corp yesterday") and auto-populates expense forms.
- **Line 2 (Technical Mechanism):** Parses natural language text through Groq's LLM engine, extracting structured merchant, date, amount, and category fields into pre-filled JSON payloads.

#### 102. AI Expense Policy Compliance Auditor & Explanation Engine
- **Line 1 (Functionality):** Reviews suspicious or flagged expense claims, providing human-readable explanations of why a particular expense breaches corporate policies and recommending action.
- **Line 2 (Technical Mechanism):** Evaluates claim items against organizational policy text inside the AI microservice, returning plain-language compliance evaluations for approving managers.

---

## Module 7: Inventory, Supply Chain & Procurement Management

#### 103. Unified Multi-Category Product & SKU Catalog
- **Line 1 (Functionality):** Maintains a central catalog of all raw materials, components, and finished goods with SKU codes, barcodes, unit measurements, and reorder levels.
- **Line 2 (Technical Mechanism):** Persists item records in the `InventoryItem` collection with unique SKU indexes, categorizing products and defining minimum/maximum safety stock thresholds.

#### 104. Multi-Warehouse Stock Management & Bin Locator
- **Line 1 (Functionality):** Tracks stock quantities across multiple physical warehouses, specific storage zones, aisles, racks, and individual shelf bin locations.
- **Line 2 (Technical Mechanism):** Stores location-specific stock counts in `WarehouseStock` schemas, mapping physical bin coordinate strings for rapid item picking and put-away operations.

#### 105. Batch & Lot Tracking with Expiration Lifespan Monitoring
- **Line 1 (Functionality):** Monitors manufactured batches and lot numbers with manufacturing and expiry dates to prevent the distribution of expired or degraded goods.
- **Line 2 (Technical Mechanism):** Tracks batch-level quantities in dedicated schemas, allowing queries to identify expiring inventory and enforce First-Expired-First-Out (FEFO) picking rules.

#### 106. Individual Serial Number Lifecycle Tracking
- **Line 1 (Functionality):** Tracks high-value equipment and machinery individually by unique serial numbers from initial supplier receipt through customer dispatch and warranty servicing.
- **Line 2 (Technical Mechanism):** Maintains discrete `SerialNumber` documents with state flags (`in_stock`, `allocated`, `dispatched`, `damaged`), logging full historical movement timestamps.

#### 107. Multi-Type Stock Movement Engine
- **Line 1 (Functionality):** Executes all physical stock transactions, including Goods Receipt, Internal Department Issues, Inter-Warehouse Transfers, and Scrap/Damage write-offs.
- **Line 2 (Technical Mechanism):** Implements transactional state transitions updating warehouse inventory levels while atomically writing audit records to the `StockMovement` collection.

#### 108. Immutable Double-Entry Stock Ledger (`StockLedger`)
- **Line 1 (Functionality):** Records an unalterable financial and physical audit trail of every stock change, guaranteeing that physical inventory always reconciles with accounting records.
- **Line 2 (Technical Mechanism):** Implements double-entry inventory accounting where every movement records balanced debit and credit entries against specific warehouse inventory accounts.

#### 109. Dual Stock Valuation Engine (FIFO & Weighted Average Costing)
- **Line 1 (Functionality):** Computes total inventory balance values using either First-In-First-Out (FIFO) cost layers or continuous Weighted Average Costing (WAC) models.
- **Line 2 (Technical Mechanism):** Runs valuation algorithms on item cost queues upon every stock issue or purchase receipt, maintaining accurate balance sheet valuations in real time.

#### 110. Internal Purchase Requisition & Departmental Approval
- **Line 1 (Functionality):** Allows floor managers to request stock replenishments, routing requisitions through financial approval before committing vendor purchase orders.
- **Line 2 (Technical Mechanism):** Manages `PurchaseRequisition` workflows (`draft` → `submitted` → `approved`), linking validated requisition items directly to subsequent Purchase Orders.

#### 111. Commercial Purchase Order (PO) Management
- **Line 1 (Functionality):** Generates official purchase orders sent to external vendors specifying required items, agreed delivery schedules, commercial pricing, and terms.
- **Line 2 (Technical Mechanism):** Creates versioned `PurchaseOrder` documents, validates line-item costs, and streams professional branded vector PDF purchase orders via PDFKit.

#### 112. Goods Receipt Note (GRN) Inspection & Quality Verification
- **Line 1 (Functionality):** Records warehouse deliveries against purchase orders, enabling quality inspection teams to accept conforming stock or reject damaged shipments.
- **Line 2 (Technical Mechanism):** Compares received quantities against original PO lines in the `GoodsReceiptNote` controller, auto-generating quarantine and rejected scrap movement logs.

#### 113. Supplier 3-Way Matching Engine (PO vs. GRN vs. Invoice)
- **Line 1 (Functionality):** Automatically verifies vendor bills by comparing quantities and pricing across the Purchase Order, Goods Receipt Note, and Supplier Invoice before payment.
- **Line 2 (Technical Mechanism):** Executes cross-document verification algorithms, flagging price variances or quantity discrepancies exceeding defined tolerance percentages for manual review.

#### 114. Comprehensive Supplier Directory & Catalog
- **Line 1 (Functionality):** Manages approved vendor directories, storing tax registrations, contact personnel, contracted lead times, payment credit terms, and banking data.
- **Line 2 (Technical Mechanism):** Links `Supplier` collections with supplied item catalogues, recording historical lead times and negotiated contract rates.

#### 115. Supplier Performance & SLA Scorecard Matrix
- **Line 1 (Functionality):** Evaluates supplier reliability by measuring on-time delivery rates, material defect percentages, and price stability over time.
- **Line 2 (Technical Mechanism):** Computes mathematical composite performance ratings from historical GRN inspection records, rendering vendor scorecard rankings on management dashboards.

#### 116. AI Predictive Demand & Reorder Point Forecasting
- **Line 1 (Functionality):** Forecasts future inventory consumption trends and recommends optimal stock reorder thresholds based on historical sales velocity and seasonal demand.
- **Line 2 (Technical Mechanism):** Executes time-series forecasting algorithms (exponential smoothing and moving averages via Statsmodels) in the Python microservice, returning predicted reorder dates.

#### 117. AI Statistical Stock Consumption Anomaly Detector
- **Line 1 (Functionality):** Detects irregular inventory spikes or unexpected drops that may indicate material theft, production leakage, or data entry errors.
- **Line 2 (Technical Mechanism):** Analyzes daily consumption standard deviations using SciPy/NumPy in the AI service, flagging transactions exceeding statistical z-score bounds.

#### 118. AI Supplier Risk & Reliability Evaluator
- **Line 1 (Functionality):** Analyzes historical delivery delays, defect trends, and price volatility to predict vendor supply chain failure risks before placing critical orders.
- **Line 2 (Technical Mechanism):** Prompts the Groq LLM with aggregated historical supplier metrics to synthesize objective supplier risk profiles and recommended backup sourcing strategies.

#### 119. AI Automated Purchase Requisition Recommender
- **Line 1 (Functionality):** Proactively drafts replenishment purchase orders when stock levels are projected to breach safety buffers within supplier lead-time windows.
- **Line 2 (Technical Mechanism):** Combines predictive demand models with live stock levels in backend scheduled jobs, automatically staging draft purchase requisitions for manager sign-off.

---

## Module 8: Unified Cross-Module Analytics & Business Intelligence Hub

#### 120. Unified Executive KPI Rollup Dashboard
- **Line 1 (Functionality):** Provides C-level executives with a unified command center displaying high-level corporate metrics across sales, hiring, expenses, and inventory in real time.
- **Line 2 (Technical Mechanism):** Executes parallel MongoDB aggregation queries across all core business collections, consolidating KPIs into a single fast-loading JSON response.

#### 121. Sales Velocity & Pipeline Conversion Analytics
- **Line 1 (Functionality):** Analyzes sales funnel conversion rates, average deal closing cycles, win/loss ratios, and monthly recurring revenue trends using interactive charts.
- **Line 2 (Technical Mechanism):** Employs Recharts visualization components on the client fed by time-bucketed aggregation queries grouping deal values by month and pipeline stage.

#### 122. Recruitment Funnel Conversion & Time-to-Hire Analytics
- **Line 1 (Functionality):** Visualizes candidate progression across hiring stages, measuring stage drop-off rates, applicant source effectiveness, and average days to hire.
- **Line 2 (Technical Mechanism):** Calculates time intervals between candidate application dates and offer acceptance dates, rendering visual funnel charts and sourcing efficiency graphs.

#### 123. Corporate Expense Burn Rate & Budget Variance Dashboard
- **Line 1 (Functionality):** Displays corporate spending trends against budget limits, highlighting departmental burn rates, top spend categories, and projected monthly overruns.
- **Line 2 (Technical Mechanism):** Compares approved expense claim aggregates against `ExpenseBudget` limits, rendering color-coded progress bars and budget variance charts.

#### 124. Inventory Turnover & Carrying Cost Analytics
- **Line 1 (Functionality):** Evaluates warehouse efficiency by calculating Inventory Turnover Ratios, dead-stock holding costs, and stockout frequency metrics.
- **Line 2 (Technical Mechanism):** Computes Cost of Goods Sold (COGS) divided by average inventory value over time, plotting stock health distributions across warehouse locations.

#### 125. Real-Time AI Operational Telemetry & Token Monitor
- **Line 1 (Functionality):** Monitors artificial intelligence usage across the enterprise, tracking prompt token counts, completion latency percentiles, and operational API costs.
- **Line 2 (Technical Mechanism):** Logs every AI microservice request to the `AiRun` collection, calculating cumulative prompt/completion tokens and sub-second execution latencies.

#### 126. Dynamic Multi-Dimensional Date Range & Department Filter Bar
- **Line 1 (Functionality):** Allows users to filter analytics charts by custom date ranges, specific departments, branch locations, and sales territories on the fly.
- **Line 2 (Technical Mechanism):** Manages filter states in React context and passes query parameters to API endpoints, updating charts reactively without full page reloads.

---

## Module 9: AI & Machine Learning Intelligence Microservice

#### 127. High-Throughput FastAPI Asynchronous Microservice Architecture
- **Line 1 (Functionality):** Powers all intensive artificial intelligence, optical character recognition, and mathematical forecasting tasks outside the main Node.js application server.
- **Line 2 (Technical Mechanism):** Built with Python 3.11, FastAPI, and Uvicorn, utilizing asynchronous non-blocking event loops (`async def`) to achieve high request throughput.

#### 128. Ultra-Low Latency LLM Inference via Groq Cloud
- **Line 1 (Functionality):** Delivers near-instantaneous generative AI completions for lead scoring, resume evaluation, email generation, and document summarization.
- **Line 2 (Technical Mechanism):** Integrates the Groq Python SDK targeting the `openai/gpt-oss-120b` and `llama-3.3-70b-versatile` models on specialized Language Processing Units (LPUs).

#### 129. Secure Inter-Service IPC Communication
- **Line 1 (Functionality):** Secures communication between the Node.js backend API gateway and the Python AI microservice, preventing unauthorized direct access.
- **Line 2 (Technical Mechanism):** Authenticates inter-process requests via dedicated HTTP headers (`X-Internal-Key`) verified by FastAPI security dependency injection (`deps.py`).

#### 130. Offline Document OCR Engine (RapidOCR & ONNX Runtime)
- **Line 1 (Functionality):** Extracts text, line items, and numbers from scanned receipt photos and invoices locally without relying on paid third-party cloud vision APIs.
- **Line 2 (Technical Mechanism):** Runs lightweight, optimized ONNX neural network models locally via RapidOCR, processing image tensors to extract character coordinates and text blocks.

#### 131. High-Precision PDF Resume Text Extractor (PyMuPDF & pdfplumber)
- **Line 1 (Functionality):** Ingests uploaded candidate resume documents in PDF format, extracting clean, uncorrupted plain text while preserving tabular work history layouts.
- **Line 2 (Technical Mechanism):** Utilizes PyMuPDF (`fitz`) for rapid text stream extraction and `pdfplumber` for multi-column layout disambiguation before feeding text to the LLM parser.

#### 132. Statistical Time-Series Forecasting Engine (Statsmodels & NumPy)
- **Line 1 (Functionality):** Performs mathematical demand forecasting and sales velocity predictions without depending on black-box external machine learning APIs.
- **Line 2 (Technical Mechanism):** Implements Holt-Winters exponential smoothing and autoregressive time-series models via Statsmodels and NumPy arrays directly in memory.

#### 133. High-Speed Fuzzy String Distance Deduplication (RapidFuzz)
- **Line 1 (Functionality):** Detects duplicate candidate resumes, matching company names, and redundant inventory items across slight spelling variations or typos.
- **Line 2 (Technical Mechanism):** Executes C++-accelerated Levenshtein and Jaro-Winkler string distance calculations via the RapidFuzz library with sub-millisecond evaluation times.

#### 134. Strict Pydantic v2 Schema Validation & JSON Contracts
- **Line 1 (Functionality):** Guarantees that all AI outputs (scores, extracted fields, structured objects) strictly adhere to defined types before being returned to the frontend.
- **Line 2 (Technical Mechanism):** Validates raw LLM JSON outputs against Pydantic v2 data models, rejecting schema hallucinations and ensuring type safety across the entire application stack.

---

## Module 10: Enterprise Cross-Cutting Technical Services

#### 135. Real-Time Dynamic In-App Notification System
- **Line 1 (Functionality):** Delivers instant notifications to users when tasks are assigned, expense claims are approved, deals progress, or interview scorecards are requested.
- **Line 2 (Technical Mechanism):** Persists notification documents in MongoDB with read/unread flags, updating UI bell counters through TanStack React Query polling and optimistic state updates.

#### 136. Transactional Multi-Template SMTP Mailer (`Nodemailer`)
- **Line 1 (Functionality):** Dispatches automated system emails for password resets, team invitations, job offer letters, calendar interview invites, and purchase orders.
- **Line 2 (Technical Mechanism):** Utilizes Nodemailer connected to secure SMTP transports, rendering responsive HTML email layouts with embedded dynamic variables and attachments.

#### 137. Server-Side Vector PDF Rendering Engine (`PDFKit`)
- **Line 1 (Functionality):** Dynamically generates vector-crisp, branded corporate PDF documents (payslips, job offers, purchase orders, customer invoices) directly on the server.
- **Line 2 (Technical Mechanism):** Programmatically constructs PDF documents using PDFKit coordinate primitives and streams generated buffers directly to HTTP response pipelines.

#### 138. SHA-256 Digital Signature Security & Hash Verification
- **Line 1 (Functionality):** Guarantees the non-repudiation and integrity of electronically signed documents such as job offers and supplier procurement agreements.
- **Line 2 (Technical Mechanism):** Calculates a cryptographic SHA-256 digest over the document text, timestamp, signer IP, and canvas signature, embedding the verifiable hash in the document metadata.

#### 139. Interactive OpenAPI / Swagger 3.0 Documentation Suite
- **Line 1 (Functionality):** Provides an interactive web console where developers and examiners can inspect and test all backend API endpoints and schema models directly in the browser.
- **Line 2 (Technical Mechanism):** Generates OpenAPI 3.0 specifications from JSDoc route annotations via `swagger-jsdoc` and serves interactive documentation at `/api/v1/docs` using `swagger-ui-express`.

---

## Examiner Quick-Reference: Top Technical Questions & Answers

When your external faculty asks you technical questions during your project examination, use these concise, accurate answers:

### Q1: "How do you achieve multi-tenancy in your database?"
> **Answer:** "We implemented logical multi-tenancy using a shared database with discriminator columns. Every business document has an indexed `organizationId` foreign key. Our backend routes pass all queries through a centralized `scopedFilter` helper, guaranteeing that queries are automatically filtered by `organizationId`, preventing any cross-tenant data leakage."

### Q2: "Where are JWT tokens stored, and how do you prevent XSS and CSRF attacks?"
> **Answer:** "We use a dual-token architecture. The short-lived access token (15 min) is kept strictly **in JavaScript memory**, making it completely immune to XSS theft. The long-lived refresh token (7 days) is sent to a dedicated refresh endpoint. On the server, we store only a **salted bcrypt hash** of the refresh token and implement token rotation upon every refresh, immediately revoking the session if token reuse is detected."

### Q3: "Why did you build a separate Python AI microservice instead of running AI in Node.js?"
> **Answer:** "Python is the industry standard for AI, computer vision, and scientific computing. By creating an asynchronous FastAPI microservice, we run local OCR (via RapidOCR and ONNX), PDF parsing (via PyMuPDF), and statistical forecasting (via Statsmodels) natively without blocking Node's event loop. For LLM capabilities, the microservice interfaces with Groq's LPUs (`openai/gpt-oss-120b`) to provide sub-second completions with strict Pydantic v2 contract validation."

### Q4: "How does the Role-Based Access Control (RBAC) work?"
> **Answer:** "We have 15 discrete roles and a dynamic `Permission` collection per organization. We use two Express middleware layers: `requireRole` for coarse role gates, and `requireModuleAccess` for granular permissions (`view`, `create`, `edit`, `delete`, `approve`). The organization creator has a `super_admin` role that bypasses standard checks, and administrators can customize the permission matrix dynamically from the UI."

### Q5: "How are atomic operations guaranteed during organization registration?"
> **Answer:** "Registration requires creating an Organization, a root Super-Admin User, a default Permission matrix, and pending invitations. We execute all four operations within a single MongoDB ACID transaction using Mongoose sessions (`session.withTransaction`). If any step fails, the entire transaction rolls back, guaranteeing zero orphaned records in the database."

---

*This document was compiled for the Charusat CSPIT CSE SEM 7 Minor Project Examination.*  
*All rights reserved — Nebula HUB Development Team (November 2026).*
