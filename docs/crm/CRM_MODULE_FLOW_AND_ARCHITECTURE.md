# Nebula HUB — CRM Module Flow & System Architecture

**Document Version:** 2.0  
**Status:** Production Ready (Phases 0–7 Integrated)  
**Target Systems:** Nebula Web Client (React 19 / TypeScript) & Nebula Core REST API (Node.js / Express / MongoDB)

---

## 1. High-Level Architectural Diagram

The diagram below illustrates the end-to-end multi-tenant system topology of the Nebula CRM module. It details the client state management layer, security gateway, specialized service micro-layers, business controllers, transaction coordinators, and the isolated database tier.

```mermaid
flowchart TD
    subgraph Client ["Frontend Tier (React 19 / TypeScript / Vite)"]
        UI_Leads["Leads Directory & Intake"]
        UI_Kanban["Pipeline Kanban (@dnd-kit)"]
        UI_Deals["Deals Management & Forecast"]
        UI_CPQ["CPQ & Quote Builder (AI Prompt)"]
        UI_Acc360["Account 360 & Health Scores"]
        UI_Analytics["Analytics & Quota Leaderboards"]
        UI_Workflows["Automated Workflow Builder"]
        UI_AI["AI Copilot (Briefing, Ask CRM, Email)"]
    end

    subgraph CacheLayer ["Client Cache & Real-Time Sync"]
        QueryCache["TanStack Query v5 Cache"]
        OptMutex["Optimistic Mutation Mutex"]
        ToastFeedback["React-Toastify Event Feedback"]
    end

    subgraph SecurityGateway ["Express API Gateway & Security"]
        AuthFilter["requireAuth (JWT Signature & Claims)"]
        ModuleRBAC["requireModuleAccess('crm', action)"]
        ScopeInjector["scopedFilter Injection (Tenant Isolation)"]
        RateLimiter["AI Rate Limiter & Tenant Quota Guard"]
    end

    subgraph BusinessControllers ["CRM Domain Controllers"]
        Ctrl_Lead["leadController"]
        Ctrl_Deal["dealController"]
        Ctrl_CPQ["crmQuoteController"]
        Ctrl_Acc["account360Controller"]
        Ctrl_Analytics["crmAnalyticsController"]
        Ctrl_Workflow["crmWorkflowController"]
        Ctrl_AI["crmAiController"]
    end

    subgraph SpecializedServices ["Specialized Business Engines"]
        Svc_Assign["leadAssignmentService (Round-Robin & Rules)"]
        Svc_Engine["crmWorkflowEngine (Event Triggers & Actions)"]
        Svc_Forecast["crmAnalyticsService (Weighted Funnel & Quotas)"]
        Svc_AI["crmAiService (12 Capabilities + Rules Fallback)"]
        Svc_Bridges["Enterprise Bridges (HRMS, Finance, Inventory)"]
    end

    subgraph TxEngine ["Atomic Transaction Coordinator"]
        MongooseTx["MongoDB Multi-Document ACID Session"]
        CompensateRollback["Sequential Compensation Fallback Guard"]
    end

    subgraph DatabaseTier ["Tenant-Isolated Database Tier (MongoDB)"]
        DB_Leads[("Leads Collection")]
        DB_Companies[("Companies Collection")]
        DB_Contacts[("Contacts Collection")]
        DB_Deals[("Deals Collection")]
        DB_Quotes[("Quotes & Orders Collection")]
        DB_Activities[("Activities Ledger (Polymorphic)")]
        DB_Workflows[("Workflow Rules & Custom Fields")]
        DB_Insights[("AI Insights & Caching Ledger")]
    end

    Client --> CacheLayer
    CacheLayer --> SecurityGateway
    SecurityGateway --> AuthFilter
    AuthFilter --> ModuleRBAC
    ModuleRBAC --> ScopeInjector
    ScopeInjector --> RateLimiter
    RateLimiter --> BusinessControllers

    Ctrl_Lead --> Svc_Assign
    Ctrl_Lead --> TxEngine
    Ctrl_Deal --> Svc_Engine
    Ctrl_Deal --> Svc_Forecast
    Ctrl_CPQ --> Svc_Bridges
    Ctrl_Analytics --> Svc_Forecast
    Ctrl_Workflow --> Svc_Engine
    Ctrl_AI --> Svc_AI

    TxEngine --> DB_Leads
    TxEngine --> DB_Companies
    TxEngine --> DB_Contacts
    TxEngine --> DB_Deals
    TxEngine --> DB_Activities

    Svc_Engine --> DB_Workflows
    Svc_Forecast --> DB_Deals
    Svc_Bridges --> DB_Quotes
    Svc_AI --> DB_Insights
```

---

## 2. Comprehensive Entity-Relationship Diagram (ERD)

The relational schema enforces strict tenant partitioning with `organizationId` across all CRM collections, incorporating Account 360 attributes, CPQ line-item structures, workflow rules, target quotas, and AI feedback ledgers.

```mermaid
erDiagram
    ORGANIZATION ||--o{ LEAD : "partitions"
    ORGANIZATION ||--o{ COMPANY : "partitions"
    ORGANIZATION ||--o{ CONTACT : "partitions"
    ORGANIZATION ||--o{ DEAL : "partitions"
    ORGANIZATION ||--o{ CRM_QUOTE : "partitions"
    ORGANIZATION ||--o{ ACTIVITY : "partitions"
    ORGANIZATION ||--o{ CRM_WORKFLOW_RULE : "partitions"
    ORGANIZATION ||--o{ CRM_TARGET_QUOTA : "partitions"
    ORGANIZATION ||--o{ AI_INSIGHT : "partitions"

    COMPANY ||--o{ CONTACT : "employs"
    COMPANY ||--o{ DEAL : "contracts"
    COMPANY ||--o{ CRM_QUOTE : "billed to"
    COMPANY ||--o{ TICKET : "submits"

    CONTACT ||--o{ DEAL : "primary decision maker"
    CONTACT ||--o{ CRM_QUOTE : "recipient"

    DEAL ||--o{ CRM_QUOTE : "generates opportunities"
    
    LEAD {
        ObjectId _id PK
        ObjectId organizationId FK
        string leadName
        string company
        string email
        string phone
        string status
        string source
        number score
        json scoreReasons
        ObjectId owner FK
        date createdAt
    }

    COMPANY {
        ObjectId _id PK
        ObjectId organizationId FK
        string name
        string industry
        string domain
        string healthStatus
        number healthScore
        string tier
        number annualRevenue
    }

    CONTACT {
        ObjectId _id PK
        ObjectId organizationId FK
        ObjectId companyId FK
        string fullName
        string email
        string phone
        string title
        boolean isPrimary
    }

    DEAL {
        ObjectId _id PK
        ObjectId organizationId FK
        ObjectId companyId FK
        ObjectId contactId FK
        string dealName
        number amount
        number probability
        string stage
        date expectedCloseDate
        date wonAt
        ObjectId salesperson FK
        string riskLevel
    }

    CRM_QUOTE {
        ObjectId _id PK
        ObjectId organizationId FK
        string quoteNumber
        ObjectId dealId FK
        ObjectId companyId FK
        ObjectId contactId FK
        json lineItems
        number subtotal
        number discountAmount
        number taxAmount
        number grandTotal
        string status
        number version
    }

    ACTIVITY {
        ObjectId _id PK
        ObjectId organizationId FK
        string type
        string relatedToType
        ObjectId relatedToId
        string content
        date dueDate
        date completedAt
        ObjectId createdBy FK
    }

    CRM_WORKFLOW_RULE {
        ObjectId _id PK
        ObjectId organizationId FK
        string name
        string triggerEvent
        json conditions
        json actions
        boolean isActive
    }

    CRM_TARGET_QUOTA {
        ObjectId _id PK
        ObjectId organizationId FK
        ObjectId userId FK
        string period
        number targetAmount
        number achievedAmount
    }

    AI_INSIGHT {
        ObjectId _id PK
        ObjectId organizationId FK
        string targetType
        ObjectId targetId
        string insightType
        json payload
        string status
        date createdAt
    }

    TICKET {
        ObjectId _id PK
        ObjectId organizationId FK
        ObjectId companyId FK
        string title
        string priority
        string status
    }
```

---

## 3. State Transition Flows & Lifecycles

### 3.1 Lead Lifecycle & Qualification Flow
Incoming prospects navigate strict qualification gates before triggering the 1-click atomic conversion pipeline.

```mermaid
stateDiagram-v2
    [*] --> New : Inbound Capture / Cold Prospect
    New --> Contacted : Initial Outreach Initiated
    Contacted --> Qualified : BANT Qualification Passed
    Contacted --> Disqualified : No Budget / Unresponsive
    New --> Disqualified : Invalid Contact Data / Competitor

    state Qualified {
        [*] --> ReviewOpportunity
        ReviewOpportunity --> ReadyForConversion
    }

    Qualified --> Converted : 1-Click Atomic Conversion Pipeline
    state Converted {
        [*] --> ProvisionContact
        ProvisionContact --> MatchOrCreateCompany
        MatchOrCreateCompany --> SpawnDeal
        SpawnDeal --> BroadcastActivity
        BroadcastActivity --> [*]
    }

    Converted --> [*] : Lead Status Set to 'won'
    Disqualified --> [*] : Lead Status Set to 'lost'
```

### 3.2 Deal Pipeline & Stage Progression
Deals progress through value-weighted probability stages. Reaching the `won` stage automatically timestamps `wonAt`, updating sales velocity and quota metrics.

```mermaid
stateDiagram-v2
    direction LR

    NewStage : New (10% Prob)
    ContactedStage : Contacted (20% Prob)
    QualifiedStage : Qualified (40% Prob)
    ProposalStage : Proposal (60% Prob)
    NegotiationStage : Negotiation (80% Prob)
    WonStage : Won (100% Prob)
    LostStage : Lost (0% Prob)

    [*] --> NewStage : Created Directly
    [*] --> QualifiedStage : Spawned via Lead Conversion

    NewStage --> ContactedStage
    ContactedStage --> QualifiedStage
    QualifiedStage --> ProposalStage
    ProposalStage --> NegotiationStage
    NegotiationStage --> WonStage : Deal Won (wonAt Stamped)

    NewStage --> LostStage : Disqualified
    ContactedStage --> LostStage : Opt-out
    QualifiedStage --> LostStage : Lost to Competitor
    ProposalStage --> LostStage : Budget Canceled
    NegotiationStage --> LostStage : Contract Deadlock

    WonStage --> [*]
    LostStage --> [*]
```

### 3.3 Quote $\to$ Order $\to$ Invoice Conversion Lifecycle
The CPQ engine ensures financial governance through discount thresholds, formal approvals, inventory reservations, and billing handoffs.

```mermaid
sequenceDiagram
    autonumber
    actor Rep as Sales Representative
    actor Mgr as Sales Manager
    actor Cust as Customer / Client
    participant CPQ as CPQ Engine
    participant Inv as Inventory Bridge
    participant Fin as Accounting Bridge

    Rep->>CPQ: Create Quote Draft (Items, Multi-tier Discount)
    
    alt Discount > 15% (Threshold Exceeded)
        CPQ-->>Rep: Status: 'pending_approval' (Submission Locked)
        CPQ->>Mgr: Route Notification for Commercial Approval
        Mgr->>CPQ: Approve Discount Exception
        CPQ-->>Rep: Status: 'approved'
    else Standard Discount (<= 15%)
        CPQ-->>Rep: Status: 'draft' / 'approved' (Auto-approved)
    end

    Rep->>CPQ: Finalize & Send Quote
    CPQ-->>Cust: Dispatch Quote PDF & Acceptance Portal Link
    Cust->>CPQ: Digitally Accept / Sign Quote
    
    CPQ->>CPQ: Transition Status: 'accepted'
    CPQ->>Inv: Check & Reserve Stock Quantities
    Inv-->>CPQ: Reservation Confirmed (Hold ID generated)
    
    CPQ->>Fin: Generate Sales Order & Draft Invoice
    Fin-->>CPQ: Order #SO-9921 & Invoice #INV-4412 Created
    CPQ-->>Rep: Quote Lifecycle Completed ('converted')
```

---

## 4. Core Business Engines

### 4.1 Atomic Lead Conversion Engine
When executing `POST /api/v1/crm/leads/:id/convert`, the backend coordinates a dual-tier transaction:
1. **Tier 1 (MongoDB Replica Set)**: Executes within a single ACID transaction session with immediate abort on conflict.
2. **Tier 2 (Standalone Fallback)**: Executes a sequential compensating transaction pipeline that tracks newly spawned document IDs and triggers targeted rollbacks if any intermediate write fails.

```mermaid
flowchart TD
    Req([POST /api/v1/crm/leads/:id/convert]) --> CheckStatus{Status already won or lost?}
    CheckStatus -- Yes --> Err400[Return 400 Bad Request]
    CheckStatus -- No --> DetectReplica{MongoDB has active Replica Set?}

    %% ACID Path
    DetectReplica -- Yes --> StartSession[session.startTransaction]
    StartSession --> FindCo[Query Company by case-insensitive name]
    FindCo --> HasCo{Company Found?}
    HasCo -- No --> CreateCo[Company.create with session]
    HasCo -- Yes --> UseCo[Adopt Existing companyId]
    CreateCo --> CreateCt[Contact.create with session]
    UseCo --> CreateCt
    CreateCt --> CreateDl[Deal.create with stage='qualified']
    CreateDl --> UpdateLd[Lead.updateOne status='won']
    UpdateLd --> LogAct[Activity.insertMany across entities]
    LogAct --> Commit[session.commitTransaction]
    Commit --> Res200[Return 200 OK with Conversion Map]

    %% Sequential Compensating Path
    DetectReplica -- No --> InitStack[Initialize createdIds Rollback Stack]
    InitStack --> SeqCo[Execute Company Query / Create]
    SeqCo --> SeqCt[Execute Contact Create]
    SeqCt --> SeqDl[Execute Deal Create]
    SeqDl --> SeqLd[Update Lead Status]
    SeqLd --> SeqAct[Insert Polymorphic Activities]
    SeqAct --> CheckFail{Any operation rejected?}
    CheckFail -- Yes --> Rollback[Execute Compensatory Deletes on createdIds]
    Rollback --> Err500[Return 500 Server Error]
    CheckFail -- No --> Res200
```

### 4.2 Lead Routing & Round-Robin Assignment Engine
Automates prospect assignment across active sales agents based on geographic territories, industry specialization, or circular queue balancing.

```mermaid
flowchart TD
    Inbound([Inbound Lead Intake]) --> ParseRules[Fetch Active Assignment Rules for Tenant]
    ParseRules --> HasSpecificRule{Matches Industry or Country Rule?}

    HasSpecificRule -- Yes --> RuleRep[Identify Dedicated Specialist User]
    RuleRep --> AssignRep[Set Lead.owner = Specialist]

    HasSpecificRule -- No --> RoundRobin[Query Sales Rep Queue & Current Load]
    RoundRobin --> SelectNext[Pick Next Rep with Lowest Active Lead Count]
    SelectNext --> AssignRep

    AssignRep --> SaveLead[Persist Lead with Assigned Owner]
    SaveLead --> NotifyRep[Trigger In-App Bell & Email Notification]
```

### 4.3 Automated Workflow Trigger & Action Engine
A reactive rule processor that monitors CRM domain events and executes configured business side-effects without blocking synchronous user operations.

```mermaid
flowchart LR
    EventBus([Domain Event: lead_created / deal_stage_changed]) --> MatchRules[Filter CrmWorkflowRule by Trigger]
    MatchRules --> EvalConditions{Do Criteria Match? e.g. amount > 50000}
    
    EvalConditions -- Yes --> ExecActions[Dispatch Action Runner]
    EvalConditions -- No --> Ignore[No-op / Terminate]

    subgraph Actions ["Action Execution Suite"]
        A1["Task Creator: Activity.create"]
        A2["Email Dispatcher: emailService.send"]
        A3["Owner Reassignment: updateOne owner"]
        A4["Outbound Webhook: Axios POST"]
    end

    ExecActions --> A1
    ExecActions --> A2
    ExecActions --> A3
    ExecActions --> A4
```

### 4.4 Analytics & Forecasting Engine
Computes multi-dimensional pipeline health and executive revenue projections using native MongoDB aggregation pipelines:
* **Weighted Value Calculation**: $\sum (\text{deal amount} \times \text{stage probability})$.
* **Rep Quota Attainment**: Aggregates won deal revenue within the active financial period against `CrmTargetQuota.targetAmount`.
* **Funnel Stage Velocity**: Measures the average duration in days deals dwell within each pipeline stage before advancing or dropping.
* **Win/Loss Diagnostic**: Aggregates categorical loss reasons (`pricing`, `competitor`, `product_gap`) to guide sales leadership.

---

## 5. AI Copilot Orchestration Pipeline

The AI architecture provides natural-language assistance, predictive scoring, and automated document synthesis while guaranteeing multi-tenant safety and predictable rules-based fallbacks.

```mermaid
sequenceDiagram
    autonumber
    actor Rep as Sales Representative
    participant Client as Web Client (React)
    participant Ctrl as crmAiController
    participant Svc as crmAiService
    participant Cache as SHA-256 Memory / Cache Store
    participant Fallback as Deterministic Rules Engine
    participant Gemini as Google Gemini 2.5 Flash API
    participant DB as MongoDB (AIInsight)

    Rep->>Client: Request AI Analysis (e.g. Lead Score / Meeting Summary)
    Client->>Ctrl: POST /api/v1/crm/ai/:feature (Target ID / Prompt)
    
    Ctrl->>Svc: Execute Feature Request (Tenant Context Enforced)
    Svc->>Svc: Check Rate Limit (Tenant Limit: Max 100/day)

    alt Daily Limit Exceeded
        Svc->>Fallback: Trigger Pure Deterministic Rules Fallback
        Fallback-->>Ctrl: Rules-Derived Result (flagged as fallback)
    else Under Quota
        Svc->>Cache: Check Cached Result by SHA-256(orgId + feature + input)
        alt Cache Hit & Not Expired (< 24h)
            Cache-->>Svc: Return Cached Analysis
        else Cache Miss
            Svc->>Gemini: Send Structured Prompt with Strict JSON Schema
            alt Gemini API Success (200 OK)
                Gemini-->>Svc: Raw Response JSON
                Svc->>Svc: Validate via Zod Schema
            else Gemini Timeout or Failure
                Svc->>Fallback: Execute Deterministic Rules Engine
                Fallback-->>Svc: Deterministic Heuristic Scoring / Summary
            end
            Svc->>Cache: Store Result in Cache
        end
    end

    Svc->>DB: Persist in AIInsight Collection (Status: 'generated')
    Svc-->>Ctrl: Verified Response Payload + Insight ID
    Ctrl-->>Client: 200 OK (Data + Accept/Dismiss Controls)
    
    Rep->>Client: Click 'Accept Suggestion'
    Client->>Ctrl: PATCH /api/v1/crm/ai/insights/:id (status: 'accepted')
    Ctrl->>DB: Update AIInsight status = 'accepted'
    DB-->>Client: Feedback Logged
```

### Deterministic Fallback Matrix
When external AI APIs are unreachable or offline, the system seamlessly degrades to heuristic algorithms:

| Feature | External AI Execution | Deterministic Rules Fallback |
|---|---|---|
| **Lead Scoring** | LLM evaluates company fit, title seniority, and domain authority. | Heuristic point system: +20 corporate email, +25 phone provided, +15 executive title, +20 inbound source. |
| **Deal Risk** | LLM analyzes activity sentiment, close-date slippage, and deal size. | Risk flags triggered if: Deal age > 45 days, 0 activities in 14 days, expected close date already in past. |
| **Next-Best-Action** | LLM inspects past notes and suggests custom strategic next move. | Stage-based recommendation: e.g. If stage is `proposal`, suggest "Send follow-up email and schedule review call". |
| **Ask CRM** | LLM translates freeform natural language query into JSON filter. | Regex token scanner extracts stage, minimum amount, and date parameters into valid `scopedFilter` object. |
| **Quote Builder** | LLM parses unstructured order notes into itemized products with quantities. | Regex parses quantities and matches SKU keywords against tenant Product catalog. |

---

## 6. Cross-Module Enterprise Integrations

The CRM module serves as the primary revenue engine of Nebula HUB, cross-referencing HRMS, Finance, and Inventory systems.

```mermaid
flowchart LR
    subgraph CRM ["Nebula CRM Module"]
        WonDeal["Deal: Stage Won"]
        AcceptedQuote["Quote: Accepted"]
        AccountStatus["Company: Account 360"]
    end

    subgraph HRMS ["HRMS Module"]
        Commission["Sales Rep Commission & Incentive Calculation"]
        QuotaReview["Quarterly Performance Target Review"]
    end

    subgraph Finance ["Finance & Accounting"]
        InvoiceGen["Automated Sales Invoice (#INV) Generation"]
        GL_Post["General Ledger Revenue Recognition Entry"]
        CreditControl["Customer Credit Limit & Payment Terms Check"]
    end

    subgraph Inventory ["Inventory & Warehouse"]
        StockCheck["Real-Time SKU Availability Verification"]
        StockReserve["Stock Reservation & Allocation"]
    end

    WonDeal --> Commission
    WonDeal --> QuotaReview
    AcceptedQuote --> StockCheck
    StockCheck --> StockReserve
    AcceptedQuote --> InvoiceGen
    InvoiceGen --> GL_Post
    AccountStatus -.-> CreditControl
```

---

## 7. Multi-Tenant Security & Request Lifecycle

Every API transaction traverses a strict five-stage perimeter check ensuring complete enterprise data isolation.

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Application
    participant Auth as requireAuth
    participant RBAC as requireModuleAccess('crm', action)
    participant Scoper as scopedFilter
    participant Ctrl as CRM Controller
    participant DB as MongoDB Instance

    User->>Auth: HTTP Request (Headers: Authorization Bearer JWT)
    
    alt Invalid Signature or Expired Token
        Auth-->>User: 401 Unauthorized
    else Valid JWT
        Auth->>Auth: Decode userId, organizationId, roles
        Auth->>RBAC: Pass Context (req.user, req.organizationId)
        
        alt Module Disabled or Role Lacks Permission
            RBAC-->>User: 403 Forbidden (Insufficient permissions)
        else Access Authorized
            RBAC->>Ctrl: Invoke Route Handler
            Ctrl->>Scoper: Wrap Query Criteria (e.g. { stage: 'proposal' })
            Scoper-->>Ctrl: Injected Filter: { organizationId: 'tenant_abc', stage: 'proposal' }
            Ctrl->>DB: Model.find({ organizationId: 'tenant_abc', ... })
            DB-->>Ctrl: Isolated Multi-Tenant Documents
            Ctrl-->>User: 200 OK (Strictly Isolated Tenant Data)
        end
    end
```

---

## 8. Summary of Architectural Guarantees

1. **Zero Tenant Leaks**: Every database query is automatically injected with the caller's verified `organizationId`. Cross-tenant record modification is mathematically impossible at the database query level.
2. **ACID Transaction Safety**: Conversion operations maintain atomicity across five independent collections with complete rollback capability regardless of MongoDB deployment topology.
3. **Resilient AI Pipeline**: The CRM Copilot never fails a user request due to API limits or external network drops; every AI capability features a deterministic, tested fallback algorithm.
4. **End-to-End Enterprise Traceability**: From the first cold phone call logged in the polymorphic activity stream to the final invoice posted in the general ledger, every state mutation maintains an immutable audit trail.
