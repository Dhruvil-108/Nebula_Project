# Nebula HUB — Execution & Fallback Lifecycles

## 1. Live LLM Generation Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Frontend User
    participant Node as Node.js Backend
    participant Py as Python Gateway (ai/)
    participant Sanitizer as Sanitizer / PII
    participant Cache as Memory / Redis Cache
    participant Groq as Groq (gpt-oss-120b)
    participant Engine as Deterministic Engine
    participant DB as MongoDB (AiRun)

    User->>Node: Trigger AI Action (e.g. Lead Score)
    Node->>Node: AuthN/AuthZ + scopedFilter(req)
    Node->>Py: POST /v1/crm/lead-score (X-Internal-Key + Tenant + Payload)
    Py->>Sanitizer: Sanitize prompt & mask sensitive PII
    Py->>Cache: Check SHA-256 Input Hash
    alt Cache Hit
        Cache-->>Py: Return Cached JSON
    else Cache Miss
        Py->>Groq: Generate Structured JSON Schema
        alt Groq Success
            Groq-->>Py: Return Validated Output Model
        else Groq Timeout / 429 / Parse Error
            Py->>Engine: Run Deterministic Fallback Rules
            Engine-->>Py: Return Deterministic Rule Output
        end
        Py->>Engine: Run Business Computations (totals, math, z-scores)
        Py->>Cache: Save Validated Output to Cache
    end
    Py-->>Node: Return BaseResponse (data + meta telemetry)
    Node->>DB: Audit log meta to AiRun
    Node-->>User: Return Frontend-compatible JSON
```

---

## 2. Zero-Fabrication Financial Document OCR Flow

```mermaid
flowchart TD
    DocIn[Receipt / PO / Challan Payload] --> OCR[RapidOCR + PyMuPDF<br/>Text Extraction]
    OCR --> GroundCheck{Is Raw Text Grounded?}
    GroundCheck -- No --> ZeroFab[Rule 2 Zero-Fabrication:<br/>amount = 0.0<br/>needsManualReview = true<br/>isGroundingVerified = false]
    GroundCheck -- Yes --> ParseNumbers[Extract Numbers from Grounded Text]
    ParseNumbers --> VerifySource{Does Amount Exist<br/>in OCR Source?}
    VerifySource -- No --> ZeroFab
    VerifySource -- Yes --> ValidatedTotal[Set Reconciled Grand Total<br/>isGroundingVerified = true]
    ZeroFab --> FinalResponse[Return ReceiptOcrOutput]
    ValidatedTotal --> FinalResponse
```

---

## 3. Streaming Server-Sent Events (SSE) Flow (Copilots)

```mermaid
sequenceDiagram
    autonumber
    actor User as Frontend User
    participant Node as Node.js Backend
    participant Py as Python Gateway (ai/)
    participant Groq as Groq (gpt-oss-120b)

    User->>Node: POST /copilot/stream (Query)
    Node->>Py: Forward SSE Request
    Py->>Py: Sanitize + Tenant Context
    Py-->>Node: event: meta\ndata: { ...telemetry... }\n\n
    Node-->>User: Forward meta event
    loop Streaming Chunks
        Py->>Groq: Stream token deltas
        Groq-->>Py: Token delta
        Py-->>Node: event: section / chunk\ndata: { ...content... }\n\n
        Node-->>User: Stream UI update
    end
    Py-->>Node: event: done\ndata: {}\n\n
    Node-->>User: Complete stream
```

