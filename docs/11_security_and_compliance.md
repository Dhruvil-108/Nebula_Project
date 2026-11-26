# Chapter 11: Security, Compliance & Data Governance

**Document Reference:** `DOC-11-SECURITY-COMPLIANCE`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 11.1 Security Architecture Overview

Nebula HUB implements a defense-in-depth security model across five protective perimeters: network boundary protection, stateless cryptographic authentication, fine-grained role-based access control (RBAC), logical multi-tenant quarantine, and immutable transaction audit logging.

```mermaid
flowchart TD
    subgraph Perimeter1["Perimeter 1: Network & Ingress"]
        Helmet["Helmet HTTP Headers (CSP, HSTS, X-Frame)"]
        RateLimiter["Rate Limiter (express-rate-limit)"]
        CorsGuard["CORS Origin Lockdown"]
        IpGuard["Master Admin IP Guard (masterIpGuard.js)"]
    end

    subgraph Perimeter2["Perimeter 2: Identity & Authentication"]
        BcryptHash["Bcrypt Salted Password Hashing (10 Rounds)"]
        JwtValidator["Stateless JWT Token Validator (15m Expiry)"]
        Totp2FA["RFC 6238 TOTP Two-Factor Authenticator"]
    end

    subgraph Perimeter3["Perimeter 3: Authorization & Tenant Isolation"]
        ScopedFilter["Row-Level Tenant Scoper (scopedFilter)"]
        ModuleAccess["Dynamic RBAC Matrix (requireModuleAccess)"]
        OrgSuspension["Tenant Suspension Kill-Switch"]
    end

    subgraph Perimeter4["Perimeter 4: Inter-Service & AI Security"]
        InternalKey["X-Internal-Key IPC Shared Secret"]
        Sanitizer["Prompt Injection Regex Sanitizer"]
        PydanticZod["Strict Runtime Schema Validators (Zod / Pydantic)"]
    end

    subgraph Perimeter5["Perimeter 5: Data Integrity & Compliance"]
        AuditTrail["Immutable AuditLog & AiRun Collections"]
        EeoIsolation["Isolated Anonymized EeoSurvey Store"]
        Sha256ESign["SHA-256 Digital E-Signature Seal"]
    end

    Perimeter1 --> Perimeter2
    Perimeter2 --> Perimeter3
    Perimeter3 --> Perimeter4
    Perimeter4 --> Perimeter5
```

*Figure 11.1: Defense-in-Depth Layered Security Architecture of Nebula HUB.*

---

## 11.2 Authentication & Session Management

### 11.2.1 Dual-Token Architecture
Nebula HUB eliminates session-hijacking vulnerabilities by implementing a dual-token JWT lifecycle:
1. **Access Token:** Short-lived (15 minutes), signed using SHA-256 HMAC (`process.env.JWT_ACCESS_SECRET`). Contains minimal claims: user ID (`sub`), organization ID (`orgId`), and role (`role`).
2. **Refresh Token:** Long-lived (7 days), signed using a distinct secret (`process.env.JWT_REFRESH_SECRET`). Stored securely and exchanged via the `/api/v1/auth/refresh` endpoint to issue new access tokens without requiring credential re-entry.

### 11.2.2 Password Security & Credential Storage
All user passwords must satisfy minimum complexity rules (minimum 8 characters, uppercase, lowercase, numbers, special characters). Passwords are hashed using **bcryptjs** with an adaptive work factor of 10 rounds prior to database insertion. Raw passwords are never stored, logged, or returned in API responses (Mongoose fields set to `select: false`).

### 11.2.3 Two-Factor Authentication (TOTP)
Users can activate two-factor authentication compliant with RFC 6238 via the `otplib` library:
- Setup generates an unguessable 32-character base32 secret and an interactive `otpauth://` QR code via `qrcode`.
- Subsequent logins require both password verification and the real-time 6-digit TOTP pin.
- Emergency scratch recovery codes are hashed and stored for account recovery.

---

## 11.3 Multi-Tenant Isolation & Row-Level Security

### 11.3.1 Logical Scoping Enforcement
In multi-tenant SaaS systems, cross-tenant data leakage is the most severe operational vulnerability. Nebula HUB eliminates this risk at the middleware layer via `Backend/src/middleware/tenant.js`:
- The `scopedFilter(req, extraFilter)` helper automatically injects `{ organizationId: req.organizationId }` into every database read, update, and delete query.
- Controllers are strictly prohibited from constructing bare Mongoose queries without passing through `scopedFilter`.
- If an unauthenticated request attempts to call `scopedFilter`, the utility throws a fatal runtime error, halting execution immediately.

### 11.3.2 Token Claim Matching
During JWT validation in `Backend/src/middleware/auth.js`, the server verifies that the tenant claim inside the token (`decoded.orgId`) matches the user's active database organization ID (`user.organizationId.toString()`). Any mismatch terminates the session immediately.

---

## 11.4 Role-Based Access Control (RBAC) & Permissions

### 11.4.1 Dynamic Matrix Governance
Nebula HUB moves beyond rigid hardcoded roles by implementing a dynamic permissions engine:
- The system recognizes 15 standard organizational roles (`ROLES` in `Backend/src/config/roles.js`).
- Access rules are persisted in the `Permission` collection, mapping `(organizationId, role, module)` to authorized actions (`view`, `create`, `edit`, `delete`, `approve`, `export`, `manage_settings`).
- The `requireModuleAccess(module, action)` middleware intercepts requests, loading the organization's customized permission row and rejecting unauthorized actions with HTTP `403 Forbidden`.
- The `super_admin` role possesses an unbypassable master override, ensuring that enterprise tenant owners are never locked out of their administration consoles.

---

## 11.5 Specialized Compliance Mechanisms

### 11.5.1 Candidate Digital Signature & E-Sign Integrity
In recruitment, job offer letters must possess legal and evidentiary integrity:
- When an offer is generated, `pdfService.js` renders the formal agreement and computes an immutable cryptographic **SHA-256 hash** of the raw document content (`documentHash`).
- When the candidate executes their signature on the touch/mouse canvas, the server records:
  - The vector Base64 signature image.
  - The exact UTC timestamp (`signedAt`).
  - The originating network IP address (`signerIpAddress`).
  - The immutable `documentHash`.
- If the offer terms are altered after dispatch, the hash verification fails, invalidating the signature seal.

### 11.5.2 Sealed Interview Scorecards
To satisfy employment anti-bias standards, interview evaluations must prevent cognitive anchoring:
- When an interviewer submits their scorecard, the backend sets `isSealed: true`.
- Other panel interviewers cannot view submitted scores until their own scorecard has been sealed.
- Once sealed, a scorecard cannot be modified by the interviewer; corrections require administrative audit logging.

### 11.5.3 Equal Employment Opportunity (EEO) Data Isolation
To comply with global labor nondiscrimination regulations (e.g., US EEOC, UK Equality Act):
- Voluntary demographic surveys (gender, ethnicity, veteran status, disability) are collected via public career submissions.
- Data is stored in a separate `EeoSurvey` collection linked only to the job opening ID, completely decoupled from the candidate's personal profile (`Candidate` model).
- Recruiters, hiring managers, and interviewers have zero read access to EEO survey records during evaluation workflows. EEO records are accessible only to compliance auditors in aggregated, anonymized reports.

---

## 11.6 Master Platform Security & Out-of-Band Administration

For SaaS operations, the platform includes a Master Administration Panel (`/api/v1/master`):
1. **IP Whitelist Enforcement (`masterIpGuard.js`):** Restricts access strictly to authorized administrative CIDR blocks or corporate VPN IP addresses (`process.env.MASTER_ALLOWED_IPS`). Unauthorized IPs are rejected with HTTP `403 Forbidden` before authentication is even attempted.
2. **Organization Suspension Kill-Switch:** If a tenant breaches terms of service or defaults on payments, master administrators can set `isSuspended: true`. The `requireAuth` middleware checks this flag on every request, blocking all tenant user sessions with `ORG_SUSPENDED`.

---

## 11.7 Honest Security Audit & Hardening Roadmap

Table 11.1 presents an objective security audit evaluating the strengths and current architectural weaknesses of the implementation.

*Table 11.1: Security Posture Assessment and Hardening Recommendations.*

| Security Domain | Implemented Controls (Strengths) | Current Weakness / Gap | Recommended Hardening Action |
|---|---|---|---|
| **Multi-Tenancy** | Strict `scopedFilter` on all queries; compound indexes on `organizationId`. | Relies on developer discipline to call `scopedFilter` in every new controller. | Implement Mongoose schema plugins to enforce automatic tenant filtering globally at the driver level. |
| **Authentication** | Dual-token JWT (15m access / 7d refresh), bcrypt 10 rounds, TOTP 2FA. | Refresh tokens are stored in client memory/storage rather than strictly partitioned HTTP-only cookies. | Transition refresh token exchange strictly to `HttpOnly`, `SameSite=Strict`, `Secure` cookies. |
| **Inter-Service IPC** | Static `X-Internal-Key` shared secret header between Node and Python. | Static API key shared in environment variables; no dynamic key rotation. | Implement mutual TLS (mTLS) or short-lived asymmetric IPC JWT tokens between Node and Python. |
| **Database Encryption**| Sensitive credentials hashed; encrypted transport in transit (TLS). | Data-at-rest encryption relies entirely on host filesystem/storage encryption. | Enable MongoDB field-level encryption for sensitive salary and statutory identity fields. |
| **AI Prompt Injection** | Regex sanitization strips explicit system prompt override instructions. | Advanced multi-turn semantic jailbreaks may bypass static regex rules. | Deploy an LLM guardrail classifier (e.g., Llama-Guard) in the Python AI gateway pipeline. |
| **File Storage** | Uploaded files (resumes, receipts) validated by MIME type. | Uploaded files stored in local directory storage rather than dedicated object storage. | Migrate file storage to AWS S3 / Cloudflare R2 with pre-signed URLs and automated ClamAV malware scanning. |
