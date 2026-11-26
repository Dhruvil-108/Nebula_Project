# Chapter 14: System Setup, Configuration & Deployment

**Document Reference:** `DOC-14-SETUP-DEPLOYMENT`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 14.1 System Prerequisites & Runtime Dependencies

Before initializing the Nebula HUB multi-tenant platform, the host development or production server must meet the runtime prerequisites listed in Table 14.1.

*Table 14.1: Host Environment Prerequisites.*

| Component | Minimum Version | Recommended Production Version | Purpose in Architecture |
|---|---|---|---|
| **Operating System** | Ubuntu 22.04 LTS / Windows 10+ / macOS Sonoma | Ubuntu 24.04 LTS / Debian 12 | Host OS for Node runtime and Python virtual environment. |
| **Node.js** | `v18.18.0 LTS` | `v20.12.0 LTS` | Event-driven runtime for Backend API and Vite build tools. |
| **Node Package Manager**| `npm v9.0.0` or `pnpm v8.0.0` | `npm v10.5.0` | Package resolution and dependency installation. |
| **Python** | `3.11.0` | `3.11.8` or `3.12.2` | Runtime for FastAPI AI microservice, PyMuPDF, and RapidOCR. |
| **Database Engine** | MongoDB `6.0` | MongoDB `7.0 Community` or Atlas Replica Set | Document persistence engine supporting multi-tenant indexes. |
| **Memory (RAM)** | 8 GB RAM | 16 GB RAM | Required to run MongoDB, Node.js, and local ONNX vision models. |
| **Storage (Disk)** | 10 GB Free Storage | 50 GB SSD | Accommodates node_modules, Python venv, and uploaded documents. |

---

## 14.2 Environment Variable Configuration Guide

Nebula HUB utilizes decoupled `.env` configuration files for the **Backend** and the **Python AI Microservice**. Never commit live credentials or secret keys to version control.

### 14.2.1 Node.js Backend Configuration (`Backend/.env`)

```ini
# ==============================================================================
# NEBULA HUB - BACKEND API GATEWAY ENVIRONMENT CONFIGURATION
# ==============================================================================

# Server Network & Host
PORT=5000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173

# Database Connectivity
MONGODB_URI=mongodb://127.0.0.1:27017/nebula_hub

# JWT Authentication Secrets (Generate using: node -e "console.log(crypto.randomBytes(32).toString('hex'))")
JWT_ACCESS_SECRET=your_32_byte_jwt_access_secret_hex
JWT_REFRESH_SECRET=your_32_byte_jwt_refresh_secret_hex
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
BCRYPT_ROUNDS=10

# Master Administration Portal Security (Platform Owner)
MASTER_ALLOWED_IPS=127.0.0.1,::1
MASTER_JWT_ACCESS_SECRET=your_master_jwt_access_secret_hex
MASTER_JWT_REFRESH_SECRET=your_master_jwt_refresh_secret_hex
MASTER_ACCESS_EXPIRES_IN=15m
MASTER_REFRESH_EXPIRES_IN=7d
TRUST_PROXY_HOPS=0

# External AI Cloud Provider (Groq Cloud LPU Acceleration)
GROQ_API_KEY=gsk_your_groq_cloud_api_key_here
GROQ_MODEL=openai/gpt-oss-120b

# Python AI Microservice Inter-Process Communication (IPC)
AI_BACKEND=python
AI_SERVICE_URL=http://127.0.0.1:8001
INTERNAL_API_KEY=your_shared_internal_ipc_secret_key
AI_TIMEOUT_MS=20000

# Transactional Corporate Email (SMTP Relay)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=notifications@yourdomain.com
SMTP_PASS=your_app_specific_smtp_password
EMAIL_FROM="Nebula Hub Operations" <notifications@yourdomain.com>
```

### 14.2.2 Python AI Microservice Configuration (`ai/.env`)

```ini
# ==============================================================================
# NEBULA HUB - PYTHON AI MICROSERVICE CONFIGURATION
# ==============================================================================

# Fast-API Service Listener
HOST=127.0.0.1
PORT=8001
DEBUG=false
ENVIRONMENT=development

# Inter-Service Authentication (Must match Backend INTERNAL_API_KEY)
INTERNAL_API_KEY=your_shared_internal_ipc_secret_key
AI_MODE=groq
AI_STRICT_MODE=true

# Groq Cloud Acceleration Engine
GROQ_API_KEY=gsk_your_groq_cloud_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
GROQ_FALLBACK_MODEL=llama-3.3-70b-versatile
GROQ_TIMEOUT_SECONDS=20
GROQ_COPILOT_TIMEOUT_SECONDS=30
GROQ_MAX_RETRIES=2

# Reliability & Circuit Breaker Thresholds
CIRCUIT_BREAKER_FAILURE_THRESHOLD=3
CIRCUIT_BREAKER_COOLDOWN_SECONDS=60
CACHE_TTL_SECONDS=86400
CACHE_MAX_ITEMS=1000

# Rate Limiting & Vision Thresholds
RATE_LIMIT_DAILY_CAP=1000
RATE_LIMIT_BURST_PER_MINUTE=60
OCR_CONFIDENCE_THRESHOLD=0.75
OCR_VISION_PROVIDER=rapidocr
```

---

## 14.3 Step-by-Step Installation & Execution Guide

### Step 1: Clone Repository & Verify Structure
```bash
git clone https://github.com/your-org/Nebula_Project.git
cd Nebula_Project
```

### Step 2: Initialize & Launch MongoDB
Ensure local MongoDB service is active on port 27017:
```bash
# On Linux (Ubuntu)
sudo systemctl start mongod
sudo systemctl status mongod

# On Windows
net start MongoDB
```

### Step 3: Install & Start Python AI Microservice
```bash
cd ai

# 1. Create Python virtual environment
python -m venv .venv

# 2. Activate virtual environment
# On Windows PowerShell:
.venv\Scripts\Activate.ps1
# On Linux/macOS:
source .venv/bin/activate

# 3. Upgrade pip and install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# 4. Copy environment template and configure secrets
cp .env.example .env
# Edit .env and supply GROQ_API_KEY and INTERNAL_API_KEY

# 5. Launch FastAPI via Uvicorn
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```
*Health verification:* Navigate to `http://127.0.0.1:8001/health` â€” expected output: `{"status": "healthy", "service": "nebula-ai"}`.

### Step 4: Install & Start Node.js Backend Gateway
Open a second terminal window:
```bash
cd Backend

# 1. Install Node dependencies
npm install

# 2. Configure environment file
cp .env.example .env
# Ensure MONGODB_URI, JWT secrets, and GROQ_API_KEY are configured

# 3. Launch Express server in hot-reload development mode
npm run dev
```
*Health verification:* Server starts on `http://localhost:5000`. Swagger API interactive documentation is accessible at `http://localhost:5000/api/v1/docs`.

### Step 5: Install & Start React Frontend SPA
Open a third terminal window:
```bash
cd Frontend

# 1. Install React and Vite dependencies
npm install

# 2. Launch Vite development server
npm run dev
```
*Access:* Open web browser at `http://localhost:5173`.

---

## 14.4 Database Seeding & Mock Data Generation

To populate the system with realistic multi-tenant demonstration data (leads, pipelines, candidates, job requisitions, items, warehouses, and expense categories), execute the built-in seeding scripts:

```bash
cd Backend

# 1. Seed comprehensive cross-module realistic enterprise dataset
node src/seed_realistic_data.js

# 2. Seed specialized inventory warehouses, items, and initial stock ledgers
node src/seed_inventory_data.js

# 3. Seed recruitment ATS pipeline showcase (requisitions, applicants, scorecards)
node src/seed_recruitment_showcase.js

# 4. Seed default RBAC permissions matrix across all 15 roles
node src/scripts/seedCrmPermissions.js
```

### Default Demonstration User Credentials (Post-Seeding)
- **Super Administrator:** `admin@pvf.com` / `Password123!`
- **Sales Representative:** `sales@pvf.com` / `Password123!`
- **Recruiter:** `recruiter@pvf.com` / `Password123!`
- **Finance Officer:** `finance@pvf.com` / `Password123!`
- **Warehouse Manager:** `warehouse@pvf.com` / `Password123!`

---

## 14.5 Troubleshooting & Common Issues

| Symptom / Error Message | Root Cause | Resolution Action |
|---|---|---|
| `MongoServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017` | Local MongoDB daemon is not running. | Execute `sudo systemctl start mongod` (Linux) or start MongoDB service from Windows Service Manager. |
| `[AiPythonClient] FetchError: connect ECONNREFUSED 127.0.0.1:8001` | Python FastAPI AI microservice is offline. | Ensure `uvicorn app.main:app --port 8001` is actively running inside the `ai/` virtual environment. |
| `TypeError: got an unexpected keyword argument 'reasoning_effort'` | Outdated or mismatched Groq SDK parameters. | Verify `ai/app/core/groq_client.py` uses `reasoning_format="hidden"`. |
| `401 Unauthorized: No access token provided` | Expired or missing Bearer token in request header. | Re-authenticate via `/login` to obtain a fresh access token; verify `Authorization: Bearer <token>` header. |
| `403 Forbidden: IP not in whitelist (masterIpGuard)` | Attempting to access `/api/v1/master` from an unauthorized IP. | Add client IP address to `MASTER_ALLOWED_IPS` inside `Backend/.env`. |
| `EPERM: operation not permitted` on npm build on Windows | Antivirus file lock or conflicting background terminal process. | Close competing Node processes (`Stop-Process -Name node`) and run terminal as Administrator. |
