# Nebula HUB — Database Design & Entity-Relationship (ER) Architecture

**Document Reference:** `NEBULA-DB-ERD-2026`  
**Classification:** Academic Final-Year B.Tech Capstone Project Technical Database Specification  
**Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**System Name:** Nebula HUB — Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
**Database Engine:** MongoDB 6.0+ Community Server / MongoDB Atlas Replica Set  
**Object-Document Mapper:** Mongoose ODM v8.4+  
**Total Collections / Models:** 110+ Structured Schemas  
**Author:** Senior Software Architect & Technical Documentation Lead  

---

## 1. Database Overview & Data Architecture

Nebula HUB utilizes a **shared-database, shared-schema logical multi-tenancy data model** powered by MongoDB. 

### Core Database Architecture Principles
1. **Universal Tenant Scoping:** Every single business document contains a strictly required, indexed `organizationId` referencing the root `Organization` collection. 
2. **Referential Integrity via BSON ObjectIds:** Although MongoDB is a document database, entity associations are formally structured using BSON `ObjectId` references (`ref`), allowing controlled Mongoose population (`.populate()`) and strict relational consistency.
3. **Double-Entry Financial & Inventory Ledgers:** Financial transactions (Expense Reimbursements) and physical inventory changes (Stock Movements) write immutable entries to transactional ledgers (`StockLedger`, `LeaveLedger`), preventing state drift.
4. **Document Immutability for Audit Compliance:** Evidentiary collections (`AuditLog`, `AiRun`, `StockLedger`, `JobOffer` post-signing) are append-only.

---

## 2. Master System-Wide Entity-Relationship (ER) Diagram

Figure 1 illustrates the unified, high-level Entity-Relationship Diagram connecting all major enterprise domains.

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "employs"
    ORGANIZATION ||--o{ PERMISSION : "configures"
    ORGANIZATION ||--o{ AUDIT_LOG : "records"
    ORGANIZATION ||--o{ AI_RUN : "invokes"
    
    ORGANIZATION ||--o{ LEAD : "captures"
    ORGANIZATION ||--o{ COMPANY : "manages"
    COMPANY ||--o{ CONTACT : "employs"
    COMPANY ||--o{ DEAL : "participates_in"
    CONTACT ||--o{ DEAL : "negotiates"
    DEAL ||--o{ QUOTE : "prices"
    QUOTE ||--o{ SALES_ORDER : "confirms"
    SALES_ORDER ||--o{ INVOICE : "bills"
    DEAL ||--o{ TICKET : "originates"
    
    ORGANIZATION ||--o{ REQUISITION : "approves"
    REQUISITION ||--o{ JOB_OPENING : "publishes"
    JOB_OPENING ||--o{ APPLICATION : "receives"
    CANDIDATE ||--o{ APPLICATION : "submits"
    APPLICATION ||--o{ INTERVIEW : "schedules"
    INTERVIEW ||--o{ SCORECARD : "evaluates"
    APPLICATION ||--o| JOB_OFFER : "issues"
    APPLICATION ||--o| EEO_SURVEY : "isolates"
    JOB_OFFER ||--o| EMPLOYEE : "provisions"
    
    ORGANIZATION ||--o{ EMPLOYEE : "retains"
    EMPLOYEE ||--o{ ATTENDANCE_RECORD : "punches"
    EMPLOYEE ||--o{ LEAVE_REQUEST : "files"
    EMPLOYEE ||--o{ LEAVE_LEDGER : "transacts"
    EMPLOYEE ||--o{ PAYSLIP : "earns"
    
    EMPLOYEE ||--o{ EXPENSE_CLAIM : "submits"
    EXPENSE_CLAIM }o--|| EXPENSE_CATEGORY : "categorized_by"
    EXPENSE_CLAIM }o--o| PAYMENT_BATCH : "cleared_via"
    ORGANIZATION ||--o{ DEPARTMENT_BUDGET : "allocates"
    
    ORGANIZATION ||--o{ WAREHOUSE : "operates"
    WAREHOUSE ||--o{ WAREHOUSE_ZONE : "subdivides"
    WAREHOUSE_ZONE ||--o{ WAREHOUSE_BIN : "locates"
    ORGANIZATION ||--o{ ITEM : "catalogs"
    ITEM }o--|| ITEM_CATEGORY : "groups"
    ITEM ||--o{ STOCK_LEDGER : "transacts"
    WAREHOUSE ||--o{ STOCK_LEDGER : "stores"
    SUPPLIER ||--o{ PURCHASE_ORDER : "fulfills"
    PURCHASE_REQUISITION ||--o| PURCHASE_ORDER : "authorizes"
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT_NOTE : "inwards"
    GOODS_RECEIPT_NOTE ||--o{ STOCK_LEDGER : "commits"
```

*Figure 1: Master System-Wide Entity-Relationship Diagram of Nebula HUB.*

---

## 3. Domain-Specific Entity-Relationship (ER) Diagrams

### 3.1 Customer Relationship Management (CRM) Domain ERD

```mermaid
erDiagram
    ORGANIZATION ||--o{ LEAD : scopes
    ORGANIZATION ||--o{ COMPANY : scopes
    ORGANIZATION ||--o{ PIPELINE : defines
    PIPELINE ||--o{ PIPELINE_STAGE : contains
    
    COMPANY ||--o{ CONTACT : employs
    COMPANY ||--o{ DEAL : conducts
    CONTACT ||--o{ DEAL : key_stakeholder
    PIPELINE_STAGE ||--o{ DEAL : classifies
    USER ||--o{ DEAL : assigned_owner
    
    DEAL ||--o{ QUOTE : configures
    QUOTE ||--o{ SALES_ORDER : converts_to
    SALES_ORDER ||--o{ INVOICE : bills
    
    DEAL ||--o{ TICKET : creates
    DEAL ||--o{ ACTIVITY : logs
    LEAD ||--o| DEAL : converts_into
    LEAD ||--o| CONTACT : converts_into
    LEAD ||--o| COMPANY : converts_into
```

*Figure 2: CRM & Sales Opportunity Entity-Relationship Diagram.*

### 3.2 Recruitment & Applicant Tracking System (ATS) Domain ERD

```mermaid
erDiagram
    ORGANIZATION ||--o{ REQUISITION : scopes
    REQUISITION ||--o{ JOB_OPENING : creates
    USER ||--o{ REQUISITION : requested_by
    USER ||--o{ REQUISITION : approved_by
    
    JOB_OPENING ||--o{ APPLICATION : receives
    CANDIDATE ||--o{ APPLICATION : submits
    
    APPLICATION ||--o{ INTERVIEW : conducts
    USER ||--o{ INTERVIEW : interviews
    INTERVIEW ||--o{ SCORECARD : records
    USER ||--o{ SCORECARD : authored_by
    
    APPLICATION ||--o| JOB_OFFER : extends
    APPLICATION ||--o| EEO_SURVEY : captures_anonymously
    JOB_OFFER ||--o| EMPLOYEE : converts_into_hrms
```

*Figure 3: Recruitment & Applicant Tracking System Entity-Relationship Diagram.*

### 3.3 Expenses & Corporate Spend Management Domain ERD

```mermaid
erDiagram
    ORGANIZATION ||--o{ DEPARTMENT_BUDGET : allocates
    ORGANIZATION ||--o{ EXPENSE_POLICY : enforces
    ORGANIZATION ||--o{ EXPENSE_CATEGORY : defines
    
    USER ||--o{ EXPENSE_CLAIM : incurs
    USER ||--o{ EXPENSE_CLAIM : manager_approves
    USER ||--o{ EXPENSE_CLAIM : finance_approves
    
    EXPENSE_CLAIM }o--|| EXPENSE_CATEGORY : classifies
    EXPENSE_CLAIM ||--o{ RECEIPT : attaches
    EXPENSE_CLAIM }o--o| TRAVEL_REQUEST : reconciles
    EXPENSE_CLAIM }o--o| CASH_ADVANCE : settles
    
    PAYMENT_BATCH ||--o{ EXPENSE_CLAIM : groups
    USER ||--o{ PAYMENT_BATCH : created_by
```

*Figure 4: Expenses, Corporate Budgets & Payment Batch Entity-Relationship Diagram.*

### 3.4 Inventory, Warehousing & Procurement Domain ERD

```mermaid
erDiagram
    ORGANIZATION ||--o{ WAREHOUSE : operates
    WAREHOUSE ||--o{ WAREHOUSE_ZONE : partitions
    WAREHOUSE_ZONE ||--o{ WAREHOUSE_BIN : locates
    
    ORGANIZATION ||--o{ ITEM : catalogs
    ITEM }o--|| ITEM_CATEGORY : classifies
    ITEM ||--o{ STOCK_BATCH : produces
    ITEM ||--o{ STOCK_SERIAL : tracks
    
    STOCK_LEDGER }o--|| ITEM : modifies
    STOCK_LEDGER }o--|| WAREHOUSE : affects
    STOCK_LEDGER }o--o| WAREHOUSE_BIN : slots
    
    ORGANIZATION ||--o{ SUPPLIER : contracts
    PURCHASE_REQUISITION ||--o| PURCHASE_ORDER : generates
    SUPPLIER ||--o{ PURCHASE_ORDER : receives
    PURCHASE_ORDER ||--o{ GOODS_RECEIPT_NOTE : fulfills
    GOODS_RECEIPT_NOTE ||--o{ STOCK_LEDGER : commits
    GOODS_RECEIPT_NOTE ||--o{ SUPPLIER_INVOICE : bills
```

*Figure 5: Inventory Control, Multi-Warehouse & Procurement Entity-Relationship Diagram.*

### 3.5 Human Resource Management (HRMS) Domain ERD

```mermaid
erDiagram
    ORGANIZATION ||--o{ DEPARTMENT : structures
    ORGANIZATION ||--o{ DESIGNATION : defines
    ORGANIZATION ||--o{ SHIFT : rosters
    
    ORGANIZATION ||--o{ EMPLOYEE : employs
    DEPARTMENT ||--o{ EMPLOYEE : assigns
    DESIGNATION ||--o{ EMPLOYEE : assigns
    EMPLOYEE ||--o{ EMPLOYEE : reports_to_manager
    USER ||--o| EMPLOYEE : authenticates
    
    EMPLOYEE ||--o{ ATTENDANCE_RECORD : logs
    EMPLOYEE ||--o{ ATTENDANCE_REGULARIZATION : requests
    EMPLOYEE ||--o{ LEAVE_BALANCE : holds
    EMPLOYEE ||--o{ LEAVE_REQUEST : submits
    EMPLOYEE ||--o{ LEAVE_LEDGER : debits
    
    ORGANIZATION ||--o{ PAYROLL_RUN : executes
    PAYROLL_RUN ||--o{ PAYSLIP : generates
    EMPLOYEE ||--o{ PAYSLIP : receives
```

*Figure 6: HRMS Workforce, Attendance, Leave & Payroll Entity-Relationship Diagram.*

### 3.6 Platform Security, Dynamic RBAC & AI Telemetry Domain ERD

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : employs
    ORGANIZATION ||--o{ PERMISSION : defines_matrix
    ORGANIZATION ||--o{ INVITE : dispatches
    ORGANIZATION ||--o{ AUDIT_LOG : tracks
    ORGANIZATION ||--o{ AI_RUN : logs_telemetry
    ORGANIZATION ||--o{ AI_INSIGHT : generates
    
    USER ||--o{ AUDIT_LOG : performs_action
    USER ||--o{ AI_RUN : invokes_task
    
    MASTER_USER ||--o{ MASTER_AUDIT_LOG : platform_admin_action
    ORGANIZATION ||--o{ MASTER_AUDIT_LOG : targets_tenant
```

*Figure 7: Platform Security, Dynamic RBAC & AI Telemetry Entity-Relationship Diagram.*

---

## 4. Comprehensive Data Dictionary (Core Collections)

### 4.1 Platform Core Collections

#### Collection: `organizations` (`Organization.js`)
Stores master tenant enterprise accounts.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique tenant organization identifier. |
| `name` | String | Required, Trimmed | None | Legal commercial name of the enterprise. |
| `slug` | String | Required, Unique, Lowercase | None | URL subdomain slug identifier (e.g. `pvf-pvt-ltd`). |
| `domain` | String | Optional, Lowercase | None | Enterprise email domain whitelist. |
| `industry` | String | Required, Trimmed | None | Industry vertical classification. |
| `plan` | String | Enum: `free`, `starter`, `growth`, `enterprise` | None | Subscription billing plan tier. Default: `starter`. |
| `isSuspended` | Boolean | Default: `false`, Indexed | None | Platform master administrative kill-switch flag. |
| `suspendedReason`| String | Optional | None | Reason recorded by master admin if suspended. |
| `settings` | Object | Nested Schema | None | Multi-currency, timezone, and fiscal calendar options. |
| `createdAt` | Date | Auto Timestamp | None | Timestamp of tenant registration. |
| `updatedAt` | Date | Auto Timestamp | None | Timestamp of last organization update. |

#### Collection: `users` (`User.js`)
Stores authenticated user identities partitioned by organization.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique user account identifier. |
| `organizationId`| ObjectId | Required, Indexed | `Organization` | Tenant ownership reference. |
| `email` | String | Required, Lowercase, Trimmed | None | Corporate login email address. |
| `passwordHash` | String | Required, Excluded by default | None | Salted bcrypt hash of account password (10 rounds). |
| `fullName` | String | Required, Trimmed | None | Display name of the corporate user. |
| `role` | String | Required, Enum: 15 System Roles | None | System role identifier (`super_admin`, `sales`, etc.). |
| `status` | String | Enum: `active`, `invited`, `disabled` | None | Lifecycle state of the account. Default: `active`. |
| `twoFactorSecret`| String | Optional, Excluded by default | None | Base32 TOTP secret string for 2FA. |
| `isTwoFactorEnabled`| Boolean | Default: `false` | None | Flag indicating enforced TOTP 2FA. |
| `profilePhotoUrl`| String | Optional | None | Relative path or URL to avatar image. |
| `lastLoginAt` | Date | Optional | None | Timestamp of most recent successful session. |

#### Collection: `permissions` (`Permission.js`)
Maintains the dynamic RBAC permissions matrix per organization.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique permission row identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant ownership reference. |
| `role` | String | Required, Enum: 14 Invitable Roles | None | Role identifier evaluated. |
| `module` | String | Required, Enum: 12 Module Keys | None | Module evaluated (`crm`, `recruitment`, etc.). |
| `enabled` | Boolean | Default: `true` | None | Master toggle for module access by this role. |
| `actions` | Array | `[String]`, Enum: 7 Action Types | None | Permitted actions: `view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`. |

---

### 4.2 CRM & Sales Opportunity Collections

#### Collection: `deals` (`Deal.js`)
Stores active sales opportunities progressing through pipeline stages.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique sales deal identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant ownership reference. |
| `pipelineId` | ObjectId | Optional, Indexed | `Pipeline` | Associated pipeline board identifier. |
| `dealName` | String | Required, Trimmed | None | Commercial deal title (e.g., `Annual SaaS License`). |
| `companyId` | ObjectId | Optional, Indexed | `Company` | Associated prospective enterprise account. |
| `contactId` | ObjectId | Optional, Indexed | `Contact` | Key client contact stakeholder. |
| `amount` | Number | Required, Min: 0 | None | Total deal revenue valuation in tenant currency. |
| `probability` | Number | Required, Range: 0–100 | None | Subjective win probability percentage. |
| `stage` | String | Required, Indexed | None | Current stage key (`new`, `qualified`, `proposal`, etc.). |
| `expectedCloseDate`| Date | Optional, Indexed | None | Target closing milestone date. |
| `salesperson` | ObjectId | Optional, Indexed | `User` | Assigned sales representative owner. |
| `lostReason` | String | Optional | None | Mandatory justification if moved to `lost` stage. |
| `competitor` | String | Optional | None | Winning competitor if lost. |
| `stageHistory` | Array | `[StageHistorySubSchema]` | None | Dwell-time audit log of past stage movements. |

#### Collection: `leads` (`Lead.js`)
Tracks raw prospective sales contacts prior to qualification.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique lead identifier. |
| `organizationId`| ObjectId | Required, Indexed | `Organization` | Tenant ownership reference. |
| `leadName` | String | Required, Trimmed | None | Prospective lead individual name. |
| `company` | String | Optional, Trimmed | None | Organization or company name stated. |
| `email` | String | Optional, Lowercase | None | Contact email address. |
| `phone` | String | Optional | None | Contact telephone number. |
| `source` | String | Enum: 6 Source Keys | None | Origin channel (`website`, `referral`, `cold_call`, etc.). |
| `status` | String | Enum: 5 Lifecycle States | None | Lifecycle state: `new`, `contacted`, `qualified`, `converted`, `disqualified`. |
| `score` | Number | Optional, Range: 0–100 | None | AI-computed qualification fit score. |
| `convertedDealId`| ObjectId | Optional | `Deal` | Pointer to resulting deal if converted. |
| `convertedContactId`| ObjectId | Optional | `Contact` | Pointer to resulting contact if converted. |
| `convertedCompanyId`| ObjectId | Optional | `Company` | Pointer to resulting company if converted. |

---

### 4.3 Recruitment & ATS Collections

#### Collection: `candidates` (`Candidate.js`)
Stores job applicant profiles and resume metadata.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique candidate identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant ownership reference. |
| `candidateCode` | String | Required, Unique per Org | None | Sequential code (e.g., `CAN-2026-0042`). |
| `fullName` | String | Required, Trimmed | None | Candidate legal name. |
| `email` | String | Required, Lowercase | None | Candidate email address. |
| `phone` | String | Optional | None | Contact telephone number. |
| `currentCompany`| String | Optional | None | Existing employer name. |
| `totalExperienceYears`| Number | Min: 0 | None | Total cumulative work experience in years. |
| `skills` | Array | `[String]` | None | Array of extracted skill keywords. |
| `resumeUrl` | String | Optional | None | Relative file path to uploaded resume PDF/DOCX. |
| `stage` | String | Enum: 7 ATS Stages | None | Active pipeline stage (`applied`, `interview`, etc.). |
| `rating` | Number | Default: 0, Max: 5 | None | Composite interviewer rating. |
| `aiScore` | Number | Optional, Range: 0–100 | None | AI-evaluated candidate-to-job match score. |
| `convertedEmployeeId`| ObjectId | Optional | `Employee` | Pointer to HRMS employee record if hired. |

#### Collection: `joboffers` (`JobOffer.js`)
Maintains formal employment offers and digital signature audit trails.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique job offer identifier. |
| `organizationId`| ObjectId | Required, Indexed | `Organization` | Tenant ownership reference. |
| `candidateId` | ObjectId | Required, Indexed | `Candidate` | Recipient applicant reference. |
| `jobOpeningId` | ObjectId | Required, Indexed | `JobOpening` | Associated job requisition opening. |
| `offeredSalary` | Number | Required, Min: 0 | None | Annual base compensation offered. |
| `joiningDate` | Date | Required | None | Proposed employment start date. |
| `status` | String | Enum: 6 Offer States | None | State: `draft`, `approved`, `sent`, `accepted`, `rejected`, `bridged`. |
| `signatureData` | String | Optional | None | Base64 visual mouse/canvas signature string. |
| `signedAt` | Date | Optional | None | Exact UTC timestamp of candidate signature execution. |
| `signerIpAddress`| String | Optional | None | Originating network IP address during signing. |
| `documentHash` | String | Optional | None | Cryptographic SHA-256 hash of offer letter PDF. |

---

### 4.4 Expenses & Corporate Spend Collections

#### Collection: `expenseclaims` (`ExpenseClaim.js`)
Itemized employee expenditure requests.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique expense claim identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant ownership reference. |
| `claimNumber` | String | Required, Unique per Org | None | Formatted ID (e.g., `EXP-2026-0182`). |
| `employeeId` | ObjectId | Required, Indexed | `User` | Submitting employee user identity. |
| `categoryId` | ObjectId | Required, Indexed | `ExpenseCategory`| Category (e.g., Client Meals, Travel). |
| `amount` | Number | Required, Min: 0 | None | Reimbursement amount in transaction currency. |
| `currency` | String | Required, Default: `USD` | None | ISO 4217 transaction currency code. |
| `convertedAmount`| Number | Required | None | Base currency equivalent converted via FX service. |
| `status` | String | Enum: 5 Claim States | None | State: `draft`, `submitted`, `approved`, `rejected`, `reimbursed`. |
| `approverId` | ObjectId | Optional | `User` | Manager or Finance officer who authorized claim. |
| `paymentBatchId`| ObjectId | Optional, Indexed | `PaymentBatch` | Linked bulk disbursement batch. |
| `policyViolations`| Array | `[String]` | None | System-flagged policy warnings. |

---

### 4.5 Inventory, Warehousing & Procurement Collections

#### Collection: `items` (`Item.js`)
Master catalog of raw materials, assemblies, and finished stock.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique inventory SKU identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant ownership reference. |
| `sku` | String | Required, Unique per Org | None | Stock Keeping Unit code (e.g., `ELEC-RES-001`). |
| `name` | String | Required, Trimmed | None | Full product or material title. |
| `categoryId` | ObjectId | Optional, Indexed | `ItemCategory` | Product category grouping. |
| `unitOfMeasure` | String | Required (e.g., `PCS`, `KG`) | None | Physical inventory counting unit. |
| `currentStock` | Number | Required, Default: 0 | None | Aggregated physical quantity on hand. |
| `reorderPoint` | Number | Required, Min: 0 | None | Threshold triggering automatic purchase alerts. |
| `valuationMethod`| String | Enum: `FIFO`, `WAC`, `STANDARD` | None | Inventory asset costing method. Default: `WAC`. |
| `standardCost` | Number | Required, Min: 0 | None | Current unit acquisition cost. |

#### Collection: `stockledgers` (`StockLedger.js`)
Immutable double-entry transaction ledger of all inventory movements.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique ledger transaction identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant ownership reference. |
| `itemId` | ObjectId | Required, Indexed | `Item` | Transacted SKU item reference. |
| `warehouseId` | ObjectId | Required, Indexed | `Warehouse` | Physical warehouse facility affected. |
| `transactionType`| String | Enum: 5 Movement Types | None | Type: `RECEIPT`, `ISSUE`, `TRANSFER`, `SCRAP`, `ADJUSTMENT`. |
| `quantity` | Number | Required (Signed Number) | None | Net unit change (+ inward, - outward). |
| `balanceAfter` | Number | Required | None | Reconciled running balance after posting. |
| `unitCost` | Number | Required, Min: 0 | None | Unit valuation cost for this transaction. |
| `referenceDoc` | String | Required | None | Authorizing document (e.g., `PO-2026-0042`). |
| `createdAt` | Date | Auto Timestamp, Indexed | None | Immutable posting timestamp. |

---

### 4.6 Artificial Intelligence Telemetry Collection

#### Collection: `airuns` (`AiRun.js`)
Audit trail logging every cognitive inference call across modules.

| Field Name | BSON Type | Constraints & Modifiers | Foreign Key Ref | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Primary Key, Auto Generated | None | Unique telemetry record identifier. |
| `organizationId`| ObjectId | Required, Compound Indexed | `Organization` | Tenant billing account reference. |
| `userId` | ObjectId | Optional, Indexed | `User` | Invoking user identity. |
| `module` | String | Required, Enum: 5 Modules | None | Business module context (`crm`, `recruitment`, etc.). |
| `task` | String | Required | None | Specific task key (e.g., `lead_score`, `resume_parse`). |
| `provider` | String | Required | None | Executing backend engine (`groq`, `rapidocr`). |
| `model` | String | Required | None | Specific model identifier (`openai/gpt-oss-120b`). |
| `latencyMs` | Number | Required, Min: 0 | None | Microsecond round-trip execution latency in ms. |
| `tokensIn` | Number | Default: 0 | None | Prompt input tokens consumed. |
| `tokensOut` | Number | Default: 0 | None | Completion output tokens consumed. |
| `status` | String | Enum: `success`, `error`, `fallback` | None | Operational execution outcome. |
| `costUsd` | Number | Default: 0 | None | Estimated financial cost in USD. |
| `createdAt` | Date | Auto Timestamp, Indexed | None | Invocation timestamp. |

---

## 5. Relationship Cardinality & Referential Integrity Matrix

Table 1 outlines the relational cardinality, foreign key constraints, and cascade policies across the database schema.

*Table 1: Entity Relational Cardinality and Integrity Policies.*

| Parent Entity | Child Entity | Foreign Key Field | Cardinality | Cascade / Deletion Policy |
|---|---|---|---|---|
| `Organization` | `User` | `user.organizationId` | $1 : N$ | **Restrict:** Organization cannot be deleted while active users exist. |
| `Organization` | `Deal` | `deal.organizationId` | $1 : N$ | **Cascade / Soft-Delete:** Tenant deletion cascades to tenant deals. |
| `Company` | `Contact` | `contact.companyId` | $1 : N$ | **Set Null:** Deleting a company disassociates contacts. |
| `Company` | `Deal` | `deal.companyId` | $1 : N$ | **Restrict:** Cannot delete company with open deals. |
| `Deal` | `Quote` | `quote.dealId` | $1 : N$ | **Cascade:** Deleting an unclosed deal removes draft quotes. |
| `Requisition` | `JobOpening` | `jobOpening.requisitionId` | $1 : N$ | **Restrict:** Requisition cannot be deleted if active openings exist. |
| `JobOpening` | `Application`| `application.jobOpeningId`| $1 : N$ | **Restrict:** Cannot delete job opening with received applicants. |
| `Candidate` | `Application`| `application.candidateId` | $1 : N$ | **Cascade:** Candidate removal purges application records. |
| `Interview` | `Scorecard` | `scorecard.interviewId` | $1 : N$ | **Restrict:** Sealed scorecards are immutable; interview cannot be deleted. |
| `Application` | `JobOffer` | `jobOffer.candidateId` | $1 : 1$ | **Restrict:** Signed offers cannot be purged. |
| `JobOffer` | `Employee` | `employee.convertedOfferId`| $1 : 1$ | **Maintain:** Links bridged employee to historical offer letter. |
| `Warehouse` | `WarehouseBin`| `warehouseBin.warehouseId`| $1 : N$ | **Cascade:** Deleting warehouse removes bin slots. |
| `Item` | `StockLedger`| `stockLedger.itemId` | $1 : N$ | **Strictly Prohibited:** Items with ledger history cannot be deleted. |
| `PurchaseOrder`| `GoodsReceiptNote`| `goodsReceiptNote.purchaseOrderId`| $1 : N$| **Restrict:** Fulfilled POs are locked for audit compliance. |

---

## 6. Complete State & Status Enums Directory

Table 2 catalogues all discrete finite state machine enums across models.

*Table 2: Master State and Status Enums Catalogue.*

| Model Name | Enum Field Name | Permitted Enum Values | Default Value | State Transitions |
|---|---|---|---|---|
| `Lead` | `status` | `'new'`, `'contacted'`, `'qualified'`, `'converted'`, `'disqualified'` | `'new'` | `new` $\rightarrow$ `contacted` $\rightarrow$ `qualified` $\rightarrow$ `converted` |
| `Deal` | `stage` | `'new'`, `'contacted'`, `'qualified'`, `'proposal'`, `'negotiation'`, `'won'`, `'lost'` | `'new'` | Sequential pipeline drag $\rightarrow$ terminal `won` / `lost` |
| `Candidate` | `stage` | `'applied'`, `'screening'`, `'interview'`, `'scorecard'`, `'offer'`, `'hired'`, `'rejected'` | `'applied'` | Sequential ATS advancement $\rightarrow$ `hired` / `rejected` |
| `JobOffer` | `status` | `'draft'`, `'approved'`, `'sent'`, `'accepted'`, `'rejected'`, `'bridged'` | `'draft'` | `draft` $\rightarrow$ `approved` $\rightarrow$ `sent` $\rightarrow$ `accepted` $\rightarrow$ `bridged` |
| `ExpenseClaim`| `status` | `'draft'`, `'submitted'`, `'approved'`, `'rejected'`, `'reimbursed'` | `'draft'` | `draft` $\rightarrow$ `submitted` $\rightarrow$ `approved` $\rightarrow$ `reimbursed` |
| `PurchaseOrder`| `status` | `'draft'`, `'pending_approval'`, `'issued'`, `'partially_received'`, `'fulfilled'`, `'cancelled'` | `'draft'` | `draft` $\rightarrow$ `issued` $\rightarrow$ `partially_received` $\rightarrow$ `fulfilled` |
| `StockLedger` | `transactionType` | `'RECEIPT'`, `'ISSUE'`, `'TRANSFER'`, `'SCRAP'`, `'ADJUSTMENT'` | None | Immutable transaction classifications |
| `AttendanceRecord`| `status` | `'present'`, `'absent'`, `'half_day'`, `'late'`, `'on_leave'`, `'holiday'`, `'regularized'` | `'present'` | Clock-in evaluation $\rightarrow$ regularization correction |
| `LeaveRequest`| `status` | `'pending'`, `'approved'`, `'rejected'`, `'cancelled'` | `'pending'` | `pending` $\rightarrow$ `approved` / `rejected` |
| `User` | `role` | 15 System Roles (`super_admin` through `intern`) | None | Role assigned during invite creation |

---

## 7. Compound Indexing & Query Optimization Matrix

To ensure sub-10ms query execution across collections containing millions of records, the compound indexes in Table 3 are programmatically enforced in Mongoose schemas.

*Table 3: Production Compound Indexing and Partitioning Strategy.*

| Target Collection | Leading Key (Tenant) | Secondary Keys | Sorting / Uniqueness | Query Target Optimized |
|---|---|---|---|---|
| `deals` | `organizationId: 1` | `stage: 1, expectedCloseDate: 1` | `expectedCloseDate: 1` | Kanban pipeline view filtering by stage and due milestones. |
| `deals` | `organizationId: 1` | `salesperson: 1, stage: 1` | `createdAt: -1` | Sales rep quota and active deal workload queries. |
| `leads` | `organizationId: 1` | `status: 1, createdAt: -1` | `createdAt: -1` | Lead inbox filtering by new/qualified status. |
| `candidates` | `organizationId: 1` | `jobOpeningId: 1, stage: 1` | `createdAt: -1` | Candidate pipeline view per job vacancy opening. |
| `candidates` | `organizationId: 1` | `candidateCode: 1` | **Unique: true** | Prevents duplicate sequential candidate code generation. |
| `expenseclaims` | `organizationId: 1` | `employeeId: 1, status: 1` | `createdAt: -1` | "My Expenses" personal employee claim list. |
| `expenseclaims` | `organizationId: 1` | `status: 1, amount: 1` | `amount: -1` | Finance approval queue sorted by high-dollar claims. |
| `items` | `organizationId: 1` | `sku: 1` | **Unique: true** | Enforces unique product SKUs within an organization. |
| `stockledgers` | `organizationId: 1` | `itemId: 1, createdAt: -1` | `createdAt: -1` | Running stock balance and historical ledger audit trail. |
| `permissions` | `organizationId: 1` | `role: 1, module: 1` | **Unique: true** | Guarantees exactly one permission row per role/module. |
| `airuns` | `organizationId: 1` | `createdAt: -1, task: 1` | `createdAt: -1` | Real-time BI AI operational telemetry and cost dashboards. |
| `users` | `organizationId: 1` | `email: 1` | **Unique: true** | Enforces unique email logins within an organization. |
