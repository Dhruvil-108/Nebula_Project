# Chapter 5: Comprehensive API Reference

**Document Reference:** `DOC-05-API-REFERENCE`  
**Classification:** Academic Final-Year Project Report Specification  
**Architecture:** RESTful JSON over HTTP/HTTPS with OpenAPI 3.0 Documentation  
**Base URL:** `/api/v1`  
**System Name:** Nebula HUB  

---

## 5.1 Global API Standards & Protocols

### 5.1.1 Authentication & Request Headers
All protected endpoints require a valid Bearer JSON Web Token (JWT) in the `Authorization` HTTP header:
```http
Authorization: Bearer <JWT_ACCESS_TOKEN>
Content-Type: application/json
```
Public endpoints (e.g., candidate career portal, candidate digital offer signing, organization registration, and user login) do not require authorization headers.

### 5.1.2 Standard Error Response Envelope
Every error response returned by the Express gateway conforms to a uniform JSON structure:
```json
{
  "error": "A descriptive error message explaining the failure condition.",
  "code": "OPTIONAL_ERROR_CODE",
  "details": [
    {
      "field": "amount",
      "message": "Amount must be greater than zero."
    }
  ]
}
```

### 5.1.3 Standard HTTP Status Codes
- `200 OK`: Request succeeded and returned requested data.
- `201 Created`: Resource successfully created (e.g., new lead, candidate, claim).
- `400 Bad Request`: Input validation failed (Zod / Mongoose validation error).
- `401 Unauthorized`: Missing, expired, or invalid JWT bearer token.
- `403 Forbidden`: Insufficient role permissions or organization suspended.
- `404 Not Found`: Target entity or route does not exist.
- `409 Conflict`: Duplicate key conflict (e.g., email or SKU already exists).
- `429 Too Many Requests`: Rate limit threshold exceeded.
- `500 Internal Server Error`: Unhandled server exception.
- `503 Service Unavailable`: Upstream dependency unavailable (e.g., Groq API timeout).

### 5.1.4 Pagination, Sorting & Filtering Conventions
List endpoints support standardized query parameters:
- `page`: Page index (1-based, default: `1`).
- `limit`: Number of items per page (default: `20`, maximum: `100`).
- `sortBy`: Field name to sort by (default: `createdAt`).
- `sortOrder`: Direction (`asc` or `desc`, default: `desc`).
- `search`: Case-insensitive text search string.

---

## 5.2 Authentication & User Management API

Mounted at `/api/v1/auth` and `/api/v1/users`.

| Method | Endpoint Route | Auth / Role Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `POST` | `/auth/signup` | Public | `{ name, email, password, slug, industry }` | `201 Created` `{ organization, user, token }` | Register new organization tenant and super admin. |
| `POST` | `/auth/login` | Public | `{ email, password }` | `200 OK` `{ user, token, requires2FA }` | Authenticate user credentials and issue JWT. |
| `POST` | `/auth/2fa/verify` | Public | `{ email, otpToken, tempSessionToken }` | `200 OK` `{ user, token }` | Validate TOTP 6-digit pin during login. |
| `POST` | `/auth/2fa/setup` | `requireAuth` | None | `200 OK` `{ qrCodeUrl, secret }` | Provision new TOTP authenticator secret. |
| `POST` | `/auth/2fa/enable` | `requireAuth` | `{ token }` | `200 OK` `{ success: true }` | Confirm and enforce 2FA on account. |
| `POST` | `/auth/refresh` | Public | `{ refreshToken }` | `200 OK` `{ token }` | Exchange valid refresh token for access token. |
| `POST` | `/auth/invite` | `admin`, `super_admin` | `{ email, role, fullName }` | `201 Created` `{ inviteToken, inviteUrl }` | Send signed cryptographic invite email. |
| `POST` | `/auth/accept-invite` | Public | `{ token, password, fullName }` | `200 OK` `{ user, token }` | Complete user account onboarding from invite. |
| `GET` | `/users/me` | `requireAuth` | None | `200 OK` `{ user, organization }` | Retrieve active session profile and permissions. |
| `PUT` | `/users/profile` | `requireAuth` | `{ fullName, phone, avatarUrl }` | `200 OK` `{ user }` | Update personal account profile details. |

---

## 5.3 Customer Relationship Management (CRM) API

Mounted at `/api/v1/crm`. Protected by `requireModuleAccess('crm', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/crm/leads` | `view` | Query: `?status=&source=&page=` | `200 OK` `{ leads: [], total, page }` | List tenant leads with pagination. |
| `POST` | `/crm/leads` | `create` | `{ leadName, company, email, phone, source }` | `201 Created` `{ lead }` | Create new prospective lead record. |
| `POST` | `/crm/leads/:id/convert`| `edit` | `{ dealName, amount, pipelineId, stage }` | `200 OK` `{ contact, company, deal }` | Convert lead into Contact, Company & Deal. |
| `GET` | `/crm/pipelines` | `view` | None | `200 OK` `{ pipelines: [] }` | Fetch sales pipelines and stages. |
| `GET` | `/crm/pipeline/:id` | `view` | None | `200 OK` `{ columns: { stage: [deals] } }` | Fetch Kanban deal card matrix by stage. |
| `POST` | `/crm/deals` | `create` | `{ dealName, companyId, amount, stage, probability }` | `201 Created` `{ deal }` | Create new sales deal in pipeline. |
| `PATCH`| `/crm/deals/:id/stage` | `edit` | `{ toStage, fromStage, lostReason, competitor }` | `200 OK` `{ deal }` | Drag deal card to target stage. |
| `POST` | `/crm/quotes` | `create` | `{ dealId, items: [{ product, qty, price, discount }] }` | `201 Created` `{ quote }` | Generate formal CPQ customer quote. |
| `GET` | `/crm/quotes/:id/pdf` | `view` | None | `200 OK` `application/pdf` | Stream vector PDF quote document. |
| `POST` | `/crm/ai/lead-score` | `view` | `{ leadId }` | `200 OK` `{ score, grade, factors }` | Execute Groq AI lead qualification scoring. |
| `POST` | `/crm/ai/deal-risk` | `view` | `{ dealId }` | `200 OK` `{ winProbability, healthScore, flags }` | Execute Groq AI deal risk and stalled audit. |
| `POST` | `/crm/ai/next-best-action`| `view` | `{ entityType, entityId }` | `200 OK` `{ action, priority, due, why }` | Generate context-aware next sales task. |
| `POST` | `/crm/ai/notes-extract` | `create` | `{ rawNotes, dealId }` | `200 OK` `{ summary, tasks, stageChange }` | Parse raw unstructured meeting notes. |
| `POST` | `/crm/ai/email-draft` | `view` | `{ recipientId, intent, context }` | `200 OK` `{ subject, body, cta }` | Generate personalized outreach email draft. |
| `POST` | `/crm/ai/search` | `view` | `{ query }` | `200 OK` `{ scopedFilter, matchedRecords }` | Execute natural language "Ask CRM" query. |

---

## 5.4 Recruitment & Applicant Tracking System (ATS) API

Mounted at `/api/v1/recruitment`. Protected by `requireModuleAccess('recruitment', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/recruitment/requisitions`| `view` | Query: `?status=&dept=` | `200 OK` `{ requisitions: [] }` | List hiring manpower requisitions. |
| `POST`| `/recruitment/requisitions`| `create` | `{ title, departmentId, headcount, salaryRange }` | `201 Created` `{ requisition }` | Submit new manpower hiring request. |
| `PATCH`| `/recruitment/requisitions/:id/approve`| `approve` | `{ status: "approved", remarks }` | `200 OK` `{ requisition }` | Authorize hiring budget requisition. |
| `GET` | `/recruitment/jobs` | `view` | None | `200 OK` `{ jobs: [] }` | List job openings with applicant metrics. |
| `POST`| `/recruitment/jobs` | `create` | `{ title, description, skills, location, type }` | `201 Created` `{ job }` | Publish job vacancy opening. |
| `GET` | `/recruitment/candidates` | `view` | Query: `?jobOpeningId=&stage=` | `200 OK` `{ candidates: [] }` | List applicants by job and stage. |
| `POST`| `/recruitment/candidates` | `create` | `{ fullName, email, phone, jobOpeningId, resumeUrl }` | `201 Created` `{ candidate }` | Ingest candidate into pipeline. |
| `PATCH`| `/recruitment/candidates/:id/stage`| `edit` | `{ toStage, note }` | `200 OK` `{ candidate }` | Advance candidate through hiring stages. |
| `POST`| `/recruitment/interviews` | `create` | `{ candidateId, interviewers: [], date, format }` | `201 Created` `{ interview }` | Schedule candidate interview round. |
| `POST`| `/recruitment/scorecards` | `create` | `{ interviewId, ratings: {}, recommendation, notes }`| `201 Created` `{ scorecard }` | Submit sealed interview evaluation. |
| `POST`| `/recruitment/offers` | `create` | `{ candidateId, offeredSalary, joiningDate, benefits }`| `201 Created` `{ offer }` | Generate formal PDF employment offer. |
| `POST`| `/recruitment/offers/:id/bridge-hrms`| `approve` | `{ offerId }` | `200 OK` `{ employeeId, user }` | Bridge signed candidate to HRMS Employee. |
| `POST`| `/recruitment/public/careers/:orgSlug/apply`| Public | Multipart: Resume PDF + Form Fields | `201 Created` `{ applicationId }` | External public careers job application. |
| `POST`| `/recruitment/public/offers/:token/sign`| Public | `{ signatureData, signerIp }` | `200 OK` `{ signed: true, documentHash }`| Candidate digital mouse/touch e-signature. |
| `POST`| `/recruitment/ai/resume-parser` | `create` | `{ resumeText, fileUrl }` | `200 OK` `{ skills, experience, education }` | Extract candidate entities via PyMuPDF/LLM. |
| `POST`| `/recruitment/ai/candidate-match` | `view` | `{ candidateId, jobOpeningId }` | `200 OK` `{ matchScore, gaps, rationale }` | Score candidate profile against job spec. |
| `POST`| `/recruitment/ai/jd-synthesize` | `create` | `{ title, department, level, mustHaves }` | `200 OK` `{ completeJd, salaryBand }` | Synthesize professional job description. |

---

## 5.5 Expenses & Spend Management API

Mounted at `/api/v1/expenses`. Protected by `requireModuleAccess('expenses', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/expenses/claims` | `view` | Query: `?status=&category=&mine=` | `200 OK` `{ claims: [], total }` | List expense claims with filters. |
| `POST`| `/expenses/claims` | `create` | `{ categoryId, amount, currency, receiptUrl, description }` | `201 Created` `{ claim }` | Submit new expense reimbursement. |
| `PATCH`| `/expenses/claims/:id/approve`| `approve` | `{ status: "approved" | "rejected", remarks }` | `200 OK` `{ claim }` | Manager/Finance claim approval. |
| `GET` | `/expenses/categories` | `view` | None | `200 OK` `{ categories: [] }` | List corporate expense categories. |
| `POST`| `/expenses/budgets` | `manage_settings` | `{ departmentId, fiscalYear, monthlyLimit }` | `201 Created` `{ budget }` | Allocate departmental spend budget. |
| `POST`| `/expenses/payment-batches`| `export` | `{ claimIds: [], paymentMethod: "ACH" }` | `201 Created` `{ batch, csvExportUrl }` | Group approved claims for disbursement. |
| `POST`| `/expenses/ai/scan-receipt` | `create` | Multipart image / base64 receipt | `200 OK` `{ merchant, date, amount, tax }` | RapidOCR / ONNX receipt data extraction. |
| `POST`| `/expenses/ai/parse-nl` | `create` | `{ naturalText: "Spent $45 on lunch yesterday" }` | `200 OK` `{ itemizedClaim }` | Natural language text-to-claim parser. |

---

## 5.6 Inventory, SCM & Procurement API

Mounted at `/api/v1/inventory`. Protected by `requireModuleAccess('inventory', action)`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/inventory/items` | `view` | Query: `?category=&lowStock=true` | `200 OK` `{ items: [], total }` | List inventory catalog items. |
| `POST`| `/inventory/items` | `create` | `{ sku, name, categoryId, uom, reorderPoint, cost }`| `201 Created` `{ item }` | Register new catalog SKU item. |
| `GET` | `/inventory/warehouses` | `view` | None | `200 OK` `{ warehouses: [] }` | List storage warehouses and zones. |
| `POST`| `/inventory/movements` | `create` | `{ itemId, warehouseId, type, quantity, refDoc }` | `201 Created` `{ movement, balance }`| Post stock movement to StockLedger. |
| `GET` | `/inventory/movements/ledger`| `view`| Query: `?itemId=&warehouseId=&startDate=` | `200 OK` `{ ledgerEntries: [] }` | Retrieve double-entry stock audit ledger. |
| `GET` | `/inventory/procurement/orders`| `view`| Query: `?status=&supplierId=` | `200 OK` `{ orders: [] }` | List purchase orders. |
| `POST`| `/inventory/procurement/orders`| `create`| `{ supplierId, items: [{ itemId, qty, rate }] }` | `201 Created` `{ purchaseOrder }` | Issue formal purchase order. |
| `POST`| `/inventory/procurement/grn` | `create` | `{ purchaseOrderId, receivedItems: [{ itemId, qty }] }`| `201 Created` `{ grn }` | Process Goods Receipt Note & add stock. |
| `POST`| `/inventory/ai/forecast` | `view` | `{ itemId, lookbackDays: 90, horizonDays: 30 }` | `200 OK` `{ forecast, stockoutDate, reorderQty }`| Execute time-series demand forecasting. |
| `POST`| `/inventory/ai/requisition-builder`| `create`| `{ forecastResults: [] }` | `201 Created` `{ purchaseRequisition }` | Convert stock forecast into formal PR. |

---

## 5.7 Human Resource Management (HRMS) API

Mounted at `/api/v1/hr`, `/api/v1/attendance`, and `/api/v1/leaves`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/hr/employees` | `view` | Query: `?department=&status=` | `200 OK` `{ employees: [] }` | List employee master directory. |
| `POST`| `/hr/employees` | `create` | `{ personalInfo, jobDetails, salaryStructure }` | `201 Created` `{ employee }` | Provision new employee record. |
| `POST`| `/attendance/punch` | `create` | `{ punchType: "IN" | "OUT", ipAddress }` | `200 OK` `{ record }` | Record daily clock-in/out timestamp. |
| `GET` | `/attendance/my-records` | `view` | Query: `?month=11&year=2026` | `200 OK` `{ records: [] }` | Employee personal attendance history. |
| `POST`| `/attendance/regularize` | `create` | `{ date, requestedIn, requestedOut, reason }` | `201 Created` `{ regularization }` | Submit attendance punch correction. |
| `GET` | `/leaves/balances` | `view` | None | `200 OK` `{ balances: { paid, sick, casual } }` | Retrieve employee leave balances. |
| `POST`| `/leaves/apply` | `create` | `{ leaveTypeId, startDate, endDate, reason }` | `201 Created` `{ leaveRequest }` | Submit formal leave request. |
| `PATCH`| `/leaves/:id/approve` | `approve` | `{ status: "approved" | "rejected", remarks }` | `200 OK` `{ leaveRequest }` | Manager leave authorization. |
| `POST`| `/hr/payroll/run` | `manage_settings` | `{ month: 11, year: 2026, employeeIds: [] }` | `201 Created` `{ payrollRun, payslips }`| Process monthly organization payroll. |

---

## 5.8 Unified Cross-Module Analytics & Telemetry API

Mounted at `/api/v1/analytics`. Protected by `requireModuleAccess('analytics', 'view')`.

| Method | Endpoint Route | Action Gate | Request Body Summary | Response / Status | Purpose |
|---|---|---|---|---|---|
| `GET` | `/analytics/overview` | `view` | Query: `?timeframe=30d` | `200 OK` `{ revenue, headcount, spend, stock }` | Executive cross-engine business intelligence. |
| `GET` | `/analytics/ai-telemetry` | `view` | Query: `?module=&timeframe=` | `200 OK` `{ calls, tokens, cost, latencyP95 }` | Real-time AI operational telemetry. |
| `POST`| `/analytics/ai-brief` | `view` | `{ timeframe: "last_30_days" }` | `200 OK` `{ executiveBrief, highlights, risks }` | Generate Groq C-level performance narrative. |
| `GET` | `/analytics/export` | `export` | Query: `?dataset=crm&format=csv` | `200 OK` `text/csv` attachment | Bulk CSV export of business datasets. |
