# Nebula HUB — Python AI Microservice

Autonomous, enterprise-grade AI microservice for **Nebula HUB ERP** (CRM, Recruitment/ATS, Expenses, Inventory).
Built with **FastAPI**, **Pydantic v2**, and powered by **Groq `openai/gpt-oss-120b`** with 100% deterministic offline fallback coverage.

---

## Architecture Principles

1. **LLM extracts and narrates. Python computes:** Totals, taxes, discounts, Holt-Winters demand forecasting, EOQ reorder quantities, and scoring formulas are computed purely in deterministic Python (`Decimal`, `numpy`, `statsmodels`, `scipy`). The LLM never performs unverified arithmetic.
2. **Zero-Fabrication on Financial Data (Rule 2):** Any extracted total must appear verified in source OCR text. If missing or illegible, the service returns `amount: 0.0`, `isGroundingVerified: false`, and `needsManualReview: true`.
3. **Exact JSON Contract Preservation (Rule 3):** All 28 capabilities strictly preserve the JSON response contracts consumed by the existing React 19 / TypeScript frontend.
4. **Stateless Multi-Tenancy (Rule 4):** Python never directly accesses the database. Multi-tenancy is enforced in Node.js via `scopedFilter(req, ...)`. Node passes pre-filtered entities and `organizationId` in each request.
5. **Zero-Risk Instant Rollback (Rule 4):** A simple feature flag (`AI_BACKEND=python` vs `AI_BACKEND=node`) in `Backend/.env` enables immediate rollback to legacy Node.js AI logic with zero downtime.

---

## Directory Structure

```
ai/
├── .env.example
├── .gitignore
├── Dockerfile
├── pyproject.toml
├── requirements.txt
├── requirements-dev.txt
├── run_dev.ps1                   # One-click PowerShell dev server launcher
├── app/
│   ├── main.py                  # FastAPI factory & lifespan
│   ├── config.py                # pydantic-settings
│   ├── deps.py                  # X-Internal-Key authentication & TenantContext
│   ├── core/
│   │   ├── gateway.py           # Central sanitize -> cache -> groq -> validate -> fallback pipeline
│   │   ├── groq_client.py       # AsyncGroq wrapper + 3-state Circuit Breaker
│   │   ├── sanitizer.py         # Prompt injection & PII defense
│   │   ├── cache.py             # TTL/LRU cache
│   │   ├── ratelimit.py         # Tenant quota & burst limiter
│   │   ├── telemetry.py         # Structured JSON logging & meta builder
│   │   ├── prompts.py           # Versioned prompt registry (28 capabilities)
│   │   ├── errors.py            # Custom exceptions
│   │   └── json_repair.py       # Near-valid JSON repair
│   ├── schemas/
│   │   ├── common.py            # BaseRequest, BaseResponse, Meta, TenantContext
│   │   ├── crm.py               # 12 CRM Pydantic models
│   │   ├── recruitment.py       # 7 Recruitment Pydantic models
│   │   ├── expenses.py          # 3 Expenses Pydantic models
│   │   └── inventory.py         # 6 Inventory Pydantic models
│   ├── engines/                 # Pure deterministic engines (zero LLM dependencies)
│   │   ├── pricing.py           # Financial rounding, discounts, and CPQ math
│   │   ├── dates.py             # Tenant-local relative date parser
│   │   ├── scoring.py           # Multi-factor candidate, lead, and supplier scoring
│   │   ├── risk.py              # Deal velocity & pipeline risk models
│   │   ├── forecasting.py       # Holt-Winters & Exponential Smoothing
│   │   ├── anomaly.py           # Inventory shrinkage & dead stock detection
│   │   └── dedupe.py            # RapidFuzz fuzzy token-sort matching
│   ├── modules/
│   │   ├── crm/                 # CRM service orchestration & fallbacks
│   │   ├── recruitment/         # Recruitment service orchestration & fallbacks
│   │   ├── expenses/            # RapidOCR reader, expense parsers & fallbacks
│   │   └── inventory/           # Inventory forecasting, doc OCR & fallbacks
│   └── routers/
│       ├── health.py            # /health & /health/ready
│       ├── crm.py               # 12 CRM endpoints
│       ├── recruitment.py       # 7 Recruitment endpoints + SSE streaming
│       ├── expenses.py          # 3 Expenses endpoints + SSE streaming
│       └── inventory.py         # 6 Inventory endpoints + SSE streaming
├── tests/
│   ├── unit/                    # 31 unit tests (engines, core, gateway)
│   ├── integration/             # 67 integration tests (all 4 domain routers)
│   └── evals/                   # 20 golden eval cases (100% schema & grounding checks)
└── docs/
    ├── CONTRACTS.md             # Complete API contracts & frontend schemas
    ├── ARCHITECTURE.md          # Architecture diagram & security topology
    ├── PROMPTS.md               # Versioned prompt definitions & parameters
    ├── RUNBOOK.md               # Installation, execution, and rollback runbook
    └── FLOWS.md                 # Execution sequence & fallback flow diagrams
```

---

## Getting Started

### 1. Launch Python AI Microservice
```powershell
cd ai
.\run_dev.ps1
```
Or manually:
```powershell
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

### 2. Run Test Suite
```powershell
& '.\ai\.venv\Scripts\pytest.exe' -c ai/pyproject.toml ai/tests -v
```
**Current Test Status:** 118 passed in ~12 seconds (100% pass rate).
