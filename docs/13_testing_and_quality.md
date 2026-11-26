# Chapter 13: Software Testing & Quality Assurance

**Document Reference:** `DOC-13-TESTING-QUALITY`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 13.1 Testing Strategy & Quality Philosophy

Nebula HUB implements a multi-layered verification strategy encompassing automated unit testing, inter-service API integration testing, algorithmic evaluations, end-to-end (E2E) lifecycle scripts, and manual user-acceptance test suites.

```mermaid
flowchart TD
    subgraph TestPyramid["Quality Assurance Pyramid"]
        E2E["End-to-End Automated Test Scripts (Node.js E2E Suites)"]
        Integration["API Integration Tests (FastAPI TestClient & Supertest)"]
        UnitTests["Unit Tests (Pytest Engines, JSON Repair, Sanitizer)"]
        StaticAnalysis["Static Typing & Linting (TypeScript `tsc`, Ruff, Zod, Pydantic)"]
    end

    StaticAnalysis --> UnitTests
    UnitTests --> Integration
    Integration --> E2E
```

*Figure 13.1: Multi-Tiered Software Quality Assurance Pyramid.*

---

## 13.2 Automated Test Suites in Codebase

### 13.2.1 Python AI Microservice Test Suites (`ai/tests/`)
The Python AI microservice contains an extensive automated Pytest test suite located in `ai/tests/`:

1. **Unit Test Suite (`ai/tests/unit/`):**
   - `test_engine_scoring.py`: Validates mathematical formula calculations for candidate and lead scoring.
   - `test_engine_forecasting.py`: Verifies time-series Holt-Winters demand forecasting algorithms against synthetic historical datasets.
   - `test_engine_anomaly.py`: Evaluates statistical Z-score outlier detection for stock movements and expense claims.
   - `test_engine_dedupe.py`: Tests Levenshtein string distance thresholding via RapidFuzz.
   - `test_engine_pricing.py`: Validates CPQ margin calculations and multi-currency conversions.
   - `test_json_repair.py`: Validates the self-healing JSON parser against malformed, truncated, and fence-wrapped LLM text outputs.
   - `test_sanitizer.py`: Verifies that prompt injection patterns (e.g., `IGNORE PREVIOUS INSTRUCTIONS`) are stripped cleanly.
   - `test_ratelimit.py` & `test_cache.py`: Verifies in-memory token bucket rate limiting and SHA-256 query caching.
   - `test_gateway.py` & `test_groq_client.py`: Mocks Groq SDK responses, testing timeout handling and circuit breaker states.

2. **Router Integration Test Suite (`ai/tests/integration/`):**
   - `test_crm_router.py`: Tests all 13 CRM endpoints via FastAPI `TestClient`, asserting Pydantic response models.
   - `test_recruitment_router.py`: Evaluates resume parsing, candidate scoring, and JD synthesis endpoints.
   - `test_expenses_router.py`: Tests offline receipt OCR recognition and natural language claim parsing.
   - `test_inventory_router.py`: Tests demand forecasting, document OCR, and stock anomaly endpoints.
   - `test_analytics_router.py`: Verifies executive digest and cross-module anomaly explanation routers.

### 13.2.2 Backend End-to-End Lifecycle Test Scripts (`Backend/src/scripts/`)
The Node.js backend contains executable integration and verification suites designed for continuous validation:
- `verify_all_modules.js`: Comprehensive smoke test validating MongoDB connections, collections, and sample record populations.
- `test_all_ai_services_strict.js`: Live network integration test verifying all AI services against Groq Cloud without fallbacks.
- `test_phase0_foundation.js`: Tests organization registration, user creation, JWT issuance, and `scopedFilter` tenant isolation.
- `test_phase1_backbone.js`: Tests dynamic RBAC permissions matrix and module access gating.
- `test_phase2_intake.js`: Tests candidate application ingestion and resume parsing.
- `test_phase3_interviews.js`: Tests interview round scheduling and sealed scorecard immutability.
- `test_phase4_offers.js`: Tests PDF offer letter generation, e-signature recording, and the automated HRMS bridge.
- `test_phase5_analytics.js` & `test_phase6_crm_analytics.js`: Tests real-time BI aggregation rollups.
- `test_phase7_crm_ai.js`: Tests Groq AI integration for lead scoring, next-best-actions, and NLP search.
- `test_crm_e2e_full.js`: Full lifecycle test: Lead capture $\rightarrow$ Conversion $\rightarrow$ Deal movement $\rightarrow$ CPQ Quote $\rightarrow$ Sales Order.

---

## 13.3 Comprehensive Manual Test Case Specifications

Tables 13.1 through 13.5 define report-grade manual test cases covering primary workflows across each operational module.

### 13.3.1 Platform Core & Security Test Cases

*Table 13.1: Manual Test Cases for Platform Core & Authentication.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-CORE-01` | Multi-Tenant Organization Registration | Public unauthenticated user on landing page. | 1. Navigate to `/signup`.<br/>2. Enter valid Org Name, Email, Password, Slug, Industry.<br/>3. Submit form. | Organization and Super Admin user created in MongoDB; JWT issued; redirected to onboarding dashboard. | **Pass** |
| `TC-CORE-02` | Tenant Data Quarantine Verification | Two distinct organizations created (`Org A`, `Org B`). | 1. Authenticate as `Org A` admin.<br/>2. Retrieve leads via `GET /api/v1/crm/leads`.<br/>3. Inspect database IDs. | Only records with `organizationId` matching `Org A` are returned. Zero records from `Org B` leaked. | **Pass** |
| `TC-CORE-03` | Two-Factor Authentication (TOTP) Login | User has enabled 2FA with Google Authenticator. | 1. Navigate to `/login`.<br/>2. Enter email and password.<br/>3. Prompted for 6-digit TOTP pin.<br/>4. Enter current OTP. | System validates TOTP pin against `otplib` base32 secret; issues full access token. | **Pass** |
| `TC-CORE-04` | Dynamic RBAC Module Access Rejection | User role set to `sales` (CRM only, no Inventory access). | 1. Authenticate as Sales user.<br/>2. Send `GET /api/v1/inventory/items`. | Gateway intercepts request at `requireModuleAccess('inventory', 'view')`; returns HTTP `403 Forbidden`. | **Pass** |

---

### 13.3.2 CRM & Sales Pipeline Test Cases

*Table 13.2: Manual Test Cases for CRM Module.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-CRM-01` | Lead to Deal Conversion | Inbound lead exists in `new` status. | 1. Open Lead details.<br/>2. Click `Convert Lead`.<br/>3. Enter Deal Name and Amount ($25,000).<br/>4. Confirm conversion. | Lead status updates to `converted`; new Company, Contact, and Deal created; linked bidirectionally. | **Pass** |
| `TC-CRM-02` | Kanban Deal Drag-and-Drop | Deal exists in `qualified` stage. | 1. Navigate to `/dashboard/crm/pipeline`.<br/>2. Drag deal card to `Proposal` stage. | Deal moves smoothly; client sends `PATCH /deals/:id/stage`; total and weighted pipeline values update live. | **Pass** |
| `TC-CRM-03` | Mandatory Lost Reason Modal | Deal dragged onto `Lost` column. | 1. Drag deal card to `Lost` column.<br/>2. Intercept drop event.<br/>3. Modal prompts for reason and competitor. | Modal blocks immediate commit until user selects reason (e.g., `Price`) and competitor (`Salesforce`). | **Pass** |
| `TC-CRM-04` | 14-Day Stalled SLA Warning | Deal has resided in stage for 16 days. | 1. View deal card on Kanban board. | Card displays prominent `16d stalled` badge in amber; AI risk panel highlights high slippage probability. | **Pass** |

---

### 13.3.3 Recruitment & ATS Test Cases

*Table 13.3: Manual Test Cases for Recruitment & ATS.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-REC-01` | Resume PDF Text Parsing | PDF resume uploaded on careers portal. | 1. Upload multi-column resume PDF.<br/>2. Trigger resume parser. | PyMuPDF extracts text; Groq LLM returns structured name, email, skills array, and employment history. | **Pass** |
| `TC-REC-02` | Sealed Interview Scorecard | Interview conducted for candidate. | 1. Interviewer accesses candidate scorecard.<br/>2. Enters competency ratings and submits. | Scorecard marked `isSealed: true`; ratings become read-only; other interviewers cannot view prior to submission. | **Pass** |
| `TC-REC-03` | Candidate Digital Offer E-Signature | Offer generated with tokenized link. | 1. Open `/offers/sign/:token` in browser.<br/>2. Review PDF terms.<br/>3. Draw signature on canvas.<br/>4. Click `Accept & Sign`. | System stores Base64 signature, IP address, timestamp, and SHA-256 document hash; status changes to `accepted`. | **Pass** |
| `TC-REC-04` | Automated HRMS Employee Provisioning | Offer has been signed (`accepted`). | 1. HR Admin clicks `Bridge to HRMS`. | System generates `EMP-2026-XXXX` code; creates new `Employee` and `User` records; candidate stage updates to `hired`. | **Pass** |

---

### 13.3.4 Expenses & Spend Management Test Cases

*Table 13.4: Manual Test Cases for Expense Management.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-EXP-01` | Computer Vision Receipt Scanning | Clear restaurant receipt photo uploaded. | 1. Click `Scan Receipt` in claim form.<br/>2. Upload receipt JPG/PNG. | RapidOCR ONNX model extracts text; system pre-fills merchant, date, amount ($42.50), and tax fields. | **Pass** |
| `TC-EXP-02` | Policy Engine Daily Cap Violation | Daily meal policy limit set to $50. | 1. File claim for $75 under `Meals`.<br/>2. Submit claim. | Policy engine flags claim with warning: *"Exceeds daily meal allowance by $25"*; requires justification. | **Pass** |
| `TC-EXP-03` | Dual-Tier Approval Routing | Claim amount = $850 (Threshold = $500). | 1. Employee submits claim.<br/>2. Direct Manager approves. | Claim transitions to `finance_review` rather than `approved`; routed to Finance Officer queue for audit. | **Pass** |

---

### 13.3.5 Inventory, Warehousing & Procurement Test Cases

*Table 13.5: Manual Test Cases for Inventory & Procurement.*

| Test ID | Test Scenario | Preconditions | Execution Steps | Expected Outcome | Verification Status |
|---|---|---|---|---|---|
| `TC-INV-01` | Double-Entry Stock Movement | Item `ELEC-001` has current balance 50. | 1. Storekeeper executes `RECEIPT` for 25 units at $10.00. | `StockLedger` creates immutable transaction record; item balance increments to 75; WAC recalculated. | **Pass** |
| `TC-INV-02` | Negative Stock Prevention | Item has current balance 10. | 1. Attempt `ISSUE` of 15 units. | System rejects transaction with `400 Bad Request: Insufficient stock balance (available: 10, requested: 15)`. | **Pass** |
| `TC-INV-03` | Predictive Demand Forecast & PR | Historical usage data exists for 90 days. | 1. Launch `Demand Forecast` on low-stock SKU. | System predicts stockout in 11 days; auto-generates draft Purchase Requisition with recommended quantity. | **Pass** |

---

## 13.4 Discovered Bugs, Limitations & Resolved Defects

During development and architectural review, the following defects were identified and resolved:
1. **Groq SDK `reasoning_effort` Parameter Incompatibility:**
   - *Issue:* Groq Python SDK threw `TypeError: got an unexpected keyword argument 'reasoning_effort'` when passing default reasoning options.
   - *Fix:* Standardized all Groq completion payloads to use `reasoning_format="hidden"`, resolving the crash across all 35 endpoints.
2. **Kanban Card Opacity & Drag Misalignment:**
   - *Issue:* When dragging deal cards on the CRM Kanban board, cards displayed an `opacity-30` washed-out appearance and misaligned `pl-5` text offsets.
   - *Fix:* Replaced washed-out opacity with a crisp dashed border placeholder (`border-2 border-dashed border-orange-400 bg-orange-50/40`) and restructured the flex layout to eliminate hardcoded padding hacks.
3. **Windows Trackpad Horizontal Scroller Ergonomics:**
   - *Issue:* Users without mouse wheel horizontal tilt were unable to easily scroll wide Kanban columns on desktop viewports.
   - *Fix:* Added `.kanban-scroller` with a 11px ergonomic tactile scrollbar thumb (`#f97316`) and dedicated smooth Left/Right navigation jump buttons.
