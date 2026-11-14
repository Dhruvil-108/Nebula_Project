# Nebula HUB — AI Microservice Architecture

## 1. System Topology & Architectural Boundary

```mermaid
flowchart TD
    Client[React 19 Frontend<br/>Vite + TypeScript] -->|REST / JSON| NodeBackend[Node.js / Express Backend<br/>AuthN, RBAC, scopedFilter, Mongoose]
    
    subgraph PythonMicroservice["Standalone Python AI Microservice (ai/ :8001)"]
        Deps[deps.py<br/>verify_internal_key + TenantContext]
        Gateway[gateway.py<br/>run_task Orchestrator]
        Sanitizer[sanitizer.py<br/>PII Masking & Anti-Injection]
        Cache[cache.py<br/>SHA-256 In-Memory / Redis TTL]
        RateLimiter[ratelimit.py<br/>Tenant Rate Limiting]
        GroqClient[groq_client.py<br/>AsyncGroq openai/gpt-oss-120b]
        CircuitBreaker[Circuit Breaker & Backoff]
        Engines[Deterministic Engines<br/>forecasting, pricing, risk, scoring, dedupe]
        Fallbacks[Deterministic Fallbacks<br/>100% Offline Coverage]
        Telemetry[telemetry.py<br/>Meta Builder & Structured Logging]
    end

    NodeBackend -->|HTTP POST + X-Internal-Key<br/>aiPythonClient.js| Deps
    Deps --> Gateway
    Gateway --> Sanitizer
    Sanitizer --> Cache
    Cache -->|Cache Miss| RateLimiter
    RateLimiter --> GroqClient
    GroqClient -.->|Failure / Timeout / Offline| Fallbacks
    GroqClient -->|Success| Engines
    Engines --> Telemetry
    Fallbacks --> Telemetry
    Telemetry -->|BaseResponse + Meta| NodeBackend
    NodeBackend -->|Write Audit Log| MongoAiRun[(MongoDB AiRun)]
```

---

## 2. Division of Responsibility

| Concern | Owner | Implementation |
|---|---|---|
| **Authentication & RBAC** | Node.js Backend | JWT validation, role checking, permissions middleware |
| **Multi-Tenant Data Isolation** | Node.js Backend | `scopedFilter(req, ...)` queries scoped to `organizationId` |
| **Business Persistence** | Node.js Backend | MongoDB models (`Lead`, `Deal`, `ExpenseClaim`, `Item`, `PurchaseRequisition`) |
| **Audit Logging (`AiRun`)** | Node.js Backend | `aiPythonClient.js` writes `meta` to MongoDB `AiRun` collection |
| **LLM Inference & Generation** | Python Microservice | `AsyncGroq` using model `openai/gpt-oss-120b` |
| **Prompt Injection Defense & PII Redaction** | Python Microservice | `sanitizer.py` regex token masking & delimiter enforcement |
| **Circuit Breaking & Fallback Degradation** | Python Microservice | `groq_client.py` 3-state sliding window circuit breaker |
| **Pure Arithmetic & Statistics** | Python Microservice | `Decimal` for currency; `numpy`, `statsmodels`, `scipy` for Holt-Winters and z-scores |
| **Document OCR** | Python Microservice | `rapidocr-onnxruntime` + `pymupdf` with zero-fabrication grounding check |

---

## 3. Groq Client Implementation Spec (`groq_client.py`)

- **Primary Model:** `openai/gpt-oss-120b` (configurable via `GROQ_MODEL`).
- **Fallback Model:** `openai/gpt-oss-20b` (used on transient 429 / 503 before dropping to deterministic rules).
- **Reasoning Control:** Strips or disables reasoning traces so internal model scratchpads are never returned to client apps.
- **Circuit Breaker:**
  - `failure_threshold`: 5 consecutive failures trips state to `OPEN`.
  - `recovery_timeout`: 30 seconds wait in `OPEN` before allowing `HALF-OPEN` probe.
  - Failures trigger immediate, zero-latency degradation to local deterministic engines.

---

## 4. Cache and Deduplication Strategy (`cache.py`)

- **Key Generation:** `SHA-256(task + ":" + canonical_json(payload))`
- **Default TTL:** 1,800 seconds (30 minutes) configurable via `AI_CACHE_TTL_SECONDS`.
- **Invalidation:** Per-tenant cache namespaces allow instant eviction on entity updates.

---

## 5. Security & Isolation Rules

1. **Internal Service Authentication:** All endpoints require `X-Internal-Key` matching `INTERNAL_API_KEY`. Missing or invalid keys immediately reject with HTTP 401.
2. **Stateless Multi-Tenancy:** The Python microservice has zero database drivers installed. Every request must present a valid `tenant` object containing `organizationId`. Any request lacking `organizationId` returns HTTP 400.
3. **Prompt Injection Defense:** Untrusted user inputs are wrapped in strict XML tags (`<DATA>...</DATA>`) and vetted for system override signatures.
4. **Zero-Fabrication Financial Invariant (Rule 2):**
   Any monetary total extracted from receipts or documents must be verified to exist in the source OCR text. If missing or ungrounded, the system guarantees `amount: 0.0`, `isGroundingVerified: false`, and `needsManualReview: true`.

