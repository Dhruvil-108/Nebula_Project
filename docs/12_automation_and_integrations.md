# Chapter 12: Automation, Integrations & Cross-Module Workflows

**Document Reference:** `DOC-12-AUTOMATION-INTEGRATIONS`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 12.1 Automated Event & Trigger Architecture

Enterprise efficiency requires asynchronous event processing that connects disjointed business functions. Nebula HUB implements an **event-driven orchestration layer** where operations in one domain (e.g., candidate hiring, deal conversion, or stock depletion) automatically cascade into downstream modules.

```mermaid
flowchart TD
    subgraph EventTriggers["Event Triggers & Upstream Actions"]
        T1["Candidate Digitally Signs Offer Letter"]
        T2["Inbound Lead Converted in CRM"]
        T3["AI Forecast Predicts Stockout < 14 Days"]
        T4["Expense Claim Exceeds $500 Threshold"]
        T5["CRM Sales Task Passes SLA Due Date"]
    end

    subgraph OrchestrationEngines["Orchestration & Bridge Services"]
        B1["OnboardingBridgeService.js (ATS -> HRMS)"]
        B2["leadController.js (Lead -> Contact, Company, Deal)"]
        B3["ProcurementBudgetBridgeService.js (SCM -> Spend)"]
        B4["approvalWorkflowEngine.js (Expense Multi-Tier)"]
        B5["crmSlaEscalationService.js (SLA Escalation Engine)"]
    end

    subgraph DownstreamOutcomes["Automated Downstream Outcomes"]
        O1["New Employee Entity + User Credential Created"]
        O2["New Customer Account + Opportunity Pipeline Card"]
        O3["Purchase Requisition Drafted & Budget Allocated"]
        O4["Routed to Finance Officer + Email Alert Sent"]
        O5["Task Priority -> Urgent + In-App Notification"]
    end

    T1 --> B1 --> O1
    T2 --> B2 --> O2
    T3 --> B3 --> O3
    T4 --> B4 --> O4
    T5 --> B5 --> O5
```

*Figure 12.1: Automated Cross-Module Event-Trigger Execution Topology.*

---

## 12.2 Event-Driven Automation Directory (Trigger $\rightarrow$ Action Matrix)

Table 12.1 specifies the active trigger-action chains verified across the application codebase.

*Table 12.1: Comprehensive Event Trigger to Automated Action Matrix.*

| Trigger Event ID | Originating Module | Trigger Condition | Automated Action Executed | Affected Module(s) | Service / Controller File |
|---|---|---|---|---|---|
| `TRG-01` | **Recruitment (ATS)** | Candidate executes digital e-signature on offer portal. | Locks offer PDF with SHA-256 seal; dispatches confirmation email to candidate; alerts hiring recruiter. | Recruitment | `publicOfferController.js`, `offerLetterService.js` |
| `TRG-02` | **Recruitment (ATS)** | Recruiter triggers HRMS bridge on accepted offer. | Provises new `Employee` record, assigns sequential `EMP-YYYY-XXXX` code, provisions active `User` account, updates candidate stage to `hired`. | Recruitment, HRMS, Auth | `onboardingBridgeService.js`, `hiringHrmsBridgeController.js` |
| `TRG-03` | **CRM** | Sales rep converts inbound lead. | Atomically creates `Company`, `Contact`, and `Deal` records; copies contact phone and email; archives lead as `converted`. | CRM | `leadController.js` |
| `TRG-04` | **CRM** | Deal dragged to `won` stage. | Generates draft `SalesOrder` and accounts receivable `Invoice`; prompts stock reservation check. | CRM, Inventory | `orderInvoiceController.js`, `accountingHookService.js` |
| `TRG-05` | **CRM** | Deal remains in stage for $\ge 14$ days. | Flags deal with visual amber SLA alert (`14d stalled`); triggers Groq AI deal risk audit and recommended recovery action. | CRM, Analytics | `dealController.js`, `crmAiService.js` |
| `TRG-06` | **CRM** | CRM Task passes `dueDate` without completion. | Elevates priority to `urgent`; sets `isOverdue: true`; creates in-app notification in `CrmNotification`. | CRM | `crmSlaEscalationService.js` |
| `TRG-07` | **Expenses** | Claim submitted with amount $\le \$500$. | Automatically assigns approval task to employee's direct manager (`managerId` from HRMS). | Expenses, HRMS | `expenseClaimController.js`, `approvalWorkflowEngine.js` |
| `TRG-08` | **Expenses** | Claim submitted with amount $> \$500$. | Enforces dual-tier approval: routes first to Direct Manager, then to Finance Controller. | Expenses | `expenseApprovalController.js` |
| `TRG-09` | **Expenses** | Claim submission causes budget overrun. | Flags claim with amber `Budget Overrun Warning` detailing dollar deficit against department budget cap. | Expenses | `policyEngineService.js`, `expenseBudgetController.js` |
| `TRG-10` | **Inventory** | Item stock drops below `reorderPoint`. | Generates low-stock alert; invokes AI requisition builder to formulate draft Purchase Requisition (PR). | Inventory | `inventoryAiController.js`, `inventoryForecastService.js` |
| `TRG-11` | **Inventory** | Goods Receipt Note (GRN) confirmed. | Commits inward units to `StockLedger`; recalculates item Weighted Average Cost (WAC); marks parent PO as `fulfilled`. | Inventory | `procurementController.js`, `stockLedgerService.js` |
| `TRG-12` | **Platform Auth** | Administrator invites new user. | Signs cryptographic time-limited invite token; dispatches corporate invitation email via Nodemailer. | Platform Core | `authController.js`, `emailService.js` |

---

## 12.3 Email Notification & Communication Automation

The universal email subsystem (`Backend/src/services/emailService.js`) interfaces with corporate SMTP relays (AWS SES, SendGrid, Mailgun, or standard TLS SMTP):
- **Dynamic HTML Templating:** Merges tenant branding, corporate logos, and context variables into responsive email templates.
- **Simulated Development Transport:** When SMTP credentials are not configured in local development, the service logs emails to the console with complete preview metadata, ensuring zero local setup blockers.
- **Key Automated Email Workflows:**
  1. *User Invitation & Password Setup:* Signed tokenized link allowing new hires to establish authentication credentials.
  2. *Job Offer Dispatch:* Formatted email incorporating company greeting, offered designation, compensation summary, and secure public signing token link.
  3. *Offer Acceptance Receipt:* PDF offer letter attachment delivered to candidate and talent acquisition team upon signature completion.
  4. *Expense Claim Status Notifications:* Real-time notifications dispatched to employees when claims are approved, rejected, or cleared in a payment batch.
  5. *Task SLA Overdue Escalations:* Daily digest notifying reps and managers of past-due sales deliverables.

---

## 12.4 The ATS-to-HRMS Onboarding Bridge

The **ATS-to-HRMS Bridge** (`Backend/src/services/onboardingBridgeService.js`) solves one of the most persistent operational frictions in enterprise software: the disconnect between candidate hiring and employee record initialization.

Figure 12.2 details the automated state transformation sequence.

```mermaid
sequenceDiagram
    autonumber
    participant ATS as Candidate Model (ATS)
    participant Offer as JobOffer Model
    participant Bridge as OnboardingBridgeService.js
    participant HRMS as Employee Model (HRMS)
    participant Auth as User Model (Platform)
    participant Mail as EmailService.js

    Offer->>Bridge: Candidate Accepts Offer (Status: 'accepted')
    Bridge->>Bridge: generateEmployeeCode(orgId) -> "EMP-2026-0089"
    
    Bridge->>HRMS: Employee.create({<br/>  fullName: Candidate.fullName,<br/>  email: Candidate.email,<br/>  phone: Candidate.phone,<br/>  employeeCode: "EMP-2026-0089",<br/>  departmentId: JobOffer.departmentId,<br/>  designationId: JobOffer.designationId,<br/>  salary: JobOffer.offeredSalary,<br/>  joiningDate: JobOffer.joiningDate<br/>})
    HRMS-->>Bridge: New Employee Created (_id: "emp_89")
    
    Bridge->>Auth: User.create({<br/>  organizationId: Candidate.organizationId,<br/>  email: Candidate.email,<br/>  fullName: Candidate.fullName,<br/>  role: "employee",<br/>  status: "active"<br/>})
    Auth-->>Bridge: New User Account Created (_id: "usr_89")
    
    Bridge->>ATS: Candidate.updateOne({ stage: "hired", convertedEmployeeId: "emp_89" })
    Bridge->>Offer: JobOffer.updateOne({ status: "bridged", convertedEmployeeId: "emp_89" })
    
    Bridge->>Mail: sendOnboardingWelcomeEmail(Candidate.email, credentials)
```

*Figure 12.2: Automated Data Transition via the Onboarding Bridge Service.*

---

## 12.5 Bulk Data Export & Reporting Automation

Nebula HUB supports programmatic extraction of all enterprise operational datasets (`Backend/src/services/exportService.js` and `analyticsExportService.js`):
1. **Streaming CSV Generation:** High-volume datasets (e.g., millions of `StockLedger` transactions or `ExpenseClaim` records) are streamed directly from MongoDB cursors into the HTTP response stream with `Content-Type: text/csv`, avoiding Node.js server heap exhaustion.
2. **Banking Payment Batch Clearings:** Approved expense claims are assembled by `expensePaymentBatchController.js` into standardized ACH/CSV clearing batches for direct upload into external banking disbursement portals.
3. **Automated Audit Packs:** The `auditPackService.js` compiles an organization's complete financial, hiring, and compliance records into a compressed archive for external regulatory review.
