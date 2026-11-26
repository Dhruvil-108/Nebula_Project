# Module 5: Human Resource Management System (HRMS)

**System:** Nebula HUB Multi-Tenant Business ERP  
**Category:** Module Technical Specification & AI Feature Guide  
**Language/Tone:** Simple Technical Terms (Evaluation & Report Ready)

---

## 1. Module Overview

The **Human Resource Management System (HRMS)** module serves as the central employee record and workplace operations engine for Nebula HUB. It handles everything relating to the company's workforce: employee profiles, multi-shift scheduling, daily attendance and breaks, leave policies and monthly accruals, compensatory off grants, complex payroll calculation with loss-of-pay (LOP) deductions, performance OKRs, 9-box talent grids, and employee lifecycle events (onboarding to exit clearance).

### Who Uses It?
- **Employees:** Clock in/out, view assigned shifts, request leaves, regularize missed attendance, view digital payslips, and set personal OKR goals.
- **Managers & Team Leads:** Approve leaves, approve attendance regularizations, evaluate quarterly performance appraisals, and manage team shifts.
- **HR Administrators:** Manage master employee dossiers, configure leave policies, run monthly payroll, publish announcements, and track attrition risks.
- **Executive Leadership:** Inspect the interactive organizational chart, monitor headcount budgets, and review company-wide talent distributions.

---

## 2. Core Functional Features (In Simple Technical Terms)

### 2.1 Master Employee Dossier & Organizational Structure (`Employee`, `Department`, `Designation`, `BranchLocation`)
- **What it does:** Maintains complete digital records for every worker in the organization.
- **How it works technically:** Tracks personal info, statutory IDs (PAN, Aadhaar, SSN), bank details, assigned department, job designation (e.g., L1 to L7 grade bands), branch office (e.g., Headquarters, Remote), and reporting manager. Updates automatically reflect in system-wide permissions and workflows.
- **Key Models:** `Employee`, `Department`, `Designation`, `BranchLocation`, `User`.

### 2.2 Interactive Organizational Chart (`orgChartController`)
- **What it does:** Visualizes the entire corporate reporting hierarchy as an interactive tree.
- **How it works technically:** Dynamically traverses `managerId` relationships to build a multi-level tree starting from the CEO/Executive Director down to individual contributors, calculating direct and total team report counts.
- **Key Models:** `Employee`, `Department`.

### 2.3 Multi-Shift Management & Rostering (`Shift`, `EmployeeShift`)
- **What it does:** Allows companies to operate morning, evening, night, or rotational shifts with custom workweeks and grace periods.
- **How it works technically:** Defines shift start/end times, grace periods (e.g., 15 minutes before being flagged as late), half-day thresholds, and active workweek days (e.g., Monday through Friday). Shifts can be assigned to individual employees or bulk-assigned to entire departments with effective start/end dates.
- **Key Models:** `Shift`, `EmployeeShift`.

### 2.4 Live Attendance Clocking Engine (`AttendanceRecord`)
- **What it does:** Tracks daily work hours, punctuality, and breaks in real time.
- **How it works technically:**
  - **Check-In:** Records arrival timestamp; compares against the employee's active shift to flag late arrivals (`isLate: true`).
  - **Breaks:** Supports multiple lunch and coffee breaks (`break-in` and `break-out`) to record actual net working minutes.
  - **Check-Out:** Concludes the daily shift, calculates total minutes worked, and classifies the day as `present`, `half_day`, or `absent`.
  - **Roster & Summary:** Gives managers an org-wide live dashboard showing who is clocked in, on break, or absent today.
- **Key Models:** `AttendanceRecord`, `Shift`.

### 2.5 Attendance Regularization Workflows (`AttendanceRegularization`)
- **What it does:** Lets employees fix attendance records when they forget to clock in or experience biometric device failures.
- **How it works technically:** The employee submits a regularization request with a reason (e.g., `missed_check_in`, `outdoor_duty`, `work_from_home`). It triggers a workflow notification to their manager. When approved, the original attendance record is updated and marked `isRegularized: true`.
- **Key Models:** `AttendanceRegularization`, `AttendanceRecord`.

### 2.6 Leave Policy Engine, Accruals & Sandwich Rule (`LeaveType`, `LeaveBalance`, `LeaveRequest`, `LeaveLedger`)
- **What it does:** Manages employee vacation, sick leave, and casual time-off with automated monthly quotas.
- **How it works technically:**
  - **Monthly Accrual Batch:** Runs at the start of each month to credit earned leave quotas (e.g., +1.5 days/month) into the employee's balance.
  - **Sandwich Rule Engine:** If enabled, checks if an employee takes leave on Friday and Monday; if so, it automatically deducts the intervening weekend days from their leave balance.
  - **Leave Ledger:** Every accrual, deduction, and expiration creates an immutable transaction entry in the `LeaveLedger` for complete auditability.
- **Key Models:** `LeaveType`, `LeaveBalance`, `LeaveRequest`, `LeaveLedger`.

### 2.7 Compensatory Off Management (`CompOffGrant`)
- **What it does:** Awards extra paid time off to employees who work overtime on weekends or public holidays.
- **How it works technically:** An employee files a comp-off grant specifying the weekend date and overtime hours worked (minimum 1 hour). Once verified by their manager, the system automatically adds 0.5 or 1.0 day to their leave balance.
- **Key Models:** `CompOffGrant`, `LeaveBalance`, `LeaveLedger`.

### 2.8 Enterprise Compensation & Automated Payroll Engine (`SalaryStructure`, `PayrollRun`, `Payslip`)
- **What it does:** Computes monthly payroll, deducts taxes and Loss of Pay (LOP), and generates digital payslips.
- **How it works technically:**
  1. **Salary Structure:** Defines annual CTC broken down into Basic Pay (50%), HRA (20%), Special Allowance, and statutory deductions (PF, Professional Tax, TDS).
  2. **Payroll Execution:** Evaluates the month's attendance records. If an employee had unauthorized absences, it calculates LOP days and prorates earnings accordingly.
  3. **Approval & Disbursal:** The payroll run is reviewed, approved by HR Admin, and marked paid, automatically publishing digital payslips that employees can view or download as PDFs.
- **Key Models:** `SalaryStructure`, `PayrollRun`, `Payslip`.

### 2.9 Performance Management, OKRs & 9-Box Grid (`Goal`, `ReviewCycle`, `PerformanceReview`)
- **What it does:** Aligns team goals with company objectives and tracks employee appraisals.
- **How it works technically:** Employees define Objectives with measurable Key Results (OKRs) and log periodic progress check-ins. During review cycles, managers conduct 360-degree reviews and place employees on the **9-Box Talent Matrix** (evaluating Performance vs. Potential) to identify future leaders.
- **Key Models:** `Goal`, `ReviewCycle`, `PerformanceReview`.

### 2.10 HR Helpdesk, Policies & Corporate Announcements (`HrTicket`, `PolicyDocument`, `Announcement`)
- **What it does:** Handles internal employee inquiries, publishes company handbooks with digital acknowledgement signatures, and broadcasts company-wide news.
- **Key Models:** `HrTicket`, `PolicyDocument`, `Announcement`.

---

## 3. AI-Powered Features (In Simple Technical Terms)

The HRMS module incorporates 5 AI tools on the Python microservice to assist HR teams in retaining talent, answering employee questions, and optimizing operations:

```
[HRMS Workforce Data] ──> [Python AI Engine] ──> [Strategic Talent Insights]
                                │
               ┌────────────────┼────────────────┐
               ▼                ▼                ▼
         HR Copilot       Attrition Risk    Skill Gap Match
```

### 3.1 HR AI Virtual Copilot
- **What it does:** An intelligent chat assistant that answers employee questions about company policy 24/7.
- **Simple Technical Flow:**
  1. An employee asks: *"How many sick leaves do I have left?"* or *"What is our policy on remote work during travel?"*
  2. The AI inspects the employee's real-time leave balances and searches the company's verified `PolicyDocument` library.
  3. Returns a concise, personalized answer instantly without burdening the HR department.

### 3.2 Automated Employee Flight / Attrition Risk Detection
- **What it does:** Warns HR administrators about employees who might be thinking about leaving the company before they quit.
- **Simple Technical Flow:**
  1. The AI model monitors objective, anonymized workplace indicators:
     - Stagnation in current grade/title (> 24 months without promotion).
     - Sudden spikes in sick leave or irregular attendance patterns.
     - Decline in goal check-in frequency and OKR progress.
     - Significant compensation divergence compared to department peers.
  2. Assigns a risk score (`low`, `medium`, `high`) with retention recommendations (e.g., *"Schedule compensation review and assign new challenging project"*).

### 3.3 AI Performance Appraisal Review Assistant
- **What it does:** Helps managers write constructive, balanced, and unbiased performance review feedback.
- **Simple Technical Flow:**
  1. The manager enters rough bullet points about an employee's accomplishments and areas for growth.
  2. The AI rewrites the review into professional, encouraging, and growth-oriented language that avoids personal bias and aligns with company evaluation rubrics.

### 3.4 Smart Skill Gap & Training Recommender
- **What it does:** Identifies what skills an employee or department is missing and recommends courses to train them.
- **Simple Technical Flow:**
  1. Compares the employee's current verified skills (`EmployeeSkill`) against the competencies required for their next career promotion grade (`Designation`).
  2. Recommends internal training workshops (`Training`) available in the company catalog to bridge that exact skill gap.

### 3.5 Shift & Roster Optimization Assistant
- **What it does:** Suggests the best shift schedule to ensure adequate office and warehouse coverage.
- **Simple Technical Flow:**
  1. Analyzes historical attendance rates, upcoming approved leave requests, and branch requirements.
  2. Suggests an optimized schedule distribution that avoids understaffed shifts while respecting employee working-hour limits.

---

## 4. End-to-End HRMS Operational Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Employee
    actor Manager
    actor HRAdmin
    participant Frontend as Web App
    participant Backend as Node.js API
    participant AI as Python AI Service
    participant DB as MongoDB

    Employee->>Frontend: Check-In at 09:02 AM
    Frontend->>Backend: POST /api/v1/hr/attendance/check-in
    Backend->>DB: Record Clock-In (Punctual, Shift: Morning)

    Employee->>Frontend: Apply for 1-Day Leave
    Frontend->>Backend: POST /api/v1/hr/leaves/requests
    Backend->>DB: Check Sandwich Rule & Balance; Status: Pending
    Manager->>Frontend: Approve Leave Request
    Backend->>DB: Status: Approved; Deduct from LeaveBalance

    HRAdmin->>Frontend: Trigger End-of-Month Payroll
    Frontend->>Backend: POST /api/v1/hr/payroll/runs
    Backend->>DB: Evaluate Total Worked Days & LOP Days
    Backend->>DB: Prorate Basic + Allowances - Deductions (TDS, PF)
    Backend->>DB: Save PayrollRun (Status: Draft)

    HRAdmin->>Frontend: Approve & Mark Paid
    Backend->>DB: Status: Paid; Publish Digital Payslips
    Employee->>Frontend: Open "My Payslips" & Download PDF

    HRAdmin->>Frontend: Inspect Executive Attrition Insights
    Frontend->>AI: Recompute Flight Risk Models
    AI-->>Frontend: 2 Employees Flagged as High Risk (Retention Plan Generated)
```

---

## 5. Summary of Benefits & Real-World Impact

1. **Automated Mathematical Accuracy:** Payroll proration, tax withholdings, and LOP calculations are 100% automated, eliminating spreadsheet errors.
2. **Fair & Transparent Timekeeping:** Shift grace periods and self-service regularization give employees flexibility while preventing time theft.
3. **Proactive Employee Retention:** Attrition risk AI alerts managers to flight risks months before an employee hands in their resignation.
4. **Self-Service Autonomy:** Employees manage their leaves, check-ins, payslips, and policy questions independently from their mobile device or laptop.
