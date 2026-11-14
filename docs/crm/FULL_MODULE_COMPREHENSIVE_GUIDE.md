# Nebula HUB — Customer Relationship Management (CRM) Module
## Comprehensive Technical & Functional Guide

---

## 1. Executive Summary & Core Philosophy

The **Nebula CRM Module** is an enterprise-grade customer relationship and sales pipeline platform engineered as a core subsystem of **Nebula HUB**. In modern business operations, organizations require a unified source of truth to capture prospective interest, nurture client relationships, forecast pipeline revenues, and coordinate stakeholder communications.

### Core Architectural Principles

- **Strict Multi-Tenant Isolation**: Tenant data separation is non-negotiable. Every database query, aggregation pipeline, and entity modification is enforced using tenant-scoped identifiers (`organizationId`) via automated middleware filters (`scopedFilter`).
- **Two-Phase Resilient Transactions**: Complex state transitions—such as converting an inbound lead into a structured Account (Company), Stakeholder (Contact), and Revenue Opportunity (Deal)—are wrapped in MongoDB atomic sessions (`startSession`), with a sequential compensation rollback fallback for standalone MongoDB development topologies.
- **Optimistic Drag-and-Drop UX**: Sales pipelines require real-time velocity. The Kanban board provides instantaneous visual feedback via `@dnd-kit/core` paired with TanStack Query v5 optimistic mutations.
- **Polymorphic Activity Audit Trail**: Sales interactions (`notes`, `calls`, `emails`, `meetings`, `tasks`) are unified under a single polymorphic model referencing any CRM entity (`lead`, `contact`, `company`, `deal`), supporting full historical replay and task completion tracking.
- **Automated Metric Integrity**: Revenue forecasting, won-deal timelines, and conversion rate calculations are automated via backend aggregation pipelines, using dedicated timestamp markers (`wonAt`) to prevent historical skewing.

---

## 2. System Architecture & Component Hierarchy

```
                          ┌───────────────────────────────────────┐
                          │            Client Browser             │
                          │        (React 19 / TypeScript)        │
                          └──────────────────┬────────────────────┘
                                             │ HTTPS / REST (JSON)
                                             ▼
                          ┌───────────────────────────────────────┐
                          │         Express API Gateway           │
                          │   (Authentication & Tenant Scoping)   │
                          └──────┬─────────────────────────┬──────┘
                                 │                         │
            requireAuth + requireModuleAccess('crm', action)
                                 │                         │
                                 ▼                         ▼
         ┌───────────────────────────────┐     ┌───────────────────────────────┐
         │     CRM Router (/crmRoutes)   │     │    Tenant Filter Middleware   │
         │ - /leads         - /deals     │     │ - req.organizationId          │
         │ - /contacts      - /pipeline  │     │ - scopedFilter() injection    │
         │ - /companies     - /summary   │     └───────────────────────────────┘
         │ - /activities    - /convert   │
         └───────────────┬───────────────┘
                         │
                         ▼
         ┌─────────────────────────────────────────────────────────────┐
         │                 Controllers & Business Logic                │
         │ ┌──────────────────────┐   ┌──────────────────────────────┐ │
         │ │   leadController     │   │       dealController         │ │
         │ ├──────────────────────┤   ├──────────────────────────────┤ │
         │ │   contactController  │   │      activityController      │ │
         │ ├──────────────────────┤   ├──────────────────────────────┤ │
         │ │   companyController  │   │     crmSummaryController     │ │
         │ └──────────────────────┘   └──────────────────────────────┘ │
         └───────────────┬─────────────────────────────┬───────────────┘
                         │                             │
                         ▼                             ▼
         ┌───────────────────────────────┐     ┌───────────────────────────────┐
         │     Mongoose ORM Layer        │     │  Atomic Transaction Engine    │
         │ - Lead        - Contact       │     │ - Session-based Replica Set   │
         │ - Company     - Deal          │     │ - Sequential Fallback Cleanup │
         │ - Activity    - Permission    │     └───────────────────────────────┘
         └───────────────┬───────────────┘
                         │
                         ▼
         ┌─────────────────────────────────────────────────────────────┐
         │                      MongoDB Database                       │
         │               Isolated Tenant Document Stores               │
         └─────────────────────────────────────────────────────────────┘
```

---

## 3. Domain Entity Deep-Dive

### 3.1 Lead Management
Leads represent raw inbound inquiries, prospects gathered from web forms, event registrations, cold outreach, or partner referrals.

- **Status Progression (`PIPELINE_STAGES`)**:
  - `new`: Initial capture, uncontacted.
  - `contacted`: Initial outreach conducted.
  - `qualified`: Verified budget, authority, need, and timeline (BANT).
  - `proposal`: Value proposition or quote submitted.
  - `negotiation`: Legal and commercial terms under review.
  - `won`: Converted or successfully closed.
  - `lost`: Prospect opted out, disqualified, or purchased a competitor's product.
- **Acquisition Channels (`LEAD_SOURCES`)**:
  - `website`: Inbound marketing form submissions.
  - `referral`: Word-of-mouth or existing client introductions.
  - `cold_call`: Direct outbound business development.
  - `social`: LinkedIn, Twitter/X, and social media campaigns.
  - `event`: Trade shows, webinars, conferences.
  - `other`: Miscellaneous origin.
- **Core Operations**:
  - Full-text regex search across `leadName`, `company`, and `email`.
  - Multi-variable filtering by `status`, `owner`, and `source`.
  - Lead conversion into full enterprise CRM entities (see Section 4).
  - Activity timeline logging directly attached to the lead record.
  - Automatic cascade deletion of associated activities upon lead deletion.

### 3.2 Company (Account) Management
Companies represent business organizations, vendor clients, and enterprise accounts.

- **Enriched Aggregations**:
  - When fetching company records (`GET /api/v1/crm/companies`), the backend executes tenant-scoped MongoDB aggregation pipelines to calculate:
    - `contactCount`: Number of active contacts employed at the company.
    - `dealCount`: Number of active and historical deals opened for this company.
- **Case-Insensitive Deduplication**:
  - Indexed compound key: `{ organizationId: 1, name: 1 }`.
  - During lead conversion, the system executes a case-insensitive regex search. If a company with the same name already exists in the tenant's workspace, it is automatically reused rather than creating a duplicate entry.
- **Referential Integrity on Deletion**:
  - When a company is deleted (`DELETE /api/v1/crm/companies/:id`), the backend gracefully unlinks all dependent contacts and deals by setting `companyId: null`, preventing orphaned foreign key crashes.

### 3.3 Contact Management
Contacts represent individual decision-makers, champions, technical evaluators, or billing contacts associated with a client company.

- **Key Attributes**:
  - `fullName`, `email`, `phone`, `title` (designation), `companyId` (foreign reference to `Company`), `owner` (foreign reference to `User`).
- **Enriched Profile View (`GET /api/v1/crm/contacts/:id`)**:
  - Automatically loads the associated company details.
  - Aggregates all open and closed deals tied to this contact (`Deal.find({ contactId: id })`).
  - Fetches the chronological activity history log.
- **Cascade Deletion**:
  - Deleting a contact automatically purges all polymorphic activity entries linked via `{ relatedToType: 'contact', relatedToId: id }`.

### 3.4 Deal & Opportunity Management
Deals are revenue-generating business opportunities with distinct monetary values, win probabilities, and expected close dates.

- **Deal Stages & Sales Funnel**:
  - Mirrored directly from `DEAL_STAGES`: `new` → `contacted` → `qualified` → `proposal` → `negotiation` → `won` → `lost`.
- **Accurate Financial Timeline Marker (`wonAt`)**:
  - When a deal is moved to `won`, the backend automatically sets `wonAt = new Date()`.
  - This ensures that revenue metrics for "Deals Won This Month" remain statistically accurate even if older deals are edited or updated at a later date.
- **Probability & Weighted Value**:
  - Probability is clamped between `0%` and `100%`.
  - Weighted deal value is calculated as:
    $$\text{Weighted Value} = \text{Amount} \times \left(\frac{\text{Probability}}{100}\right)$$

### 3.5 Polymorphic Activity Engine
Sales workflows require tracking multiple interaction modalities across different business objects without cluttering individual schemas.

- **Supported Activity Modalities**:
  - `note`: Internal meeting remarks, strategy memos, client preferences.
  - `call`: Phone calls, voicemails, discovery calls.
  - `email`: Direct email outreach, proposal correspondence.
  - `meeting`: Demos, negotiations, quarterly business reviews (QBRs).
  - `task`: Actionable follow-ups with a designated `dueDate` and `completedAt` timestamp.
- **Polymorphic Reference Schema**:
  ```javascript
  relatedToType: {
    type: String,
    enum: ['lead', 'contact', 'company', 'deal', 'employee'],
    required: true
  },
  relatedToId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  }
  ```
- **Task Workflow**:
  - Sales reps can toggle a task's completion directly from the UI drawer.
  - Patching `completedAt` with a timestamp marks the item as done; setting it to `null` reopens the task.

---

## 4. Atomic Lead Conversion Engine

The conversion of a qualified Lead into customer records is an all-or-nothing transactional process.

```mermaid
sequenceDiagram
    autonumber
    actor SalesRep as Sales Representative
    participant Client as Web App (React)
    participant API as /crm/leads/:id/convert
    participant DB as MongoDB Engine

    SalesRep->>Client: Click "Convert Lead" (enters Deal Amount)
    Client->>API: POST /api/v1/crm/leads/:id/convert { dealAmount: 85000 }
    
    activate API
    Note over API: Start Transaction (or Fallback Runner)
    
    API->>DB: Verify Lead exists & status != 'won'/'lost'
    
    alt Company provided in Lead
        API->>DB: Find Company (case-insensitive name match)
        opt Company does not exist
            API->>DB: Insert new Company { name, industry }
        end
    end
    
    API->>DB: Insert Contact { fullName, email, phone, companyId }
    API->>DB: Insert Deal { dealName, amount, stage: 'qualified', probability: 50 }
    API->>DB: Update Lead status = 'won'
    
    API->>DB: Insert Audit Activity (Lead: "Lead converted...")
    API->>DB: Insert Audit Activity (Contact: "Created via lead...")
    API->>DB: Insert Audit Activity (Deal: "Deal opened at qualified...")
    
    alt Transaction Succeeded
        API->>DB: Commit Transaction
        API-->>Client: 200 OK { contact, deal, company, lead }
        Client-->>SalesRep: Toast Success & Redirect/Refresh
    else Transaction Failed / Aborted
        API->>DB: Abort Transaction (or Manual Rollback)
        API-->>Client: 500 / 400 Error Response
        Client-->>SalesRep: Toast Error Message
    end
    deactivate API
```

### Dual-Tier Transaction Resiliency
1. **Tier 1 (MongoDB Replica Set)**:
   - Initiates an official multi-document ACID transaction via `mongoose.startSession()` and `session.startTransaction()`.
   - If any validation or database constraint fails, `session.abortTransaction()` is invoked, leaving the database completely clean.
2. **Tier 2 (Standalone Fallback)**:
   - For standalone developer environments where replica sets are not configured, MongoDB transactions reject with `Transaction numbers are only allowed on a replica set member or mongos`.
   - The controller intercepts this specific error and executes a sequential fallback that maintains a `created = { companyId, contactId, dealId }` state tracker.
   - If an error occurs midway through sequential creation, it automatically executes compensatory `deleteMany`/`deleteOne` operations to reverse the partial write.

---

## 5. Sales Performance & Pipeline KPI Analytics

The KPI engine (`GET /api/v1/crm/summary`) computes mission-critical metrics for sales executives:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            CRM SUMMARY DASHBOARD                            │
├────────────────────┬────────────────────┬───────────────────────────────────┤
│ Active Leads       │ Deals in Pipeline  │ Total Pipeline Value              │
│      142           │        28          │           $1,420,000              │
├────────────────────┼────────────────────┼───────────────────────────────────┤
│ Won This Month     │ Won Value (Month)  │ Lead Conversion Rate              │
│       8            │      $340,000      │             42.5%                 │
└────────────────────┴────────────────────┴───────────────────────────────────┘
```

### Mathematical Definitions

1. **Active Leads**:
   $$\text{Active Leads} = \text{Count}(\text{Lead} \text{ where } \text{status} \notin \{\text{'won'}, \text{'lost'}\})$$
2. **Pipeline Deals & Value**:
   $$\text{Pipeline Deals} = \text{Count}(\text{Deal} \text{ where } \text{stage} \notin \{\text{'won'}, \text{'lost'}\})$$
   $$\text{Pipeline Value} = \sum (\text{Deal.amount} \text{ where } \text{stage} \notin \{\text{'won'}, \text{'lost'}\})$$
3. **Won This Month**:
   $$\text{Won Count} = \text{Count}(\text{Deal} \text{ where } \text{stage} = \text{'won'} \land \text{wonAt} \in [\text{startOfMonth}, \text{endOfMonth}))$$
   $$\text{Won Value} = \sum (\text{Deal.amount} \text{ where } \text{stage} = \text{'won'} \land \text{wonAt} \in [\text{startOfMonth}, \text{endOfMonth}))$$
4. **Lead Conversion Rate**:
   $$\text{Closed Leads} = \text{Count}(\text{Lead} \text{ where } \text{status} \in \{\text{'won'}, \text{'lost'}\})$$
   $$\text{Conversion Rate} = \begin{cases} 
   \left( \frac{\text{Count}(\text{Lead.status} = \text{'won'})}{\text{Closed Leads}} \right) \times 100 & \text{if } \text{Closed Leads} > 0 \\ 
   \text{null} & \text{if } \text{Closed Leads} = 0 
   \end{cases}$$

---

## 6. Role-Based Access Control (RBAC) Specification

CRM operations are governed by fine-grained permissions attached to the tenant's user session:

| Endpoint | HTTP Method | Required Action | Admin | Manager | Sales | HR / Employee |
|---|---|---|---|---|---|---|
| `/crm/summary` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/leads` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/leads` | POST | `create` | Yes | Yes | Yes | No |
| `/crm/leads/:id` | PATCH | `edit` | Yes | Yes | Yes | No |
| `/crm/leads/:id` | DELETE | `delete` | Yes | Yes | No | No |
| `/crm/leads/:id/convert` | POST | `edit` | Yes | Yes | Yes | No |
| `/crm/deals` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/deals/pipeline` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/deals` | POST | `create` | Yes | Yes | Yes | No |
| `/crm/deals/:id` | PATCH | `edit` | Yes | Yes | Yes | No |
| `/crm/deals/:id` | DELETE | `delete` | Yes | Yes | No | No |
| `/crm/contacts` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/contacts` | POST | `create` | Yes | Yes | Yes | No |
| `/crm/companies` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/companies` | POST | `create` | Yes | Yes | Yes | No |
| `/crm/activities` | GET | `view` | Yes | Yes | Yes | If granted |
| `/crm/activities` | POST | `create` | Yes | Yes | Yes | No |

---

## 7. Frontend Architecture & Visual Experience

### 7.1 Pipeline Kanban Board (`@dnd-kit/core`)
The sales pipeline features a full interactive Kanban board:
- **Columns**: 7 columns corresponding to `PIPELINE_STAGES` (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`).
- **Column Header Metrics**: Displays total number of deals and the aggregate currency sum for that specific stage.
- **Drag Overlay Physics**: Uses `@dnd-kit/core` sensors (`PointerSensor`) with a customized `DragOverlay` showing an elevated, semi-rotated card representation during transit.
- **Optimistic Mutex**: Dropping a card in a new column calls `useMoveDealStage`, immediately updating local TanStack Query cache while dispatching the background `PATCH /api/v1/crm/deals/:id`. If the network request fails, the cache rolls back to its prior state with a descriptive error toast.

### 7.2 Slide-Over Activity Drawer
Clicking the activity badge on any Lead, Contact, or Deal opens a slide-over drawer:
- **Timeline Filtering**: Categorizes events by type (`Note`, `Call`, `Email`, `Meeting`, `Task`).
- **Interactive Tasks**: Open tasks include a completion checkbox that fires an instant update without closing the drawer.
- **Inline Creation**: Form allowing immediate logging of notes or scheduling of follow-up tasks with date pickers.

### 7.3 StagePill Design System
All statuses render using standardized visual pills matching the **Nebula Light 2.0** design palette:
- `new`: Light Slate / Blue (`bg-blue-50 text-blue-700 border-blue-200`)
- `contacted`: Amber / Yellow (`bg-amber-50 text-amber-700 border-amber-200`)
- `qualified`: Indigo / Violet (`bg-indigo-50 text-indigo-700 border-indigo-200`)
- `proposal`: Purple (`bg-purple-50 text-purple-700 border-purple-200`)
- `negotiation`: Orange / Warm (`bg-orange-50 text-orange-700 border-orange-200`)
- `won`: Emerald / Green (`bg-emerald-50 text-emerald-700 border-emerald-200`)
- `lost`: Rose / Red (`bg-rose-50 text-rose-700 border-rose-200`)

---

## 8. Summary of File Assets

| File Path | Role |
|---|---|
| `Backend/src/models/Lead.js` | Lead schema, sources, pipeline stages, compound tenant indexes |
| `Backend/src/models/Company.js` | Account master schema, case-insensitive tenant index |
| `Backend/src/models/Contact.js` | Contact stakeholder schema, company foreign link, owner index |
| `Backend/src/models/Deal.js` | Deal opportunity schema, amount, probability, close date, wonAt |
| `Backend/src/models/Activity.js` | Polymorphic interaction schema (`lead`, `contact`, `company`, `deal`) |
| `Backend/src/controllers/leadController.js` | Lead CRUD, activity timeline builder, atomic conversion handler |
| `Backend/src/controllers/companyController.js` | Company CRUD with aggregated contact & deal count pipelines |
| `Backend/src/controllers/contactController.js` | Contact CRUD with reverse deal and company population |
| `Backend/src/controllers/dealController.js` | Deal CRUD, Kanban grouping pipeline, stage patcher with wonAt |
| `Backend/src/controllers/activityController.js` | Polymorphic activity logger, tenant validation, task updater |
| `Backend/src/controllers/crmSummaryController.js` | Sales dashboard aggregation pipeline |
| `Backend/src/routes/crmRoutes.js` | Authenticated and RBAC-guarded router mounts |
| `Frontend/src/types/crm.ts` | Complete TypeScript interface definitions and enum constants |
| `Frontend/src/lib/crmApi.ts` | Axios-based client for all CRM endpoints |
| `Frontend/src/hooks/useCrm.ts` | React Query hooks with cache keys and optimistic mutations |
| `Frontend/src/components/crm/KanbanBoard.tsx` | Drag-and-drop pipeline board using `@dnd-kit` |
| `Frontend/src/components/crm/ActivityTimeline.tsx` | Universal interaction drawer and task checklist |
| `Frontend/src/pages/crm/LeadsPage.tsx` | Leads management screen with conversion modal |
| `Frontend/src/pages/crm/PipelinePage.tsx` | Pipeline Kanban workspace screen |
| `Frontend/src/pages/crm/DealsPage.tsx` | Deals table with filtering and quick stage transitions |
| `Frontend/src/pages/crm/ContactsPage.tsx` | Contact directory with company filtering |
| `Frontend/src/pages/crm/CompaniesPage.tsx` | Account directory with contactCount & dealCount badges |

---

## 9. Phase 6: Revenue Analytics, Forecasting & Intelligence Suite

The Phase 6 Analytics Suite expands the CRM module with executive forecasting, sales team pacing, historical velocity diagnostics, objection analysis, automated digest emails, and interactive Recharts data visualizations.

### 9.1 Core Analytical Modules

1. **Weighted Pipeline Forecast**:
   - Categorizes open opportunities into `commit` (stage: `negotiation` or probability $\ge 70\%$), `best_case` (stage: `proposal` or probability $\ge 40\%$), and `pipeline` (all active non-closed opportunities).
   - Computes weighted pipeline values ($\sum \text{amount} \times \frac{\text{probability}}{100}$) and total projected revenue ($\text{won revenue} + \text{weighted pipeline}$).
   - Generates chronological monthly progression timelines and team/rep breakdowns.

2. **Quota vs. Attainment per Rep & Team**:
   - Compares targets from `SalesTarget` with achieved revenue from won deals.
   - Calculates attainment %, quota gap, status flags (`exceeded`, `on_track`, `at_risk`, `behind`), and tiered commission earnings.
   - Aggregates quota performance across individual sales reps and entire `SalesTeam` units.

3. **Funnel Conversion & Stage Velocity from StageHistory**:
   - Reconstructs pipeline flow across all 6 stages (`new` $\rightarrow$ `contacted` $\rightarrow$ `qualified` $\rightarrow$ `proposal` $\rightarrow$ `negotiation` $\rightarrow$ `won`).
   - Parses `Deal.stageHistory` to measure dwell times, conversion pass-through %, drop-off rates %, and identifies the primary bottleneck stage.

4. **Win / Loss Analytics**:
   - Win/Loss ratio and win rate % visualization via Recharts Pie/Donut charts.
   - Objection analysis by `lostReason` with share percentages.
   - Competitor win/loss battlecards analyzing lost deals and lost revenue per competitor.
   - Lead acquisition channel conversion efficiency and deal size tier segmentation.

5. **Sales Organization Leaderboard**:
   - Ranked rep leaderboard featuring Gold 🥇, Silver 🥈, and Bronze 🥉 podium cards.
   - Rep ranking by won revenue, won deal counts, win rate %, and average deal size.

6. **Saved Analytical Reports (`CrmSavedReport`)**:
   - Preset configurations capturing custom filters (period, team, rep, amount, stages) with execution frequencies (`on_demand`, `daily`, `weekly`, `monthly`) and scheduled recipient lists.
   - 1-click execution endpoint computing live metrics using stored filter criteria.

7. **Multi-Vector CSV Export Engine**:
   - Streams formatted CSV datasets for forecast timelines, quota attainment, funnel conversion, win/loss reasons, and rep leaderboards.

8. **Weekly Executive Digest Email**:
   - Compiles weekly revenue won, active pipeline volume, top performer spotlight, imminent closures (next 14 days), and stalled opportunities watchlist (>14 days).
   - Dispatches responsive Nebula Light 2.0 branded HTML emails via live SMTP or simulated development fallback.

### 9.2 Phase 6 File Assets

| File Path | Purpose |
|---|---|
| `Backend/src/models/CrmSavedReport.js` | Saved report schema with filters, reportType, frequency, and recipients |
| `Backend/src/services/crmAnalyticsService.js` | Analytical engine for forecast, quota, funnel velocity, win/loss, leaderboard, CSV, and HTML digest |
| `Backend/src/controllers/crmAnalyticsController.js` | Endpoints for analytics overview, forecast, quota, funnel, win-loss, leaderboard, digest, CSV, and reports CRUD |
| `Backend/src/scripts/test_phase6_crm_analytics.js` | 45-point automated verification suite covering all 8 Phase 6 analytical capabilities |
| `Frontend/src/types/crm.ts` | Phase 6 TypeScript contracts for forecasts, attainment, funnel, win-loss, leaderboard, and reports |
| `Frontend/src/lib/crmApi.ts` | Axios client endpoints for analytics, exports, digest, and saved reports |
| `Frontend/src/hooks/useCrm.ts` | React Query hooks with cache factories for all analytics queries and mutations |
| `Frontend/src/components/crm/CrmWeeklyDigestModal.tsx` | Live HTML digest preview modal with recipient targeting and instant dispatch |
| `Frontend/src/components/crm/CrmSavedReportModal.tsx` | Saved report library manager and custom filter preset creator |
| `Frontend/src/pages/crm/CrmAnalyticsPage.tsx` | Executive analytics dashboard with Recharts visualizations matching Nebula theme tokens |
