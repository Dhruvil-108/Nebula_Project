# Chapter 4: Database Design & Data Architecture

**Document Reference:** `DOC-04-DATABASE-DESIGN`  
**Classification:** Academic Final-Year Project Report Specification  
**Database Engine:** MongoDB 6.0+ via Mongoose ODM 8.4  
**Total Collections / Models:** 110+ Structured Schemas  
**System Name:** Nebula HUB  

---

## 4.1 System-Wide Entity-Relationship Architecture

Nebula HUB stores all tenant data in a single logical MongoDB database where collections maintain referential integrity through standard MongoDB `ObjectId` references (`ref`). Figure 4.1 illustrates the core domain relationships connecting the foundational enterprise entities.

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "employs"
    ORGANIZATION ||--o{ PERMISSION : "configures"
    ORGANIZATION ||--o{ AUDIT_LOG : "generates"
    
    ORGANIZATION ||--o{ LEAD : "owns"
    ORGANIZATION ||--o{ COMPANY : "maintains"
    COMPANY ||--o{ CONTACT : "associates"
    COMPANY ||--o{ DEAL : "conducts"
    DEAL ||--o{ QUOTE : "prices"
    QUOTE ||--o{ SALES_ORDER : "confirms"
    SALES_ORDER ||--o{ INVOICE : "bills"
    
    ORGANIZATION ||--o{ REQUISITION : "authorizes"
    REQUISITION ||--o{ JOB_OPENING : "publishes"
    JOB_OPENING ||--o{ APPLICATION : "receives"
    CANDIDATE ||--o{ APPLICATION : "submits"
    APPLICATION ||--o{ INTERVIEW : "schedules"
    INTERVIEW ||--o{ SCORECARD : "evaluates"
    APPLICATION ||--o{ JOB_OFFER : "issues"
    JOB_OFFER ||--o| EMPLOYEE : "converts_to"
    
    ORGANIZATION ||--o{ EMPLOYEE : "retains"
    EMPLOYEE ||--o{ ATTENDANCE_RECORD : "punches"
    EMPLOYEE ||--o{ LEAVE_REQUEST : "submits"
    EMPLOYEE ||--o{ PAYSLIP : "receives"
    
    EMPLOYEE ||--o{ EXPENSE_CLAIM : "files"
    EXPENSE_CLAIM }o--|| EXPENSE_CATEGORY : "categorized_by"
    EXPENSE_CLAIM }o--o| PAYMENT_BATCH : "cleared_via"
    
    ORGANIZATION ||--o{ ITEM : "catalogs"
    ITEM ||--o{ STOCK_LEDGER : "transacts"
    WAREHOUSE ||--o{ STOCK_LEDGER : "stores"
    SUPPLIER ||--o{ PURCHASE_ORDER : "fulfills"
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT_NOTE : "receives"
    GOODS_RECEIPT_NOTE ||--o{ STOCK_LEDGER : "posts"
    
    ORGANIZATION ||--o{ AI_RUN : "invokes"
```

*Figure 4.1: Unified Cross-Module Entity-Relationship Diagram of Nebula HUB.*

---

## 4.2 Module-Specific Entity Relationship Models

### 4.2.1 CRM & Sales Pipeline Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ LEAD : scopes
    ORGANIZATION ||--o{ COMPANY : scopes
    ORGANIZATION ||--o{ PIPELINE : defines
    PIPELINE ||--o{ PIPELINE_STAGE : contains
    
    COMPANY ||--o{ CONTACT : employs
    COMPANY ||--o{ DEAL : conducts
    CONTACT ||--o{ DEAL : participates
    PIPELINE_STAGE ||--o{ DEAL : classifies
    
    DEAL ||--o{ QUOTE : configures
    QUOTE ||--o{ SALES_ORDER : executes
    SALES_ORDER ||--o{ INVOICE : bills
    
    DEAL ||--o{ TICKET : originates
    DEAL ||--o{ ACTIVITY : logs
```

*Figure 4.2: CRM & Sales Pipeline Entity Relationships.*

### 4.2.2 Recruitment & ATS Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ REQUISITION : approves
    REQUISITION ||--o{ JOB_OPENING : creates
    JOB_OPENING ||--o{ APPLICATION : attracts
    CANDIDATE ||--o{ APPLICATION : submits
    
    APPLICATION ||--o{ INTERVIEW : conducts
    INTERVIEW ||--o{ SCORECARD : records
    APPLICATION ||--o| JOB_OFFER : extends
    APPLICATION ||--o| EEO_SURVEY : captures
    
    JOB_OFFER ||--o| EMPLOYEE : provisions
```

*Figure 4.3: Recruitment & Applicant Tracking System Entity Relationships.*

### 4.2.3 Expenses & Spend Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ DEPARTMENT_BUDGET : allocates
    ORGANIZATION ||--o{ EXPENSE_POLICY : enforces
    USER ||--o{ EXPENSE_CLAIM : incurs
    
    EXPENSE_CLAIM ||--o{ RECEIPT : attaches
    EXPENSE_CLAIM }o--|| EXPENSE_CATEGORY : classifies
    EXPENSE_CLAIM }o--o| TRAVEL_REQUEST : reconciles
    EXPENSE_CLAIM }o--o| PAYMENT_BATCH : clears
```

*Figure 4.4: Expenses & Spend Management Entity Relationships.*

### 4.2.4 Inventory, Warehousing & Procurement Schema Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ WAREHOUSE : owns
    WAREHOUSE ||--o{ WAREHOUSE_ZONE : subdivides
    WAREHOUSE_ZONE ||--o{ WAREHOUSE_BIN : locates
    
    ORGANIZATION ||--o{ ITEM : catalogs
    ITEM }o--|| ITEM_CATEGORY : groups
    ITEM ||--o{ STOCK_BATCH : produces
    ITEM ||--o{ STOCK_SERIAL : tracks
    
    STOCK_LEDGER }o--|| ITEM : alters
    STOCK_LEDGER }o--|| WAREHOUSE : targets
    
    PURCHASE_REQUISITION ||--o| PURCHASE_ORDER : generates
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT_NOTE : fulfills
    GOODS_RECEIPT_NOTE ||--o{ STOCK_LEDGER : commits
    GOODS_RECEIPT_NOTE ||--o{ SUPPLIER_INVOICE : bills
```

*Figure 4.5: Inventory, Warehouse Bins & Procurement Lifecycle Relationships.*

---

## 4.3 Comprehensive Data Dictionary

### 4.3.1 Core Multi-Tenant Platform Schemas

#### Collection: `organizations` (`Organization.js`)
Stores enterprise tenant accounts. Every business record in the system references this primary key.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique organization identifier. |
| `name` | String | Required, Trimmed | Legal business or company name. |
| `slug` | String | Required, Unique, Lowercase | URL-safe tenant subdomain slug (e.g., `pvf-pvt-ltd`). |
| `domain` | String | Optional, Lowercase | Corporate email domain (e.g., `pvf.com`). |
| `industry` | String | Required, Trimmed | Industry vertical (e.g., `Photography`, `Software`). |
| `plan` | String | Enum: `free`, `starter`, `growth`, `enterprise` | Subscription tier dictating quotas. Default: `starter`. |
| `isSuspended` | Boolean | Default: `false`, Indexed | Platform administrative kill-switch flag. |
| `suspendedReason` | String | Optional | Administrative justification if suspended. |
| `settings` | Object | Nested | Organization preferences (currency, timezone, date format). |
| `createdAt` | Date | Auto Timestamp | Record creation timestamp. |
| `updatedAt` | Date | Auto Timestamp | Record update timestamp. |

#### Collection: `users` (`User.js`)
Stores authenticated corporate user accounts scoped to an organization.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique user account identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant ownership scope. |
| `email` | String | Required, Unique per Org, Lowercase | Corporate login email address. |
| `passwordHash` | String | Required | Salted bcrypt hash of account password. |
| `fullName` | String | Required, Trimmed | Full display name of the user. |
| `role` | String | Required, Enum: 15 Roles | System role identifier (`super_admin`, `sales`, etc.). |
| `status` | String | Enum: `active`, `invited`, `disabled` | User account lifecycle state. Default: `active`. |
| `twoFactorSecret`| String | Optional | Base32 TOTP secret string for 2FA. |
| `isTwoFactorEnabled`| Boolean | Default: `false` | Flag indicating active 2FA enforcement. |
| `profilePhotoUrl`| String | Optional | URL or relative path to stored avatar image. |
| `lastLoginAt` | Date | Optional | Timestamp of most recent successful session. |

---

### 4.3.2 CRM & Pipeline Schemas

#### Collection: `deals` (`Deal.js`)
Represents an active sales opportunity moving through the pipeline.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique deal identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `pipelineId` | ObjectId | Ref: `Pipeline`, Indexed | Associated pipeline board. |
| `dealName` | String | Required, Trimmed | Opportunity title (e.g., `Annual SaaS License`). |
| `companyId` | ObjectId | Ref: `Company`, Indexed | Prospective enterprise account. |
| `contactId` | ObjectId | Ref: `Contact` | Primary client decision-maker contact. |
| `amount` | Number | Required, Min: 0 | Total deal revenue valuation in tenant currency. |
| `probability` | Number | Required, Range: 0â€“100 | Subjective win probability percentage. |
| `stage` | String | Required, Indexed | Current stage key (`new`, `qualified`, `proposal`, etc.). |
| `expectedCloseDate`| Date | Optional | Target closing milestone date. |
| `salesperson` | ObjectId | Ref: `User`, Indexed | Assigned deal owner account. |
| `lostReason` | String | Optional | Disqualification reason if moved to `lost` stage. |
| `competitor` | String | Optional | Competitor lost to (if applicable). |
| `stageHistory` | Array | Nested `[StageHistorySchema]` | Dwell-time audit log of past stage movements. |

#### Collection: `leads` (`Lead.js`)
Tracks raw prospective inbound interest prior to qualification.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique lead record identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `leadName` | String | Required, Trimmed | Prospective lead contact name. |
| `company` | String | Optional, Trimmed | Stated company organization. |
| `email` | String | Optional, Lowercase | Contact email. |
| `phone` | String | Optional | Direct telephone number. |
| `source` | String | Enum: `website`, `referral`, `cold_call`, `social`, `event`, `other` | Inbound channel origin. |
| `status` | String | Enum: `new`, `contacted`, `qualified`, `converted`, `disqualified` | Lead lifecycle state. |
| `score` | Number | Optional, Range: 0â€“100 | AI-computed qualification score. |
| `convertedDealId`| ObjectId | Ref: `Deal`, Optional | Pointer to resulting deal if converted. |

---

### 4.3.3 Recruitment & ATS Schemas

#### Collection: `candidates` (`Candidate.js`)
Represents a job applicant in the talent acquisition system.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique candidate identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `candidateCode` | String | Required, Unique per Org | Formatted code (e.g., `CAN-2026-0042`). |
| `fullName` | String | Required, Trimmed | Applicant legal name. |
| `email` | String | Required, Lowercase | Candidate email address. |
| `phone` | String | Optional | Mobile contact number. |
| `currentCompany` | String | Optional | Current employer. |
| `totalExperienceYears`| Number | Min: 0 | Total years of relevant work experience. |
| `skills` | Array | `[String]` | Extracted skill tags (e.g., `["React", "Node.js"]`). |
| `resumeUrl` | String | Optional | S3/Local storage path to uploaded resume. |
| `stage` | String | Enum: `applied`, `screening`, `interview`, `scorecard`, `offer`, `hired`, `rejected` | Active pipeline stage. |
| `rating` | Number | Default: 0, Max: 5 | Human interviewer composite rating. |
| `aiScore` | Number | Optional, Range: 0â€“100 | Automated LLM resume-job match score. |

#### Collection: `joboffers` (`JobOffer.js`)
Records formal employment offers and digital signature audit trails.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique offer letter identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `candidateId` | ObjectId | Required, Ref: `Candidate` | Recipient candidate. |
| `jobOpeningId` | ObjectId | Required, Ref: `JobOpening` | Associated job requisition opening. |
| `offeredSalary` | Number | Required, Min: 0 | Annual base CTC compensation offered. |
| `joiningDate` | Date | Required | Formal start date of employment. |
| `status` | String | Enum: `draft`, `approved`, `sent`, `accepted`, `rejected`, `expired` | Offer lifecycle status. |
| `signatureData` | String | Optional | Base64 visual mouse/canvas signature string. |
| `signedAt` | Date | Optional | Timestamp of candidate signature execution. |
| `signerIpAddress`| String | Optional | Network IP address of candidate during signing. |
| `documentHash` | String | Optional | Cryptographic SHA-256 hash of offer PDF content. |

---

### 4.3.4 Expenses & Spend Management Schemas

#### Collection: `expenseclaims` (`ExpenseClaim.js`)
Itemized employee corporate expenditure requests.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique claim identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `claimNumber` | String | Required, Unique per Org | Formatted ID (e.g., `EXP-2026-0182`). |
| `employeeId` | ObjectId | Required, Ref: `User`, Indexed | Submitting employee account. |
| `categoryId` | ObjectId | Required, Ref: `ExpenseCategory` | Expense type (e.g., Travel, Meals). |
| `amount` | Number | Required, Min: 0 | Total requested reimbursement amount. |
| `currency` | String | Required, Default: `USD` | ISO 4217 transaction currency code. |
| `convertedAmount`| Number | Required | Base currency equivalent via FX service. |
| `status` | String | Enum: `draft`, `submitted`, `approved`, `rejected`, `reimbursed` | Approval workflow state. |
| `approverId` | ObjectId | Ref: `User` | Manager/Finance officer who authorized claim. |
| `paymentBatchId`| ObjectId | Ref: `PaymentBatch`, Optional | Associated bulk disbursement clearing batch. |
| `policyViolations`| Array | `[String]` | System-flagged corporate policy warnings. |

---

### 4.3.5 Inventory, Warehousing & Procurement Schemas

#### Collection: `items` (`Item.js`)
Master catalog of raw materials, assemblies, and finished stock.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique catalog item identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `sku` | String | Required, Unique per Org, Upper | Stock Keeping Unit (e.g., `ELEC-RES-001`). |
| `name` | String | Required, Trimmed | Product name or description. |
| `categoryId` | ObjectId | Ref: `ItemCategory` | Product hierarchy grouping. |
| `unitOfMeasure` | String | Required (e.g., `PCS`, `KG`, `LTR`) | Inventory counting unit. |
| `currentStock` | Number | Required, Default: 0 | Aggregated physical quantity on hand. |
| `reorderPoint` | Number | Required, Min: 0 | Threshold triggering automatic purchase alert. |
| `valuationMethod`| String | Enum: `FIFO`, `WAC`, `STANDARD` | Cost accounting calculation method. |
| `standardCost` | Number | Required, Min: 0 | Baseline standard purchase price per unit. |

#### Collection: `stockledgers` (`StockLedger.js`)
Immutable double-entry transaction ledger of all inventory movements.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique ledger entry identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant scope identifier. |
| `itemId` | ObjectId | Required, Ref: `Item`, Indexed | Transacted inventory item. |
| `warehouseId` | ObjectId | Required, Ref: `Warehouse` | Location affected. |
| `transactionType`| String | Enum: `RECEIPT`, `ISSUE`, `TRANSFER`, `SCRAP`, `ADJUSTMENT` | Movement category. |
| `quantity` | Number | Required (Positive or Negative) | Net physical change (+ inward, - outward). |
| `balanceAfter` | Number | Required | Reconciled running balance after movement. |
| `unitCost` | Number | Required, Min: 0 | Purchase/production cost per unit transacted. |
| `referenceDoc` | String | Required (e.g., `PO-2026-0012`) | Document authorizing movement. |
| `createdAt` | Date | Auto Timestamp, Indexed | Immutable posting timestamp. |

---

### 4.3.6 Artificial Intelligence Telemetry Schema

#### Collection: `airuns` (`AiRun.js`)
Immutable audit log recording every cognitive inference invocation across modules.

| Field Name | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Unique telemetry run identifier. |
| `organizationId` | ObjectId | Required, Ref: `Organization`, Indexed | Tenant billing account. |
| `userId` | ObjectId | Ref: `User`, Optional | Invoking user identity. |
| `module` | String | Required, Enum: `crm`, `recruitment`, `expenses`, `inventory`, `analytics` | Business engine context. |
| `task` | String | Required (e.g., `lead_score`, `resume_parse`) | Exact feature identifier. |
| `provider` | String | Required (e.g., `groq`, `rapidocr`) | Executing backend engine. |
| `model` | String | Required (e.g., `openai/gpt-oss-120b`) | Specific model version string. |
| `latencyMs` | Number | Required, Min: 0 | Round-trip execution time in milliseconds. |
| `tokensIn` | Number | Default: 0 | Prompt input tokens consumed. |
| `tokensOut` | Number | Default: 0 | Generated completion tokens consumed. |
| `status` | String | Enum: `success`, `error`, `fallback` | Invocation outcome status. |
| `errorMessage` | String | Optional | Upstream error text if invocation failed. |
| `costUsd` | Number | Default: 0 | Estimated financial cost in USD. |
| `createdAt` | Date | Auto Timestamp, Indexed | Invocation timestamp. |

---

## 4.4 Indexing Strategy & Performance Tuning

To maintain sub-10ms query execution across collections containing millions of records, the following compound indexing rules are programmatically enforced:

1. **Multi-Tenant Partition Indexing:**
   - Every collection prefixes indexes with `organizationId`:
     - `db.deals.createIndex({ organizationId: 1, stage: 1, expectedCloseDate: 1 })`
     - `db.candidates.createIndex({ organizationId: 1, stage: 1, createdAt: -1 })`
     - `db.stockledgers.createIndex({ organizationId: 1, itemId: 1, createdAt: -1 })`
2. **Unique Composite Constraints:**
   - To prevent duplicate entities within a single tenant while allowing cross-tenant identical strings:
     - `db.items.createIndex({ organizationId: 1, sku: 1 }, { unique: true })`
     - `db.permissions.createIndex({ organizationId: 1, role: 1, module: 1 }, { unique: true })`
     - `db.users.createIndex({ organizationId: 1, email: 1 }, { unique: true })`
3. **Telemetry & Audit Time-Series Indexing:**
   - `db.airuns.createIndex({ organizationId: 1, createdAt: -1, task: 1 })`
   - `db.auditlogs.createIndex({ organizationId: 1, timestamp: -1 })`
