# Nebula HUB — CRM Module: UI Flow & Screen Documentation
## Comprehensive Visual Hierarchy, Screen Specifications, Navigation & Design Tokens

---

## 1. Design System & Frontend Architecture

The Nebula CRM frontend is engineered using **React 19**, **Vite**, **TypeScript**, and **Tailwind CSS**, strictly adhering to the **Nebula Light 2.0** enterprise design standard. It delivers an intuitive, desktop-class user experience featuring physics-based drag-and-drop interactions, glassmorphic drawers and modal dialogs, real-time optimistic state cache updates via **TanStack Query v5**, and inline artificial intelligence assistive widgets.

### 1.1 Core Design System Tokens

| Design Token | Value / Class | Visual Role & Usage |
|---|---|---|
| **Primary Brand Accent** | `#f97316` (`orange-500`) | Main call-to-actions, active navigation highlights, pipeline progress accents. |
| **Primary Brand Hover** | `#ea580c` (`orange-600`) | Interactive hover and active focus states on primary action buttons. |
| **Accent Pale Tint** | `#fff7ed` (`orange-50`) | Selected table rows, highlighted filter pills, soft card headers. |
| **Border Neutral** | `#ECE0D6` / `#E5E7EB` | Hairline border dividers on cards, inputs, tabs, and slide-over drawers. |
| **Background Sand** | `#FBF8F4` | Global app canvas background providing warm, low-contrast visual comfort. |
| **Card Surface** | `#FFFFFF` (Pure White) | Elevated container cards, table wrappers, dropdown menus, and popovers. |
| **Success Emerald** | `#059669` (`emerald-600`) | Closed-won badges, accepted AI insights, paid invoice indicators, e-signed contracts. |
| **Warning Amber** | `#d97706` (`amber-600`) | At-risk deals, pending approvals, deviation warnings, payment reminders. |
| **Critical Rose** | `#e11d48` (`rose-600`) | Closed-lost diagnostics, stalled pipeline alerts, SLA breaches, overdue balances. |
| **Indigo / Accent** | `#6366f1` (`indigo-500`) | Secondary analytical lines, sequence cadences, AI suggestion indicators. |
| **Typography (Sans)** | Inter / Plus Jakarta Sans | High legibility typography hierarchy with bold tabular figures for monetary values. |
| **Typography (Mono)** | JetBrains Mono / FONT_MONO | Currency valuations, transaction hashes, ID strings, and compiler filter syntax. |

### 1.2 Layout & Component Standards
- **Slide-Over Drawers (`Drawer.tsx`)**: Framer Motion spring-physics slide-overs animating from the right viewport boundary with backdrop blur and escape-key dismissal.
- **Glassmorphic Modals**: High z-index dialogs with frosted glass backdrops (`backdrop-blur-xs bg-slate-900/50`) focusing user attention during high-stakes actions like Lead Conversion and Quote Creation.
- **Status Pills (`StagePill.tsx`)**: Semantic color-coded badge capsules indicating progression states from `new` to `won`/`lost`.
- **Shared AI Controls (`AiSuggestionBadge.tsx`)**: Gradient card with Sparkles AI badge or Rules Engine badge, confidence metrics, and mandatory **Accept**, **Edit**, and **Dismiss** human-in-the-loop controls.

---

## 2. Global Navigation Architecture

The CRM Module is seamlessly integrated into the unified Nebula HUB shell:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ TOP BAR: [Nebula Logo]   [Global Search / Ask CRM...]   [🔔 SLA Bell]   [User Profile]  │
├──────────────┬─────────────────────────────────────────────────────────────────────────┤
│ SIDEBAR      │ MAIN CONTENT VIEWPORT                                                   │
│              │                                                                         │
│ CRM          │  Breadcrumb: Dashboard / CRM / [Active Sub-Module]                     │
│  ├ Pipeline  │ ─────────────────────────────────────────────────────────────────────── │
│  ├ Leads     │                                                                         │
│  ├ Deals     │  [Active Screen Content]                                                │
│  ├ Contacts  │  - Interactive tables / Drag-and-Drop Kanban                           │
│  ├ Companies │  - Filter and search action bars                                       │
│  ├ Quotes    │  - Slide-over detail drawers                                           │
│  ├ Sequences │                                                                         │
│  ├ Analytics │                                                                         │
│  ├ Tickets   │                                                                         │
│  └ Settings  │                                                                         │
└──────────────┴─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Screen-by-Screen Walkthrough

### 3.1 Visual Sales Pipeline Kanban (`/dashboard/crm/pipeline`)
The visual command center for sales representatives and revenue leaders.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Sales Pipeline                      [Default Pipeline ▾]  [Open: $840k | Wtd: $520k]   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [AI Daily Briefing Widget: "Good morning! 3 focus tasks today, 2 deals need attention"]│
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [Ask CRM: "Show me deals over $50k in negotiation closing this month..."] [Search 🔍]  │
├──────────────┬──────────────┬──────────────┬──────────────┬──────────────┬─────────────┤
│ NEW (3)      │ CONTACTED(2) │ QUALIFIED(4) │ PROPOSAL (3) │ NEGOTIATE(2) │ WON (5)     │
│ $45,000      │ $80,000      │ $240,000     │ $310,000     │ $165,000     │ $620,000    │
├──────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │ ┌─────────┐ │
│ │Acme Cloud│ │ │BioHealth │ │ │Apex Fin  │ │ │Cyberdyne │ │ │Omni Corp │ │ │MegaTech │ │
│ │$15,000   │ │ │$40,000   │ │ │$120,000  │ │ │$150,000  │ │ │$95,000   │ │ │$250,000 │ │
│ │Prob: 20% │ │ │Prob: 30% │ │ │Prob: 50% │ │ │Prob: 65% │ │ │Prob: 80% │ │ │Won 100% │ │
│ └──────────┘ │ └──────────┘ │ └──────────┘ │ └──────────┘ │ └──────────┘ │ └─────────┘ │
└──────────────┴──────────────┴──────────────┴──────────────┴──────────────┴─────────────┘
```

#### Key Functional Elements:
1. **Pipeline Switcher**: Dropdown allowing users to toggle between different multi-department sales pipelines (e.g., Enterprise Sales, SMB Inbound, Partner Channel).
2. **Real-time Pipeline Telemetry**: Header displays dynamic aggregations of total open pipeline volume ($) vs. probability-weighted projected revenue ($).
3. **Daily Briefing Widget**: Displays morning momentum, focus tasks due today with click-to-complete, deals requiring urgent intervention, and uncontacted inbound prospects.
4. **'Ask CRM' Search Bar**: Converts natural language questions into validated filter JSON applied securely via `scopedFilter`.
5. **Physics Drag-and-Drop Columns**: 7 stages (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`) with stage deal counts, aggregate value sums, drag overlays, and optimistic cache reconciliation.
6. **Deal Detail Slide-Over Drawer**:
   - AI Deal Risk & Stalled Detection badge (win probability, health score, stalled alert, risk factors, strengths).
   - Next-Best-Action recommendation badge with priority and due date.
   - Action buttons: "Extract Meeting Notes" and "Draft Outreach Email".
   - Stage history dwell-time progression and polymorphic activity timeline.

---

### 3.2 Inbound Leads Directory (`/dashboard/crm/leads`)
High-velocity prospect intake and qualification cockpit for Sales Development Representatives (SDRs).

#### Visual Components & Actions:
- **Search & Multi-Vector Filters**: Search by lead name, company, or email; filter by stage, owner, source, or campaign.
- **AI Action Bar**: "Ask CRM" natural language search integration.
- **Add Inbound Lead Modal**: Captures lead identity, company, contact details, acquisition channel, and initial notes.
- **CSV Import Modal**: Uploads CSV lead lists with automated field mapping, header validation, and dry-run preview.
- **Slide-Over Lead Drawer**:
   - **AI Lead Scoring with Reasons**: Grade capsule (`A`, `B`, `C`, `D`), qualification score (`0-100`), urgency badge, positive drivers, and risk factors.
   - **AI Next Best Action (NBA)**: Prescribed action with rationale and timeline.
   - **AI Lead Enrichment**: Estimated company headcount, probable tech stack, and discovery talking points.
   - **Scan Duplicates Button**: Opens entity resolution modal showing duplicate match candidates.
   - **Extract Notes Button**: Opens meeting notes summarizer and task extractor modal.
   - **Atomic 1-Click Convert**: Converts qualified lead into Customer Contact + Corporate Account + Active Deal in a single ACID transaction.

---

### 3.3 Deals Table View (`/dashboard/crm/deals`)
Tabular sales management interface with sorting, pagination, and lost-deal intelligence.

#### Key Functional Elements:
- **Data Columns**: Deal Name, Company Account, Primary Contact, Amount ($), Probability (%), Stage Pill, Expected Close Date, and Sales Representative.
- **Closed Lost Reason Modal**: When moving a deal to `Lost`, prompts representative for mandatory lost reason category (e.g., *Pricing too high*, *Competitor selected*, *Feature gap*) and winning competitor name.
- **CSV Data Export**: Streams active deals into formatted CSV spreadsheets.

---

### 3.4 Customer Contacts Hub (`/dashboard/crm/contacts`)
Individual customer stakeholder and decision-maker directory.

#### Key Functional Elements:
- **Contact Cards & Table**: Displays full name, email, phone, corporate account affiliation, and job title.
- **Reverse Relationship Rollups**: Viewing a contact displays all active and historical deals associated with their organization.
- **Polymorphic Activity Stream**: Logs direct calls, emails, meeting transcripts, and follow-up tasks attached to the contact.

---

### 3.5 Corporate Accounts Directory (`/dashboard/crm/companies`)
Master corporate customer directory with live aggregated rollups.

#### Key Functional Elements:
- **Single-Roundtrip Aggregated Metrics**: Displays real-time `contactCount` and `dealCount` aggregated across collections.
- **Unlink Referential Integrity**: Deleting a corporate account safely nullifies foreign keys on dependent contacts and deals without data loss.
- **360 Deep Link**: Direct navigation button to the comprehensive Account 360 profile.

---

### 3.6 Account 360 Deep Profile (`/dashboard/crm/companies/:id/360`)
Executive cockpit synthesizing corporate relationship data into a single screen.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [← Return] Acme International Corp          Tier: STRATEGIC  │  Health Score: 88/100   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [AI Account 360 Intelligence: "Accelerating revenue trend, $280k won, 1 open ticket"]   │
│ • Expansion: Cross-sell Cloud ERP module  • Risk: 1 open high-priority billing ticket  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [ Overview & Contacts ] [ Deals ] [ Quotes ] [ Invoices ] [ Contracts ] [ Tickets ]    │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Key Stakeholders (4):                                                                  │
│  ┌─────────────────────────┐  ┌─────────────────────────┐  ┌─────────────────────────┐ │
│  │ Sarah Jenkins (VP IT)   │  │ Marcus Vance (CFO)      │  │ Elena Rostova (Dir Eng) │ │
│  │ sarah@acme.com          │  │ marcus@acme.com         │  │ elena@acme.com          │ │
│  └─────────────────────────┘  └─────────────────────────┘  └─────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Multi-Tab Navigation Structure:
1. **Overview & Contacts Tab**: Displays AI Account 360 Intelligence Summary, account health breakdown, key executive stakeholders, and addresses.
2. **Deals Tab**: Full history of open and won pipeline opportunities with monetary sums.
3. **Quotes Tab**: Configured proposals, approval states, and version numbers.
4. **Invoices Tab**: Billing invoices, payment status capsules (`paid`, `overdue`, `pending`), and balance tracking.
5. **Contracts Tab**: Active MSAs, NDAs, SLA service contracts, expiration indicators, and signed files.
6. **Support Tickets Tab**: Real-time customer support tickets, SLA urgency countdowns, and resolution histories.
7. **Billable Expenses Tab**: Pass-through travel and service expenses linked to client account.
8. **Activity Stream Tab**: Polymorphic chronological engagement audit trail across all modalities.

---

### 3.7 Quotes & CPQ Revenue Hub (`/dashboard/crm/quotes`)
Enterprise Configure, Price, Quote (CPQ) hub uniting pricing governance, versioning, e-signatures, and order conversion.

#### Key Navigation Tabs:
- **Proposals & Quotes Tab**: Interactive directory with search, discount deviation banners, and PDF download triggers.
- **Approval Inbox Tab**: Managerial approval queue showing discount deviations with 1-click **Approve** and **Reject with Reason** controls.
- **Sales Orders Tab**: Converted commercial orders ready for fulfillment.
- **Invoices Tab**: Formal billing invoices with partial payment recording.
- **Contracts Tab**: Commercial contracts with e-sign audit verification.
- **Sales Targets Tab**: HRMS sales quota definitions and progress monitoring.

#### Interactive Modals:
- **AI Quote Builder Modal (`AiQuoteBuilderModal.tsx`)**: Accepts natural language input (e.g., *"100 enterprise licenses at $120/seat, 15% discount, Net 30 terms"*), computes pricing matrices, and provides 1-click creation.
- **Digital E-Sign Modal (`ESignModal.tsx`)**: Legal digital signature pad capturing signer name, title, signature data URL, timestamp, and IP address.
- **Email Proposal Modal (`SendEmailModal.tsx`)**: Dispatches formatted HTML proposal emails with direct acceptance links.

---

### 3.8 Revenue Analytics & Forecasting Suite (`/dashboard/crm/analytics`)
Executive intelligence suite providing real-time forecasting, quota attainment, and funnel metrics.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ Revenue Analytics & Forecasting            [Period: Q4 2026 ▾]  [Team: Enterprise ▾]   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [AI Executive Forecast: "Pipeline Tracking at 92% of Quota ($840k Projected Close)"]    │
│ • Commit Pacing: $480k in late-stage deals  • Action: Executive sponsor calls on top 3  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [ Weighted Forecast ] [ Quota Attainment ] [ Funnel Velocity ] [ Win/Loss ] [ Podium ] │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ COMMIT: $480,000      │ BEST CASE: $720,000     │ PIPELINE: $1,150,000 │ CLOSED: $320k │
│ Weighted: $408,000    │ Weighted: $504,000      │ Weighted: $612,000   │ Target: $900k │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [ Recharts Monthly Forecast Line Chart — Commit vs Best-Case vs Weighted Target ]      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

#### Analytical Views:
1. **Weighted Forecast Tab**: Commit, Best-Case, and Open Pipeline category telemetry with monthly progression line charts.
2. **Quota vs. Attainment Tab**: Rep and team quota achievement percentages with tiered commission calculation tables.
3. **Funnel Stage Velocity Tab**: Multi-stage conversion percentages and dwell-time duration calculated from `stageHistory`.
4. **Win / Loss Analytics Tab**: Pie and bar charts dissecting lost reasons, competitor battlecards, and deal size tiers.
5. **Sales Rep Leaderboard Tab**: Podium rankings with Gold, Silver, and Bronze badges sorted by won revenue and win rate.
6. **Executive Digest Modal**: Preview and 1-click email dispatch of weekly sales executive summaries.

---

### 3.9 Follow-Up Sequences (`/dashboard/crm/sequences`)
Automated multi-step outreach cadence builder.

#### Key Functional Elements:
- **Sequence Cadence Builder**: Defines chronological steps (Step 1: Welcome Email $\to$ Delay 2 Days $\to$ Step 2: Follow-up Call task $\to$ Delay 3 Days $\to$ Step 3: Product Deck).
- **Merge Field Support**: Dynamic placeholders (`{{leadName}}`, `{{companyName}}`, `{{senderName}}`).
- **Enrollment Drawer**: Enrolls target leads or contacts with automated pause on prospect response.

---

### 3.10 Support Tickets & Customer Service (`/dashboard/crm/tickets`)
Post-sales service desk featuring SLA countdown timers and omnichannel communication.

#### Key Functional Elements:
- **SLA Countdown Badges**: Color-coded badges indicating hours remaining until First Response SLA and Resolution SLA breach.
- **Message Stream Drawer**: Dual-channel messaging distinguishing public customer replies from internal staff notes.
- **1-Click Priority Escalation**: Elevates tickets to `urgent` and assigns manager escalation tasks.

---

### 3.11 Workflow Automation Engine (`/dashboard/crm/workflows`)
No-code business process automation builder.

#### Key Functional Elements:
- **Event Triggers**: `deal_stage_changed`, `lead_created`, `quote_approved`, `ticket_escalated`.
- **Condition Builders**: Field comparisons (e.g., `deal.amount > 50000`, `lead.source === 'referral'`).
- **Automated Actions**: Send Templated Email, Create Task Activity, Update Field Value, Dispatch In-App Notification.
- **Run Log Audit**: Execution history displaying status (`success`, `failed`, `skipped`), trigger payloads, and error traces.

---

### 3.12 CRM Administration & Governance Settings (`/dashboard/crm/settings`)
Configuration and governance center for system administrators.

#### Settings Sections:
1. **General & Currency**: Default tenant currency (`USD`, `EUR`, `GBP`, `INR`), deal loss reasons list, and AI toggle.
2. **Discount Approval Governance**: Configures maximum representative discount threshold (e.g. 15%) triggering mandatory managerial approval.
3. **Pipelines & Stage Customizer**: Drag-and-drop pipeline stage ordering, stage probability weights, and custom pipeline creation.
4. **Custom Field Definitions**: Custom attribute builder for Leads, Contacts, Companies, and Deals (`text`, `number`, `date`, `select`, `boolean`).
5. **Sales Teams & Territories**: Geographic and industry territory assignment with rep hierarchies.
6. **Round-Robin Assignment Rules**: Automated inbound lead routing rules based on territory, source, and team capacity.
