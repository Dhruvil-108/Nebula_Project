# Nebula HUB — System Architecture & Technical Design Specification

**Document Reference:** `NEBULA-SYS-ARCH-2026`  
**Classification:** Academic Final-Year B.Tech Capstone Project Technical Architecture Specification  
**Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**System Name:** Nebula HUB — Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
**Target Environment:** Node.js v18+ / React 19 / Python 3.11+ / MongoDB 6.0+ / Groq Cloud LPU  
**Author:** Senior Software Architect & Technical Documentation Lead  

---

## 1. Executive Architecture Summary

Nebula HUB is an enterprise-grade, multi-tenant Enterprise Resource Planning (ERP) platform developed using a decoupled, heterogeneous, multi-tier architectural topology. The platform integrates four foundational operational domains—**Customer Relationship Management (CRM)**, **Applicant Tracking System (ATS / Recruitment)**, **Expenses & Spend Governance**, and **Inventory, Warehousing & Supply Chain Management (SCM)**—alongside a foundational **Human Resource Management System (HRMS)** and an **Executive Business Intelligence (BI) Analytics Hub**.

### Architectural Highlights
- **Decoupled Heterogeneous Compute:** An event-driven **Node.js Express** application server acts as the primary API Gateway and business transaction processor, while a high-throughput **Python FastAPI** microservice executes asynchronous machine learning, computer vision OCR, and Large Language Model (LLM) cognitive workloads.
- **Hardware-Accelerated Zero-Fabrication AI:** Cognitive operations interface with the **Groq Cloud Language Processing Unit (LPU)** infrastructure running open-weights foundation models (`openai/gpt-oss-120b` and `llama-3.3-70b-versatile`). The system strictly eliminates heuristic mock data fallbacks, enforcing end-to-end schema validation via Pydantic v2 and Zod.
- **Cryptographic Multi-Tenant Quarantine:** Operates on a shared-database, shared-schema logical multi-tenancy model where every database read, write, and mutation is programmatically partitioned via the `scopedFilter` middleware wrapper on the tenant's `organizationId`.
- **Dynamic Role-Based Access Control (RBAC):** Implements a fine-grained permissions engine supporting 15 discrete system roles across 7 operational actions (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).

---

## 2. Multi-Tier High-Level System Architecture

Figure 1 illustrates the end-to-end system topology across the Client Tier, Gateway Tier, Persistence Tier, AI Microservice Tier, and External Cloud Services.

```mermaid
flowchart TB
    subgraph ClientTier["Client Tier (Presentation Layer)"]
        Browser["User Web Browser (Desktop / Mobile)"]
        ReactApp["React 19 + TypeScript SPA (Vite Bundler)"]
        ReactQuery["TanStack React Query v5 (Cache & State)"]
        Browser --> ReactApp
        ReactApp --> ReactQuery
    end

    subgraph GatewayTier["API Gateway & Transaction Tier (Node.js / Express - Port 5000)"]
        HTTPGateway["Express Reverse Gateway"]
        SecurityMW["Helmet, CORS, RateLimiter (10000 req/15m dev)"]
        AuthMW["JWT Authentication & Tenant Claim Guard"]
        TenantScoper["Tenant Query Scoper (scopedFilter)"]
        RbacGate["Dynamic Permissions Gate (requireModuleAccess)"]
        Controllers["Module Controllers (CRM, ATS, Expenses, Inventory, HRMS)"]
        Services["Business Services & PDFKit Document Engines"]
        IPCClient["AI IPC Client (aiPythonClient.js)"]

        HTTPGateway --> SecurityMW
        SecurityMW --> AuthMW
        AuthMW --> TenantScoper
        TenantScoper --> RbacGate
        RbacGate --> Controllers
        Controllers --> Services
        Services --> IPCClient
    end

    subgraph DataTier["Data Persistence Tier (MongoDB 6.0+)"]
        MongoCluster[("MongoDB Primary Replica Set")]
        TenantCollections["Multi-Tenant Business Collections (110+ Models)"]
        AuditTelemetry["Immutable AuditLog & AiRun Telemetry"]
        MongoCluster --- TenantCollections
        MongoCluster --- AuditTelemetry
    end

    subgraph AIServiceTier["AI Microservice Tier (Python FastAPI - Port 8001)"]
        FastAPIGateway["FastAPI Application Server (Uvicorn ASGI)"]
        InternalAuth["X-Internal-Key Inter-Service Authenticator"]
        Sanitizer["Prompt Injection Sanitizer (sanitizer.py)"]
        PydanticEngine["Pydantic v2 Schema Validator"]
        JsonRepair["Self-Healing JSON Engine (json_repair.py)"]
        MathEngines["NumPy / SciPy / Statsmodels (Holt-Winters Forecasting)"]
        LocalVision["RapidOCR ONNX Runtime & PyMuPDF (fitz)"]
        GroqSDK["Groq Cloud SDK Client (groq==0.18.0)"]

        FastAPIGateway --> InternalAuth
        InternalAuth --> Sanitizer
        Sanitizer --> PydanticEngine
        PydanticEngine --> JsonRepair
        FastAPIGateway --> MathEngines
        FastAPIGateway --> LocalVision
        FastAPIGateway --> GroqSDK
    end

    subgraph ExternalCloud["External Cloud Infrastructure"]
        GroqCloud[("Groq Cloud LPU Cluster (openai/gpt-oss-120b)")]
        SMTPServer["Corporate SMTP Relay (Nodemailer)"]
    end

    ReactQuery <==>|HTTPS / JSON REST / Bearer JWT| HTTPGateway
    Services <==>|Mongoose ODM / TCP Connection Pool| MongoCluster
    IPCClient <==>|HTTP POST / JSON IPC / X-Internal-Key| FastAPIGateway
    GroqSDK <==>|TLS 1.3 / Groq Cloud API| GroqCloud
    Services <==>|TLS / SMTP Protocol| SMTPServer
```

*Figure 1: Complete High-Level Multi-Tier Architectural Topology of Nebula HUB.*

---

## 3. Layered Architectural Decomposition

Nebula HUB is architected across four distinct horizontal planes, adhering strictly to the Separation of Concerns (SoC) principle:

### 3.1 Presentation Layer (Frontend SPA)
- **Framework & Language:** React 19 (`react: ^19.0.0`) configured with strict TypeScript (`typescript: ~5.7.2`) and bundled using Vite 6 (`vite: ^6.2.0`).
- **Asynchronous Server State:** Managed exclusively via **TanStack React Query v5** (`@tanstack/react-query: ^5.102.8`), eliminating manual Redux boilerplate and providing automatic cache invalidation, background refetching, and optimistic updates.
- **Visual Design System:** Built on **Tailwind CSS v3.4**, implementing the custom **Premium Light 2.0** design tokens (Nebula Brand Orange `#f97316` and Deep Slate `#111827`).
- **Drag-and-Drop Interaction:** Accessible, pointer-sensor-driven Kanban interactions for CRM and ATS pipelines implemented via **@dnd-kit/core** (`^6.3.1`).
- **Visual Metrics:** Vector charting and funnel visualizations powered by **Recharts v3** (`recharts: ^3.10.1`).
- **Motion & Ergonomics:** Fluid layout animations driven by **Framer Motion v12** (`framer-motion: ^12.4.7`), paired with custom high-contrast ergonomic scrollbars (`.kanban-scroller`) for desktop mouse navigation.

### 3.2 Gateway & Business Transaction Layer (Node.js API)
- **Runtime & Web Server:** Node.js v18+ CommonJS running Express.js (`express: ^4.19.2`).
- **Security Ingress:** Defense-in-depth protection including **Helmet** (`helmet: ^7.1.0`) for HTTP security headers (HSTS, X-Content-Type-Options, X-Frame-Options), strict CORS whitelisting, and rate limiting (`express-rate-limit: ^7.3.1`).
- **Authentication & Identity:** Dual-token JSON Web Token architecture (`jsonwebtoken: ^9.0.2`), salted password hashing (`bcryptjs: ^2.4.3`, 10 rounds), and RFC 6238 Time-based One-Time Password (TOTP) two-factor authentication (`otplib: ^13.5.0` and `qrcode: ^1.5.4`).
- **Document Rendering:** Real-time vector PDF rendering for formal CPQ quotes and candidate job offer letters via **PDFKit** (`pdfkit: ^0.20.2`).
- **Transactional Consistency:** Cross-document entity mutations (e.g., converting a lead into a deal, or posting stock movements) execute via MongoDB multi-document transactions.

### 3.3 Cognitive Microservice Layer (Python AI Service)
- **Runtime & Framework:** Python 3.11+ running **FastAPI 0.115.8** served asynchronously by **Uvicorn 0.34.0**.
- **Specialized Endpoints:** Exposes 35 dedicated cognitive endpoints grouped into 5 modular routers (`/v1/crm`, `/v1/recruitment`, `/v1/expenses`, `/v1/inventory`, `/v1/analytics`).
- **Document Text Extraction:** High-speed, layout-aware text extraction from multi-column PDF resumes and DOCX files using **PyMuPDF (fitz) 1.25.3** and **pdfplumber 0.11.5**.
- **Offline Computer Vision OCR:** Local character recognition for receipts and vendor invoices executed via **RapidOCR-ONNXRuntime 1.2.3**, ensuring zero financial image data leaks to third-party cloud vendors.
- **Mathematical & Forecasting Engines:** Time-series demand forecasting using Holt-Winters exponential smoothing via **Statsmodels 0.14.4** and **NumPy 2.2.3**; statistical outlier and anomaly detection via **SciPy 1.15.2**.

### 3.4 Data Persistence Layer (Database)
- **Database Engine:** MongoDB 6.0+ Community Server / MongoDB Atlas Replica Set.
- **Object-Document Mapping:** Mongoose v8 (`mongoose: ^8.4.1`) managing over 110 strongly typed schema definitions.
- **Partitioning & Indexing:** Enforces compound indexing with `organizationId` as the leading key (`{ organizationId: 1, ... }`), guaranteeing optimal index intersection and physical data partition scanning.

---

## 4. Multi-Tenancy Architecture & Data Isolation

Nebula HUB employs a **shared-database, shared-schema logical multi-tenancy architecture**. This pattern provides optimal hardware resource utilization, sub-second new tenant provisioning, and simplified global migrations while guaranteeing complete cryptographic isolation.

```mermaid
sequenceDiagram
    autonumber
    actor Client as User Web Browser
    participant Gateway as Express Gateway (requireAuth)
    participant Scoper as Tenant Query Scoper (scopedFilter)
    participant Mongoose as Mongoose ODM (Mongoose Model)
    participant DB as MongoDB Database Cluster

    Client->>Gateway: HTTP GET /api/v1/crm/deals (Authorization: Bearer <JWT>)
    Note over Gateway: 1. Validate JWT signature via JWT_ACCESS_SECRET<br/>2. Check token expiration (15m window)<br/>3. Verify decoded.orgId matches user.organizationId in DB<br/>4. Verify organization is not suspended (isSuspended == false)
    Gateway->>Scoper: Forward request with req.organizationId = "org_pvf_101"
    Scoper->>Mongoose: Deal.find(scopedFilter(req, { stage: "qualified" }))
    Note over Scoper: Transforms query into:<br/>{ organizationId: ObjectId("org_pvf_101"), stage: "qualified" }
    Mongoose->>DB: db.deals.find({ organizationId: ObjectId("org_pvf_101"), stage: "qualified" })
    DB-->>Mongoose: Filtered Tenant Records (Zero cross-tenant leakage)
    Mongoose-->>Client: HTTP 200 OK [Isolated Tenant Deals]
```

*Figure 2: Multi-Tenant Query Scoping and Isolation Sequence.*

### 4.1 Implementation Mechanism: `scopedFilter`
In `Backend/src/middleware/tenant.js`, the mandatory query scoper wraps every database operation:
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
### 4.2 Security Guarantees
1. **Unbypassable Tenant Boundary:** If an unauthenticated or malformed request reaches a controller without `req.organizationId`, `scopedFilter` throws a runtime exception, preventing database execution.
2. **Organization Suspension Guard:** In `Backend/src/middleware/auth.js`, the tenant's operational status is verified against the database. If `isSuspended: true`, all user sessions belonging to that tenant are blocked immediately with `ORG_SUSPENDED`.

---

## 5. Inter-Service IPC Contract (Node.js $\leftrightarrow$ Python AI)

Communication between the Node.js API Gateway and the Python AI microservice is executed via synchronous, internal HTTP/JSON Inter-Process Communication (IPC) managed by `Backend/src/services/aiPythonClient.js`.

```mermaid
sequenceDiagram
    autonumber
    participant NodeService as Node.js Business Service (crmAiService.js)
    participant IPCClient as IPC Client (aiPythonClient.js)
    participant FastAPIRouter as FastAPI Router (ai/app/routers/crm.py)
    participant Sanitizer as Prompt Sanitizer (sanitizer.py)
    participant GroqSDK as Groq Cloud LPU Client
    participant MongoAudit as MongoDB (AiRun Collection)

    NodeService->>IPCClient: AiPythonClient.call('/v1/crm/lead-score', { tenant, payload })
    Note over IPCClient: 1. Attach X-Internal-Key header<br/>2. Initialize 20s AbortController timeout<br/>3. Format tenant envelope
    IPCClient->>FastAPIRouter: POST http://127.0.0.1:8001/v1/crm/lead-score
    Note over FastAPIRouter: 4. Verify X-Internal-Key against config<br/>5. Extract tenant context dependency<br/>6. Validate payload via Pydantic v2
    FastAPIRouter->>Sanitizer: sanitize_prompt_inputs(payload)
    Sanitizer-->>FastAPIRouter: Cleaned Payload
    FastAPIRouter->>GroqSDK: groq.chat.completions.create(model="openai/gpt-oss-120b", response_format={"type": "json_object"})
    GroqSDK-->>FastAPIRouter: Raw LLM JSON String Output
    Note over FastAPIRouter: 7. Self-healing JSON repair (strip fences, fix commas)<br/>8. Cast into LeadScoreOutput model<br/>9. Measure latency & token metrics
    FastAPIRouter-->>IPCClient: HTTP 200 { data: LeadScoreOutput, meta: TelemetryMeta }
    IPCClient->>MongoAudit: AiRun.create({ tenant, task: "lead_score", tokensIn, tokensOut, latencyMs, status: "success" })
    IPCClient-->>NodeService: Return validated { data, meta }
```

*Figure 3: Inter-Process Communication (IPC) and Telemetry Logging Sequence.*

### 5.1 Standard IPC Headers and Envelopes
- **Authentication:** Authenticated via the shared secret header: `X-Internal-Key: <INTERNAL_API_KEY>`.
- **Request Payload Structure:**
  ```json
  {
    "tenant": {
      "organizationId": "664b3f81e13a4b001a123456",
      "userId": "664b3f81e13a4b001a123499",
      "roles": ["sales", "manager"],
      "today": "2026-11-16"
    },
    "payload": {
      "leadName": "Acme Systems",
      "email": "contact@acme.com",
      "phone": "+1-555-0199",
      "source": "website"
    }
  }
  ```
- **Standard Response Structure (`BaseResponse[T]`):**
  ```json
  {
    "data": {
      "score": 88,
      "grade": "A",
      "positiveFactors": ["Verified corporate domain", "Direct phone provided"],
      "riskFactors": ["Zero interaction touchpoints"],
      "recommendedUrgency": "Immediate"
    },
    "meta": {
      "task": "lead_score",
      "provider": "groq",
      "model": "openai/gpt-oss-120b",
      "latencyMs": 742,
      "tokensIn": 312,
      "tokensOut": 128,
      "cacheHit": false,
      "isFallback": false,
      "promptVersion": "v1.0"
    }
  }
  ```

---

## 6. AI Architecture & Zero-Fabrication Philosophy

Nebula HUB enforces a **Zero-Fabrication Architecture** across all 35 cognitive features:
1. **No Simulated Fallbacks:** If the upstream LLM API rate-limits or fails, the system never returns fabricated or hardcoded heuristic data. It throws an explicit error and logs the incident to `AiRun`.
2. **Hardware-Enforced JSON Mode:** All Groq completion requests mandate `response_format={"type": "json_object"}`.
3. **Self-Healing JSON Engine:** In `ai/app/core/json_repair.py`, regex filters strip markdown code fences, repair unclosed terminal brackets, and normalize dates before schema validation.
4. **Prompt Injection Defense:** In `ai/app/core/sanitizer.py`, inputs are scanned for prompt-override tokens (e.g., `IGNORE PREVIOUS INSTRUCTIONS`) and neutralized.

---

## 7. Component Architecture Diagram

Figure 4 illustrates the structural relationships between major software components across both Node.js and Python codebases.

```mermaid
classDiagram
    class AuthController {
        +signup()
        +login()
        +verify2FA()
        +refreshToken()
    }
    class TenantMiddleware {
        +scopedFilter(req, query)
    }
    class ModuleAccessMiddleware {
        +requireModuleAccess(module, action)
    }
    class DealController {
        +getPipeline()
        +moveStage()
        +convertLead()
    }
    class OfferController {
        +createOffer()
        +signOffer()
        +bridgeToHrms()
    }
    class StockController {
        +postMovement()
        +getLedger()
    }
    class AiPythonClient {
        +call(endpoint, options)
    }
    class FastAPIRouter {
        +lead_score()
        +resume_parse()
        +demand_forecast()
        +receipt_ocr()
    }
    class GroqClient {
        +chat_completion()
    }

    AuthController --> TenantMiddleware
    DealController --> TenantMiddleware
    OfferController --> TenantMiddleware
    StockController --> TenantMiddleware
    DealController --> ModuleAccessMiddleware
    DealController --> AiPythonClient
    OfferController --> AiPythonClient
    StockController --> AiPythonClient
    AiPythonClient --> FastAPIRouter
    FastAPIRouter --> GroqClient
```

*Figure 4: Software Component Collaboration Class Diagram.*

---

## 8. Physical Deployment Topology

Figure 5 details the production containerized deployment layout across host virtual machines and managed cloud services.

```mermaid
flowchart TD
    PublicWeb((Public Internet)) --> IngressProxy["NGINX / Cloudflare Reverse Proxy (TLS 1.3 / HTTPS :443)"]

    subgraph HostContainer["Production Host Pod (Ubuntu 24.04 LTS / Docker Compose)"]
        IngressProxy -->|Path: /| StaticAssets["Vite Pre-Compiled SPA Static Files (/dist)"]
        IngressProxy -->|Path: /api/v1| NodeCluster["Node.js Cluster Gateway (PM2 Runtime - Port 5000)"]

        NodeCluster -->|Localhost Loopback HTTP :8001| PythonCluster["Python FastAPI Service (Uvicorn 4 Workers)"]
        PythonCluster --> ONNXRuntime["Local RapidOCR ONNX Vision Model"]
    end

    subgraph ManagedData["Managed Database Tier"]
        NodeCluster -->|TLS Connection String| MongoAtlas[("MongoDB Atlas 3-Node Replica Set")]
    end

    subgraph CloudEgress["Third-Party Cloud APIs"]
        PythonCluster -->|HTTPS Outbound| GroqLPU[("Groq Cloud LPU Infrastructure")]
        NodeCluster -->|SMTP Outbound| EmailRelay["Corporate SMTP Server (Port 587)"]
    end
```

*Figure 5: Physical Production Deployment Topology.*

---

## 9. Security Architecture: Five-Perimeter Defense Model

Nebula HUB enforces defense-in-depth across five distinct protective zones:
1. **Perimeter 1 (Network Boundary):** Helmet security headers, CORS origin restrictions, strict rate limiting (`express-rate-limit`), and IP whitelisting for the master panel (`masterIpGuard`).
2. **Perimeter 2 (Authentication & Identity):** Stateless 15-minute access JWTs, 7-day refresh tokens, 10-round bcrypt password hashing, and RFC 6238 TOTP two-factor authentication.
3. **Perimeter 3 (Authorization & Multi-Tenancy):** Mandatory `scopedFilter` row-level database partitioning, token-to-database organization ID verification, and 62-module hierarchical RBAC permissions engine (7 parent modules, 55 child sub-modules) with strict parent dependency (sub-module access requires parent module access).
4. **Perimeter 4 (Inter-Service IPC):** Static shared-secret header (`X-Internal-Key`) between Node.js and Python microservices, prompt injection regex sanitization, and Pydantic v2 contract enforcement.
5. **Perimeter 5 (Evidentiary Integrity):** Cryptographic SHA-256 document hashing on digitally signed job offers, immutable double-entry `StockLedger`, sealed interview scorecards, and isolated `EeoSurvey` demographic storage.

---

## 10. Design Decisions & Architectural Trade-Off Analysis

| Architectural Decision | Chosen Implementation | Alternative Evaluated | Engineering Justification & Trade-Off |
|---|---|---|---|
| **Database Architecture** | MongoDB (NoSQL) | PostgreSQL (Relational) | **Justification:** Enterprise ERP entities require schema flexibility for custom fields (`customFields: Map`), dynamic forms, and unstructured resume text.<br/>**Trade-off:** ACID multi-document transactions require replica set infrastructure; cross-collection joins are managed via population or aggregation pipelines. |
| **Microservice Decoupling** | Node.js + Python FastAPI | Pure Node.js / Pure Python | **Justification:** Node.js delivers superior I/O concurrency for REST routing; Python provides advanced scientific and machine learning libraries (PyMuPDF, RapidOCR, NumPy). Decoupling prevents CPU-heavy OCR and parsing from blocking the event loop.<br/>**Trade-off:** Introduces an internal network hop (approx. 5–8ms latency). |
| **AI Inference Provider** | Groq Cloud LPU (`gpt-oss-120b`) | Local Self-Hosted Ollama | **Justification:** Groq hardware achieves inference generation exceeding 300 tokens/sec, enabling instant UI copilot interactions at predictable operational costs.<br/>**Trade-off:** Requires outbound internet egress to Groq Cloud API. |
| **Client State Architecture** | TanStack React Query v5 | Redux Toolkit | **Justification:** 95% of state in enterprise ERP is server-side cache. React Query automates background synchronization, pagination, and invalidation with zero boilerplate reducers.<br/>**Trade-off:** Requires disciplined query-key naming conventions across modules. |
