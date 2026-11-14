# Nebula HUB — CRM Module: Backend Architecture & Data Flows
## Data Model ERD, REST API Reference, Quote-to-Cash Lifecycle, Workflow Engine, AI Service Architecture & RBAC Matrix

---

## 1. Data Model Entity-Relationship Diagram (ERD)

The Nebula CRM module features a multi-tenant schema strictly partitioned by `organizationId`. The following Mermaid ERD visualizes the relationships across all core and auxiliary CRM collections:

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "has employees"
    ORGANIZATION ||--o{ LEAD : "intakes"
    ORGANIZATION ||--o{ COMPANY : "owns accounts"
    ORGANIZATION ||--o{ CONTACT : "registers"
    ORGANIZATION ||--o{ DEAL : "tracks"
    ORGANIZATION ||--o{ ACTIVITY : "records"
    ORGANIZATION ||--o{ PIPELINE : "defines"
    ORGANIZATION ||--o{ QUOTE : "generates"
    ORGANIZATION ||--o{ SALES_ORDER : "fulfills"
    ORGANIZATION ||--o{ INVOICE : "bills"
    ORGANIZATION ||--o{ CONTRACT : "maintains"
    ORGANIZATION ||--o{ TICKET : "supports"
    ORGANIZATION ||--o{ CRM_WORKFLOW : "automates"
    ORGANIZATION ||--o{ AI_INSIGHT : "persists"

    COMPANY ||--o{ CONTACT : "employs"
    COMPANY ||--o{ DEAL : "associates"
    COMPANY ||--o{ QUOTE : "receives"
    COMPANY ||--o{ SALES_ORDER : "purchases"
    COMPANY ||--o{ INVOICE : "billed_to"
    COMPANY ||--o{ CONTRACT : "signs"
    COMPANY ||--o{ TICKET : "files"

    CONTACT ||--o{ DEAL : "decision_maker"
    CONTACT ||--o{ QUOTE : "recipient"

    DEAL ||--o{ QUOTE : "commercial_terms"
    DEAL ||--o{ SALES_ORDER : "originates"

    QUOTE ||--|| SALES_ORDER : "converts_to"
    SALES_ORDER ||--o{ INVOICE : "generates"

    PIPELINE ||--o{ PIPELINE_STAGE : "contains"
    DEAL }o--|| PIPELINE_STAGE : "current_stage"

    LEAD }o--o| CAMPAIGN : "sourced_from"
    DEAL }o--o| CAMPAIGN : "attributed_to"

    PRODUCT ||--o{ QUOTE : "line_items"
    PRICE_BOOK ||--o{ PRODUCT : "prices"

    CRM_WORKFLOW ||--o{ CRM_WORKFLOW_RUN_LOG : "executes"
    FOLLOW_UP_SEQUENCE ||--o{ SEQUENCE_ENROLLMENT : "enrolls"

    LEAD ||--o{ AI_INSIGHT : "has_insights"
    DEAL ||--o{ AI_INSIGHT : "has_insights"
    COMPANY ||--o{ AI_INSIGHT : "has_insights"
```

---

## 2. Comprehensive REST API Reference

All CRM endpoints require JSON Web Token authentication (`requireAuth`) and are protected by `requireModuleAccess('crm', permission)`. Every MongoDB query is wrapped in `scopedFilter(req, ...)` to enforce tenant isolation.

### 2.1 Sales Pipelines & Leads

| Method | Endpoint | Permission | Description | Request / Query Payload |
|---|---|---|---|---|
| `GET` | `/api/v1/crm/summary` | `crm:view` | Live sales KPIs (active leads, pipeline value, won revenue). | — |
| `GET` | `/api/v1/crm/leads` | `crm:view` | List inbound leads with filters. | `?status=&owner=&source=&search=` |
| `POST` | `/api/v1/crm/leads` | `crm:create` | Create a new inbound lead. | `{ leadName, company, email, phone, source }` |
| `GET` | `/api/v1/crm/leads/:id` | `crm:view` | Retrieve lead profile and activity history. | — |
| `PATCH` | `/api/v1/crm/leads/:id` | `crm:edit` | Update lead fields or custom properties. | `{ status, notes, customFields, ... }` |
| `DELETE`| `/api/v1/crm/leads/:id` | `crm:delete` | Delete lead and cascade-purge activities. | — |
| `POST` | `/api/v1/crm/leads/:id/convert` | `crm:edit` | Atomically convert lead to Contact + Company + Deal. | `{ dealName, amount, salesperson }` |

### 2.2 Deals & Visual Kanban

| Method | Endpoint | Permission | Description | Request / Query Payload |
|---|---|---|---|---|
| `GET` | `/api/v1/crm/deals/pipeline` | `crm:view` | Retrieve deals grouped by 7 Kanban stages. | `?pipelineId=` |
| `GET` | `/api/v1/crm/deals` | `crm:view` | Tabular deal query with pagination and filters. | `?stage=&salesperson=&search=` |
| `POST` | `/api/v1/crm/deals` | `crm:create` | Create a new sales opportunity. | `{ dealName, companyId, amount, stage }` |
| `GET` | `/api/v1/crm/deals/:id` | `crm:view` | Retrieve deal details, stage history, and timeline. | — |
| `PATCH` | `/api/v1/crm/deals/:id` | `crm:edit` | Update deal fields or transition stages (`wonAt` auto-stamped). | `{ stage, probability, lostReason, ... }` |
| `DELETE`| `/api/v1/crm/deals/:id` | `crm:delete` | Delete deal and cascade-purge activities. | — |

### 2.3 Companies (Corporate Accounts) & Contacts

| Method | Endpoint | Permission | Description | Request / Query Payload |
|---|---|---|---|---|
| `GET` | `/api/v1/crm/companies` | `crm:view` | List accounts with aggregated contact/deal counts. | `?search=` |
| `POST` | `/api/v1/crm/companies` | `crm:create` | Create a new corporate customer record. | `{ name, industry, website, phone }` |
| `GET` | `/api/v1/crm/companies/:id/360`| `crm:view` | Comprehensive Account 360 profile payload. | — |
| `PATCH` | `/api/v1/crm/companies/:id` | `crm:edit` | Update corporate account information. | `{ industry, address, phone }` |
| `DELETE`| `/api/v1/crm/companies/:id` | `crm:delete` | Delete company and safely unlink contacts/deals. | — |
| `GET` | `/api/v1/crm/contacts` | `crm:view` | List individual customer stakeholders. | `?companyId=&search=` |
| `POST` | `/api/v1/crm/contacts` | `crm:create` | Register customer decision-maker. | `{ fullName, email, phone, companyId }` |
| `PATCH` | `/api/v1/crm/contacts/:id` | `crm:edit` | Update contact information. | `{ jobTitle, phone, email }` |
| `DELETE`| `/api/v1/crm/contacts/:id` | `crm:delete` | Delete contact profile. | — |

### 2.4 CPQ, Quotes, Orders, Invoices & Contracts

| Method | Endpoint | Permission | Description | Request / Query Payload |
|---|---|---|---|---|
| `GET` | `/api/v1/crm/quotes` | `crm:view` | List commercial proposals. | `?status=&search=` |
| `POST` | `/api/v1/crm/quotes` | `crm:create` | Create configured quote with line items. | `{ title, dealId, lineItems, discount }` |
| `POST` | `/api/v1/crm/quotes/:id/versions` | `crm:create`| Create new immutable version of quote (v+1). | `{ overrides }` |
| `POST` | `/api/v1/crm/quotes/:id/submit` | `crm:edit` | Submit quote for discount approval or sending. | — |
| `POST` | `/api/v1/crm/quotes/:id/approve` | `crm:approve`| Managerial discount approval sign-off. | `{ approvalNotes }` |
| `POST` | `/api/v1/crm/quotes/:id/reject` | `crm:approve`| Reject discount deviation with mandatory reason. | `{ reason }` |
| `POST` | `/api/v1/crm/quotes/:id/convert-to-order` | `crm:edit` | Convert accepted quote into formal Sales Order. | — |
| `POST` | `/api/v1/crm/quotes/:id/e-sign` | `crm:edit` | Record legal digital e-signature on proposal. | `{ signerName, signatureData }` |
| `GET` | `/api/v1/crm/quotes/:id/pdf` | `crm:view` | Stream official branded PDF commercial proposal. | — |
| `GET` | `/api/v1/crm/orders` | `crm:view` | List converted sales orders. | `?status=&companyId=` |
| `POST` | `/api/v1/crm/orders/:id/invoices` | `crm:create`| Generate formal billing invoice from order. | `{ dueDate, paymentTerms }` |
| `GET` | `/api/v1/crm/invoices` | `crm:view` | List billing invoices. | `?status=&overdue=` |
| `POST` | `/api/v1/crm/invoices/:id/payments` | `crm:edit` | Record full or partial cash payment on invoice. | `{ amount, paymentMethod, reference }` |
| `GET` | `/api/v1/crm/contracts` | `crm:view` | List customer contracts and service agreements. | `?expiringSoon=true` |

### 2.5 Revenue Analytics & Reporting

| Method | Endpoint | Permission | Description | Request / Query Payload |
|---|---|---|---|---|
| `GET` | `/api/v1/crm/analytics/overview` | `crm:view` | Consolidated Phase 6 analytical summary. | `?period=&salesTeamId=` |
| `GET` | `/api/v1/crm/analytics/forecast` | `crm:view` | Weighted forecast (commit, best-case, pipeline). | `?period=` |
| `GET` | `/api/v1/crm/analytics/quota` | `crm:view` | Rep and team quota attainment with commissions. | `?period=` |
| `GET` | `/api/v1/crm/analytics/funnel-velocity`| `crm:view` | Funnel stage conversion rates and dwell time. | `?pipelineId=` |
| `GET` | `/api/v1/crm/analytics/win-loss` | `crm:view` | Win/loss diagnostics by reason, source, competitor. | `?period=` |
| `GET` | `/api/v1/crm/analytics/leaderboard` | `crm:view` | Sales rep leaderboard podium rankings. | `?period=` |
| `GET` | `/api/v1/crm/analytics/digest/preview` | `crm:view` | Live HTML preview of weekly sales digest email. | — |
| `POST`| `/api/v1/crm/analytics/digest/send` | `crm:edit` | Dispatch weekly digest email to stakeholders. | `{ recipientEmails }` |
| `GET` | `/api/v1/crm/analytics/export` | `crm:export` | Stream CSV data for forecast, quota, or leaderboard. | `?type=forecast` |

### 2.6 CRM AI Intelligence Suite

| Method | Endpoint | Permission | Description | Request / Query Payload |
|---|---|---|---|---|
| `POST`| `/api/v1/crm/ai/deal-risk/:id` | `crm:view` | Predictive deal health, win probability, stalled detection. | — |
| `POST`| `/api/v1/crm/ai/lead-score/:id` | `crm:view` | Lead qualification score (`0-100`), grade, driving factors. | — |
| `POST`| `/api/v1/crm/ai/lead-enrich/:id` | `crm:view` | Lead profile enrichment (headcount, tech stack, talking points). | — |
| `POST`| `/api/v1/crm/ai/next-best-action` | `crm:view` | Prescribed strategic next step with rationale and timeline. | `{ entityType, entityId }` |
| `POST`| `/api/v1/crm/ai/email-assist` | `crm:view` | Contextual sales email drafter and reply generator. | `{ mode, context, goal, tone }` |
| `POST`| `/api/v1/crm/ai/meeting-notes` | `crm:view` | Extracts summary, actionable tasks, and stage progression. | `{ notes, dealId, currentStage }` |
| `POST`| `/api/v1/crm/ai/ask-crm` | `crm:view` | Natural language compiler returning validated filter JSON. | `{ prompt }` |
| `POST`| `/api/v1/crm/ai/duplicate-suggestions`| `crm:view`| Entity resolution scanning matching email, phone, company. | `{ entityType, entityId }` |
| `POST`| `/api/v1/crm/ai/quote-builder` | `crm:view` | AI CPQ quote generator from natural language prompt. | `{ prompt, dealId, companyId }` |
| `POST`| `/api/v1/crm/ai/forecast-narrative` | `crm:view` | Executive CRO briefing narrative evaluating targets and risks. | `{ period }` |
| `POST`| `/api/v1/crm/ai/account-360-summary/:companyId`| `crm:view`| Account 360 intelligence summary and expansion vectors. | — |
| `GET` | `/api/v1/crm/ai/daily-briefing` | `crm:view` | Personalized daily sales briefing widget data. | — |
| `GET` | `/api/v1/crm/ai/insights` | `crm:view` | Retrieve recorded AI recommendations. | `?entityType=&entityId=&status=` |
| `POST`| `/api/v1/crm/ai/insights/:id/feedback` | `crm:view` | Record Accept, Dismiss, or Edit feedback on AI insights. | `{ action: 'accepted', notes }` |

---

## 3. Quote $\to$ Order $\to$ Invoice Commercial Lifecycle

The following sequence diagram illustrates the complete commercial conversion cycle from initial CPQ proposal through managerial approval, legal e-signature, order creation, and invoice payment reconciliation:

```mermaid
sequenceDiagram
    autonumber
    actor Rep as Sales Representative
    actor Mgr as Sales Manager
    actor Client as Customer Client
    participant CPQ as CPQ / Quote Engine
    participant DB as MongoDB Database
    participant Finance as Finance Officer

    %% 1. Quote Drafting
    Rep->>CPQ: Create Quote (line items, requested discount)
    CPQ->>CPQ: Evaluate Discount Governance (Threshold check)

    alt Requested Discount > Governance Threshold (e.g. 15%)
        CPQ->>DB: Save Quote as 'pending_approval'
        CPQ-->>Mgr: Route to Approval Inbox (Notification)
        Mgr->>CPQ: Approve Discount Deviation
        CPQ->>DB: Update Quote status to 'draft' (approved)
    else Within Authorized Band
        CPQ->>DB: Save Quote as 'draft'
    end

    %% 2. Dispatch & E-Sign
    Rep->>CPQ: Submit & Send Quote via Email
    CPQ->>DB: Update status to 'sent'
    CPQ-->>Client: Deliver Proposal Email with Review Link
    Client->>CPQ: Review Proposal & Apply Digital Signature
    CPQ->>DB: Record eSign payload (IP, timestamp, signature URL)
    CPQ->>DB: Update Quote status to 'accepted'
    CPQ-->>Rep: Notify Deal Accepted

    %% 3. Conversion to Order
    Rep->>CPQ: Convert Accepted Quote to Sales Order
    CPQ->>DB: Create SalesOrder (reserve stock / link deal)
    CPQ-->>Finance: Alert Sales Order Created

    %% 4. Billing & Invoicing
    Finance->>CPQ: Generate Billing Invoice from Order
    CPQ->>DB: Create Invoice document (Net 30, invoiceNumber)
    Finance-->>Client: Issue Formal Invoice
    Client->>Finance: Remit Wire Transfer Payment
    Finance->>CPQ: Record Payment (amount, referenceNumber)
    CPQ->>DB: Mark Invoice as 'paid' & Stamp reconciledAt
```

---

## 4. Workflow Automation Engine Architecture

The CRM Workflow Engine (`Backend/src/services/crmWorkflowService.js`) enables event-driven business process automation without requiring custom code deployment.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 EVENT INTERCEPTOR                                      │
│   Listens to CRM mutations: deal_stage_changed, lead_created, quote_accepted, etc.     │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ Dispatches Event Context (tenant, record)
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                             CONDITION EVALUATION ENGINE                                │
│   Evaluates schema rules: e.g. amount > 50000 AND stage == 'negotiation'               │
│   Operators supported: equals, not_equals, contains, greater_than, less_than, in       │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ If Conditions Match: TRUE
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              ACTION DISPATCHER PIPELINE                                │
│   Executes configured action sequence sequentially:                                    │
│    1. send_email       ──► Dispatches templated email with dynamic merge tokens        │
│    2. create_task      ──► Generates polymorphic Activity task with due date offset    │
│    3. update_field     ──► Sets field value atomically (e.g. priority = 'urgent')      │
│    4. send_notification──► Emits in-app CrmNotification bell alert                     │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ Logs Outcome
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              WORKFLOW RUN AUDIT TRAIL                                  │
│   Creates CrmWorkflowRunLog entry recording status (success/failed), execution time,   │
│   trigger payload, executed actions count, and detailed error trace (if failed).       │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. AI Service Orchestration Flow

The unified AI Service (`Backend/src/services/crmAiService.js`) processes generative tasks while enforcing security, tenant boundaries, and fallback guarantees:

```mermaid
sequenceDiagram
    autonumber
    actor Client as CRM Client / UI
    participant Gateway as crmAiController
    participant AI as crmAiService
    participant Cache as In-Memory Hash Cache
    participant RateLimit as Tenant Rate Limiter
    participant Gemini as Google Gemini 2.5 Flash API
    participant Fallback as Deterministic Rules Engine
    participant Store as AIInsight Collection

    Client->>Gateway: POST /api/v1/crm/ai/:task (payload)
    Gateway->>AI: executeAiTask(params)

    %% 1. In-Memory Cache Check
    AI->>Cache: Check SHA-256(prompt) within TTL (30 min)
    alt Cache Hit
        Cache-->>AI: Return Cached Result
        AI-->>Gateway: Immediate Response (0ms network)
    else Cache Miss
        %% 2. Rate Limiting Check
        AI->>RateLimit: Check Sliding Window (max 60 req/min/org)
        alt Rate Limit Exceeded or AI Disabled in Settings
            AI->>Fallback: Divert to Deterministic Rules Engine
            Fallback-->>AI: Synthesized Heuristic Output
        else Rate Limit OK
            %% 3. External API Call
            AI->>Gemini: POST generateContent (JSON mode, timeout 4s)
            alt Gemini Success & Zod Schema Valid
                Gemini-->>AI: Return Validated Structured JSON
                AI->>Cache: Store in Cache (Hash, Data, Timestamp)
            else Network Timeout / 503 / Schema Invalidation
                AI->>Fallback: Divert to Deterministic Rules Engine
                Fallback-->>AI: Synthesized Heuristic Output
            end
        end
    end

    %% 4. Persist in AIInsight
    AI->>Store: Create AIInsight record (status: 'pending', isRulesFallback)
    Store-->>AI: Return insightId
    AI-->>Gateway: Return Structured Response with insightId
    Gateway-->>Client: Deliver Renderable AI Payload

    %% 5. Human-in-the-loop Feedback
    Client->>Gateway: POST /api/v1/crm/ai/insights/:id/feedback (action: 'accepted')
    Gateway->>Store: Update AIInsight status = 'accepted', stamp actionBy
    Store-->>Client: Feedback Acknowledged
```

---

## 6. Role-Based Access Control (RBAC) Matrix

Nebula CRM enforces role-governed authorization across all sub-modules via the permission engine:

| Module Feature / Resource | Permission Key | Admin | Sales Manager | Sales Rep (AE/SDR) | Finance Officer | Support Agent | Regular Employee |
|---|---|---|---|---|---|---|---|
| **View Leads, Deals, Accounts** | `crm:view` | ✅ | ✅ | ✅ | ✅ | ✅ | Read Only |
| **Create Leads, Contacts, Deals**| `crm:create` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Update CRM Records / Stages** | `crm:edit` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Delete Leads, Contacts, Deals**| `crm:delete` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Convert Lead to Account/Deal** | `crm:edit` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Build & Submit CPQ Quotes** | `crm:create` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Approve Discount Deviations** | `crm:approve`| ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Convert Quote to Sales Order** | `crm:edit` | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Generate & Reconcile Invoices**| `crm:create` | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Record Invoice Cash Payments** | `crm:edit` | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Manage Client Contracts & E-Sign**| `crm:edit` | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Resolve & Escalate Tickets** | `crm:edit` | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| **Export CRM Data (CSV Stream)** | `crm:export` | ✅ | ✅ | ❌ | ✅ | ❌ | ❌ |
| **Configure Pipelines & Workflows**| `crm:admin` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Access AI Suite & Copilot** | `crm:view` | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |

