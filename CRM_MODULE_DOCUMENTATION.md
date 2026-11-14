# Nebula HUB — Customer Relationship Management (CRM) Module
## Comprehensive Technical & Functional Documentation

---

## 1. Executive Summary & Module Overview

The **Customer Relationship Management (CRM) Module** in **Nebula HUB** is an enterprise-grade, multi-tenant sales pipeline and customer lifecycle management engine. Engineered to operate natively alongside Nebula HUB's **Expenses**, **HRMS**, **Recruitment (ATS)**, and **Inventory** modules, it unifies prospect intake, customer account management, deal qualification, visual Kanban pipelines, and polymorphic engagement histories into a single coherent system.

Built to handle high-velocity sales interactions and executive pipeline forecasting, the module eliminates disjointed spreadsheets and untracked communications by offering an atomic lead-to-deal conversion engine, physics-based drag-and-drop Kanban pipelines with `@dnd-kit`, polymorphic activity tracking with instant task check-offs, and live tenant-isolated revenue analytics.

### Key Objectives
1. **Multi-Tenant Data Isolation**: Complete tenant scoping where every document, aggregation query, cache key, and activity log is strictly partitioned by `organizationId` via the `scopedFilter` middleware.
2. **Atomic Lead-to-Deal Conversion**: Seamlessly converts inbound prospects into verified Customer Contacts, links or creates Corporate Accounts with case-insensitive deduplication, opens active Deals in the `'qualified'` pipeline stage, and auto-generates audit trail entries in a single atomic transaction (with sequential compensation rollback for standalone MongoDB instances).
3. **Visual Pipeline Acceleration (Kanban)**: Responsive, physics-based drag-and-drop deal progression across 7 standardized stages (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`), featuring stage volume/value sum headers and optimistic cache updates.
4. **Historical Financial Integrity (`wonAt`)**: Dedicated milestone timestamping (`wonAt`) on deals entering the `'won'` stage, ensuring that "Won This Month" revenue metrics remain historically accurate even when older records are edited.
5. **Polymorphic Activity Audit Trail**: Unified logging engine capturing `notes`, `calls`, `emails`, `meetings`, and `tasks` across any business entity (`lead`, `contact`, `company`, `deal`, `employee`) with due-date tracking and interactive task completion toggles.
6. **Graceful Referential Cascades**: Deleting leads, contacts, or deals automatically purges attached polymorphic activities, while deleting companies safely nulls foreign references on contacts and deals to prevent dangling pointer crashes.
7. **Live Sales KPI Analytics**: Real-time aggregation pipelines calculating active prospect counts, open pipeline deal counts and valuations, monthly win counts and values, and closed-lead conversion ratios.
8. **Role-Based Access Control (RBAC)**: Fine-grained permission governance (`view`, `create`, `edit`, `delete`) enforced by `requireAuth` and `requireModuleAccess('crm', action)`.

---

## 2. System Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 NEBULA FRONTEND SPA                                    │
│             React 19  │  TypeScript  │  Vite  │  Tailwind CSS  │  Framer Motion        │
│             Theme: Nebula Light 2.0 (Brand Solar Orange #f97316, Warm Sand Glass)      │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Leads Directory │ Visual Kanban Pipeline │ Deals Table │ Contacts │ Companies (Accounts)│
│                                           Slide-Over Activity Drawer │ KPI Cards       │
└─────────────┬───────────────────┬─────────────────┬──────────────────┬──────────────┬──┘
              │                   │                 │                  │              │
              ▼                   ▼                 ▼                  ▼              ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        State & Data Layer (TanStack Query v5)                          │
│        crmApi.ts  ──►  useCrm.ts  ──►  Optimistic Cache Mutex & Query Invalidation    │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ Axios HTTP Client (Bearer JWT Token)
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                NEBULA BACKEND API                                      │
│                             Node.js + Express.js 4.x                                   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Middlewares: requireAuth ──► requireModuleAccess('crm', action) ──► scopedFilter       │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Controllers:                                                                           │
│  ├── leadController.js         (Leads CRUD, Filter, Search, Atomic Convert)           │
│  ├── dealController.js         (Deals CRUD, Kanban Pipeline Grouping, wonAt Stamping)  │
│  ├── contactController.js      (Contacts CRUD, Reverse Deal & Activity Population)     │
│  ├── companyController.js      (Company Accounts, Contact/Deal Aggregations, Unlink)   │
│  ├── activityController.js     (Polymorphic Activities, Task Completion Checkbox)      │
│  └── crmSummaryController.js   (Live Sales Pipeline & Win-Rate KPI Aggregations)       │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Transaction Layer:                                                                     │
│  ├── MongoDB Replica Set Multi-Document ACID Transactions (session.startTransaction)   │
│  └── Standalone Fallback Runner with In-Memory Compensatory Rollback Guard             │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Database ODM:                                                                          │
│  └── Mongoose 8.x (Models: Lead, Company, Contact, Deal, Activity, Permission)         │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ TCP / BSON Connection
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                  MONGODB DATABASE                                      │
│                    Tenant-Isolated Document Collections & Indexes                      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Database Models & Schema Specifications

### 3.1 Lead Schema (`Backend/src/models/Lead.js`)
Captures initial inquiries and outbound prospecting efforts.
- **Fields**:
  - `organizationId`: `ObjectId`, required, indexed (Foreign key to `Organization`).
  - `leadName`: `String`, required, trimmed, max 200 chars.
  - `company`: `String`, trimmed, default `''`.
  - `email`: `String`, trimmed, lowercase.
  - `phone`: `String`, trimmed.
  - `source`: `String`, enum: `['website', 'referral', 'cold_call', 'social', 'event', 'other']`, default: `'other'`.
  - `industry`: `String`, trimmed.
  - `status`: `String`, enum: `['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost']`, default: `'new'`, indexed.
  - `owner`: `ObjectId`, ref: `User`, default: `null`.
  - `notes`: `String`, trimmed.
  - `createdAt`, `updatedAt`: `Date` timestamps.
- **Compound Indexes**:
  - `{ organizationId: 1, owner: 1 }`
  - `{ organizationId: 1, status: 1 }`
  - `{ organizationId: 1, createdAt: -1 }`

### 3.2 Company Schema (`Backend/src/models/Company.js`)
Master record for customer corporate entities.
- **Fields**:
  - `organizationId`: `ObjectId`, required, indexed.
  - `name`: `String`, required, trimmed, max 200 chars.
  - `industry`, `website`, `phone`, `address`: `String`, trimmed.
  - `createdAt`, `updatedAt`: `Date` timestamps.
- **Compound Indexes**:
  - `{ organizationId: 1, name: 1 }` (Case-insensitive deduplication during lead conversion)
  - `{ organizationId: 1, createdAt: -1 }`

### 3.3 Contact Schema (`Backend/src/models/Contact.js`)
Individual customer stakeholders and decision-makers.
- **Fields**:
  - `organizationId`: `ObjectId`, required, indexed.
  - `fullName`: `String`, required, trimmed, max 200 chars.
  - `email`: `String`, trimmed, lowercase.
  - `phone`, `title`: `String`, trimmed.
  - `companyId`: `ObjectId`, ref: `Company`, default: `null`.
  - `owner`: `ObjectId`, ref: `User`, default: `null`.
  - `createdAt`, `updatedAt`: `Date` timestamps.
- **Compound Indexes**:
  - `{ organizationId: 1, owner: 1 }`
  - `{ organizationId: 1, companyId: 1 }`
  - `{ organizationId: 1, createdAt: -1 }`

### 3.4 Deal Schema (`Backend/src/models/Deal.js`)
Revenue opportunities progressing through the sales pipeline.
- **Fields**:
  - `organizationId`: `ObjectId`, required, indexed.
  - `dealName`: `String`, required, trimmed, max 200 chars.
  - `companyId`: `ObjectId`, ref: `Company`, default: `null`.
  - `contactId`: `ObjectId`, ref: `Contact`, default: `null`.
  - `amount`: `Number`, required, min: 0.
  - `probability`: `Number`, min: 0, max: 100, default: 0.
  - `expectedCloseDate`: `Date`, default: `null`.
  - `stage`: `String`, enum: `['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost']`, default: `'new'`, indexed.
  - `wonAt`: `Date`, default: `null` (Captured automatically when entering `'won'`).
  - `salesperson`: `ObjectId`, ref: `User`, default: `null`.
  - `createdAt`, `updatedAt`: `Date` timestamps.
- **Compound Indexes**:
  - `{ organizationId: 1, stage: 1 }`
  - `{ organizationId: 1, salesperson: 1 }`
  - `{ organizationId: 1, createdAt: -1 }`

### 3.5 Activity Schema (`Backend/src/models/Activity.js`)
Polymorphic engagement logging across all CRM entities.
- **Fields**:
  - `organizationId`: `ObjectId`, required, indexed.
  - `type`: `String`, enum: `['note', 'call', 'email', 'meeting', 'task']`, required.
  - `relatedToType`: `String`, enum: `['lead', 'contact', 'company', 'deal', 'employee']`, required.
  - `relatedToId`: `ObjectId`, required.
  - `content`: `String`, required, max 5000 chars.
  - `dueDate`: `Date`, default: `null` (For actionable tasks).
  - `completedAt`: `Date`, default: `null` (Timestamp when task completed).
  - `createdBy`: `ObjectId`, ref: `User`, required.
  - `createdAt`, `updatedAt`: `Date` timestamps.
- **Compound Indexes**:
  - `{ organizationId: 1, relatedToType: 1, relatedToId: 1, createdAt: -1 }`
  - `{ organizationId: 1, createdBy: 1 }`

---

## 4. Key Functional Capabilities

### 4.1 Inbound Lead Intake & Filtering
- **Multi-Vector Regex Filtering**: In `GET /api/v1/crm/leads`, users can filter by `status`, `owner`, `source`, and perform regex search over `leadName`, `company`, and `email`.
- **Pipeline Stage Badges**: Color-coded badges (`StagePill.tsx`) render lead progression status from `new` to `lost`.

### 4.2 Atomic Lead-to-Customer Conversion
When a prospect is qualified, clicking "Convert Lead" initiates an atomic multi-entity conversion:
1. Validates that the lead is not already in `'won'` or `'lost'`.
2. Inspects `lead.company`. If present, checks for existing company by case-insensitive name. If found, links existing ID; if absent, creates new `Company`.
3. Creates a new `Contact` document using the lead's name, email, and phone.
4. Creates a new `Deal` document in the `'qualified'` stage with `50%` default probability, linking both the contact and company.
5. Updates the source lead's status to `'won'`.
6. Generates 3 timeline notes logging the conversion across Lead, Contact, and Deal.
7. **Dual-Tier Resiliency**: Executes in an ACID `session.startTransaction()` on replica sets, or with sequential compensation rollback on standalone instances.

### 4.3 Visual Pipeline Kanban Board
The visual sales hub (`/dashboard/crm/pipeline`) groups all active and closed opportunities:
- **Columns**: 7 columns corresponding to `PIPELINE_STAGES`.
- **Header Telemetry**: Each column header displays the deal count and aggregate value of all opportunities in that stage.
- **Drag-and-Drop Physics**: `@dnd-kit/core` integration provides smooth card dragging, elevated drop indicators, and instant optimistic cache updates.
- **wonAt Automatic Stamping**: Moving a card to `'won'` immediately sets `wonAt = new Date()` in MongoDB.

### 4.4 Account (Company) Rollup Aggregation
When listing companies (`GET /api/v1/crm/companies`), the backend executes tenant-scoped aggregation pipelines across `Contact` and `Deal` collections in a single round-trip:
- `contactCount`: Real-time count of contacts employed by the company.
- `dealCount`: Real-time count of deals associated with the company.
- **Safe Referential Cleanup**: Deleting a company unlinks dependent contacts and deals (`companyId: null`) without deleting them.

### 4.5 Polymorphic Activity & Task Management
- Accessible via slide-over drawer (`ActivityTimeline.tsx`) on Leads, Deals, Contacts, and Companies.
- Filter by activity modality (`Notes`, `Calls`, `Emails`, `Meetings`, `Tasks`).
- Tasks feature an interactive checkbox that patches `completedAt` without requiring full modal edits.
- Deleting any CRM record cascade-deletes all its linked activities.

### 4.6 Sales Performance KPI Summary
The `/api/v1/crm/summary` endpoint provides real-time sales velocity metrics:
- **`activeLeads`**: Count of leads with status not in `['won', 'lost']`.
- **`pipelineDeals`** & **`pipelineValue`**: Count and total sum of deals with stage not in `['won', 'lost']`.
- **`wonThisMonth`** & **`wonThisMonthValue`**: Count and total revenue of deals won during the current UTC calendar month (evaluated via `wonAt`).
- **`conversionRate`**: Percentage of closed leads converted to `won`.

### 4.7 Phase 6: Revenue Analytics, Forecasting & Intelligence Suite
- **Weighted Pipeline Forecasting**: Categorizes opportunities into `commit` (stage: `'negotiation'` or probability $\ge 70\%$), `best_case` (stages: `'proposal'`, `'negotiation'` or probability $\ge 40\%$), and `pipeline` (all active non-closed opportunities). Computes unweighted deal amounts vs. probability-weighted projections ($\sum \text{amount} \times \frac{\text{probability}}{100}$) with monthly chronological progression timelines and team/rep attribution.
- **Quota vs. Attainment Engine**: Compares targets from `SalesTarget` against achieved revenue from won deals per salesperson and `SalesTeam`. Calculates attainment percentages, gap analysis, on-track status flags (`exceeded`, `on_track`, `at_risk`, `behind`), and dynamic commission earnings based on tiered commission tables.
- **Funnel Conversion & Stage Velocity from StageHistory**: Parses atomic transitions stored within `Deal.stageHistory` (`fromStage`, `toStage`, `durationSeconds`, `changedAt`). Calculates step-by-step conversion percentages, overall cumulative pass-through, stage dwell times (days and hours), average sales cycle duration to win, average time to loss, and automated bottleneck stage detection.
- **Win / Loss Analytics**: Complete victory and objection diagnostics dissecting closed deals by win rate %, lost reasons (`lostReason`), competitor win/loss battlecards (`competitor`), acquisition sourcing channels (`source`), and deal size tiers ($<\$10\text{k}$, $\$10\text{k}-\$50\text{k}$, $>\$50\text{k}$).
- **Sales Rep Leaderboard**: Real-time sales ranking engine sorting representatives by won revenue, total won deals, win rate percentage, and average deal size with gold, silver, and bronze podium badges.
- **Saved Analytical Reports with Filters**: Schema-backed report presets (`CrmSavedReport`) capturing custom filter configurations (period, team, rep, amount threshold, stages), execution frequencies (`on_demand`, `daily`, `weekly`, `monthly`), recipient lists, and favorite pinning.
- **Multi-Vector CSV Export**: Live CSV streaming engine exporting customized tabular spreadsheets for forecasts, quota attainment, funnel conversion, win/loss reasons, and rep leaderboards.
- **Automated Weekly Executive Digest Email**: Generates responsive Nebula Light 2.0 HTML sales digest emails summarizing 7-day revenue won, active pipeline volume, top performer spotlight, imminent closures (next 14 days), and stalled opportunities watchlist (>14 days dwell). Dispatches via live SMTP or development simulation fallback.

### 4.8 Phase 7: AI Intelligence Layer & Copilot Suite
- **Unified AI Engine (`crmAiService.js`)**: Single cohesive AI orchestration engine handling all generative and analytical CRM reasoning with in-memory SHA-256 caching (30-min TTL), per-tenant rate limits (60 req/min/tenant), strict Zod schema validation, and 100% deterministic rules-only fallback for offline/disconnected environments.
- **Lead Scoring with Reasons**: Objective qualification scoring (0-100) and grading (A/B/C/D) dissecting profile completeness (email, phone, company, title), referral sourcing, and interaction history into discrete positive and negative driving factors, recommended urgency, and targeted talking points.
- **Deal Risk & Stalled-Deal Detection**: Predictive deal health diagnostics evaluating stage velocity dwell time (flagging stalled opportunities with $>14$ days in stage or $>10$ days without activity), win probability adjustments, competitor threats, and automated mitigation steps.
- **Next-Best-Action (NBA)**: Context-aware recommendations computing the single highest-leverage next step (call, email, meeting, or task) with rationale, suggested due date, and confidence percentage.
- **Contextual Email Assist (Draft & Reply)**: Executive sales copywriting engine drafting outbound pitches and thread replies calibrated by tone (professional, friendly, persuasive, concise) and strategic goals.
- **Meeting Notes Extraction**: Synthesizes unstructured meeting transcripts into an executive summary, structured follow-up tasks with priorities and timelines, and automated pipeline stage progression suggestions with reasons.
- **'Ask CRM' Natural-Language Query Compiler**: Translates conversational questions into strictly validated JSON filter specifications (never raw queries or unescaped Mongo operators) executed safely through `scopedFilter` to maintain impenetrable multi-tenant isolation.
- **Duplicate & Merge Intelligence**: Entity resolution engine detecting duplicate leads, contacts, or accounts matching normalized emails, phone numbers, and company names with similarity scores and primary survivor recommendations.
- **Lead Enrichment**: Synthesizes probable company headcount, technology stack markers, budget estimates, and decision-maker pain points.
- **AI CPQ Quote Builder**: Compiles natural language commercial terms into fully structured quotes with line items, quantities, tiered discounts, tax calculations, and payment terms conforming to `Quote` schemas.
- **Executive Forecast Narrative**: Formulates high-level CRO briefing narratives evaluating quota coverage, commit pacing, upside deals, and management interventions.
- **Account 360 Intelligence Summary**: Deep account-level diagnostic summarizing relationship tiers (strategic, core, emerging, at_risk), revenue trends, open support ticket risks, and expansion vectors.
- **Daily Sales Briefing Widget**: Personalized morning dashboard briefing highlighting today's scheduled focus tasks, watch-list deals, uncontacted inbound prospects, and daily motivational momentum.
- **Audited AI Insight Persistence (`AIInsight.js`)**: Every AI recommendation is recorded in `AIInsight` with human-in-the-loop feedback mechanisms supporting `accept`, `dismiss`, and `edit` actions with feedback attribution.
- **Shared UI Componentry (`AiSuggestionBadge.tsx`)**: Reusable badge rendering AI vs. Rules Engine indicators, confidence metrics, and Accept / Edit / Dismiss controls.

---

## 5. REST API Quick Reference

| Method | Endpoint | Permission | Description |
|---|---|---|---|
| `GET` | `/api/v1/crm/summary` | `crm:view` | Live sales KPIs (active leads, pipeline value, won this month, win rate) |
| `GET` | `/api/v1/crm/analytics/overview` | `crm:view` | Consolidated Phase 6 analytical summary (forecast, quota, funnel, win/loss, leaderboard) |
| `GET` | `/api/v1/crm/analytics/forecast` | `crm:view` | Weighted forecast (commit, best case, pipeline, weighted total, monthly timeline) |
| `GET` | `/api/v1/crm/analytics/quota` | `crm:view` | Quota vs. attainment per salesperson and sales team |
| `GET` | `/api/v1/crm/analytics/funnel-velocity` | `crm:view` | Funnel stage conversion rates and stage velocity duration from `stageHistory` |
| `GET` | `/api/v1/crm/analytics/win-loss` | `crm:view` | Win/loss analysis grouped by reason, source, competitor, and deal size tier |
| `GET` | `/api/v1/crm/analytics/leaderboard` | `crm:view` | Sales rep leaderboard ranked by won revenue, deals, and win rate |
| `GET` | `/api/v1/crm/analytics/digest/preview` | `crm:view` | Live HTML preview and data payload of weekly sales executive digest email |
| `POST`| `/api/v1/crm/analytics/digest/send` | `crm:edit` | Dispatch weekly sales digest email to specified or default admin/manager recipients |
| `GET` | `/api/v1/crm/analytics/export` | `crm:export` | Stream CSV data for forecast, quota, funnel, win_loss, or leaderboard |
| `GET` | `/api/v1/crm/reports` | `crm:view` | List saved report presets |
| `POST`| `/api/v1/crm/reports` | `crm:create` | Create new saved report preset with filters and scheduling |
| `GET` | `/api/v1/crm/reports/:id` | `crm:view` | Retrieve saved report details |
| `PATCH`| `/api/v1/crm/reports/:id` | `crm:edit` | Update saved report configuration or filters |
| `DELETE`| `/api/v1/crm/reports/:id` | `crm:delete` | Delete saved report preset |
| `POST`| `/api/v1/crm/reports/:id/run` | `crm:view` | Execute saved report preset and compute live metrics |
| `POST`| `/api/v1/crm/ai/deal-risk/:id` | `crm:view` | AI deal health, win probability, risk flags, and stalled-deal detection |
| `POST`| `/api/v1/crm/ai/lead-score/:id` | `crm:view` | AI lead qualification score (0-100), grade (A-D), and positive/negative factors |
| `POST`| `/api/v1/crm/ai/lead-enrich/:id` | `crm:view` | AI lead enrichment with company sizing, tech stack, and discovery questions |
| `POST`| `/api/v1/crm/ai/next-best-action` | `crm:view` | Contextual next-best-action with rationale, priority, and due date |
| `POST`| `/api/v1/crm/ai/email-assist` | `crm:view` | AI contextual email draft and reply assistant |
| `POST`| `/api/v1/crm/ai/meeting-notes` | `crm:view` | Extracts executive summary, actionable tasks, and suggested stage progression |
| `POST`| `/api/v1/crm/ai/ask-crm` | `crm:view` | 'Ask CRM' NL query compiled into validated filter JSON applied via `scopedFilter` |
| `POST`| `/api/v1/crm/ai/duplicate-suggestions` | `crm:view` | Duplicate & merge intelligence across leads, contacts, and corporate accounts |
| `POST`| `/api/v1/crm/ai/quote-builder` | `crm:view` | AI CPQ quote generator from natural language requirements |
| `POST`| `/api/v1/crm/ai/forecast-narrative` | `crm:view` | CRO forecast executive briefing narrative |
| `POST`| `/api/v1/crm/ai/account-360-summary/:companyId` | `crm:view` | Complete Account 360 AI intelligence summary |
| `GET` | `/api/v1/crm/ai/daily-briefing` | `crm:view` | Personalized daily sales briefing widget data |
| `GET` | `/api/v1/crm/ai/insights` | `crm:view` | Retrieve recorded AIInsight recommendations |
| `POST`| `/api/v1/crm/ai/insights/:id/feedback` | `crm:view` | Submit Accept, Dismiss, or Edit feedback on AI insights |
| `GET` | `/api/v1/crm/leads` | `crm:view` | List leads with status, owner, source, and search filters |
| `POST` | `/api/v1/crm/leads` | `crm:create` | Create new inbound lead |
| `GET` | `/api/v1/crm/leads/:id` | `crm:view` | Get lead details and activity timeline |
| `PATCH` | `/api/v1/crm/leads/:id` | `crm:edit` | Update lead fields |
| `DELETE`| `/api/v1/crm/leads/:id` | `crm:delete` | Delete lead and cascade-delete activities |
| `POST` | `/api/v1/crm/leads/:id/convert` | `crm:edit` | Atomically convert lead into Contact + Company + Deal |
| `GET` | `/api/v1/crm/companies` | `crm:view` | List companies with aggregated contactCount and dealCount |
| `POST` | `/api/v1/crm/companies` | `crm:create` | Create corporate account record |
| `GET` | `/api/v1/crm/companies/:id` | `crm:view` | Get company profile with populated contacts and deals |
| `PATCH` | `/api/v1/crm/companies/:id` | `crm:edit` | Update company details |
| `DELETE`| `/api/v1/crm/companies/:id` | `crm:delete` | Delete company and unlink contacts/deals (`companyId: null`) |
| `GET` | `/api/v1/crm/contacts` | `crm:view` | List contacts with search and companyId filters |
| `POST` | `/api/v1/crm/contacts` | `crm:create` | Create contact profile |
| `GET` | `/api/v1/crm/contacts/:id` | `crm:view` | Get contact profile with company, deals, and activities |
| `PATCH` | `/api/v1/crm/contacts/:id` | `crm:edit` | Update contact fields |
| `DELETE`| `/api/v1/crm/contacts/:id` | `crm:delete` | Delete contact and cascade-delete activities |
| `GET` | `/api/v1/crm/deals/pipeline` | `crm:view` | Get complete Kanban payload grouped by 7 pipeline stages |
| `GET` | `/api/v1/crm/deals` | `crm:view` | List deals with stage, salesperson, and search filters |
| `POST` | `/api/v1/crm/deals` | `crm:create` | Create new deal opportunity |
| `GET` | `/api/v1/crm/deals/:id` | `crm:view` | Get deal details and activity history |
| `PATCH` | `/api/v1/crm/deals/:id` | `crm:edit` | Update deal fields or move stage (auto-stamps `wonAt`) |
| `DELETE`| `/api/v1/crm/deals/:id` | `crm:delete` | Delete deal and cascade-delete activities |
| `GET` | `/api/v1/crm/activities` | `crm:view` | Get activity stream by `relatedToType` and `relatedToId` |
| `POST` | `/api/v1/crm/activities` | `crm:create` | Log note, call, email, meeting, or task |
| `PATCH` | `/api/v1/crm/activities/:id` | `crm:edit` | Update activity (e.g. toggle task completion) |

---

## 6. Documentation Directory Structure

All technical specifications, flow diagrams, API schemas, and academic guides are organized under `docs/crm/`:

- [docs/crm/README.md](docs/crm/README.md): Master documentation index and module roadmap.
- [docs/crm/FULL_MODULE_COMPREHENSIVE_GUIDE.md](docs/crm/FULL_MODULE_COMPREHENSIVE_GUIDE.md): Complete technical and functional specification.
- [docs/crm/BACKEND_ARCHITECTURE_DOCUMENTATION.md](docs/crm/BACKEND_ARCHITECTURE_DOCUMENTATION.md): Backend schemas, REST endpoints, compound indexes, and database integrity.
- [docs/crm/CRM_MODULE_FLOW_AND_ARCHITECTURE.md](docs/crm/CRM_MODULE_FLOW_AND_ARCHITECTURE.md): System architecture, Mermaid ERD, state transitions, and data flow diagrams.
- [docs/crm/UI_FLOW_DOCUMENTATION.md](docs/crm/UI_FLOW_DOCUMENTATION.md): Frontend design tokens, screen walkthroughs, Kanban physics, and drawer components.
- [docs/crm/USE_CASE_DIAGRAMS_AND_TEACHER_EXPLANATION.md](docs/crm/USE_CASE_DIAGRAMS_AND_TEACHER_EXPLANATION.md): Charusat CSPIT CSE Sem 7 Minor Project academic presentation guide, UML use case diagrams, and viva defense Q&A.
