# Chapter 7: Expenses & Spend Management Module

**Document Reference:** `DOC-07-MODULE-EXPENSES`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** Corporate Spend & Reimbursement Governance  
**System Name:** Nebula HUB  

---

## 7.1 Purpose & Business Value

The Expenses & Spend Management module provides financial governance, expenditure tracking, and automated reimbursement workflows for organizational employees. It replaces paper-based receipts, email-based approval chains, and manual spreadsheet auditing with a real-time, policy-enforced digital platform.

### Business Value
1. **Prevents Budget Overruns:** Continuously tracks departmental expenditures against allocated fiscal budgets, warning managers of impending over-utilization prior to claim authorization.
2. **Automates Fraud & Anomaly Detection:** Applies computer vision OCR and deterministic policy rules to detect duplicate receipt filings, missing tax invoices, weekend spend anomalies, and per diem threshold violations.
3. **Accelerates Reimbursement Cycles:** Reduces claim settlement turnaround from weeks to days through multi-tier automated routing and bulk payment batch generation.
4. **Simplifies Global Spend:** Supports multi-currency filings with automated foreign exchange (FX) conversion into the organization's base currency.

---

## 7.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `EXP-FEAT-01` | Self-Service Expense Ingestion | **[Implemented]** | `expenseClaimController.js`, `ExpenseClaim.js`, `MyExpensesPage.tsx` | Filing of itemized corporate expenses with receipt uploads. |
| `EXP-FEAT-02` | Offline Computer Vision Receipt OCR | **[Implemented]** | `expenseAiScanController.js`, `ai/app/modules/expenses/ocr.py` | Local RapidOCR extraction of merchant, date, tax, and total. |
| `EXP-FEAT-03` | Natural Language Expense Parser | **[Implemented]** | `expenseClaimController.js`, `ai/app/routers/expenses.py` | Conversational text parsing into structured expense claims. |
| `EXP-FEAT-04` | Configurable Corporate Policy Engine | **[Implemented]** | `expensePolicyController.js`, `ExpensePolicy.js`, `policyEngineService.js` | Enforces category caps, receipt mandates, and weekend rules. |
| `EXP-FEAT-05` | Multi-Tier Approval Hierarchy | **[Implemented]** | `expenseApprovalController.js`, `ExpenseApprovalsPage.tsx` | Threshold-based sequential routing (Manager $\rightarrow$ Finance Officer). |
| `EXP-FEAT-06` | Departmental Budget Allocation | **[Implemented]** | `expenseBudgetController.js`, `DepartmentBudget.js`, `ExpenseBudgetsPage.tsx` | Monthly and quarterly fiscal spend caps per cost center. |
| `EXP-FEAT-07` | Cash Advance Management | **[Implemented]** | `expenseCashAdvanceController.js`, `CashAdvance.js` | Requesting and reconciling upfront cash disbursements. |
| `EXP-FEAT-08` | Travel Authorization Requests | **[Implemented]** | `expenseTravelRequestController.js`, `TravelRequest.js` | Pre-trip travel itinerary and per-diem allowance requests. |
| `EXP-FEAT-09` | Payment Batch Settlement & Export | **[Implemented]** | `expensePaymentBatchController.js`, `PaymentBatch.js` | Grouping approved claims into clearing files (CSV/ACH format). |
| `EXP-FEAT-10` | Mileage & Per Diem Calculator | **[Implemented]** | `expenseSpecialSpendController.js`, `MileageRate.js`, `PerDiemRate.js` | Standardized distance and daily food/lodging allowances. |
| `EXP-FEAT-11` | Automated Bank Direct Settlement | **[Planned]** | `Backend/src/services/paymentService.js` | Direct API push to banking rails (Stripe Treasury / Wise API). |

---

## 7.3 Actors and Roles

- **Employee (`employee` / `intern`):** Incurs business expenses, snaps/uploads receipt images, reviews policy warnings, and tracks reimbursement statuses.
- **Direct Manager (`manager`):** Reviews first-tier claims submitted by direct reports, verifying business justification and receipt clarity.
- **Finance Controller / Auditor (`finance` / `auditor`):** Executes second-tier compliance checks, reviews tax invoices, monitors department budgets, and executes payment batches.
- **System Administrator (`admin`):** Configures expense categories, policy threshold parameters, mileage rates, and cost center budgets.

---

## 7.4 Use Case Specifications

```mermaid
flowchart TD
    Employee((Employee))
    Manager((Direct Manager))
    Finance((Finance Officer))

    subgraph ExpenseUseCases["Expense Management Module"]
        UC1[Upload Receipt / Scan OCR]
        UC2[Submit Expense Claim]
        UC3[Validate Against Policy Engine]
        UC4[Tier-1 Manager Review]
        UC5[Tier-2 Finance Audit]
        UC6[Check Department Budget Cap]
        UC7[Compile Payment Batch]
        UC8[Export Banking Clearing File]
    end

    Employee --> UC1
    Employee --> UC2
    UC2 --> UC3
    Manager --> UC4
    Finance --> UC5
    UC5 --> UC6
    Finance --> UC7
    Finance --> UC8
```

*Figure 7.1: Use Case Diagram for Expense Filing, Approval, and Reimbursement.*

### Detailed Use Case: Tier-2 Finance Approval & Budget Check (`UC-EXP-05`)
- **Primary Actor:** Finance Officer (`finance`)
- **Preconditions:** Expense claim has been authorized by the Tier-1 Direct Manager and exceeds the secondary audit threshold (e.g., > $500).
- **Main Flow:**
  1. Finance officer accesses the `Expense Approvals` workbench.
  2. The system displays the claim details, uploaded receipt preview, and policy compliance verification badge.
  3. The system queries `DepartmentBudget` for the submitting employee's department and calculates cumulative spend for the current fiscal period.
  4. If cumulative spend + current claim $\le$ budget cap, the system displays a green budget health indicator.
  5. The finance officer approves the claim. The status transitions to `approved`.
- **Alternate Flow:**
  - *Budget Exceeded:* Cumulative spend exceeds the allocated cap. The system displays an amber warning: *"Warning: Approving this claim exceeds Marketing Q4 budget by $320."* The officer may approve with justification or reject the claim.
- **Postconditions:** Claim enters the `approved` pool ready for grouping into the next scheduled `PaymentBatch`.

---

## 7.5 User Interface Navigation Flow

```mermaid
flowchart LR
    ExpNav[Expenses Hub] --> Overview[Spend Overview & KPIs]
    ExpNav --> MyClaims[My Expenses]
    ExpNav --> Approvals[Approval Workbench]
    ExpNav --> Budgets[Department Budgets]
    ExpNav --> Categories[Expense Categories]
    
    MyClaims --> NewClaimModal[File New Claim Modal]
    NewClaimModal --> OcrScan[AI Receipt Scanner]
    NewClaimModal --> NlParse[Natural Language Parser]
    Approvals --> BatchModal[Create Payment Batch Modal]
```

*Figure 7.2: Expenses Module UI Hierarchy and Screen Transitions.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/expenses` | `ExpensesOverviewPage.tsx` | High-level spend analytics, pending approvals counter, category breakdown. |
| `/dashboard/expenses/my-claims` | `MyExpensesPage.tsx` | Submit claims, view personal claim status, download expense receipts. |
| `/dashboard/expenses/approvals` | `ExpenseApprovalsPage.tsx` | Manager & finance review table, one-click approvals, batch clearing. |
| `/dashboard/expenses/budgets` | `ExpenseBudgetsPage.tsx` | View and set monthly/quarterly spend budgets per department. |
| `/dashboard/expenses/categories` | `ExpenseCategoriesPage.tsx` | Configure tax codes, GL accounts, and category limits. |

---

## 7.6 Backend Workflows & Sequence Diagrams

### 7.6.1 Receipt OCR Ingestion & Policy Verification Pipeline
Figure 7.3 illustrates the end-to-end receipt upload, computer vision OCR extraction, and policy validation sequence.

```mermaid
sequenceDiagram
    autonumber
    actor Emp as Employee Browser
    participant Gateway as Express Gateway (expenseAiScanController.js)
    participant PythonAI as FastAPI AI Service (ai/app/modules/expenses/ocr.py)
    participant RapidOCR as RapidOCR ONNX Engine
    participant Policy as policyEngineService.js
    participant DB as MongoDB (ExpenseClaim Collection)

    Emp->>Gateway: POST /api/v1/expenses/ai/scan-receipt (Image File)
    Gateway->>PythonAI: POST /v1/expenses/receipt-ocr (Multipart)
    Note over PythonAI: 1. Decode image via Pillow<br/>2. Run RapidOCR ONNX inference<br/>3. Parse text boxes & coordinates
    PythonAI->>RapidOCR: Execute text recognition
    RapidOCR-->>PythonAI: Extracted Text Lines & Bounding Boxes
    Note over PythonAI: 4. Regex extraction: Merchant,<br/>Date, Tax Total, Net Total<br/>5. Calculate extraction confidence
    PythonAI-->>Gateway: HTTP 200 { merchant, date, amount, tax, confidence }
    
    Gateway->>Policy: evaluateClaim({ amount, category, date, organizationId })
    Note over Policy: Check category daily caps,<br/>weekend flags, and receipt rules
    Policy-->>Gateway: { passed: true, violations: [] }
    
    Gateway-->>Emp: HTTP 200 Pre-populated Claim Form + Policy Status
```

*Figure 7.3: Receipt OCR Ingestion and Policy Verification Sequence.*

---

## 7.7 State Lifecycle Diagrams

### 7.7.1 Complete Expense Claim Approval & Disbursement Lifecycle

```mermaid
stateDiagram-v2
    [*] --> draft: Employee Creates Claim
    draft --> submitted: Employee Submits Claim
    
    submitted --> under_review: Routed to Direct Manager (Tier-1)
    under_review --> finance_review: Manager Approved (Amount > Threshold)
    under_review --> approved: Manager Approved (Amount <= Threshold)
    under_review --> rejected: Manager Rejects
    
    finance_review --> approved: Finance Officer Approves
    finance_review --> rejected: Finance Officer Rejects
    
    approved --> batched: Grouped in PaymentBatch
    batched --> reimbursed: Payment Batch Disbursed / Cleared
    
    rejected --> draft: Employee Re-edits & Resubmits
    reimbursed --> [*]
```

*Figure 7.4: Finite State Machine for Corporate Expense Claim Lifecycle.*

---

## 7.8 Business Rules and Validations

1. **Mandatory Receipt Threshold:** Any expense claim exceeding $25 (or configured tenant limit) must include an uploaded image attachment; otherwise, submission is blocked.
2. **Per Diem Rate Ceilings:** Claims filed under `Per Diem` or `Meals` cannot exceed the daily statutory cap defined in `PerDiemRate` without triggering a policy violation.
3. **Dual-Audit Dollar Threshold:** Claims exceeding $500 require dual authorization: Tier-1 Manager approval followed by Tier-2 Finance audit.
4. **Duplicate Filing Prevention:** The system checks for existing claims matching the same `amount`, `date`, and `employeeId` within $\pm 2$ days, warning against duplicate reimbursement attempts.

---

## 7.9 Module Integrations

- **HRMS Module:** Reads employee reporting hierarchy (`managerId`) to dynamically route claims to the correct direct manager; references department assignments for cost center billing.
- **Unified Analytics:** Streams live expenditure data to the executive BI dashboard, enabling real-time departmental budget burn tracking.
- **AI Microservice:** Connects to `/v1/expenses/receipt-ocr` for document text recognition and `/v1/expenses/nl-parse` for conversational text parsing.

---

## 7.10 AI Features in this Module

1. **AI-EXP-01: Offline RapidOCR Receipt Scanner:** Employs ONNX-accelerated optical character recognition to extract merchant names, dates, sub-totals, and taxes from receipts without third-party cloud data leaks.
2. **AI-EXP-02: Natural Language Expense Parser:** Interprets natural language strings (e.g., *"Dinner with client Acme Corp for $85.50 on Nov 14"*) into fully itemized claim records.
3. **AI-EXP-03: Spend Copilot Assistant:** Conversational AI assistant capable of answering natural language queries regarding expense policies and department spend balances.

---

## 7.11 Known Limitations

- Direct automated ACH/SEPA wire execution via commercial banking APIs is simulated through batch export rather than direct live webhooks.
- Multi-currency transactions utilize configured FX rate tables (`FxRate` collection) rather than live financial market websockets.
