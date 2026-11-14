# Nebula HUB — CRM Module: Use-Case Diagrams & Actor Specifications
## Formal UML Use-Case Modeling across Five System Actors

---

## 1. System Boundary & Actor Taxonomy Overview

The **Nebula Customer Relationship Management (CRM) Module** serves five distinct operational actors. Each actor interacts with specific sub-systems governed by fine-grained Role-Based Access Control (RBAC):

1. **Sales Representative (SDR / AE)**: High-velocity prospecting, lead qualification, pipeline deal progression, meeting logging, quote generation, and task execution.
2. **Sales Manager / VP of Sales**: Quota allocation, team territory governance, discount approval sign-offs, sales forecast inspection, and rep performance tracking.
3. **Finance Officer / Billing Manager**: Commercial validation, sales order conversion, invoice generation, payment reconciliation, and contract governance.
4. **CRM / System Administrator**: Multi-tenant pipeline configuration, custom field definitions, round-robin assignment rules, and workflow engine automation.
5. **AI Engine / Nebula Copilot**: Automated lead scoring, stalled-deal detection, next-best-action computation, natural-language query compilation, and daily briefing synthesis.

---

## 2. Master System Use-Case Diagram

```mermaid
flowchart LR
    %% Actors
    subgraph Actors["System Actors"]
        direction TB
        SalesRep["👤 Sales Representative"]
        SalesMgr["👤 Sales Manager"]
        Finance["👤 Finance Officer"]
        Admin["👤 System Administrator"]
        AI["🤖 Nebula AI Engine"]
    end

    %% CRM Boundary
    subgraph CRM["Nebula HUB — CRM Sub-System Boundary"]
        direction TB
        UC1["Capture & Qualify Inbound Leads"]
        UC2["Convert Lead to Customer Account"]
        UC3["Manage Deals on Visual Kanban"]
        UC4["Log Polymorphic Activities & Tasks"]
        UC5["Build Commercial Proposal / Quote"]
        UC6["Review & Approve Quote Deviations"]
        UC7["Track Quotas & Team Attainment"]
        UC8["Inspect Forecast & Funnel Velocity"]
        UC9["Convert Quote to Sales Order"]
        UC10["Generate & Reconcile Invoices"]
        UC11["Execute Digital E-Sign on Contracts"]
        UC12["Configure Custom Fields & Pipelines"]
        UC13["Define Round-Robin Assignment Rules"]
        UC14["Build Automated Event Workflows"]
        UC15["Generate AI Insights & Briefing"]
        UC16["Compile Natural-Language Queries"]
    end

    %% Representative Connections
    SalesRep --> UC1
    SalesRep --> UC2
    SalesRep --> UC3
    SalesRep --> UC4
    SalesRep --> UC5
    SalesRep --> UC11

    %% Manager Connections
    SalesMgr --> UC3
    SalesMgr --> UC6
    SalesMgr --> UC7
    SalesMgr --> UC8

    %% Finance Connections
    Finance --> UC9
    Finance --> UC10
    Finance --> UC11

    %% Admin Connections
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14

    %% AI Connections
    AI -.-> UC1
    AI -.-> UC3
    AI -.-> UC5
    AI -.-> UC15
    AI -.-> UC16
```

---

## 3. Actor-Specific Use-Case Diagrams

### 3.1 Actor 1: Sales Representative (SDR / AE)

The Sales Representative is responsible for prospecting, qualification, stakeholder engagement, and closing deals.

```mermaid
flowchart LR
    %% Actor
    SR["👤 Sales Representative"]

    subgraph RepUseCases["Sales Representative Use Cases"]
        direction TB
        UC_L1["Capture Inbound Prospect"]
        UC_L2["Filter & Search Leads Directory"]
        UC_L3["Request AI Lead Qualification Score"]
        UC_L4["Execute 1-Click Atomic Lead Conversion"]
        UC_D1["Drag Deals across Pipeline Stages"]
        UC_D2["Record Closed-Lost Reason & Competitor"]
        UC_A1["Log Activity Note, Call, or Meeting"]
        UC_A2["Complete Actionable Task Checkbox"]
        UC_Q1["Generate Quote via AI NL Builder"]
        UC_Q2["Send Proposal Email with PDF Link"]
        UC_E1["Trigger Digital E-Sign Capture"]
    end

    SR --> UC_L1
    SR --> UC_L2
    SR --> UC_L3
    SR --> UC_L4
    SR --> UC_D1
    SR --> UC_D2
    SR --> UC_A1
    SR --> UC_A2
    SR --> UC_Q1
    SR --> UC_Q2
    SR --> UC_E1

    %% Includes & Extends
    UC_L4 -.->|"«include»"| UC_D1
    UC_Q1 -.->|"«extend»"| UC_Q2
```

#### Detailed Specification:
- **Primary Goal**: Accelerate lead-to-opportunity velocity and eliminate repetitive administrative data entry.
- **Key Interactions**:
  - Moves deals across the physics-based Kanban board with optimistic visual feedback.
  - Submits commercial proposals with customer-specific pricing and discounts.
  - Reviews AI Next-Best-Action recommendations directly in the deal drawer.

---

### 3.2 Actor 2: Sales Manager / VP of Sales

The Sales Manager oversees team performance, pipeline health, quota attainment, and pricing compliance.

```mermaid
flowchart LR
    %% Actor
    SM["👤 Sales Manager / VP"]

    subgraph ManagerUseCases["Sales Manager Use Cases"]
        direction TB
        UC_M1["Review Discount Approval Inbox"]
        UC_M2["Approve or Reject Commercial Quote"]
        UC_M3["Inspect Weighted Revenue Forecast"]
        UC_M4["Monitor Quota vs Attainment per Rep"]
        UC_M5["Analyze Funnel Conversion Velocity"]
        UC_M6["Examine Win / Loss Objection Diagnostics"]
        UC_M7["Inspect Sales Rep Leaderboard Podium"]
        UC_M8["Preview & Dispatch Weekly Executive Digest"]
        UC_M9["Save Custom Filter Analytical Report"]
    end

    SM --> UC_M1
    SM --> UC_M2
    SM --> UC_M3
    SM --> UC_M4
    SM --> UC_M5
    SM --> UC_M6
    SM --> UC_M7
    SM --> UC_M8
    SM --> UC_M9

    %% Dependencies
    UC_M1 -.->|"«include»"| UC_M2
    UC_M3 -.->|"«extend»"| UC_M8
```

#### Detailed Specification:
- **Primary Goal**: Maintain revenue forecast accuracy, prevent margin erosion from unapproved discounts, and coach sales representatives.
- **Key Interactions**:
  - Reviews pending discount deviations flagged by the CPQ policy engine.
  - Inspects monthly commit vs. best-case revenue projections with live Recharts timelines.
  - Dispatches weekly digest HTML emails to executive leadership.

---

### 3.3 Actor 3: Finance Officer / Billing Manager

The Finance Officer bridges closed sales opportunities with downstream invoicing, revenue realization, and contracts.

```mermaid
flowchart LR
    %% Actor
    FO["👤 Finance Officer"]

    subgraph FinanceUseCases["Finance & Commercial Use Cases"]
        direction TB
        UC_F1["Verify Accepted Commercial Quote"]
        UC_F2["Convert Quote to Formal Sales Order"]
        UC_F3["Generate Billing Invoice"]
        UC_F4["Record Full or Partial Invoice Payment"]
        UC_F5["Track Overdue Accounts Receivable (A/R)"]
        UC_F6["Manage Client Contracts & Renewals"]
        UC_F7["Audit Digital E-Signature Metadata"]
        UC_F8["Review Billable Client Expenses"]
    end

    FO --> UC_F1
    FO --> UC_F2
    FO --> UC_F3
    FO --> UC_F4
    FO --> UC_F5
    FO --> UC_F6
    FO --> UC_F7
    FO --> UC_F8

    %% Sequence dependencies
    UC_F1 -.->|"«include»"| UC_F2
    UC_F2 -.->|"«include»"| UC_F3
    UC_F3 -.->|"«extend»"| UC_F4
```

#### Detailed Specification:
- **Primary Goal**: Ensure commercial compliance, generate compliant tax invoices, and track cash collection.
- **Key Interactions**:
  - Validates that quotes are formally accepted before generating sales orders.
  - Issues invoices with configured payment terms (e.g. Net 30, Net 15).
  - Logs transaction reference numbers and payment methods for incoming wire transfers.

---

### 3.4 Actor 4: CRM / System Administrator

The System Administrator manages system customization, routing rules, data integrity, and automated workflows.

```mermaid
flowchart LR
    %% Actor
    SA["👤 System Administrator"]

    subgraph AdminUseCases["Administrator Use Cases"]
        direction TB
        UC_A1["Customize Pipelines & Stage Probabilities"]
        UC_A2["Define Dynamic Custom Fields"]
        UC_A3["Configure Sales Teams & Territories"]
        UC_A4["Set Up Round-Robin Lead Assignment Rules"]
        UC_A5["Build Event-Driven Workflow Automations"]
        UC_A6["Inspect Workflow Run Execution Logs"]
        UC_A7["Set Discount Governance Approval Threshold"]
        UC_A8["Manage Product Catalog & Price Books"]
        UC_A9["Execute Bulk CSV Data Import & Export"]
    end

    SA --> UC_A1
    SA --> UC_A2
    SA --> UC_A3
    SA --> UC_A4
    SA --> UC_A5
    SA --> UC_A6
    SA --> UC_A7
    SA --> UC_A8
    SA --> UC_A9

    %% Dependencies
    UC_A5 -.->|"«include»"| UC_A6
```

#### Detailed Specification:
- **Primary Goal**: Align CRM schema, workflows, and permissions with evolving enterprise business processes.
- **Key Interactions**:
  - Creates custom properties with type validation (`text`, `number`, `select`, `date`, `boolean`).
  - Implements multi-condition automation rules triggering automated emails and task creations.
  - Enforces tenant isolation and security boundaries.

---

### 3.5 Actor 5: AI Engine / Nebula Copilot

The AI Engine operates as an autonomous background intelligence agent assisting users across every phase of the sales cycle.

```mermaid
flowchart LR
    %% Actor
    AIE["🤖 Nebula AI Engine"]

    subgraph AIUseCases["Autonomous AI Use Cases"]
        direction TB
        UC_AI1["Compute Lead Qualification Score & Grade"]
        UC_AI2["Detect Deal Health & Stalled Dwell Risk"]
        UC_AI3["Synthesize Contextual Next-Best-Action"]
        UC_AI4["Extract Meeting Notes into Summary & Tasks"]
        UC_AI5["Draft Contextual Outreach & Reply Emails"]
        UC_AI6["Compile Natural Language into Safe JSON Filter"]
        UC_AI7["Scan Duplicates & Propose Merged Fields"]
        UC_AI8["Compile Natural Language into CPQ Quote"]
        UC_AI9["Synthesize Account 360 Health & Strategy"]
        UC_AI10["Formulate CRO Forecast Narrative"]
        UC_AI11["Assemble Personalized Daily Briefing Widget"]
        UC_AI12["Persist Insights & Track Accept Feedback"]
    end

    AIE --> UC_AI1
    AIE --> UC_AI2
    AIE --> UC_AI3
    AIE --> UC_AI4
    AIE --> UC_AI5
    AIE --> UC_AI6
    AIE --> UC_AI7
    AIE --> UC_AI8
    AIE --> UC_AI9
    AIE --> UC_AI10
    AIE --> UC_AI11
    AIE --> UC_AI12

    %% Cross dependencies
    UC_AI4 -.->|"«include»"| UC_AI12
    UC_AI8 -.->|"«include»"| UC_AI12
```

#### Detailed Specification:
- **Primary Goal**: Augment sales productivity, prevent deal stagnation, and provide predictive analytical guidance.
- **Key Characteristics**:
  - Implements SHA-256 prompt caching and per-tenant rate limits.
  - Validates all generated outputs against strict Zod schemas.
  - Fails over seamlessly to deterministic, rule-based heuristics if external APIs are unavailable.
  - Records user feedback (`accepted`, `dismissed`, `edited`) in `AIInsight` for telemetry and continuous learning.

