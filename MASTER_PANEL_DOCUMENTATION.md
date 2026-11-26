# NEBULA HUB: MASTER PANEL (SUPER-ADMIN CONTROL PLANE) ARCHITECTURE & LOGIC DOCUMENTATION

> **Project:** Nebula HUB — Enterprise Workspace & Multi-Tenant SaaS Platform  
> **Institution:** Charusat CSPIT — B.Tech Computer Science & Engineering (Semester 7 Minor Project)  
> **Document Purpose:** In-depth technical specification, architecture, logic breakdown, security layers, data models, endpoints, and user flows of the Nebula Master Panel for project defense, external evaluation, and technical audits.

---

## TABLE OF CONTENTS
1. [Executive Overview & Architectural Philosophy](#1-executive-overview--architectural-philosophy)
2. [Master Control Plane vs. Tenant Workspaces](#2-master-control-plane-vs-tenant-workspaces)
3. [The 5-Layer Defense-in-Depth Security Model](#3-the-5-layer-defense-in-depth-security-model)
4. [Data Models & Persistence Layer](#4-data-models--persistence-layer)
   - [4.1 MasterUser Model](#41-masteruser-model)
   - [4.2 MasterAuditLog Model](#42-masterauditlog-model)
5. [Authentication & Authorization Lifecycle](#5-authentication--authorization-lifecycle)
   - [5.1 Perimeter Gate-Check](#51-perimeter-gate-check)
   - [5.2 Two-Factor (TOTP) Authentication Workflow](#52-two-factor-totp-authentication-workflow)
   - [5.3 Dual-Token Architecture & Rotation Mechanism](#53-dual-token-architecture--rotation-mechanism)
   - [5.4 Lockout & Account Protection](#54-lockout--account-protection)
6. [Core Business Logic & Control Operations](#6-core-business-logic--control-operations)
   - [6.1 Tenant Organization Governance Engine](#61-tenant-organization-governance-engine)
   - [6.2 Deep Inspection & Organization Profiling](#62-deep-inspection--organization-profiling)
   - [6.3 Lifecycle Management: Suspension & Reactivation](#63-lifecycle-management-suspension--reactivation)
   - [6.4 Atomic Cascading Organization Teardown (18-Collection Cascade)](#64-atomic-cascading-organization-teardown-18-collection-cascade)
   - [6.5 Platform Telemetry & Growth Metrics Engine](#65-platform-telemetry--growth-metrics-engine)
   - [6.6 Operator Attention & Anomaly Detection Heuristics](#66-operator-attention--anomaly-detection-heuristics)
   - [6.7 Module Catalog & Platform-Wide Adoption Analytics](#67-module-catalog--platform-wide-adoption-analytics)
   - [6.8 Grouped Security Probing & Intrusion Analytics](#68-grouped-security-probing--intrusion-analytics)
   - [6.9 Platform Audit Streaming & RFC 4180 CSV Export](#69-platform-audit-streaming--rfc-4180-csv-export)
7. [Frontend Architecture & UI Subsystem](#7-frontend-architecture--ui-subsystem)
   - [7.1 Dedicated Auth Context (`MasterAuthContext.tsx`)](#71-dedicated-auth-context-masterauthcontexttsx)
   - [7.2 Master Router & Access Guard (`MasterRoutes.tsx`)](#72-master-router--access-guard-masterroutestsx)
   - [7.3 Operator Experience (`MasterShell.tsx` & View Modules)](#73-operator-experience-mastershelltsx--view-modules)
8. [Complete API Specification & Endpoints](#8-complete-api-specification--endpoints)
9. [Summary for External Faculty & Evaluators](#9-summary-for-external-faculty--evaluators)

---

## 1. EXECUTIVE OVERVIEW & ARCHITECTURAL PHILOSOPHY

In modern cloud-native architectures, multi-tenant enterprise platforms require a strict operational separation between **Tenant Operations** (internal ERP/CRM/HRMS day-to-day actions performed by companies) and the **Platform Control Plane** (global infrastructure supervision, organization governance, billing plan tiers, compliance audits, and security telemetry).

In **Nebula HUB**, this control plane is known as the **Master Panel**. It is an out-of-band, zero-trust administration cockpit built directly into the core platform but cryptographically and architecturally firewalled from standard tenants.

### Core Objectives:
1. **Total Isolation from Tenants:** Standard tenant users, managers, and tenant-level administrators have no access, visibility, or cryptographic validity within the Master Panel.
2. **5-Layer Zero-Trust Perimeter:** Protects the Master Panel from unauthorized exploration, credential attacks, and unauthorized network routing through strict IP whitelisting, stealth 404 responses, isolated JWT secrets, mandatory hardware-level/app-level TOTP (RFC 6238), and continuous session validation.
3. **Global Tenant Lifecycle Management:** Provides operators with full capabilities to inspect, provision, suspend, upgrade/downgrade, migrate, and cleanly decommission enterprise tenants.
4. **Platform-Wide Visibility & Security Intelligence:** Real-time analytics tracking active tenants, seat usage, cross-module adoption, security anomalies, intrusion attempts, and dormant accounts.
5. **Zero-Trace Data Destruction Compliance:** Features a transactional, 18-collection cascade engine that completely purges tenant databases and files upon organizational teardown, satisfying strict privacy policies (GDPR/Right-to-be-Forgotten).

---

## 2. MASTER CONTROL PLANE VS. TENANT WORKSPACES

A fundamental design pattern in Nebula HUB is the clean separation of planes:

```
+-----------------------------------------------------------------------------------------+
|                                    NEBULA PLATFORM                                      |
+-----------------------------------------------------------------------------------------+
                                             |
                     +-----------------------+-----------------------+
                     |                                               |
                     v                                               v
+-----------------------------------------+     +-----------------------------------------+
|          TENANT WORKSPACE PLANE         |     |           MASTER CONTROL PLANE          |
+-----------------------------------------+     +-----------------------------------------+
| Scope: Single Organization              |     | Scope: Entire Platform Infrastructure   |
| Auth: Tenant User Email / Password      |     | Auth: Root MasterUser Email + TOTP 2FA  |
| Tokens: Standard Access / Refresh JWTs  |     | Tokens: Dedicated MASTER_JWT_SECRET     |
| Roles: Super Admin, Admin, HR, Employee |     | Roles: Global Platform Operator         |
| Network: Public Web Access (Any IP)     |     | Network: Strict IP Allowlist (CIDRs)    |
| Routes: /api/v1/auth, /hrms, /crm, etc. |     | Routes: /api/v1/master/*                |
| UI Base: /workspace, /hrms, /crm        |     | UI Base: /master/*                      |
+-----------------------------------------+     +-----------------------------------------+
```

### Architectural Distinctions:
- **No Shared State in Tokens:** A token issued by `/api/v1/auth/login` containing `{ userId, organizationId, role }` is completely rejected with `401 Unauthorized` / `403 Forbidden` if used against `/api/v1/master/*`.
- **Dedicated Master Identity Store:** Master operators are stored in a dedicated `MasterUser` MongoDB collection, completely distinct from the tenant `User` collection. Master users do not belong to an organization and cannot be queried via tenant APIs.
- **Fail-Closed Stealth Response:** If an unapproved IP probes `/api/v1/master/*`, the server returns an HTTP `404 Not Found` (rather than `401` or `403`), effectively masking the existence of the Master Panel endpoints from automated scanners and unauthorized actors.

---

## 3. THE 5-LAYER DEFENSE-IN-DEPTH SECURITY MODEL

The Master Panel implements an industry-grade 5-layer security funnel before any administrative controller is invoked:

```
[ Incoming Request to /api/v1/master/* ]
                   |
                   v
  +---------------------------------+
  | Layer 1: Network IP Perimeter   | ===> IP not in allowlist? Return HTTP 404 (Stealth)
  +---------------------------------+
                   | (Passed)
                   v
  +---------------------------------+
  | Layer 2: Dedicated JWT Secret   | ===> Signed with standard secret? Rejected (401)
  +---------------------------------+
                   | (Passed)
                   v
  +---------------------------------+
  | Layer 3: Token Type Enforcement | ===> Payload `type !== "master_access"`? Rejected (403)
  +---------------------------------+
                   | (Passed)
                   v
  +---------------------------------+
  | Layer 4: Live MasterUser State  | ===> Suspended, locked out, or TOTP disabled? Rejected (403)
  +---------------------------------+
                   | (Passed)
                   v
  +---------------------------------+
  | Layer 5: Continuous IP Check    | ===> Dynamic IP shift mid-session? Rejected (403)
  +---------------------------------+
                   | (Passed)
                   v
        [ Controller Execution ]
```

### Layer-by-Layer Technical Implementation:

1. **Layer 1: Network IP Perimeter (`masterIpGuard.js`)**
   - Reads `req.ip` and proxy headers (`x-forwarded-for`).
   - Normalizes IPv6-mapped IPv4 representations (e.g., `::ffff:192.168.1.1` becomes `192.168.1.1`).
   - Parses the environment configuration `MASTER_ALLOWED_IPS` (comma-separated list supporting individual IPs or CIDR blocks like `10.0.0.0/8`, `192.168.1.0/24`, `127.0.0.1`).
   - Uses `ipaddr.js` to perform mathematical subnet range matching.
   - **Stealth 404:** Non-matching IPs are logged to `MasterAuditLog` with action `SECURITY_ACCESS_DENIED`, and the server immediately returns `{ success: false, message: "Endpoint not found" }` with status `404`.

2. **Layer 2: Cryptographic Token Isolation (`requireMasterAuth.js`)**
   - Verifies the incoming Bearer token using `process.env.MASTER_JWT_SECRET`.
   - Even if an attacker gains valid credentials and signs a token using the standard `JWT_SECRET`, token verification fails immediately.

3. **Layer 3: Token Type Claim Verification**
   - The verified payload is inspected for the strict claim `type === "master_access"`.
   - Prevents cross-type substitution attacks (such as attempting to present a master refresh token or tenant token as an access token).

4. **Layer 4: Live Database Verification & 2FA Enforcement**
   - Decodes `sub` (MasterUser ObjectId) and queries the database in real-time.
   - Checks `isActive: true`.
   - Verifies `isLocked: false` (lockout time verification).
   - Validates `isTotpEnabled: true` — access to the Master Panel without active two-factor authentication is strictly forbidden.

5. **Layer 5: Continuous In-Flight IP Verification**
   - Even if an authenticated Master JWT is presented, the middleware verifies the client's current IP against the allowlist again.
   - If an operator connects via a VPN that drops or switches to an unauthorized network mid-session, all subsequent API calls are instantly terminated.

---

## 4. DATA MODELS & PERSISTENCE LAYER

### 4.1 MasterUser Model (`Backend/src/models/MasterUser.js`)

The `MasterUser` schema models global operators authorized to manage the platform.

```javascript
const masterUserSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true, 
    trim: true, 
    index: true 
  },
  passwordHash: { 
    type: String, 
    required: true 
  },
  fullName: { 
    type: String, 
    required: true, 
    trim: true 
  },
  role: { 
    type: String, 
    enum: ["master_admin", "master_operator"], 
    default: "master_admin" 
  },
  isActive: { 
    type: Boolean, 
    default: true, 
    index: true 
  },
  
  // Two-Factor Authentication (RFC 6238 TOTP)
  totpSecretEncrypted: { type: String, default: null }, // AES-256-GCM encrypted
  isTotpEnabled: { type: Boolean, default: false },
  
  // Security & Lockout Counters
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null },
  lastLoginIp: { type: String, default: null },
  
  // Refresh Token Rotation Hash
  refreshTokenHash: { type: String, default: null }
}, { timestamps: true });
```

#### Key Cryptographic Details:
- **TOTP Encryption at Rest:** The TOTP secret is not stored in plaintext. It is encrypted using AES-256-GCM with a dedicated initialization vector (IV) and authentication tag derived from `MASTER_ENCRYPTION_KEY`.
- **Brute-Force Lockout Logic:** 
  - Every failed password or TOTP attempt increments `failedLoginAttempts`.
  - When `failedLoginAttempts >= 5`, `lockUntil` is set to `Date.now() + 30 * 60 * 1000` (30-minute lockout).
  - Subsequent login attempts return `423 Locked` until the timer expires.

---

### 4.2 MasterAuditLog Model (`Backend/src/models/MasterAuditLog.js`)

An immutable, append-only security ledger that tracks every operational and security event occurring on the control plane.

```javascript
const masterAuditLogSchema = new mongoose.Schema({
  masterUserId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "MasterUser", 
    default: null, 
    index: true 
  },
  action: { 
    type: String, 
    required: true, 
    index: true 
  },
  targetType: { 
    type: String, 
    enum: ["Organization", "User", "Platform", "Security", "Module"], 
    required: true, 
    index: true 
  },
  targetId: { 
    type: mongoose.Schema.Types.ObjectId, 
    default: null 
  },
  targetOrganizationId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "Organization", 
    default: null, 
    index: true 
  },
  metadata: { 
    type: mongoose.Schema.Types.Mixed, 
    default: {} 
  },
  ip: { 
    type: String, 
    required: true, 
    index: true 
  },
  userAgent: { 
    type: String, 
    default: "" 
  }
}, { timestamps: { createdAt: true, updatedAt: false } });
```

#### Tracked Event Actions:
- `SECURITY_ACCESS_DENIED` — Non-allowlisted IP attempted to access Master routes.
- `MASTER_LOGIN_SUCCESS` / `MASTER_LOGIN_FAILED` — Authentication audit.
- `MASTER_LOGOUT` / `MASTER_TOKEN_REFRESH` — Session management audit.
- `ORGANIZATION_SUSPEND` / `ORGANIZATION_UNSUSPEND` — Tenant isolation toggle.
- `ORGANIZATION_PLAN_UPDATE` — Tier modifications (Trial, Starter, Professional, Enterprise).
- `ORGANIZATION_DELETE` — Full cascade destruction of an organization.
- `ORGANIZATION_BULK_ACTION` — Mass administration operations.

---

## 5. AUTHENTICATION & AUTHORIZATION LIFECYCLE

```
[ Client: MasterLoginPage.tsx ]
              |
              | 1. GET /api/v1/master/auth/gate-check
              v
[ masterIpGuard Check ] ===> If IP allowed: { allowed: true, clientIp }
              |
              | 2. POST /api/v1/master/auth/login
              |    Payload: { email, password, totpCode }
              v
[ MasterAuthController.login ]
  - Verify IP against allowlist
  - Lookup MasterUser by email
  - Check account lockout (`lockUntil > Date.now()`)
  - Verify bcrypt password hash
  - Decrypt AES-256-GCM TOTP secret & verify 6-digit TOTP (RFC 6238, ±30s window)
  - Generate Dual-Token Pair:
      * Master Access Token (15m, signed with MASTER_JWT_SECRET, type: master_access)
      * Master Refresh Token (7d, signed with MASTER_JWT_REFRESH_SECRET, type: master_refresh)
  - Store bcrypt hash of refresh token in MasterUser (`refreshTokenHash`)
  - Record audit log: `MASTER_LOGIN_SUCCESS`
              |
              v
[ Return { accessToken, refreshToken, user } to Client ]
```

### 5.1 Perimeter Gate-Check (`/gate-check`)
Before rendering login inputs, the frontend queries `/api/v1/master/auth/gate-check`.
- If the IP is not allowlisted, the backend sends a stealth 404 response.
- The frontend recognizes this and displays a simulated "Page Not Found (404)" screen, keeping the existence of the Master cockpit hidden.
- If allowed, the UI unlocks the dedicated, high-security Master login interface.

### 5.2 Two-Factor (TOTP) Authentication Workflow
Nebula HUB does not permit single-factor Master access under any condition.
- Uses `otplib` (standard RFC 6238 time-based one-time password algorithm).
- Generates 6-digit tokens changing every 30 seconds.
- Tolerates a ±1 step (±30s) clock drift to accommodate slight network/time differences between client authenticators (Google Authenticator, Microsoft Authenticator, 1Password) and the server clock.

### 5.3 Dual-Token Architecture & Rotation Mechanism
- **Short-Lived Access Token (15 minutes):** Carries claims `{ sub: masterUserId, role: masterUser.role, type: "master_access" }`.
- **Long-Lived Refresh Token (7 days):** Carries `{ sub: masterUserId, type: "master_refresh" }`.
- **Rotation with Reuse Detection:**
  1. When refreshing via `/api/v1/master/auth/refresh`, the presented refresh token is decoded.
  2. The database stores `refreshTokenHash` (bcrypt hash of the valid active refresh token).
  3. If an old, already-rotated refresh token is presented, the system flags **token reuse**, immediately revokes all sessions for that master operator, clears `refreshTokenHash`, and writes a `SECURITY_REFRESH_TOKEN_REUSE` alert to `MasterAuditLog`.
  4. If valid, a new Access Token and a brand-new Refresh Token are issued, and the new hash is written to the database.

---

## 6. CORE BUSINESS LOGIC & CONTROL OPERATIONS

The Master Controller (`Backend/src/controllers/masterController.js`) orchestrates platform governance:

### 6.1 Tenant Organization Governance Engine
- **Endpoint:** `GET /api/v1/master/organizations`
- Supports comprehensive pagination, search by name/domain, and multi-faceted filtering:
  - By Plan: `trial`, `starter`, `professional`, `enterprise`.
  - By Status: `active`, `suspended`, `expiring_trial`, `dormant`.
  - Sort Fields: `createdAt`, `userCount`, `employeeCount`, `name`.
- Computes aggregated user and employee counts for each tenant organization in a single optimized MongoDB aggregation pipeline.

### 6.2 Deep Inspection & Organization Profiling
- **Endpoint:** `GET /api/v1/master/organizations/:id`
- Performs an exhaustive deep-dive audit of a single organization across all subsystem boundaries:
  - Core organization metadata (domain, subscription tier, trial dates, status, operator notes).
  - Total users and employee roster breakdown.
  - CRM metrics: Total Leads, Deals, Contacts, Companies, Pipeline conversion value.
  - HRMS metrics: Attendance records, Leave applications, Department distribution.
  - Recent audit activity log entries within that specific tenant.

### 6.3 Lifecycle Management: Suspension & Reactivation
- **Endpoint:** `POST /api/v1/master/organizations/:id/suspend` & `POST /api/v1/master/organizations/:id/unsuspend`
- **Suspension Logic:**
  - Operator provides a mandatory `reason`.
  - Sets `organization.isSuspended = true` and records `suspensionReason` and `suspendedAt`.
  - The tenant authentication middleware (`requireAuth.js`) checks `org.isSuspended` on every request.
  - Once suspended, every user in that organization is instantly locked out with:  
    `403 Forbidden: "This organization has been suspended by platform administration. Contact support."`
  - Records `ORGANIZATION_SUSPEND` in `MasterAuditLog`.

---

### 6.4 Atomic Cascading Organization Teardown (18-Collection Cascade)
When an enterprise tenant cancels their contract or requests full GDPR erasure, Master operators invoke `deleteOrganization`.

#### Safety Safeguards:
1. **Name Confirmation:** The operator must submit `{ confirmName: org.name }` exactly matching the organization's registered name.
2. **ACID Transaction or Cascaded Fallback:** Uses MongoDB Replica Set sessions and transactions where available; falls back to an atomic ordered sequence if running on standalone instances.

#### Cascaded Collections Purged (18 Models):
```
[ Organization Record ] (Root)
       |
       +---> 1.  Users (`User.deleteMany({ organizationId })`)
       +---> 2.  Employees (`Employee.deleteMany({ organizationId })`)
       +---> 3.  Attendance Records (`Attendance.deleteMany({ organizationId })`)
       +---> 4.  Leave Applications (`Leave.deleteMany({ organizationId })`)
       +---> 5.  Departments (`Department.deleteMany({ organizationId })`)
       +---> 6.  Designations (`Designation.deleteMany({ organizationId })`)
       +---> 7.  CRM Leads (`Lead.deleteMany({ organizationId })`)
       +---> 8.  CRM Deals (`Deal.deleteMany({ organizationId })`)
       +---> 9.  CRM Contacts (`Contact.deleteMany({ organizationId })`)
       +---> 10. CRM Companies (`Company.deleteMany({ organizationId })`)
       +---> 11. Activity Feeds (`Activity.deleteMany({ organizationId })`)
       +---> 12. Workspace Documents (`Document.deleteMany({ organizationId })`)
       +---> 13. File Attachments (`File.deleteMany({ organizationId })`)
       +---> 14. Projects (`Project.deleteMany({ organizationId })`)
       +---> 15. Tasks (`Task.deleteMany({ organizationId })`)
       +---> 16. Comments (`Comment.deleteMany({ organizationId })`)
       +---> 17. In-App Notifications (`Notification.deleteMany({ organizationId })`)
       +---> 18. Tenant-Level Audit Logs (`AuditLog.deleteMany({ organizationId })`)
       |
       +---> Finally: Organization (`Organization.findByIdAndDelete(orgId)`)
```
This guarantees zero orphaned documents or dangling personal data across MongoDB collections.

---

### 6.5 Platform Telemetry & Growth Metrics Engine
- **Endpoint:** `GET /api/v1/master/metrics`
- Accepts time range queries: `7d`, `30d`, `90d`, `12m`.
- **Calculates:**
  - `totalOrganizations` and period delta (+N% growth vs previous period).
  - `totalUsers` and active employee seat counts.
  - Active vs. Suspended organizations.
  - Distribution breakdown across subscription tiers: Trial, Starter, Professional, Enterprise.
  - **Dual-Series Growth Timeline:** Aggregates organization registrations and user signups bucketed by date for chart rendering.
  - **Intrusion Rate:** Counts blocked unauthorized IP attempts within the last 24 hours.

---

### 6.6 Operator Attention & Anomaly Detection Heuristics
- **Endpoint:** `GET /api/v1/master/attention`
- Evaluates four real-time heuristic health indicators across the platform:
  1. **Suspended Organizations:** Lists all tenants under administrative freeze with suspension reasons and dates.
  2. **Security Probes (Last 24 Hours):** Alerts when IP addresses repeatedly hit the perimeter and get rejected.
  3. **Dormant Organizations:** Detects registered organizations with zero user activity or logins for `> 14 days`.
  4. **Stale/Expiring Trials:** Identifies organizations on the `trial` plan created `> 30 days` ago that have not upgraded, prompting sales/support intervention.

---

### 6.7 Module Catalog & Platform-Wide Adoption Analytics
- **Endpoint:** `GET /api/v1/master/modules`
- Nebula HUB registers core business modules:
  - `hrms` (Human Resource Management)
  - `crm` (Customer Relationship Management)
  - `projects` (Project & Task Collaboration)
  - `documents` (Enterprise File & Document Hub)
  - `finance` (Payroll, Invoicing & Expenses)
  - `inventory` (Stock & Assets)
- The engine calculates:
  - Total records created per module platform-wide.
  - Number of distinct organizations utilizing each module.
  - **Adoption Percentage:** `(Orgs with module records / Total Active Orgs) * 100`.

---

### 6.8 Grouped Security Probing & Intrusion Analytics
- **Endpoint:** `GET /api/v1/master/access-attempts/grouped`
- Groups all unauthorized attempts by client IP:
  - First Seen timestamp.
  - Last Seen timestamp.
  - Total probe count.
  - User-Agent signatures observed.
  - Endpoint targets attempted (e.g., `/api/v1/master/overview`, `/api/v1/master/users`).
- Allows operators to identify coordinated scanning bots and update external infrastructure firewalls or Cloudflare WAF rules accordingly.

---

### 6.9 Platform Audit Streaming & RFC 4180 CSV Export
- **Endpoints:**
  - `GET /api/v1/master/export/organizations`
  - `GET /api/v1/master/export/audit`
- Generates real-time, streaming RFC 4180 compliant CSV exports:
  - Escapes quotes, handles commas and embedded newlines.
  - Streams directly to HTTP response headers:  
    `Content-Disposition: attachment; filename="nebula_audit_export_<timestamp>.csv"`
  - Prevents Node.js memory exhaustion when exporting high-volume platform records.

---

## 7. FRONTEND ARCHITECTURE & UI SUBSYSTEM

The Master Panel frontend resides in `Frontend/src/pages/master/` and functions as an independent, isolated application module.

```
Frontend/src/
  ├── contexts/
  │   └── MasterAuthContext.tsx         <-- Dedicated session, tokens & gate-check state
  ├── lib/
  │   └── masterApi.ts                  <-- Dedicated Axios instance with auto-refresh interceptors
  └── pages/master/
      ├── MasterRoutes.tsx              <-- Sub-router with strict guard & stealth 404 handler
      ├── MasterLoginPage.tsx           <-- 2FA TOTP login portal
      ├── MasterShell.tsx               <-- Operator layout, navigation drawer, attention badges
      ├── MasterOverview.tsx            <-- Telemetry charts, KPI delta cards, quick actions
      ├── MasterOrganizations.tsx       <-- Tenant data table, filters, bulk actions, detail drawer
      ├── MasterModules.tsx             <-- Module adoption rates, volume bars, feature matrix
      ├── MasterAccessAttempts.tsx      <-- Intrusion logs, grouped IP attacker cards
      ├── MasterAudit.tsx               <-- Immutable platform audit log viewer with search & CSV export
      └── MasterSettings.tsx            <-- Operator profiles, active IP allowlist, security policies
```

### 7.1 Dedicated Auth Context (`MasterAuthContext.tsx`)
- Maintains distinct session state: `masterUser`, `accessToken`, `refreshToken`, `isGateAllowed`, `isLoading`.
- Stores tokens in `localStorage` under isolated keys:
  - `nebula_master_access_token`
  - `nebula_master_refresh_token`
- Keeps master tokens completely separate from standard tenant tokens (`nebula_token`, `nebula_user`), preventing accidental token leakage or state collision.

### 7.2 Master Router & Access Guard (`MasterRoutes.tsx`)
- Executes the `/gate-check` before mounting child routes.
- If gate-check fails, renders a generic 404 layout so unauthorized visitors see no trace of a login form or admin panel.
- If unauthenticated, redirects to `/master/login`.
- If authenticated, mounts `MasterShell` containing sub-routes:
  - `/master/overview`
  - `/master/organizations`
  - `/master/modules`
  - `/master/access-attempts`
  - `/master/audit`
  - `/master/settings`

### 7.3 Operator Experience (`MasterShell.tsx` & View Modules)
- **High-Density Dark Console Theme:** Distinct aesthetic styling (obsidian/slate background with indigo accents) to visually differentiate platform operations from tenant workspaces.
- **Attention Badge Notification:** Real-time polling indicator highlighting active security probes or dormant organizations.
- **Detailed Drawer Overlays:** Clickable organization inspection without navigating away from the data table.
- **Destructive Action Confirmations:** Requires typing the exact organization name in an alert modal before triggering cascading deletion.

---

## 8. COMPLETE API SPECIFICATION & ENDPOINTS

All Master Panel endpoints are prefixed with `/api/v1/master`.

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| **GET** | `/auth/gate-check` | IP Guard | Verifies caller IP against allowlist before presenting UI |
| **POST** | `/auth/login` | IP Guard | Authenticates operator via email + password + TOTP 2FA |
| **POST** | `/auth/refresh` | IP Guard | Rotates access token and refresh token with reuse detection |
| **POST** | `/auth/logout` | IP Guard + Master Auth | Revokes active refresh token and destroys session |
| **GET** | `/auth/me` | IP Guard + Master Auth | Returns authenticated MasterUser identity and role |
| **GET** | `/overview` | IP Guard + Master Auth | Returns platform summary metrics and system health |
| **GET** | `/metrics` | IP Guard + Master Auth | Returns growth curves, plan distribution, and time-series data |
| **GET** | `/attention` | IP Guard + Master Auth | Returns urgent issues (suspended, dormant, probes, expired trials) |
| **GET** | `/organizations` | IP Guard + Master Auth | Returns paginated, searchable, filtered tenant organizations |
| **GET** | `/organizations/:id` | IP Guard + Master Auth | Returns deep-dive profile of an organization and its data counts |
| **PATCH**| `/organizations/:id` | IP Guard + Master Auth | Updates plan tier, status, or internal operator notes |
| **POST** | `/organizations/:id/suspend` | IP Guard + Master Auth | Immediately suspends organization and blocks all tenant users |
| **POST** | `/organizations/:id/unsuspend` | IP Guard + Master Auth | Restores organization access |
| **DELETE**| `/organizations/:id` | IP Guard + Master Auth | Cascading deletion across 18 collections with name confirmation |
| **POST** | `/organizations/bulk` | IP Guard + Master Auth | Performs bulk plan change, suspend, or unsuspend (up to 100 orgs) |
| **GET** | `/modules` | IP Guard + Master Auth | Returns cross-tenant module adoption statistics and usage metrics |
| **GET** | `/audit` | IP Guard + Master Auth | Paginated, filterable immutable audit log of platform actions |
| **GET** | `/access-attempts` | IP Guard + Master Auth | Raw log of unauthorized IP probes and blocked perimeter requests |
| **GET** | `/access-attempts/grouped` | IP Guard + Master Auth | Grouped attacker analytics (IP, probe count, paths, user-agents) |
| **GET** | `/export/organizations` | IP Guard + Master Auth | Streams RFC 4180 CSV of all tenant organizations |
| **GET** | `/export/audit` | IP Guard + Master Auth | Streams RFC 4180 CSV of platform security and operator audit logs |

---

## 9. SUMMARY FOR EXTERNAL FACULTY & EVALUATORS

When presenting the **Nebula HUB Master Panel** to project examiners and external faculty, emphasize these five standout engineering accomplishments:

1. **Separation of Concerns:** Nebula HUB separates the Tenant Application Plane from the Master Control Plane. A compromised tenant admin account cannot pivot to access platform infrastructure or inspect competing tenants.
2. **Stealth Zero-Trust Perimeter (Defense-in-Depth):** The panel is protected by a 5-layer security funnel. Non-whitelisted IP addresses receive an HTTP 404 response rather than 401/403, effectively making the admin portal invisible to port scanners and malicious probes.
3. **Hardware/App Multi-Factor Authentication (RFC 6238):** Master access strictly requires TOTP two-factor authentication with AES-256-GCM encrypted secrets at rest and clock-skew tolerance, alongside brute-force lockouts.
4. **ACID Transactional Cascading Purge:** Demonstrates compliance with international data privacy laws (GDPR Right-to-be-Forgotten) by completely purging 18 dependent Mongoose collections in an atomic transaction when decommissioning an organization.
5. **Real-Time Telemetry & Heuristic Attention Engine:** Incorporates automated heuristics to flag dormant organizations, expiring trial tiers, and suspicious IP intrusion patterns, providing proactive platform governance.

---
*Document generated for Nebula HUB Minor Project Evaluation — CSE SEM 7, Charusat CSPIT.*
