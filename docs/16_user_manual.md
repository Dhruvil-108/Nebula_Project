# Chapter 16: User Manual & Operational Guide

**Document Reference:** `DOC-16-USER-MANUAL`  
**Classification:** Academic Final-Year Project Report Specification  
**System Name:** Nebula HUB  

---

## 16.1 System Navigation & Common Controls

Nebula HUB features a centralized, responsive navigation shell designed around the **Premium Light 2.0** design system:
- **Left Navigation Sidebar:** Displays accessible module links based on the authenticated user's dynamic role permissions.
- **Top Command Bar:** Houses universal search (`Ctrl + K`), active organization tenant selector, real-time notification alerts, and personal profile settings.
- **Kanban Board Scrollers:** In wide data views (CRM Pipeline, ATS Board), users can scroll horizontally using mouse tilt, keyboard arrows, or the dedicated `ChevronLeft` and `ChevronRight` navigation buttons.

```
+-----------------------------------------------------------------------------------+
|  [LOGO] Nebula HUB   | Org: PVF Pvt Ltd   | [Search... Ctrl+K]  | (Bell) | [Avatar] |
+-----------------------------------------------------------------------------------+
| [Sidebar]          | [Main Content Area]                                          |
| - Dashboard        |                                                              |
| - CRM              |                                                              |
| - HRMS             |                                                              |
| - Recruitment      |                                                              |
| - Expenses         |                                                              |
| - Inventory        |                                                              |
| - Analytics        |                                                              |
| - Permissions      |                                                              |
+--------------------+--------------------------------------------------------------+
```

---

## 16.2 User Guide by Role Persona

---

### 16.2.1 Sales Representative Guide (`sales`)

#### Workflow 1: Managing Opportunities on the Sales Pipeline
1. Navigate to **CRM** $\rightarrow$ **Pipeline** on the left navigation sidebar.
2. The interactive Kanban board displays deals categorized by stage (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`).

[SCREENSHOT: CRM Sales Pipeline Kanban Board with Dwell Time Alerts]

3. To advance a deal, click and drag the deal card to the next target column.
4. If dragging a deal into the `Lost` column, the **Lost Reason Modal** will automatically appear. Select a structured justification (e.g., *Price too high*, *Competitor selected*) and enter the winning competitor's name.

[SCREENSHOT: Mandatory Lost Reason & Competitor Modal]

5. Click on any deal card to open the **Deal 360 Slide-over Drawer**, revealing AI risk scores, win probabilities, and automated Next-Best-Action recommendations.

#### Workflow 2: Generating a CPQ Quote
1. From the Deal Drawer, click **Generate CPQ Quote**.
2. Select catalog items, enter unit quantities, and configure applicable line-item discounts.
3. Review total margins and click **Export PDF** to generate an official branded quote document for the client.

[SCREENSHOT: CPQ Quote Builder and Vector PDF Preview]

---

### 16.2.2 Talent Acquisition Specialist Guide (`recruiter`)

#### Workflow 1: Reviewing Applicants and AI Match Scores
1. Navigate to **Recruitment** $\rightarrow$ **Candidates**.
2. Click on a candidate name to open the **Candidate 360 Drawer**.

[SCREENSHOT: Candidate 360 Drawer with PyMuPDF Resume Preview]

3. Review the candidate's extracted skills, employment history, and education parsed by the AI document engine.
4. Click **Evaluate Match** to view the candidate's compatibility score (0â€“100%) against the target job description, highlighting matched skills and identified competency gaps.

[SCREENSHOT: AI Candidate-to-Job Competency Scorecard]

#### Workflow 2: Scheduling Interviews and Submitting Scorecards
1. Select **Schedule Interview** from the candidate drawer.
2. Choose the interview round (Technical, Cultural, Executive), assign panel interviewers, and specify meeting date/time.
3. Interviewers access **Recruitment** $\rightarrow$ **Interviews**, opening their assigned rubric to submit competency ratings and hiring recommendations. Note: Once submitted, the scorecard is sealed and cannot be modified.

[SCREENSHOT: Sealed Interview Scorecard Rubric Submission]

---

### 16.2.3 Corporate Employee Guide (`employee`)

#### Workflow 1: Filing an Expense Reimbursement Claim
1. Navigate to **Expenses** $\rightarrow$ **My Expenses**.
2. Click the **+ New Expense Claim** button.

[SCREENSHOT: Expense Claim Submission Form]

3. To use receipt scanning, click **Scan Receipt** and upload a photo of your receipt. The computer vision engine will automatically populate merchant name, date, total amount, and taxes.
4. Verify the extracted fields, select the applicable **Expense Category** (e.g., *Client Meals*, *Travel*), and submit the claim.
5. The claim will automatically route to your manager for approval. Track the progress indicator (`Submitted` $\rightarrow$ `Approved` $\rightarrow$ `Reimbursed`).

#### Workflow 2: Daily Attendance Clock-In & Leave Request
1. On the home dashboard, locate the **Workforce Attendance** widget.
2. Click **Clock In** to record your daily shift start timestamp.
3. To request time off, navigate to **HRMS** $\rightarrow$ **Leaves**, review your available leave balances (Paid, Sick, Casual), and submit your dates with justification.

[SCREENSHOT: Employee Self-Service Attendance & Leave Dashboard]

---

### 16.2.4 Department Manager & Approver Guide (`manager`)

#### Workflow 1: Authorizing Expense Claims & Monitoring Budgets
1. Navigate to **Expenses** $\rightarrow$ **Approvals**.
2. Review the list of pending claims submitted by your departmental team members.

[SCREENSHOT: Multi-Tier Expense Approval Workbench]

3. Inspect the attached receipt image and check the **Policy Compliance Indicator** for flags (e.g., weekend spend, missing tax ID).
4. Review the departmental budget health meter to ensure approving the claim will not exceed your monthly allocation.
5. Click **Approve** to forward to Finance, or **Reject** with feedback.

---

### 16.2.5 Inventory & Warehouse Manager Guide (`inventory_manager`)

#### Workflow 1: Inwarding Stock via Goods Receipt Note (GRN)
1. Navigate to **Inventory** $\rightarrow$ **Procurement**.
2. Locate the authorized Purchase Order (`PO-2026-XXXX`) and click **Receive Goods**.

[SCREENSHOT: Goods Receipt Note (GRN) Inwarding Workbench]

3. Enter physically inspected quantities, input supplier batch numbers and expiry dates, and assign destination warehouse bins.
4. Click **Confirm Inwarding**. The system automatically commits positive entries to the immutable `StockLedger` and recalculates the Weighted Average Cost (WAC).

#### Workflow 2: Running Predictive Demand Forecasts
1. Navigate to **Inventory** $\rightarrow$ **AI Copilot**.
2. Select a target SKU or product category and click **Run Forecast**.

[SCREENSHOT: Predictive Stock Demand Forecast Chart and Requisition Generator]

3. Review the projected stock depletion curve and predicted stockout date.
4. Click **Generate Purchase Requisition** to automatically draft a formal PR with recommended order quantities.

---

### 16.2.6 Super Administrator Guide (`super_admin`)

#### Workflow 1: Customizing the Role Permissions Matrix
1. Navigate to **Permissions** on the left navigation sidebar.
2. Select the target role (e.g., `Sales`, `HR`, `Storekeeper`).
3. Toggle module access switches and fine-tune individual CRUD/Approve capabilities (`View`, `Create`, `Edit`, `Delete`, `Approve`, `Export`, `Manage Settings`).

[SCREENSHOT: Dynamic Multi-Tenant Permissions Matrix Configuration Page]

4. Click **Save Permissions**. Changes take effect across user sessions immediately.
