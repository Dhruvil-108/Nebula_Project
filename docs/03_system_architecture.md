# Chapter 3: System Architecture & Design

**Document Reference:** `DOC-03-SYSTEM-ARCHITECTURE`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 3.1 High-Level Architectural Overview

Nebula HUB is designed as a **decoupled, multi-tier enterprise architecture** combining a responsive Single-Page Application (SPA) frontend, an asynchronous Node.js Express API gateway, a MongoDB document database, and an autonomous Python FastAPI AI microservice.

```mermaid
flowchart TB
    subgraph ClientTier["Client Tier (Presentation Layer)"]
        Browser["Modern Web Browser (Desktop / Mobile)"]
        ReactApp["React 19 + TypeScript SPA (Vite)"]
        TanStackQuery["TanStack Query (Client-Side State & Cache)"]
        Browser --> ReactApp
        ReactApp --> TanStackQuery
    end

    subgraph GatewayTier["Application Gateway Tier (Node.js / Express)"]
        ReverseProxy["Express HTTP Gateway (Port 5000)"]
        AuthMiddleware["JWT Auth & Organization Scoper (scopedFilter)"]
        RbacGate["Dynamic Module Access Guard (requireModuleAccess)"]
        Controllers["Module Controllers (CRM, ATS, HRMS, SCM, Expenses)"]
        Services["Business Services & PDFKit Generators"]
        IPCClient["AI IPC Client (aiPythonClient.js)"]
        
        ReverseProxy --> AuthMiddleware
        AuthMiddleware --> RbacGate
        RbacGate --> Controllers
        Controllers --> Services
        Services --> IPCClient
    end

    subgraph DataTier["Data Persistence Tier (MongoDB 6.0+)"]
        MongoCluster[("MongoDB Primary Cluster")]
        TenantCollections["Multi-Tenant Schemas (110+ Models)"]
        AiTelemetryStore["AiRun & AIInsight Collections"]
        MongoCluster --- TenantCollections
        MongoCluster --- AiTelemetryStore
    end

    subgraph AIServiceTier["AI Microservice Tier (Python FastAPI - Port 8001)"]
        FastAPIGateway["FastAPI Application Server"]
        SecurityDeps["X-Internal-Key Auth & Tenant Context Dependency"]
        CoreEngines["Statistical & Numerical Engines (NumPy, SciPy, Statsmodels)"]
        VisionPipelines["Local OCR Pipeline (RapidOCR ONNX & PyMuPDF)"]
        GroqSDK["Groq SDK Client (openai/gpt-oss-120b)"]
        
        FastAPIGateway --> SecurityDeps
        SecurityDeps --> CoreEngines
        SecurityDeps --> VisionPipelines
        SecurityDeps --> GroqSDK
    end

    subgraph ExternalServices["External Cloud Infrastructure"]
        GroqCloud["Groq Cloud LPU Acceleration Cluster"]
        SMTPServer["Corporate SMTP Relay (Nodemailer)"]
    end

    TanStackQuery <==>|HTTPS / JSON REST / Bearer Token| ReverseProxy
    Services <==>|Mongoose ODM / TCP Connection Pool| MongoCluster
    IPCClient <==>|HTTP POST / JSON IPC / X-Internal-Key| FastAPIGateway
    GroqSDK <==>|TLS 1.3 / Groq API| GroqCloud
    Services <==>|TLS / SMTP| SMTPServer
```

*Figure 3.1: Complete High-Level Multi-Tier Architectural Topology of Nebula HUB.*

---

## 3.2 Layered Architecture Specification

Nebula HUB follows a strict layered architectural pattern that separates concerns across four distinct horizontal planes:

1. **Presentation Layer (Frontend):**
   - Built on **React 19** and **TypeScript**, using componentized modularity (`src/components/`, `src/pages/`).
   - Server state management is handled by **TanStack Query (React Query v5)**, ensuring automatic background refetching, mutation lifecycle handling, and optimistic UI updates.
   - Design system is powered by **Tailwind CSS** with a custom tokenized palette (Nebula Warm Orange `#f97316` and Slate `#1e293b`), backed by **Framer Motion** for physics-based layout transitions.
   - Drag-and-drop interactions in Kanban boards are driven by **@dnd-kit/core**, providing accessible pointer and touch sensors.

2. **Application & Routing Layer (Backend Gateway):**
   - Implemented in **Node.js (v18+)** utilizing **Express.js**.
   - Acts as the central security and orchestration gateway: handles rate limiting, security headers (`Helmet`), CORS policies, and request body parsing.
   - Enforces the enterprise multi-tenant boundary via custom middleware (`requireAuth`, `scopedFilter`, `requireModuleAccess`).
   - Executes transactional business workflows: offer letter generation via **PDFKit**, cryptographic signing verification, CSV data export, and automated cross-module state transitions.

3. **Cognitive Computing Layer (AI Microservice):**
   - Built with **Python 3.11+** and **FastAPI**, running asynchronously under **Uvicorn**.
   - Exposes 35 specialized micro-endpoints handling intensive natural language processing, resume document parsing, statistical anomaly detection, and demand forecasting.
   - Leverages **Groq Cloud API** with hardware-accelerated Language Processing Units (LPUs) to execute `openai/gpt-oss-120b` and `llama-3.3-70b-versatile` models with sub-second latency.
   - Executes local computer vision OCR using **RapidOCR (ONNX Runtime)** and **PyMuPDF**, extracting textual entities from receipts and resumes offline without cloud vendor data exposure.

4. **Persistence Layer (Database):**
   - Powered by **MongoDB** document storage accessed via the **Mongoose ODM**.
   - Houses over 110 schema definitions organized with compound indexes on `{ organizationId: 1, ... }` to enforce query isolation and optimal execution plans.
   - Maintains an immutable audit trail (`AuditLog`, `AiRun`, `StockLedger`) ensuring complete traceability for compliance and operational analytics.

---

## 3.3 Multi-Tenancy Architecture & Data Isolation

Nebula HUB employs a **shared-database, shared-schema logical multi-tenancy model**. This architecture was chosen for its high hardware efficiency, rapid tenant provisioning, simplified migrations, and horizontal scalability.

### 3.3.1 Tenant Isolation Mechanism
To prevent cross-tenant data contamination, data isolation is enforced at both the token claim level and the database query layer:

```mermaid
sequenceDiagram
    autonumber
    actor Client as User Browser
    participant Gateway as Express Gateway (requireAuth)
    participant Scoper as Tenant Scoper (scopedFilter)
    participant Mongoose as Mongoose ODM
    participant DB as MongoDB Cluster

    Client->>Gateway: HTTP GET /api/v1/crm/deals (Bearer JWT)
    Note over Gateway: 1. Validate JWT signature & expiry<br/>2. Extract decoded.orgId & decoded.sub<br/>3. Verify Org active & not suspended
    Gateway->>Scoper: Forward request with req.organizationId = "org_123"
    Scoper->>Mongoose: Deal.find(scopedFilter(req, { stage: "qualified" }))
    Note over Scoper: Transforms query filter into:<br/>{ organizationId: "org_123", stage: "qualified" }
    Mongoose->>DB: db.deals.find({ organizationId: ObjectId("org_123"), stage: "qualified" })
    DB-->>Mongoose: Filtered Tenant Records Only
    Mongoose-->>Client: HTTP 200 OK (Isolated Dataset)
```

*Figure 3.2: Cryptographic Tenant Isolation Sequence via `scopedFilter`.*

### 3.3.2 Implementation Verification in Code
In `Backend/src/middleware/tenant.js`, the `scopedFilter` utility wraps every database filter:
```javascript
const scopedFilter = (req, extraFilter = {}) => {
  if (!req.organizationId) {
    throw new Error('[scopedFilter] req.organizationId is not set. Ensure requireAuth runs first.');
  }
  return {
    organizationId: req.organizationId,
    ...extraFilter,
  };
};
```
Furthermore, every Mongoose model includes an indexed `organizationId`:
```javascript
organizationId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Organization',
  required: [true, 'organizationId is required'],
  index: true,
}
```
Compound indexes such as `{ organizationId: 1, createdAt: -1 }` guarantee that queries never scan unpartitioned collections.

---

## 3.4 Node.js Backend $\leftrightarrow$ Python AI Service IPC Contract

The Node.js backend communicates with the Python AI microservice via synchronous HTTP/JSON Inter-Process Communication (IPC).

```mermaid
sequenceDiagram
    autonumber
    participant NodeSvc as Node.js Service (crmAiService.js)
    participant IPC as IPC Client (aiPythonClient.js)
    participant FastAPISvc as Python AI Service (ai/app/main.py)
    participant GroqAPI as Groq Cloud Infrastructure
    participant Mongo as MongoDB (AiRun Collection)

    NodeSvc->>IPC: AiPythonClient.call('/v1/crm/lead-score', { tenant, payload })
    Note over IPC: Attaches X-Internal-Key header<br/>Sets 20s AbortController timeout<br/>Wraps tenant context
    IPC->>FastAPISvc: POST http://127.0.0.1:8001/v1/crm/lead-score
    Note over FastAPISvc: 1. Verify X-Internal-Key<br/>2. Validate payload via Pydantic v2<br/>3. Construct structured system prompt
    FastAPISvc->>GroqAPI: groq.chat.completions.create(model="openai/gpt-oss-120b", response_format={"type": "json_object"})
    GroqAPI-->>FastAPISvc: Raw JSON Text Output + Usage Tokens
    Note over FastAPISvc: 4. Parse & repair JSON<br/>5. Validate against LeadScoreOutput schema<br/>6. Calculate latency & telemetry
    FastAPISvc-->>IPC: HTTP 200 { data: LeadScoreOutput, meta: TelemetryMeta }
    IPC->>Mongo: AiRun.create({ tenant, task: "lead_score", tokensIn, tokensOut, latencyMs, status: "success" })
    IPC-->>NodeSvc: Return validated { data, meta }
```

*Figure 3.3: Node.js to Python AI Microservice Inter-Process Communication Sequence.*

### 3.4.1 IPC Request Specification
All requests sent by `aiPythonClient.js` adhere to a standardized contract:
- **Headers:**
  - `Content-Type: application/json`
  - `X-Internal-Key: <INTERNAL_API_KEY>`
- **Body Schema:**
  ```json
  {
    "tenant": {
      "organizationId": "664b3f81e13a4b001a123456",
      "userId": "664b3f81e13a4b001a123499",
      "roles": ["sales", "manager"],
      "today": "2026-11-16"
    },
    "payload": {
      "leadName": "John Doe",
      "company": "Acme Corp",
      "email": "john@acme.com",
      "phone": "+1-555-0199",
      "industry": "Software",
      "source": "website"
    }
  }
  ```

### 3.4.2 IPC Response Specification
The Python microservice returns a generic `BaseResponse[T]` envelope:
```json
{
  "data": {
    "score": 85,
    "grade": "A",
    "positiveFactors": ["Verified enterprise corporate domain", "Direct corporate phone provided"],
    "riskFactors": ["Zero prior interaction touchpoints"],
    "recommendedUrgency": "Immediate",
    "whyExplanation": "High fit due to software industry alignment and complete direct profile."
  },
  "meta": {
    "task": "lead_score",
    "provider": "groq",
    "model": "openai/gpt-oss-120b",
    "latencyMs": 842,
    "tokensIn": 320,
    "tokensOut": 145,
    "cacheHit": false,
    "isFallback": false,
    "promptVersion": "v1.0"
  }
}
```

### 3.4.3 Error Handling & Fallback Policy
1. **Zero Mock Fallbacks:** In compliance with enterprise standards, deterministic fake heuristics have been removed. If the Groq API fails or times out, the service raises an explicit `503 Service Unavailable` with the exact upstream cause.
2. **Audit Telemetry Persistence:** Every invocation (successful or failed) is asynchronously logged into the `AiRun` collection in MongoDB, tracking token usage, latency percentiles, and errors for live BI visualization.
3. **Client-Side Notification:** Any AI query failure is caught by the frontend global `QueryCache.onError` handler, surfacing a clear user-facing error toast explaining why the inference failed.

---

## 3.5 Deployment Architecture

Figure 3.4 illustrates the physical deployment topology of the Nebula HUB system across production host containers.

```mermaid
flowchart TD
    Internet((Public Internet)) --> Ingress["TLS / HTTPS Reverse Proxy (NGINX / Cloudflare)"]
    
    subgraph HostContainer["Application Server Host (Linux VM / Container Pod)"]
        Ingress -->|Proxy Pass /| StaticFiles["Vite Production Web Assets (/dist)"]
        Ingress -->|Proxy Pass /api/v1| NodeRuntime["Node.js Application Runtime (PM2 / Node Cluster)"]
        
        NodeRuntime -->|Internal HTTP :8001| PythonRuntime["Python FastAPI Runtime (Uvicorn Workers)"]
        PythonRuntime --> LocalONNX["Local RapidOCR / ONNX Runtime"]
    end

    subgraph DatabaseCluster["Managed Database Infrastructure"]
        NodeRuntime -->|Encrypted TLS URI| MongoReplica[("MongoDB Atlas / Replica Set")]
    end

    subgraph ExternalAPIs["Third-Party Cloud APIs"]
        PythonRuntime -->|HTTPS / Groq API| GroqCloudEngine["Groq Cloud LPU Infrastructure"]
        NodeRuntime -->|SMTP TLS| MailServer["Corporate SMTP Provider"]
    end
```

*Figure 3.4: Production Container Deployment Topology.*

---

## 3.6 Design Decisions and Architectural Trade-offs

| Decision | Selected Technology | Alternative Considered | Rationale & Trade-off Analysis |
|---|---|---|---|
| **Primary Database** | MongoDB (NoSQL) | PostgreSQL (Relational) | **Rationale:** ERP schemas require high flexibility for custom fields (`customFields: Map`), unstructured resume metadata, and dynamic forms. Mongoose schemas provide strong structural typing while allowing nested documents.<br/>**Trade-off:** Multi-document ACID transactions require replica sets; joins are handled via population or controlled aggregation pipelines. |
| **Decoupled AI Engine** | Python FastAPI Microservice | Native Node.js LangChain | **Rationale:** Python possesses superior scientific, numerical, and vision libraries (PyMuPDF, RapidOCR, NumPy, SciPy). Offloading heavy CPU processing prevents blocking the single-threaded Node.js event loop.<br/>**Trade-off:** Introduces an inter-service network hop (approx. 5â€“10ms local loopback latency). |
| **LLM Provider** | Groq Cloud (`gpt-oss-120b`) | Self-Hosted Local LLaMA / OpenAI API | **Rationale:** Groq LPU hardware achieves generation speeds exceeding 300 tokens/second at competitive inference costs, allowing near-instant UI copilot responses.<br/>**Trade-off:** External cloud dependency requiring network egress. |
| **State Management** | TanStack React Query | Redux Toolkit | **Rationale:** 95% of state in enterprise ERP is asynchronous server state (caching, pagination, invalidation). React Query eliminates thousands of lines of boilerplate reducers and actions.<br/>**Trade-off:** Requires disciplined query key management (`['crm', 'deals', pipelineId]`). |
| **API Architecture** | RESTful JSON APIs + OpenAPI | GraphQL | **Rationale:** Straightforward HTTP caching, fine-grained route-level middleware protection (`requireModuleAccess`), predictable performance, and standard Swagger interactive documentation.<br/>**Trade-off:** Multiple endpoints required for complex dashboard aggregation (resolved via dedicated summary controllers). |
