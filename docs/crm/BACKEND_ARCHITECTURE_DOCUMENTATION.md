# Nebula HUB — CRM Backend Architecture & REST API Documentation

---

## 1. Architectural Principles & Tenant Isolation

The backend of the Nebula CRM module is built on Node.js, Express, and MongoDB (via Mongoose ODM). It follows a multi-tenant Controller-Service-Model architecture designed for enterprise scalability, strict multi-tenancy, and high concurrency.

### Multi-Tenancy Enforcement (`scopedFilter`)
Every request arriving at `/api/v1/crm/*` passes through authentication middleware:
1. `requireAuth`: Validates the JWT Bearer token, extracts the user payload, and injects `req.user` and `req.organizationId`.
2. `requireModuleAccess('crm', action)`: Verifies whether the authenticated user's organization has enabled the CRM module, and checks that their role has been granted the required action permission (`view`, `create`, `edit`, `delete`).

To prevent cross-tenant data leakage, all database queries use the `scopedFilter(req, extra)` helper:
```javascript
// Backend/src/middleware/tenant.js
const scopedFilter = (req, extra = {}) => {
  return { organizationId: req.organizationId, ...extra };
};
```
This guarantees that an organization can never access, query, update, or delete records belonging to another tenant, even if an attacker guesses valid ObjectIds.

---

## 2. Database Schemas & Data Dictionary

### 2.1 Lead Entity (`models/Lead.js`)
Captures inbound prospects, inquiries, and initial sales engagements.

```javascript
const LEAD_SOURCES = ['website', 'referral', 'cold_call', 'social', 'event', 'other'];
const PIPELINE_STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
```

| Field | Type | Constraint | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated PK | Unique lead document identifier |
| `organizationId` | ObjectId | Required, Indexed | Foreign reference to `Organization` |
| `leadName` | String | Required, Trim, Max 200 | Prospect individual name or organization headline |
| `company` | String | Optional, Trim, Default: `''` | Prospect business organization |
| `email` | String | Optional, Trim, Lowercase | Primary contact email address |
| `phone` | String | Optional, Trim | Primary contact telephone number |
| `source` | String | Enum: `LEAD_SOURCES`, Default: `'other'` | Acquisition channel |
| `industry` | String | Optional, Trim | Business domain (e.g. Healthcare, FinTech) |
| `status` | String | Enum: `PIPELINE_STAGES`, Default: `'new'`, Indexed | Current qualification stage |
| `owner` | ObjectId | Ref: `User`, Default: `null` | Assigned sales representative |
| `notes` | String | Optional, Trim | Internal notes and qualification remarks |
| `createdAt` | Date | Timestamp | Creation timestamp |
| `updatedAt` | Date | Timestamp | Last modified timestamp |

**Compound Indexes:**
- `{ organizationId: 1, owner: 1 }`
- `{ organizationId: 1, status: 1 }`
- `{ organizationId: 1, createdAt: -1 }`

---

### 2.2 Company Entity (`models/Company.js`)
Master account records representing organizations, enterprise clients, or partner businesses.

| Field | Type | Constraint | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated PK | Unique company identifier |
| `organizationId` | ObjectId | Required, Indexed | Foreign reference to `Organization` |
| `name` | String | Required, Trim, Max 200 | Official company name |
| `industry` | String | Optional, Trim | Industry vertical |
| `website` | String | Optional, Trim | Company website URL |
| `phone` | String | Optional, Trim | Main switchboard phone number |
| `address` | String | Optional, Trim | Physical headquarters or mailing address |
| `createdAt` | Date | Timestamp | Creation timestamp |
| `updatedAt` | Date | Timestamp | Last modified timestamp |

**Compound Indexes:**
- `{ organizationId: 1, name: 1 }`: Supports case-insensitive deduplication lookups during lead conversion.
- `{ organizationId: 1, createdAt: -1 }`: Optimizes list sorting.

---

### 2.3 Contact Entity (`models/Contact.js`)
Individual stakeholder profiles associated with customer organizations.

| Field | Type | Constraint | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated PK | Unique contact identifier |
| `organizationId` | ObjectId | Required, Indexed | Foreign reference to `Organization` |
| `fullName` | String | Required, Trim, Max 200 | Contact's full name |
| `email` | String | Optional, Trim, Lowercase | Email address |
| `phone` | String | Optional, Trim | Direct phone number |
| `companyId` | ObjectId | Ref: `Company`, Default: `null` | Associated account |
| `title` | String | Optional, Trim | Job title or designation |
| `owner` | ObjectId | Ref: `User`, Default: `null` | Account manager or sales representative |
| `createdAt` | Date | Timestamp | Creation timestamp |
| `updatedAt` | Date | Timestamp | Last modified timestamp |

**Compound Indexes:**
- `{ organizationId: 1, owner: 1 }`
- `{ organizationId: 1, companyId: 1 }`
- `{ organizationId: 1, createdAt: -1 }`

---

### 2.4 Deal Entity (`models/Deal.js`)
Commercial business opportunities with associated revenue amounts, win probabilities, and sales stages.

```javascript
const DEAL_STAGES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];
```

| Field | Type | Constraint | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated PK | Unique deal opportunity identifier |
| `organizationId` | ObjectId | Required, Indexed | Foreign reference to `Organization` |
| `dealName` | String | Required, Trim, Max 200 | Opportunity project or deal title |
| `companyId` | ObjectId | Ref: `Company`, Default: `null` | Associated client company |
| `contactId` | ObjectId | Ref: `Contact`, Default: `null` | Primary client stakeholder |
| `amount` | Number | Required, Min: 0 | Total monetary deal value |
| `probability` | Number | Min: 0, Max: 100, Default: 0 | Estimated closure probability % |
| `expectedCloseDate`| Date | Optional, Default: `null` | Target closing milestone date |
| `stage` | String | Enum: `DEAL_STAGES`, Default: `'new'`, Indexed | Current sales funnel stage |
| `wonAt` | Date | Optional, Default: `null` | Exact timestamp when deal reached `'won'` |
| `salesperson` | ObjectId | Ref: `User`, Default: `null` | Assigned sales executive |
| `createdAt` | Date | Timestamp | Creation timestamp |
| `updatedAt` | Date | Timestamp | Last modified timestamp |

**Compound Indexes:**
- `{ organizationId: 1, stage: 1 }`: High-speed pipeline and Kanban aggregation.
- `{ organizationId: 1, salesperson: 1 }`: Sales performance filtering.
- `{ organizationId: 1, createdAt: -1 }`: Opportunity chronological ordering.

---

### 2.5 Activity Entity (`models/Activity.js`)
Polymorphic engagement timeline logging events across any CRM business object.

```javascript
const ACTIVITY_TYPES = ['note', 'call', 'email', 'meeting', 'task'];
const ACTIVITY_RELATED_TYPES = ['lead', 'contact', 'company', 'deal', 'employee'];
```

| Field | Type | Constraint | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated PK | Unique activity entry identifier |
| `organizationId` | ObjectId | Required, Indexed | Foreign reference to `Organization` |
| `type` | String | Enum: `ACTIVITY_TYPES`, Required | Interaction category |
| `relatedToType` | String | Enum: `ACTIVITY_RELATED_TYPES`, Required | Target entity model |
| `relatedToId` | ObjectId | Required | Foreign ObjectId of the target entity |
| `content` | String | Required, Trim, Max 5000 | Activity notes, transcript, or summary |
| `dueDate` | Date | Optional, Default: `null` | Scheduled task deadline |
| `completedAt` | Date | Optional, Default: `null` | Timestamp when task was completed |
| `createdBy` | ObjectId | Ref: `User`, Required | Creator user reference |
| `createdAt` | Date | Timestamp | Event logged timestamp |
| `updatedAt` | Date | Timestamp | Last updated timestamp |

**Compound Indexes:**
- `{ organizationId: 1, relatedToType: 1, relatedToId: 1, createdAt: -1 }`: High-performance timeline lookup.
- `{ organizationId: 1, createdBy: 1 }`: User activity reporting.

---

## 3. Data Integrity & Cascading Handlers

To maintain clean database states without orphaned records:
1. **Lead Deletion**: Automatically cascade-deletes all polymorphic activities attached to the lead:
   ```javascript
   await Activity.deleteMany(scopedFilter(req, { relatedToType: 'lead', relatedToId: id }));
   ```
2. **Contact Deletion**: Automatically cascade-deletes all activities attached to the contact:
   ```javascript
   await Activity.deleteMany(scopedFilter(req, { relatedToType: 'contact', relatedToId: id }));
   ```
3. **Deal Deletion**: Automatically cascade-deletes all activities attached to the deal:
   ```javascript
   await Activity.deleteMany(scopedFilter(req, { relatedToType: 'deal', relatedToId: id }));
   ```
4. **Company Deletion**: Instead of deleting client deals and contacts, the controller gracefully nulls out their foreign reference:
   ```javascript
   await Contact.updateMany(scopedFilter(req, { companyId: id }), { $set: { companyId: null } });
   await Deal.updateMany(scopedFilter(req, { companyId: id }), { $set: { companyId: null } });
   ```

---

## 4. Complete REST API Specification

All CRM routes are mounted at `/api/v1/crm` and require an HTTP `Authorization: Bearer <token>` header.

### 4.1 Summary & Analytics

#### `GET /api/v1/crm/summary`
Retrieves live sales KPIs for dashboard display.
- **Required Permission**: `view`
- **Response `200 OK`**:
  ```json
  {
    "activeLeads": 12,
    "pipelineDeals": 18,
    "pipelineValue": 1250000,
    "wonThisMonth": 4,
    "wonThisMonthValue": 320000,
    "conversionRate": 44.4
  }
  ```

---

### 4.2 Leads API

#### `GET /api/v1/crm/leads`
Lists all leads for the organization with optional filtering.
- **Required Permission**: `view`
- **Query Parameters**:
  - `status` (string, optional): One of `PIPELINE_STAGES`.
  - `owner` (ObjectId, optional): Filter by user ID.
  - `source` (string, optional): One of `LEAD_SOURCES`.
  - `search` (string, optional): Case-insensitive regex match against `leadName`, `company`, or `email`.
- **Response `200 OK`**: Array of populated Lead objects (owner populated with `fullName email role`).

#### `POST /api/v1/crm/leads`
Creates a new lead.
- **Required Permission**: `create`
- **Request Body**:
  ```json
  {
    "leadName": "Jane Doe",
    "company": "Acme Technologies",
    "email": "jane@acme.com",
    "phone": "+1 555-0144",
    "source": "website",
    "industry": "Software",
    "status": "new",
    "owner": "664fa1...",
    "notes": "Requested enterprise tier demo."
  }
  ```
- **Response `201 Created`**: Populated Lead object.

#### `GET /api/v1/crm/leads/:id`
Retrieves lead details alongside its complete chronological activity timeline.
- **Required Permission**: `view`
- **Response `200 OK`**: Lead object with embedded `activities: Activity[]` array.

#### `PATCH /api/v1/crm/leads/:id`
Updates fields on an existing lead.
- **Required Permission**: `edit`
- **Request Body**: Partial update object with fields from `leadName`, `company`, `email`, `phone`, `source`, `industry`, `status`, `owner`, `notes`.
- **Response `200 OK`**: Updated Lead object.

#### `DELETE /api/v1/crm/leads/:id`
Permanently deletes a lead and cascade-deletes its attached activities.
- **Required Permission**: `delete`
- **Response `200 OK`**: `{ "message": "Lead deleted successfully." }`

#### `POST /api/v1/crm/leads/:id/convert`
Atomically converts a lead into a Contact, a Company (if new), and a Deal, marking the lead as `'won'`.
- **Required Permission**: `edit`
- **Request Body**:
  ```json
  {
    "dealAmount": 85000
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "message": "Lead converted successfully.",
    "contact": { "_id": "...", "fullName": "Jane Doe" },
    "deal": { "_id": "...", "dealName": "Jane Doe", "amount": 85000, "stage": "qualified" },
    "company": { "_id": "...", "name": "Acme Technologies" },
    "lead": { "_id": "...", "status": "won" }
  }
  ```

---

### 4.3 Companies API

#### `GET /api/v1/crm/companies`
Lists all companies, enriched with real-time `contactCount` and `dealCount` aggregations.
- **Required Permission**: `view`
- **Query Parameters**:
  - `search` (string, optional): Matches `name`, `industry`, or `website`.
- **Response `200 OK`**: Array of Company objects with `contactCount: number` and `dealCount: number`.

#### `POST /api/v1/crm/companies`
Creates a new company record.
- **Required Permission**: `create`
- **Request Body**:
  ```json
  {
    "name": "Starlight Robotics",
    "industry": "Industrial Automation",
    "website": "https://starlight.example",
    "phone": "+1 555-0988",
    "address": "400 Innovation Way, Austin, TX"
  }
  ```
- **Response `201 Created`**: Company object.

#### `GET /api/v1/crm/companies/:id`
Retrieves company details, populated with associated contacts and deals.
- **Required Permission**: `view`
- **Response `200 OK`**: Company object enriched with `contacts: Contact[]` and `deals: Deal[]`.

#### `PATCH /api/v1/crm/companies/:id`
Updates company details.
- **Required Permission**: `edit`
- **Response `200 OK`**: Updated Company object.

#### `DELETE /api/v1/crm/companies/:id`
Deletes a company and unlinks dependent contacts and deals (`companyId: null`).
- **Required Permission**: `delete`
- **Response `200 OK`**: `{ "message": "Company deleted successfully." }`

---

### 4.4 Contacts API

#### `GET /api/v1/crm/contacts`
Lists all contacts with optional filtering.
- **Required Permission**: `view`
- **Query Parameters**:
  - `companyId` (ObjectId, optional): Filter by associated company.
  - `search` (string, optional): Matches `fullName`, `email`, or `phone`.
- **Response `200 OK`**: Array of Contact objects (populating `companyId.name` and `owner`).

#### `POST /api/v1/crm/contacts`
Creates a new contact.
- **Required Permission**: `create`
- **Request Body**:
  ```json
  {
    "fullName": "Robert Vance",
    "email": "rvance@refrigeration.com",
    "phone": "+1 555-0811",
    "companyId": "664fa2...",
    "title": "Director of Procurement",
    "owner": "664fa1..."
  }
  ```
- **Response `201 Created`**: Populated Contact object.

#### `GET /api/v1/crm/contacts/:id`
Retrieves contact profile, linked company, active deals, and activity history.
- **Required Permission**: `view`
- **Response `200 OK`**: Contact object with embedded `deals: Deal[]` and `activities: Activity[]`.

#### `PATCH /api/v1/crm/contacts/:id`
Updates contact fields.
- **Required Permission**: `edit`
- **Response `200 OK`**: Updated Contact object.

#### `DELETE /api/v1/crm/contacts/:id`
Deletes a contact and purges attached activities.
- **Required Permission**: `delete`
- **Response `200 OK`**: `{ "message": "Contact deleted successfully." }`

---

### 4.5 Deals & Pipeline API

#### `GET /api/v1/crm/deals/pipeline`
Retrieves the complete Kanban payload grouped into stage arrays.
- **Required Permission**: `view`
- **Response `200 OK`**:
  ```json
  {
    "new": [ { "_id": "...", "dealName": "Cloud Migration", "amount": 45000 } ],
    "contacted": [],
    "qualified": [ { "_id": "...", "dealName": "ERP Deployment", "amount": 120000 } ],
    "proposal": [],
    "negotiation": [],
    "won": [],
    "lost": []
  }
  ```

#### `GET /api/v1/crm/deals`
Tabular deal query with filtering.
- **Required Permission**: `view`
- **Query Parameters**:
  - `stage` (string, optional): One of `DEAL_STAGES`.
  - `salesperson` (ObjectId, optional): Filter by assigned user.
  - `search` (string, optional): Regex search on `dealName`.
- **Response `200 OK`**: Array of Deal objects.

#### `POST /api/v1/crm/deals`
Creates a new sales deal.
- **Required Permission**: `create`
- **Request Body**:
  ```json
  {
    "dealName": "Annual SaaS License",
    "companyId": "664fa2...",
    "contactId": "664fa3...",
    "amount": 75000,
    "probability": 60,
    "expectedCloseDate": "2026-12-15T00:00:00.000Z",
    "stage": "proposal",
    "salesperson": "664fa1..."
  }
  ```
- **Response `201 Created`**: Populated Deal object.

#### `PATCH /api/v1/crm/deals/:id`
Updates deal details or transitions its stage (e.g. from Kanban drag-and-drop).
- **Required Permission**: `edit`
- **Special Business Logic**:
  - If `stage === 'won'`, sets `wonAt = new Date()` automatically.
  - Probability is clamped between `0` and `100`.
- **Response `200 OK`**: Updated Deal object.

#### `DELETE /api/v1/crm/deals/:id`
Deletes a deal and cleans up its activity timeline.
- **Required Permission**: `delete`
- **Response `200 OK`**: `{ "message": "Deal deleted successfully." }`

---

### 4.6 Activities API

#### `GET /api/v1/crm/activities`
Retrieves the activity log for any specific CRM entity.
- **Required Permission**: `view`
- **Query Parameters**:
  - `relatedToType` (string, required): `'lead'`, `'contact'`, `'company'`, or `'deal'`.
  - `relatedToId` (ObjectId, required): Target record's ID.
- **Response `200 OK`**: Array of Activity objects sorted by `createdAt: -1`.

#### `POST /api/v1/crm/activities`
Logs a new activity against an entity.
- **Required Permission**: `create`
- **Request Body**:
  ```json
  {
    "type": "call",
    "relatedToType": "deal",
    "relatedToId": "664fa5...",
    "content": "Discussed security SLA requirements with legal counsel.",
    "dueDate": null
  }
  ```
- **Response `201 Created`**: Populated Activity object (with `createdBy` user details).

#### `PATCH /api/v1/crm/activities/:id`
Updates an activity (e.g., toggling a task as completed).
- **Required Permission**: `edit`
- **Request Body**:
  ```json
  {
    "completedAt": "2026-11-01T10:30:00.000Z"
  }
  ```
- **Response `200 OK`**: Updated Activity object.
