# Module 2: Expenses & Spend Management

**System:** Nebula HUB Multi-Tenant Business ERP  
**Category:** Module Technical Specification & AI Feature Guide  
**Language/Tone:** Simple Technical Terms (Evaluation & Report Ready)

---

## 1. Module Overview

The **Expenses & Spend Management** module gives organizations full visibility and automated control over employee business spending. It allows employees to upload receipt photos or invoices, automatically extracts financial numbers using Computer Vision (OCR), enforces corporate travel and spend policies, routes claims through approval workflows, and executes payment clearing to reimburse employees.

### Who Uses It?
- **Employees:** File claims for travel, client dinners, equipment purchases, and taxi rides; track reimbursement status.
- **Team Managers:** Review and approve team expense claims against department budgets.
- **Finance & Accounting Specialists:** Verify receipts, enforce tax/statutory requirements, reconcile cash advances, and execute payment clearing.
- **Executives & Auditors:** Monitor department spend vs. budget and audit flagged duplicate or abnormal claims.

---

## 2. Core Functional Features (In Simple Technical Terms)

### 2.1 Self-Service Expense Claim Filing (`ExpenseClaim`)
- **What it does:** Allows employees to create an expense report, enter the merchant name, choose the currency (e.g., USD, INR, EUR), and attach itemized receipt photos.
- **How it works technically:** A claim contains multiple line items. The backend validates required receipt attachments, converts amounts to the organization's base currency using dynamic exchange rates (`FxRate`), and calculates total reimbursable amounts.
- **Key Models:** `ExpenseClaim`, `Receipt`, `FxRate`.

### 2.2 Spend Categories & Policy Rules Engine (`ExpenseCategory`, `ExpensePolicy`)
- **What it does:** Organizes expenses into buckets (Meals, Flights, Hotels, Software) and enforces spending limits.
- **How it works technically:** Each category has rules: maximum limit per transaction, whether a receipt is mandatory for claims above a certain amount (e.g., mandatory if > $25), and whether managerial pre-approval is required. The system automatically rejects or flags claims violating these rules.
- **Key Models:** `ExpenseCategory`, `ExpensePolicy`.

### 2.3 Departmental Budget Tracking & Headroom Checks (`DepartmentBudget`)
- **What it does:** Prevents departments from overspending their quarterly or annual financial allocations.
- **How it works technically:** When a manager approves a claim, the system deducts the amount from the department's `availableBudget`. If a claim exceeds the remaining headroom, the system alerts the manager and requires an escalation approval.
- **Key Models:** `DepartmentBudget`, `Department`.

### 2.4 Multi-Tier Approval Workflows (`ApprovalWorkflow`, `ApprovalInstance`)
- **What it does:** Routes claims through a multi-step approval chain based on the expense amount.
- **How it works technically:** 
  - Claims under $500: direct manager approval only.
  - Claims between $500 and $2,500: direct manager $\rightarrow$ Department Head.
  - Claims over $2,500: manager $\rightarrow$ Finance Lead $\rightarrow$ VP / CFO.
  Each step logs timestamps, reviewer comments, and audit trails.
- **Key Models:** `ApprovalWorkflow`, `ApprovalInstance`.

### 2.5 Mileage & Per-Diem Calculations (`MileageRate`, `PerDiemRate`)
- **What it does:** Standardizes daily food and lodging allowances and reimburses vehicle travel per kilometer/mile without requiring fuel receipts.
- **How it works technically:** The employee enters kilometers driven and vehicle type (car, motorcycle). The system multiplies distance by active `MileageRate`. For multi-day business trips, per-diem rates auto-calculate daily allowances based on the destination city.
- **Key Models:** `MileageRate`, `PerDiemRate`.

### 2.6 Cash Advances & Reconciliation (`CashAdvance`)
- **What it does:** Disburses money to employees before business trips and reconciles leftover cash afterward.
- **How it works technically:** An employee requests an advance (e.g., $1,000 for an international conference). Once approved and disbursed, future expense claims are credited against this advance until the balance is reconciled to zero.
- **Key Models:** `CashAdvance`, `ExpenseClaim`.

### 2.7 Payment Batch Clearing & Bank Export (`PaymentBatch`)
- **What it does:** Groups all approved claims into a single payment batch and generates bank-ready transfer files.
- **How it works technically:** Finance selects all claims with status `approved`, bundles them into a `PaymentBatch`, and marks them `cleared`. The system generates a formatted CSV export with employee bank account numbers and IFSC/routing codes for automated bank disbursement.
- **Key Models:** `PaymentBatch`, `ExpenseClaim`.

---

## 3. AI-Powered Features (In Simple Technical Terms)

The Expenses module utilizes 5 AI tools running on the Python microservice to eliminate manual data entry and catch suspicious claims before money is paid out:

```
[Receipt Image] ──> [ONNX Computer Vision OCR] ──> [LLM Parser]
                              │
               ┌──────────────┼──────────────┐
               ▼              ▼              ▼
         Auto-Extract   Categorize    Anomaly Check
```

### 3.1 Computer Vision Receipt OCR & Extraction
- **What it does:** Reads a receipt photo taken with a smartphone and automatically fills in the merchant name, date, invoice number, total amount, taxes, and currency.
- **Simple Technical Flow:**
  1. The user uploads a photo of a restaurant bill, taxi receipt, or flight ticket (`.png`, `.jpg`, `.pdf`).
  2. The local OCR engine (`RapidOCR` / `ONNX` runtime) identifies bounding boxes and reads the text lines.
  3. The extracted text is processed by the LLM, which isolates financial figures, separating VAT/GST taxes from the net total.
  4. Form fields on the screen are filled automatically in less than 2 seconds.
- **Error Handling:** If the image is blurry, unreadable, or not a financial receipt, the system prompts the user with an error toast (`"Receipt unreadable: Please upload a clearer image"`).

### 3.2 Smart Expense Auto-Categorization
- **What it does:** Knows which bucket an expense belongs to based on the merchant name and line items.
- **Simple Technical Flow:**
  1. Takes the merchant name and description (e.g., *"Uber Technologies Inc."* or *"Marriott Downtown"*).
  2. The AI matches it against the company's active category list (`Ground Travel`, `Lodging`, `Software Subscriptions`).
  3. Automatically selects the category and tax classification code (`TaxCode`), eliminating wrong category submissions.

### 3.3 Expense Fraud & Anomaly Detection
- **What it does:** Scans claims for suspicious patterns, duplicate submissions, inflated prices, and weekend entertainment claims.
- **Simple Technical Flow:**
  1. When an expense is submitted, the AI runs a multi-check audit:
     - **Duplicate Check:** Looks for identical amounts and timestamps submitted by the same or different employees.
     - **Timing Check:** Flags expenses incurred on non-working days or outside official trip dates.
     - **Price Benchmark Check:** Flags if a dinner claim of $450 in a rural town is 300% higher than average peer claims.
  2. Returns a Risk Score (`low`, `medium`, `high`) with specific explanation flags displayed on the manager's approval dashboard.

### 3.4 Conversational Expense Filing (Chat-to-File)
- **What it does:** Lets employees file an expense simply by typing a conversational sentence.
- **Simple Technical Flow:**
  1. The employee types: *"Took an Uber to the client presentation yesterday for $38.50"*.
  2. The LLM extracts the entities:
     - Merchant: `Uber`
     - Amount: `38.50`
     - Currency: `USD`
     - Date: `Yesterday's date`
     - Category: `Travel`
     - Purpose: `Client presentation`
  3. Pre-populates a new draft claim ready for one-click submission.

### 3.5 Policy Compliance & Auto-Approval Scoring
- **What it does:** Evaluates whether a claim is 100% compliant with company rules and can be safely fast-tracked for payment.
- **Simple Technical Flow:**
  1. Compares claim details against the active `ExpensePolicy`.
  2. If the receipt is verified, amount is within policy limits, no anomalies are detected, and department budget is healthy, it assigns a high confidence score.
  3. Organizations can enable auto-approval for low-risk claims under a threshold (e.g., < $50).

---

## 4. End-to-End Expense Lifecycle Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Employee
    actor Manager
    actor Finance
    participant Frontend as Web App
    participant Backend as Node.js API
    participant AI as Python AI Service
    participant DB as MongoDB

    Employee->>Frontend: Upload Receipt Photo
    Frontend->>AI: Send Receipt to Vision OCR
    AI-->>Frontend: Extracted: Merchant, Date, $125.00, Meals
    Employee->>Frontend: Confirm & Submit Claim
    Frontend->>Backend: POST /api/v1/expenses/claims
    Backend->>AI: Run Anomaly & Policy Compliance Check
    AI-->>Backend: Anomaly Score: Low (0.05), Compliant
    Backend->>DB: Save Claim (Status: Pending Approval)

    Manager->>Frontend: Open Approvals Dashboard
    Frontend->>Backend: GET /api/v1/expenses/approvals
    Backend->>DB: Check Department Budget Headroom
    Manager->>Frontend: Click "Approve Claim"
    Frontend->>Backend: PATCH /api/v1/expenses/claims/:id/approve
    Backend->>DB: Deduct Budget, Status: Approved

    Finance->>Frontend: Batch Approved Claims
    Frontend->>Backend: POST /api/v1/expenses/batches
    Backend->>DB: Status: Cleared / Paid
    Backend-->>Finance: Generate Bank Transfer CSV
```

---

## 5. Summary of Benefits & Real-World Impact

1. **Zero Manual Typing:** Employees snap a picture of a receipt, and AI OCR fills out dates, amounts, and taxes automatically.
2. **Eliminates Budget Overruns:** Real-time headroom checks prevent managers from accidentally authorizing spend that exceeds their quarterly budget.
3. **Stops Duplicate Fraud:** The AI cross-checks amounts, dates, and receipt images to catch accidental or deliberate double-claiming.
4. **Faster Reimbursement Cycles:** Clean, policy-compliant claims move through automated multi-tier approval workflows in hours instead of weeks.
