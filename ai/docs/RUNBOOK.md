# Nebula HUB AI Service — Operations Runbook

## 1. Prerequisites
- **Operating System:** Windows 10/11 (or Linux / macOS in Docker)
- **Python:** Version 3.11+ (verified on 3.13)
- **Node.js:** Version 18+ (verified on Node 20 / 22)
- **MongoDB:** Active instance on `mongodb://localhost:27017/nebula_hub`

---

## 2. Environment Variables

### Python Microservice (`ai/.env`)
Copy `ai/.env.example` to `ai/.env` and configure:
```env
# AI Execution Mode: 'live' (calls Groq gpt-oss-120b) or 'offline' (100% deterministic rules)
AI_MODE=offline

# Groq API Configuration
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
GROQ_FALLBACK_MODEL=openai/gpt-oss-20b

# Security
INTERNAL_API_KEY=nebula_internal_dev_secret_change_in_production

# Cache and Network
AI_CACHE_TTL_SECONDS=1800
GROQ_TIMEOUT_SECONDS=25.0
CIRCUIT_BREAKER_FAILURE_THRESHOLD=5
CIRCUIT_BREAKER_RECOVERY_SECONDS=30.0
```

### Node.js Backend (`Backend/.env`)
```env
AI_BACKEND=python
AI_SERVICE_URL=http://127.0.0.1:8001
INTERNAL_API_KEY=nebula_internal_dev_secret_change_in_production
AI_TIMEOUT_MS=20000
```

---

## 3. Running Locally (PowerShell)

### Start Python AI Microservice
```powershell
cd ai
# If venv is not yet created:
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt

# Start FastAPI Uvicorn Server:
.\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```
You should see:
```
INFO:     Started server process [8001]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://127.0.0.1:8001
```

### Start Node.js Backend
```powershell
cd Backend
npm run dev
```

---

## 4. Running Test Suites

Run from the repository root:
```powershell
# Run all unit tests, integration tests, and 20 Golden Evals:
& '.\ai\.venv\Scripts\pytest.exe' -c ai/pyproject.toml ai/tests -v

# Run only the 20 Golden Evals:
& '.\ai\.venv\Scripts\pytest.exe' -c ai/pyproject.toml ai/tests/evals/test_golden_evals.py -v

# Run code style & lint check (Ruff):
& '.\ai\.venv\Scripts\ruff.exe' check ai
```

---

## 5. Feature Flag & Instant Rollback

The Node.js backend features zero-risk instant rollback:
- **Enable Python AI microservice:** Set `AI_BACKEND=python` in `Backend/.env`.
- **Instant Rollback to legacy Node AI:** Change to `AI_BACKEND=node` in `Backend/.env` (no server restart required if using dynamic process env or restart nodemon).
- **Graceful Fallback:** Even if `AI_BACKEND=python`, if the Python service is offline or unreachable, the Node client catches the exception, logs a warning, and falls back to legacy Node logic without interrupting user requests.

---

## 6. Health Checks & Diagnostics

Check microservice health via HTTP:
```powershell
curl http://127.0.0.1:8001/v1/health
```
Response:
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "mode": "offline",
  "circuitBreaker": "closed",
  "model": "openai/gpt-oss-120b"
}
```

