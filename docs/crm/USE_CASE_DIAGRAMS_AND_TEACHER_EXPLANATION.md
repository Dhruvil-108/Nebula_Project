# Nebula HUB — CRM Module Academic Guide & Teacher Presentation Track
### Charusat CSPIT — Department of Computer Science & Engineering (CSE SEM 7) Minor Project

---

## 1. Project Context & Academic Objectives

This document serves as the academic defense guide, viva voice preparation, and technical curriculum reference for the **Customer Relationship Management (CRM) Module** of **Nebula HUB**.

### Core Academic Competencies Demonstrated
1. **Multi-Tenant Cloud Computing Architecture**: Implementing strict logical tenant partitioning in NoSQL databases without requiring expensive physical database-per-tenant infrastructure.
2. **ACID Transaction Resilience & Compensatory Sagas**: Designing two-tier database operations that execute multi-document transactions when replica sets are available, with automated programmatic compensation rollbacks on standalone nodes.
3. **Advanced Frontend State Synchronization**: Leveraging physics-based drag-and-drop mechanics (`@dnd-kit/core`) paired with optimistic mutation algorithms in TanStack Query v5.
4. **Polymorphic Database Modeling**: Applying object-oriented polymorphism to document database schemas to build reusable event streams across heterogeneous business entities.

---

## 2. UML Use Case Architecture

### 2.1 Actors & System Boundaries

```mermaid
graph LR
    subgraph Actors ["System Actors"]
        SalesRep["Sales Representative (SDR / AE)"]
        SalesManager["Sales Manager"]
        Admin["System / Tenant Administrator"]
        Guest["External Lead / Web Inbound"]
    end

    subgraph Boundary ["Nebula CRM Module Boundary"]
        UC1["Capture & Filter Leads"]
        UC2["Convert Lead to Customer (Atomic)"]
        UC3["Manage Deals on Visual Kanban"]
        UC4["Maintain Contact Stakeholder Profiles"]
        UC5["Manage Accounts & Client Companies"]
        UC6["Log & Complete Polymorphic Activities"]
        UC7["Monitor Real-time Sales KPI Analytics"]
        UC8["Configure CRM RBAC & Tenant Permissions"]
    end

    Guest --> UC1
    SalesRep --> UC1
    SalesRep --> UC2
    SalesRep --> UC3
    SalesRep --> UC4
    SalesRep --> UC5
    SalesRep --> UC6

    SalesManager --> UC1
    SalesManager --> UC2
    SalesManager --> UC3
    SalesManager --> UC4
    SalesManager --> UC5
    SalesManager --> UC6
    SalesManager --> UC7

    Admin --> UC7
    Admin --> UC8
```

---

### 2.2 Formal Use Case Specifications

#### Use Case UC-2: Convert Lead to Verified Customer
- **Primary Actor**: Sales Representative / Sales Manager
- **Pre-Conditions**:
  1. The user possesses authenticated session with `crm:edit` permission.
  2. The target Lead document exists in the organization with status other than `'won'` or `'lost'`.
- **Main Success Scenario (Happy Path)**:
  1. User navigates to the Leads table and clicks the "Convert Lead" icon.
  2. Modal appears prompting for initial deal amount. User inputs estimated revenue (e.g., `$85,000`) and submits.
  3. Backend checks if the lead's company string matches an existing company in the tenant's workspace using case-insensitive regex. If found, reuses existing `Company._id`; if not, creates a new `Company`.
  4. Backend creates a new `Contact` document using the lead's identity fields (`leadName`, `email`, `phone`, `companyId`).
  5. Backend creates a new `Deal` document in the `'qualified'` stage with `50%` probability, linked to both the contact and company.
  6. Backend updates the lead's status to `'won'`.
  7. Backend records three separate `Activity` audit notes: one on the Lead, one on the Contact, and one on the Deal.
  8. Operation completes atomically; client displays success toast and updates the table.
- **Alternative / Exceptional Flows**:
  - *Lead Already Closed*: If status is `'won'` or `'lost'`, operation is aborted with HTTP 400.
  - *Database Failure*: If any write operation fails, the transaction is rolled back completely. If running on a standalone MongoDB instance, compensatory sequential deletion cleans up created records before returning HTTP 500.

---

## 3. Software Engineering Design Patterns Applied

| Pattern Name | Implementation in Code | Technical Justification |
|---|---|---|
| **Polymorphic Pattern** | `Activity.js` (`relatedToType`, `relatedToId`) | Avoids creating 5 distinct activity schemas for leads, contacts, companies, deals, and employees. Enables unified querying. |
| **Unit of Work & Compensatory Saga** | `leadController.convertLead` | Ensures that lead conversion never leaves orphaned contacts without deals or partial database states. |
| **Scoped Filter Middleware** | `tenant.js` (`scopedFilter`) | Centralizes multi-tenancy logic. Developers cannot forget to include `organizationId` in Mongo queries. |
| **Optimistic Locking / Mutex UI** | `useCrm.ts` (`useMoveDealStage`) | Immediate UI response on Kanban drag-and-drop; prevents perceived network lag for high-velocity sales reps. |
| **Cascade Nullifier** | `companyController.deleteCompany` | Deleting a company safely sets `companyId = null` on contacts and deals, maintaining relational integrity without destructive data loss. |

---

## 4. Comprehensive Viva Voice & Academic Defense Q&A

### Q1: How does your system ensure complete data isolation between two different companies (tenants) using the same database?
> **Answer**:
> "We implement **logical multi-tenancy** enforced at both the middleware and database indexing layers. Every document in the CRM module (`Lead`, `Contact`, `Company`, `Deal`, `Activity`) has a mandatory `organizationId` foreign key indexed in MongoDB. When a request hits our Express server, `requireAuth` validates the cryptographically signed JWT and extracts the user's tenant ID into `req.organizationId`. All controller queries use our `scopedFilter(req, extra)` helper, which automatically injects `{ organizationId: req.organizationId }`. This ensures that even if an attacker attempts to query or mutate an ObjectId belonging to another organization, MongoDB returns 0 matches or 404, eliminating cross-tenant leakage."

---

### Q2: How do you handle database transactions during Lead Conversion if MongoDB is running on a developer's local machine without a Replica Set?
> **Answer**:
> "Standard MongoDB multi-document ACID transactions (`session.startTransaction()`) require a replica set topology. On standalone developer environments, they throw a specific error (`Transaction numbers are only allowed on a replica set member`).
> To solve this, our `convertLead` controller uses a **dual-tier resiliency pattern**:
> 1. It first attempts a real atomic transaction via `mongoose.startSession()`.
> 2. If it detects a non-replica set environment, it catches the error and seamlessly falls back to a sequential runner that maintains an in-memory tracker of created document IDs (`created = { companyId, contactId, dealId }`).
> 3. If any step fails during the sequential fallback, it initiates a **compensatory rollback** (Saga pattern) that deletes the partially created documents, guaranteeing data integrity in both production and development environments."

---

### Q3: Why did you choose a Polymorphic design for the Activity Timeline instead of separate schemas for LeadActivity, DealActivity, etc.?
> **Answer**:
> "Using a single polymorphic model with `relatedToType` (`'lead'`, `'contact'`, `'company'`, `'deal'`) and `relatedToId` provides three distinct engineering advantages:
> 1. **Schema Reusability**: The core interaction modalities (`note`, `call`, `email`, `meeting`, `task`) and properties (`dueDate`, `completedAt`, `createdBy`) are identical regardless of which CRM entity they are linked to.
> 2. **Unified UI Component**: We built a single, highly refined slide-over drawer component (`ActivityTimeline.tsx`) that works out-of-the-box on Leads, Deals, Contacts, and Companies without duplicate code.
> 3. **Clean Cascade Maintenance**: When an entity is deleted, we run a single indexed query (`Activity.deleteMany({ relatedToType, relatedToId })`) to purge related history."

---

### Q4: How does your Deals Kanban board maintain consistency if two sales reps drag the same card simultaneously?
> **Answer**:
> "On the frontend, we use `@dnd-kit/core` with TanStack Query v5. When a card is dragged to a new stage, the frontend fires an **optimistic update** that updates the local cache snapshot so the user experiences zero lag. Simultaneously, an asynchronous `PATCH /api/v1/crm/deals/:id` request is dispatched with the target stage.
> On the backend, Mongoose executes `findOneAndUpdate({ _id: id, organizationId })` with schema validation. If the backend fails or rejects the update, TanStack Query catches the error, triggers an instant rollback to the original column snapshot, and displays an error toast informing the user that the operation could not be saved."

---

### Q5: In your KPI calculation, how do you prevent the 'Deals Won This Month' metric from becoming inaccurate when older deals are edited?
> **Answer**:
> "In many naive implementations, developers query `{ stage: 'won', updatedAt: { $gte: startOfMonth } }`. However, if a sales manager edits an old deal that was won 6 months ago, its `updatedAt` changes to today, incorrectly inflating this month's revenue metrics!
> In Nebula CRM, our `Deal` schema includes a dedicated `wonAt` timestamp field. In `dealController.updateDeal`, whenever a deal's stage is updated to `'won'`, we stamp `wonAt = new Date()`. Our summary aggregation query specifically checks:
> ```javascript
> {
>   $match: {
>     organizationId: req.organizationId,
>     stage: 'won',
>     $or: [
>       { wonAt: { $gte: monthStart, $lt: monthEnd } },
>       { wonAt: null, updatedAt: { $gte: monthStart, $lt: monthEnd } }
>     ]
>   }
> }
> ```
> This ensures that historical revenue reporting remains strictly immutable and audit-compliant."

---

### Q6: What happens when a user deletes a Company? Do all associated Deals and Contacts get deleted too?
> **Answer**:
> "No, deleting an entire company should not destroy historical sales deals or lose client contacts who might move to other companies.
> In `companyController.deleteCompany`, we implement a **graceful cascade nullifier**:
> ```javascript
> await Contact.updateMany(scopedFilter(req, { companyId: id }), { $set: { companyId: null } });
> await Deal.updateMany(scopedFilter(req, { companyId: id }), { $set: { companyId: null } });
> ```
> This unlinks the company foreign key without deleting the underlying deals or contacts, preventing broken foreign key lookups while preserving sales history."

---

## 5. Teacher Evaluation Rubric Alignment

| Evaluation Criteria | Department Expectations | Implementation Evidence in Nebula CRM |
|---|---|---|
| **Software Architecture** | Clean separation of concerns, middleware security | Express routing, `requireAuth`, `requireModuleAccess`, `scopedFilter`, controller-service separation |
| **Database Design** | Third normal form (3NF), indexing, data integrity | Mongoose schemas with compound indexes (`organizationId + status/stage`), referential nulling, polymorphic activity log |
| **API Standards** | RESTful principles, proper HTTP status codes, error payloads | Standard HTTP methods (`GET`, `POST`, `PATCH`, `DELETE`), status codes (`200`, `201`, `400`, `401`, `403`, `404`, `500`), clean JSON error contracts |
| **User Experience (UX)** | Intuitive, interactive, modern design | Nebula Light 2.0 theme, `@dnd-kit` drag-and-drop Kanban, slide-over activity drawer, responsive modals, optimistic state updates |
| **Academic Rigor** | Algorithmic thinking, error handling, resiliency | Dual-tier transaction engine (ACID session + compensatory rollback), revenue timeline preservation (`wonAt`), aggregation pipelines |
