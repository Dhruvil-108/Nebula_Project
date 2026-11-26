# Module 4: CRM & Sales Pipeline Management

**System:** Nebula HUB Multi-Tenant Business ERP  
**Category:** Module Technical Specification & AI Feature Guide  
**Language/Tone:** Simple Technical Terms (Evaluation & Report Ready)

---

## 1. Module Overview

The **CRM & Sales Pipeline Management** module is the revenue engine of Nebula HUB. It organizes customer interactions, from initial inquiries (leads) through sales stages, quote generation, order confirmation, and payment collection. It gives sales reps an interactive Kanban board to move deals forward while providing sales leadership with visibility into pipeline forecasts and rep performance.

### Who Uses It?
- **Sales Representatives & Account Executives:** Log calls, qualify leads, track active opportunities, generate quotes, and close deals.
- **Sales Managers & Directors:** Monitor deal velocity, assign territories, track rep quotas, and forecast quarterly revenue.
- **Finance & Fulfillment Teams:** Convert won deals into sales orders, issue invoices, and collect customer payments.
- **Marketing Teams:** Capture inbound leads from marketing campaigns and nurture prospects through email workflows.

---

## 2. Core Functional Features (In Simple Technical Terms)

### 2.1 Lead Capture & Management (`Lead`)
- **What it does:** Collects and stores potential customer inquiries from web forms, CSV imports, or manual entry.
- **How it works technically:** Records the lead's name, company, email, phone, budget, source (e.g., Google Ads, Referral, Trade Show), and status (`new`, `contacted`, `qualified`, `unqualified`). Automatically assigns leads to sales reps based on customizable assignment rules.
- **Key Models:** `Lead`, `User`.

### 2.2 Atomic Lead Conversion Engine
- **What it does:** Converts a qualified lead into three connected business records with one click without creating duplicate data.
- **How it works technically:** In a single database transaction, the lead is converted into:
  1. A **Company** (Account record for the customer's organization).
  2. A **Contact** (Individual person's profile with phone and email).
  3. A **Deal** (Revenue opportunity with an estimated dollar value and close date).
  The original lead is marked `converted` to preserve historical attribution.
- **Key Models:** `Lead`, `Company`, `Contact`, `Deal`.

### 2.3 Interactive Sales Pipeline Kanban Board (`Pipeline`, `PipelineStage`, `Deal`)
- **What it does:** Visualizes deals across their sales cycle on a drag-and-drop board.
- **How it works technically:**
  - Standard stages: `Lead / Qualification` $\rightarrow$ `Discovery` $\rightarrow$ `Proposal / Quote` $\rightarrow$ `Negotiation` $\rightarrow$ `Closed Won` (or `Closed Lost`).
  - **14-Day Stalled SLA Alerts:** If a deal sits in a stage for more than 14 days without activity, a prominent warning chip highlights it so reps prioritize follow-up.
  - **Mandatory Lost-Reason Modal:** If a rep drags a deal to `Closed Lost`, the system opens a dialog requiring them to record the reason (e.g., *Competitor Selected*, *Budget Cut*, *Feature Missing*) for win/loss analysis.
- **Key Models:** `Deal`, `Pipeline`, `PipelineStage`, `RejectionReason`.

### 2.4 CPQ Quotes Engine (Configure, Price, Quote) (`Quote`)
- **What it does:** Generates formal, itemized price quotes for customers, including taxes, discounts, and terms.
- **How it works technically:** Reps select products from the active `PriceBook`. The system calculates line-item sub-totals, applies volume discounts, adds statutory tax codes (`TaxCode`), and compiles a branded PDF quote with company terms and conditions.
- **Key Models:** `Quote`, `Product`, `PriceBook`, `TaxCode`.

### 2.5 Sales Order Fulfillment & Invoicing Bridge (`SalesOrder`, `Invoice`)
- **What it does:** Bridges sales with warehouse inventory and accounting when a deal is won.
- **How it works technically:**
  1. Once a quote is accepted, the system creates a `SalesOrder`.
  2. It immediately reserves the required inventory stock in the warehouse (`StockReservation`).
  3. Finance generates an `Invoice`, tracks customer payment milestones (down payment, net 30), and updates invoice status to `paid`.
- **Key Models:** `SalesOrder`, `Invoice`, `StockReservation`.

### 2.6 Account 360-Degree Customer Dossier (`Company`)
- **What it does:** Gives anyone talking to a customer a single screen showing everything about that account.
- **How it works technically:** Consolidates all related contacts, active deals, quotes, past invoices, customer support tickets, and call logs into an interactive single-pane view.
- **Key Models:** `Company`, `Contact`, `Deal`, `Invoice`, `Activity`.

---

## 3. AI-Powered Features (In Simple Technical Terms)

The CRM module includes 5 AI tools on the Python microservice that act as a virtual sales assistant for every rep:

```
[Customer Interaction Data] ──> [Python AI Engine] ──> [Sales Recommendations]
                                      │
               ┌──────────────────────┼──────────────────────┐
               ▼                      ▼                      ▼
          Lead Scoring         Next Best Action       Email Generator
```

### 3.1 AI Predictive Lead Scoring
- **What it does:** Scores new leads from 0 to 100 and labels them as **Hot**, **Warm**, or **Cold**, telling reps who to call first.
- **Simple Technical Flow:**
  1. Takes lead attributes: company size, industry, job title, budget, and website engagement signals.
  2. The AI model evaluates past win/loss patterns for similar leads.
  3. Outputs:
     - `score`: Numeric score (e.g., `85/100`).
     - `tier`: Classification (`Hot`, `Warm`, `Cold`).
     - `conversionProbability`: Percentage probability of closing.
     - `topFactors`: Primary reasons (e.g., *"C-level decision maker with pre-allocated budget in target tech industry"*).

### 3.2 AI Next Best Action Recommender
- **What it does:** Tells the sales rep the exact next step they should take to move a stalled deal forward.
- **Simple Technical Flow:**
  1. Checks how many days have passed since the last interaction, the current sales stage, and past emails.
  2. The AI recommends a concrete, contextual action:
     - *"Deal has been in Proposal stage for 6 days: Schedule a 15-minute executive alignment call with the CTO."*
     - *"Customer requested security clearance: Send SOC 2 compliance summary package."*
  3. Gives the rep a one-click button to execute the task.

### 3.3 Deal Win Probability & Health Score
- **What it does:** Warns managers about deals in the pipeline that look like they might slip or be lost.
- **Simple Technical Flow:**
  1. Evaluates deal velocity (time spent in each stage), frequency of customer responses, and size of the deal relative to normal company purchases.
  2. Flags at-risk deals with health grades (`Green`, `Yellow`, `Red`) and specific risk factors (e.g., *"Customer champion changed jobs; deal engagement dropped 70% in last 14 days"*).

### 3.4 AI Smart Sales Outreach & Follow-Up Email Generator
- **What it does:** Writes personalized sales emails to prospects that sound human and reference the customer's specific needs.
- **Simple Technical Flow:**
  1. The rep clicks "Generate Email" and picks a purpose: *Initial Intro*, *Post-Demo Follow-Up*, *Contract Re-engagement*, or *Renewal Check-in*.
  2. The AI pulls context from past meeting notes, customer industry, and products quoted.
  3. Drafts a complete email subject line and body ready to review and send.

### 3.5 AI Lead & Account Deduplication Matcher
- **What it does:** Detects when two leads or accounts represent the same customer to prevent territory conflicts.
- **Simple Technical Flow:**
  1. Uses fuzzy semantic matching across company names, web domains, and phone numbers (e.g., understands that *"Alphabet Inc."* and *"Alphabet Inc - Google Cloud"* are related entities).
  2. Prompts the rep with a suggested merge before records get fragmented across multiple accounts.

---

## 4. End-to-End Sales Pipeline Workflow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Prospect
    actor SalesRep
    actor Manager
    participant Frontend as Web App
    participant Backend as Node.js API
    participant AI as Python AI Service
    participant DB as MongoDB

    Prospect->>Frontend: Submit Web Contact Form
    Frontend->>Backend: POST /api/v1/crm/leads
    Backend->>AI: Calculate Predictive Lead Score
    AI-->>Backend: Score: 92 (Hot Lead), High Win Probability
    Backend->>DB: Save Lead & Assign to SalesRep

    SalesRep->>Frontend: Click "Convert Lead"
    Frontend->>Backend: POST /api/v1/crm/leads/:id/convert
    Backend->>DB: Atomic Transaction: Create Company, Contact & Deal

    SalesRep->>Frontend: Drag Deal to 'Proposal / Quote'
    Frontend->>AI: Ask for Next Best Action & Email Draft
    AI-->>Frontend: "Send CPQ Quote with 5% volume incentive"
    SalesRep->>Frontend: Generate CPQ Quote & Email PDF to Customer

    Prospect->>SalesRep: Sign Quote
    SalesRep->>Frontend: Move Deal to 'Closed Won'
    Frontend->>Backend: Auto-generate SalesOrder & Reserve Inventory
    Backend->>DB: Lock Inventory Quantities in StockReservation
    Backend-->>Manager: Update Pipeline Forecast Dashboard (+Revenue)
```

---

## 5. Summary of Benefits & Real-World Impact

1. **Rep Focus on High-Yield Leads:** AI predictive scoring stops reps from wasting time on dead leads and focuses attention on hot prospects.
2. **No Deals Slipping Through the Cracks:** 14-day Stalled SLA alerts and Next Best Action recommendations keep deals actively moving forward.
3. **Flawless Sales-to-Delivery Handshake:** Converting a won deal instantly reserves warehouse stock and prepares billing invoices without manual data entry.
4. **Actionable Win/Loss Insights:** Mandatory lost-reason tracking tells management why deals are lost so product and pricing strategies can be adjusted.
