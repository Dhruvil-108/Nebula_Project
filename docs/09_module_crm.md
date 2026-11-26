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
