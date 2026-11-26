# Nebula HUB — Comprehensive System Workflows & Flowchart Specification

**Document Reference:** `NEBULA-FLOWCHARTS-2026`  
**Classification:** Academic Final-Year B.Tech Capstone Project Specification  
**Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
**System Name:** Nebula HUB — Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
**Diagramming Standard:** Mermaid Flowcharts (Standardized Decisions, States, and Data Flows)  
**Author:** Senior Software Architect & Technical Documentation Lead  

---

## 1. Flowchart Notation & Standard Guide

This document presents the complete collection of formal process flowcharts governing all major operational workflows across the Nebula HUB platform. Every flowchart utilizes standard decision diamonds (`{Decision}`), automated system processes (`[Process]`), manual inputs (`[/Input/]`), terminal endpoints (`([Start / End])`), and database read/write nodes (`[(Database)]`).

---

## 2. Platform Authentication, Registration & 2FA Flowchart

Figure 1 illustrates the end-to-end user onboarding, authentication, and Two-Factor Authentication (TOTP 2FA) execution flow.

```mermaid
flowchart TD
    Start([User Initiates Authentication]) --> AuthType{New Tenant or Existing User?}
    
    %% Tenant Registration Path
    AuthType -- New Organization --> EnterOrgDetails[/Enter Org Name, Domain, Industry, Admin Email, Password/]
    EnterOrgDetails --> ValidateSignup{Validate Input & Check Duplicate Org Slug}
    ValidateSignup -- Invalid / Duplicate --> SignupError[Surface 400 Bad Request Error] --> EnterOrgDetails
    ValidateSignup -- Valid --> HashPassword[Bcrypt Salted Hash 10 Rounds]
    HashPassword --> CreateOrgDB[(Create Organization in MongoDB)]
    CreateOrgDB --> CreateAdminUser[(Create Super Admin User)]
    CreateAdminUser --> InitPerms[Initialize Default Permissions Matrix]
    InitPerms --> IssueTokens[Issue 15m Access JWT & 7d Refresh Token]
    IssueTokens --> RedirectDashboard([Redirect to Onboarding Dashboard])
    
    %% User Login Path
    AuthType -- Existing User --> EnterCredentials[/Enter Email & Password/]
    EnterCredentials --> CheckCreds{Verify Email & Bcrypt Password}
    CheckCreds -- Invalid --> AuthFail[Return 401 Unauthorized] --> EnterCredentials
    CheckCreds -- Valid --> CheckStatus{User Account Status Active?}
    CheckStatus -- Disabled --> AccDisabled[Return 403 Account Disabled] --> EndAuth([Halt])
    CheckStatus -- Active --> CheckOrgSuspended{Organization isSuspended == true?}
    CheckOrgSuspended -- Suspended --> OrgBlock[Return 403 ORG_SUSPENDED] --> EndAuth
    CheckOrgSuspended -- Active --> Check2FA{isTwoFactorEnabled == true?}
    
    %% 2FA Verification
    Check2FA -- Yes --> PromptOTP[/Prompt 6-Digit TOTP Pin/]
    PromptOTP --> VerifyOTP{otplib.verifyTOTP against Base32 Secret}
    VerifyOTP -- Invalid / Expired --> OTPError[Return 401 Invalid 2FA Code] --> PromptOTP
    VerifyOTP -- Valid --> IssueTokens
    
    Check2FA -- No --> IssueTokens
```

*Figure 1: Complete User Registration, Authentication, and Two-Factor Security Flowchart.*

---

## 3. Dynamic RBAC & Module Access Gating Flowchart

Figure 2 illustrates the authorization pipeline executed by the Express gateway for every incoming protected API request.

```mermaid
flowchart TD
    Request([Incoming API Request]) --> ExtractToken[/Extract Bearer JWT from Authorization Header/]
    ExtractToken --> HasToken{Bearer Token Present?}
    HasToken -- No --> Reject401[Return 401: No access token provided] --> EndReq([Terminated])
    
    HasToken -- Yes --> VerifySig{Verify JWT Signature & Expiry via Access Secret}
    VerifySig -- Expired / Invalid --> Reject401Sig[Return 401: Token expired or invalid] --> EndReq
    
    VerifySig -- Valid --> LoadUser[(Load User Record from MongoDB)]
    LoadUser --> UserExists{User Exists & Status == active?}
    UserExists -- No --> Reject403User[Return 403: Account disabled] --> EndReq
    
    UserExists -- Yes --> CheckTenantClaim{decoded.orgId == user.organizationId?}
    CheckTenantClaim -- Mismatch --> Reject401Org[Return 401: Token organization mismatch] --> EndReq
    
    CheckTenantClaim -- Match --> CheckOrgSuspended{Organization isSuspended == true?}
    CheckOrgSuspended -- Yes --> Reject403Org[Return 403: ORG_SUSPENDED] --> EndReq
    
    CheckOrgSuspended -- No --> AttachReq[Attach req.user & req.organizationId]
    AttachReq --> CheckSuperAdmin{req.user.role == 'super_admin'?}
    CheckSuperAdmin -- Yes (Owner Bypass) --> ExecuteRoute[Pass to Controller Handler] --> EndReq
    
    CheckSuperAdmin -- No --> QueryPermissions[(Query Permission Model by OrgId, Role, Module)]
    QueryPermissions --> PermFound{Explicit Permission Row Exists?}
    PermFound -- Yes --> CheckEnabled{permission.enabled == true && action in permission.actions}
    PermFound -- No --> CheckDefaultRBAC{Check Default Role Baseline Matrix}
    
    CheckDefaultRBAC -- Authorized --> ExecuteRoute
    CheckDefaultRBAC -- Unauthorized --> Reject403Module[Return 403: Forbidden - Action not allowed] --> EndReq
    CheckEnabled -- Authorized --> ExecuteRoute
    CheckEnabled -- Unauthorized --> Reject403Module
```

*Figure 2: Dynamic Role-Based Access Control (RBAC) and Module Gate Flowchart.*

---

## 4. Customer Relationship Management (CRM) End-to-End Workflow

Figure 3 details the sales lifecycle: lead capture, AI qualification scoring, atomic conversion, drag-and-drop Kanban pipeline progression, 14-day stalled SLA detection, Next-Best-Action, CPQ quotation, and order billing.

```mermaid
flowchart TD
    LeadIn([Inbound Lead Ingestion - Web / Event / CSV]) --> StoreLead[(Store in Lead Collection - Status: New)]
    StoreLead --> TriggerAiScore[User or System Triggers AI Lead Scoring]
    TriggerAiScore --> GroqLeadScore[Groq Cloud: openai/gpt-oss-120b]
    GroqLeadScore --> DisplayScore[Display Score 0-100, Grade A-D, Positive Drivers & Risks]
    
    DisplayScore --> RepDecision{Sales Rep Qualifies Lead?}
    RepDecision -- Disqualified --> DisqualifyLead[(Update Lead Status: Disqualified)] --> ArchiveLead([Lead Archived])
    
    RepDecision -- Qualified --> ConvertAction[Click 'Convert Lead']
    ConvertAction --> AtomicConversion[(MongoDB Transaction: Create Company, Contact & Deal)]
    AtomicConversion --> UpdateLeadConverted[(Update Lead Status: Converted with Entity IDs)]
    UpdateLeadConverted --> MountDealOnKanban[Mount Deal Card on Kanban Board - Stage: Qualified]
    
    MountDealOnKanban --> CheckStalledSLA{Deal Resided in Stage >= 14 Days?}
    CheckStalledSLA -- Yes --> TriggerSLA[Display Amber Badge: 14d stalled & Run AI Risk Audit]
    CheckStalledSLA -- No --> RepAction[/Sales Rep Drags Card to Target Stage/]
    
    TriggerSLA --> FetchNBA[Groq AI Recommends Next-Best-Action NBA]
    FetchNBA --> RepAction
    
    RepAction --> TargetStageCheck{Target Stage == 'Lost'?}
    TargetStageCheck -- Yes --> PromptLostModal[/Display Mandatory Lost Reason & Competitor Modal/]
    PromptLostModal --> CommitLost[(Update Deal Stage: Lost, Record Reason, Win Prob: 0%)] --> EndDeal([Closed Lost])
    
    TargetStageCheck -- No --> AdvanceStage[(Update Deal Stage, Record Stage Dwell Time in stageHistory)]
    AdvanceStage --> IsProposal{Stage == 'Proposal'?}
    
    IsProposal -- Yes --> LaunchCPQ[Open CPQ Quote Builder]
    LaunchCPQ --> SelectProducts[/Select Catalog Items, Quantities & Discounts/]
    SelectProducts --> DiscountCheck{Line-Item Discount > 15%?}
    DiscountCheck -- Yes --> RequireMgrApproval[Route Quote for Manager Authorization] --> ApproveDiscount{Manager Approves?}
    ApproveDiscount -- No --> SelectProducts
    ApproveDiscount -- Yes --> RenderQuotePDF[PDFKit Renders Vector CPQ Quote PDF]
    DiscountCheck -- No --> RenderQuotePDF
    
    RenderQuotePDF --> SendClient[Send Quote PDF to Customer]
    SendClient --> ClientDecision{Customer Signs / Accepts Quote?}
    ClientDecision -- No --> AdvanceStage
    ClientDecision -- Yes --> MarkWon[(Update Deal Stage: Won)]
    MarkWon --> AutoSalesOrder[(Auto-Generate SalesOrder & Accounts Receivable Invoice)]
    AutoSalesOrder --> CheckStockReservation[Reserve Warehouse Stock for Ordered Items] --> ClosedWon([Closed Won & Fulfilled])
```

*Figure 3: Complete CRM Sales Opportunity, CPQ Quoting, and Pipeline Progression Flowchart.*

---

## 5. Recruitment & Applicant Tracking System (ATS) Workflow

Figure 4 details the talent intake process: manpower requisition authorization, job opening publication, resume parsing, candidate scoring, sealed scorecards, and digital offer letter signing with the automated HRMS bridge.

```mermaid
flowchart TD
    StartRec([Hiring Need Identified]) --> CreateReq[/Manager Submits Manpower Requisition: Title, Headcount, Salary Band/]
    CreateReq --> StoreReq[(Store in Requisition Collection - Status: pending_approval)]
    StoreReq --> ApproveReq{HR Director Authorizes Requisition?}
    ApproveReq -- Rejected --> RejectReq[(Status: rejected)] --> EndRec([Requisition Terminated])
    
    ApproveReq -- Approved --> PublishJob[HR Publishes Job Opening to Careers Portal]
    PublishJob --> CandidateApplies[/Candidate Applies on Public Portal: Uploads PDF Resume & Submits Form/]
    CandidateApplies --> StoreApp[(Store Application & Candidate Records)]
    
    StoreApp --> ParseResume[PyMuPDF Extracts Text -> Groq Cloud LPU Parsers]
    ParseResume --> PopulateProfile[(Populate Skills, Experience History, and Education Tags)]
    PopulateProfile --> CalcMatchScore[AI Computes Competency Match Score 0-100% vs Job Spec]
    
    CalcMatchScore --> ScreenDecision{Recruiter Advances Candidate?}
    ScreenDecision -- No --> RejectCandidate[(Update Stage: Rejected)] --> SendRejectionMail[Dispatch Rejection Notice] --> EndCand([Archived])
    
    ScreenDecision -- Yes --> ScheduleInterview[/Recruiter Schedules Interview Round & Assigns Panel/]
    ScheduleInterview --> ConductRound[Panel Conducts Interview Evaluation]
    ConductRound --> FillScorecard[/Interviewer Fills Rubric Scores & Hiring Recommendation/]
    FillScorecard --> SubmitScorecard[(Commit Scorecard - Set isSealed: true)]
    
    SubmitScorecard --> CheckAllScorecards{All Panel Scorecards Sealed?}
    CheckAllScorecards -- No --> AwaitPanel[Await Remaining Interviewers]
    CheckAllScorecards -- Yes --> ConsensusCheck{Hiring Consensus Positive?}
    ConsensusCheck -- Negative --> RejectCandidate
    
    ConsensusCheck -- Positive --> GenerateOffer[/Recruiter Enters Salary & Joining Date within Requisition Band/]
    GenerateOffer --> VerifyBand{Offered Salary <= Requisition Max Cap?}
    VerifyBand -- No --> FlagOverCap[Require Executive Compensation Override] --> VerifyBand
    VerifyBand -- Yes --> RenderOfferPDF[PDFKit Generates Vector Offer Letter PDF]
    
    RenderOfferPDF --> CalcHash[Compute SHA-256 Document Content Hash]
    CalcHash --> StoreOffer[(Store JobOffer: Status 'sent', documentHash, Generate Signing Token)]
    StoreOffer --> DispatchEmail[Dispatch Secure Signing Email to Candidate]
    
    DispatchEmail --> CandidateSigns[/Candidate Accesses Signing Portal & Draws Canvas Signature/]
    CandidateSigns --> RecordSignature[(Record Base64 Signature, Signer IP, Timestamp, Status: 'accepted')]
    
    RecordSignature --> TriggerBridge[HR Administrator Clicks 'Bridge to HRMS']
    TriggerBridge --> GenEmpCode[Generate Sequential Code: EMP-YYYY-XXXX]
    GenEmpCode --> CreateEmployee[(Create Employee Profile with Salary Structure)]
    CreateEmployee --> CreateUserAcc[(Create Active User Account for New Hire)]
    CreateUserAcc --> UpdateCandidateHired[(Set Candidate Stage: 'hired' & Offer Status: 'bridged')]
    UpdateCandidateHired --> OnboardingComplete([Employee Active in HRMS])
```

*Figure 4: Complete Recruitment, ATS Pipeline, Sealed Scorecards, and HRMS Bridge Flowchart.*

---

## 6. Expenses & Spend Management Workflow

Figure 5 details corporate spend management: receipt scanning, policy engine validation, multi-tier approvals, budget overrun checks, and payment batch clearing.

```mermaid
flowchart TD
    StartExpense([Employee Incurs Expense]) --> InputMode{Filing Mode?}
    
    %% Filing Paths
    InputMode -- Natural Language --> EnterText[/Enter text: "Spent $45 on client lunch yesterday"/]
    EnterText --> GroqNlParse[Groq Cloud: Parse Text into Structured Claim Fields] --> PopulateForm
    
    InputMode -- Receipt Photo --> UploadReceipt[/Upload Image Photo of Receipt/]
    UploadReceipt --> RapidOCRScan[RapidOCR ONNX Local Vision Model Extracts Text]
    RapidOCRScan --> RegexExtract[Extract Merchant Name, Date, Net Total, Tax Total] --> PopulateForm
    
    InputMode -- Manual Entry --> ManualEntry[/Enter Amount, Currency, Category, Merchant, Date/] --> PopulateForm
    
    PopulateForm[Populate Expense Claim Form] --> SubmitClaim[Click 'Submit Claim']
    SubmitClaim --> PolicyCheck{policyEngineService Validates Claim}
    
    PolicyCheck -- Policy Violation (Missing Receipt > $25 / Weekend Spend) --> FlagViolation[Flag Claim with Policy Warning Tags] --> RouteApproval
    PolicyCheck -- Policy Clean --> RouteApproval[Route Claim to Approval Engine]
    
    RouteApproval --> TierCheck{Claim Amount > $500 Threshold?}
    
    %% Tier-1 Only
    TierCheck -- No (<= $500) --> Tier1Review[/Direct Manager Reviews Claim & Receipt/]
    Tier1Review --> MgrDecision{Manager Approves?}
    MgrDecision -- Rejected --> RejectClaim[(Update Status: Rejected, Record Remarks)] --> NotifyEmployee[Notify Employee] --> EndExpense([Terminated])
    MgrDecision -- Approved --> MarkApproved[(Update Status: Approved)] --> ReadyForBatch
    
    %% Dual-Tier
    TierCheck -- Yes (> $500) --> Tier1ReviewDual[/Direct Manager Reviews Claim/]
    Tier1ReviewDual --> DualMgrDecision{Manager Approves?}
    DualMgrDecision -- Rejected --> RejectClaim
    DualMgrDecision -- Approved --> CheckDeptBudget{Check DepartmentBudget Cumulative Spend}
    
    CheckDeptBudget -- Over Budget --> BudgetWarning[Flag Claim with Amber 'Budget Overrun Warning'] --> Tier2Review
    CheckDeptBudget -- Within Budget --> Tier2Review[/Finance Controller Audits Claim & Taxes/]
    
    Tier2Review --> FinanceDecision{Finance Officer Approves?}
    FinanceDecision -- Rejected --> RejectClaim
    FinanceDecision -- Approved --> MarkApproved
    
    ReadyForBatch[Claim Enters Approved Settlement Pool] --> CreateBatch[/Finance Officer Selects Claims & Clicks 'Create Payment Batch'/]
    CreateBatch --> GenBatchRecord[(Create PaymentBatch Record & Lock Claims)]
    GenBatchRecord --> ExportClearingFile[Export Standardized Banking ACH / CSV Clearing Manifest]
    ExportClearingFile --> DisburseFunds[Execute Bank Wire Disbursement]
    DisburseFunds --> MarkReimbursed[(Update Claim Statuses: Reimbursed)] --> EndReimbursed([Reimbursement Complete])
```

*Figure 5: Complete Expense Claim Submission, Policy Verification, Dual-Tier Approval, and Settlement Flowchart.*

---

## 7. Inventory, Supply Chain & Procurement Workflow

Figure 6 illustrates inventory control: demand forecasting, purchase requisition authorization, purchase orders, goods receipt notes (GRN), and double-entry stock ledger inwarding.

```mermaid
flowchart TD
    StartInv([Inventory Operations]) --> CheckStockTrigger{Trigger Source?}
    
    %% Replenishment Trigger
    CheckStockTrigger -- AI Demand Forecast --> RunHoltWinters[Statsmodels Runs Holt-Winters Forecasting on Usage Data]
    RunHoltWinters --> PredictStockout{Predicted Stockout < 14 Days?}
    PredictStockout -- No --> AwaitNextCycle[Continue Normal Monitoring]
    PredictStockout -- Yes --> AutoRequisitionBuilder[AI Formulates Purchase Requisition Draft with Recommended Qty] --> SubmitPR
    
    CheckStockTrigger -- Stock Below Reorder Point --> ReorderAlert[System Flags Low Stock Alert on SKU] --> SubmitPR
    CheckStockTrigger -- Manual Need --> ManualPR[/Storekeeper Enters Purchase Requisition Form/] --> SubmitPR
    
    SubmitPR[Submit Purchase Requisition] --> CheckProcurementBudget{ProcurementBudgetBridge Checks Department Budget}
    CheckProcurementBudget -- Budget Exceeded --> ReqBudgetApproval[Require Executive Budget Extension Approval] --> PRApproval
    CheckProcurementBudget -- Within Budget --> PRApproval{Department Manager Approves PR?}
    
    PRApproval -- Rejected --> RejectPR[(Status: Rejected)] --> EndInv([Terminated])
    PRApproval -- Approved --> IssuePO[/Procurement Officer Issues Purchase Order to Selected Supplier/]
    
    IssuePO --> StorePO[(Store PurchaseOrder: Status 'issued')]
    StorePO --> SupplierShips[Supplier Ships Goods with Delivery Challan]
    
    SupplierShips --> GoodsArrive[Shipment Arrives at Warehouse Dock]
    GoodsArrive --> StorekeeperInspects[/Storekeeper Inspects Physical Items, Counts & Rejections/]
    StorekeeperInspects --> CreateGRN[/Storekeeper Creates Goods Receipt Note GRN/]
    
    CreateGRN --> AtomicLedgerPosting[(MongoDB Transaction: Post Inwarding to StockLedger)]
    AtomicLedgerPosting --> UpdateItemStock[(Increment item.currentStock Balance)]
    UpdateItemStock --> RecalcWAC[Recalculate Weighted Average Cost: WAC = Total Spend / Total Qty]
    RecalcWAC --> AssignBinBatch[(Assign Warehouse Bin Location & Record StockBatch Lot / Serials)]
    
    AssignBinBatch --> CheckPOComplete{All PO Line Items Received?}
    CheckPOComplete -- Partial --> MarkPOPartial[(Update PO Status: partially_received)]
    CheckPOComplete -- Complete --> MarkPOFulfilled[(Update PO Status: fulfilled)]
    
    MarkPOFulfilled --> ThreeWayMatch{3-Way Match: PO Rate == Invoice Rate && Received Qty == Invoiced Qty}
    ThreeWayMatch -- Discrepancy --> FlagInvoiceDiscrepancy[Flag Discrepancy for Vendor Resolution]
    ThreeWayMatch -- Matched --> ApproveSupplierInvoice[(Commit SupplierInvoice for Payment)] --> StockReady([Stock Available for Production / Sales])
```

*Figure 6: Complete Inventory Demand Forecasting, Procurement Cycle, and StockLedger Inwarding Flowchart.*

---

## 8. HRMS Attendance, Leave & Payroll Lifecycle

Figure 7 details workforce operations: clock-in/out attendance logging, regularization requests, leave balance debits, and monthly payroll runs.

```mermaid
flowchart TD
    EmpAction([Employee Workforce Action]) --> ActionType{Select Action}
    
    %% Attendance Path
    ActionType -- Clock-In / Out --> CaptureTimestamp[/Capture Real-Time Server Timestamp & IP Address/]
    CaptureTimestamp --> CheckShiftSchedule{Within Assigned Shift Window?}
    CheckShiftSchedule -- Grace Period Exceeded --> MarkLate[(Record Attendance: Late Mark)]
    CheckShiftSchedule -- On Time --> MarkPresent[(Record Attendance: Present)]
    
    MarkLate --> DayConcludes[Shift Concludes]
    MarkPresent --> DayConcludes
    DayConcludes --> CheckMissedPunch{Did Employee Miss Clock-Out Punch?}
    CheckMissedPunch -- Yes --> FileRegularization[/Employee Submits Attendance Regularization Request with Reason/]
    FileRegularization --> MgrRegApproval{Manager Approves Regularization?}
    MgrRegApproval -- Approved --> UpdateAttendance[(Correct Attendance Record: Regularized)]
    MgrRegApproval -- Rejected --> KeepMissed[(Keep Half-Day / Absent Mark)]
    CheckMissedPunch -- No --> AttendanceComplete([Attendance Logged])
    
    %% Leave Request Path
    ActionType -- Apply for Leave --> QueryLeaveBalances[(Query LeaveBalance: Paid, Sick, Casual)]
    QueryLeaveBalances --> CheckAvailableBalance{Requested Days <= Available Balance?}
    CheckAvailableBalance -- No --> RejectLeaveRequest[Return 400: Insufficient leave balance] --> EmpAction
    CheckAvailableBalance -- Yes --> SubmitLeaveRequest[/Submit Leave Request with Reason/]
    SubmitLeaveRequest --> MgrLeaveApproval{Manager Approves Leave?}
    MgrLeaveApproval -- Rejected --> MarkLeaveRejected[(Update Status: Rejected)]
    MgrLeaveApproval -- Approved --> DebitLeaveLedger[(Atomic Transaction: Debit LeaveBalance & Write LeaveLedger)]
    DebitLeaveLedger --> UpdateCalendar[(Post to Company Holiday & Leave Calendar)] --> LeaveApproved([Leave Approved])
    
    %% Monthly Payroll Path
    ActionType -- Process Monthly Payroll --> AdminInitiatesPayroll[/HR Admin Initiates Monthly Payroll Run for Target Month/]
    AdminInitiatesPayroll --> AggregateAttendance[(Aggregate Working Days, Paid Leaves, Unpaid Absences per Employee)]
    AggregateAttendance --> ComputeSalaryStructures[Calculate Base Salary + Allowances - Statutory Deductions - Tax]
    ComputeSalaryStructures --> GeneratePayslips[(Create Payslip Records & Render Individual Vector PDFs)]
    GeneratePayslips --> ClosePayrollRun[(Commit PayrollRun: Status 'completed')] --> DisburseSalaries([Salaries Cleared])
```

*Figure 7: Complete HRMS Attendance Logging, Leave Ledger, and Payroll Processing Flowchart.*

---

## 9. AI Inference & Zero-Fabrication Telemetry Flowchart

Figure 8 details the complete operational lifecycle of a cognitive AI request across the Node.js Gateway, Python AI microservice, Groq Cloud LPU, and MongoDB telemetry audit collections.

```mermaid
flowchart TD
    UserTrigger([User Triggers AI Feature: Lead Score, Resume Parse, etc.]) --> NodeClient[aiPythonClient.js Formulates Request Envelope]
    NodeClient --> AttachInternalKey[Attach X-Internal-Key Header & 20s AbortController Timeout]
    AttachInternalKey --> PostFastAPI[HTTP POST to Python AI Microservice :8001]
    
    PostFastAPI --> VerifyInternalAuth{Verify X-Internal-Key Matches Config}
    VerifyInternalAuth -- Mismatch --> Return401IPC[Return 401 Unauthorized IPC] --> HaltAI([Halt])
    
    VerifyInternalAuth -- Valid --> TokenBucketRateLimit{Token Bucket Rate Limiter Within Daily Cap?}
    TokenBucketRateLimit -- Exceeded --> Return429AI[Return 429: AI Rate Limit Exceeded] --> LogError
    
    TokenBucketRateLimit -- Within Limit --> RunSanitizer[sanitizer.py Scans Inputs for Prompt Overrides]
    RunSanitizer --> HasInjection{Prompt Injection Detected?}
    HasInjection -- Yes --> StripMaliciousTokens[Strip Override Tokens & Flag Injection] --> BuildPrompt
    HasInjection -- No --> BuildPrompt[Jinja2 Compiles Structured System Prompt]
    
    BuildPrompt --> CallGroqSDK[Groq SDK Client: groq.chat.completions.create]
    CallGroqSDK --> GroqLPUInference[Groq Cloud Hardware LPU Executes openai/gpt-oss-120b]
    
    GroqLPUInference --> GroqResponse{Groq API Response Status?}
    GroqResponse -- Timeout / Error --> Raise503Error[Raise 503 Upstream Error - Zero Fake Fallbacks] --> LogError
    
    GroqResponse -- HTTP 200 OK --> RawJsonOutput[Extract Raw Completion String Output]
    RawJsonOutput --> JsonRepairEngine[json_repair.py: Strip Markdown Fences, Fix Trailing Commas]
    JsonRepairEngine --> PydanticValidation{Pydantic v2 Validates Output Schema}
    
    PydanticValidation -- Validation Failed --> Raise422Error[Raise 422: Malformed Output Schema] --> LogError
    PydanticValidation -- Validation Valid --> CompileResponse[Assemble BaseResponse with LatencyMs & Tokens]
    
    CompileResponse --> Return200Node[HTTP 200 OK Returned to Node.js Client]
    Return200Node --> LogSuccess[(AiRun.create: Record Tokens, Latency, Model, Status 'success')]
    LogSuccess --> ClientUI[Client Receives Validated AI Data & Renders UI] --> EndSuccess([Done])
    
    LogError --> LogAiRunError[(AiRun.create: Record Error Details, Status 'error')]
    LogAiRunError --> ClientToast[Client Global Error Handler Displays Descriptive Error Toast] --> EndFail([Failed Gracefully])
```

*Figure 8: Complete AI Cognitive Inference, Schema Validation, and Telemetry Flowchart.*

---

## 10. Automated Cross-Module Bridge Flowcharts

### 10.1 Bridge A: ATS Candidate $\rightarrow$ HRMS Employee Onboarding Bridge
Figure 9 details the state transition executed when an accepted candidate offer is converted into an active employee.

```mermaid
flowchart TD
    AcceptOffer([Candidate Accepts & Signs Job Offer]) --> ClickBridge[/HR Admin Clicks 'Bridge to HRMS'/]
    ClickBridge --> ValidateOfferStatus{Offer Status == 'accepted'?}
    ValidateOfferStatus -- No --> RejectBridge[Return 400: Offer must be accepted prior to bridging] --> EndBridge([Halt])
    
    ValidateOfferStatus -- Yes --> CheckExistingEmp{Candidate Already Converted?}
    CheckExistingEmp -- Yes --> ReturnExisting[Return Existing Employee ID] --> EndBridge
    
    CheckExistingEmp -- No --> GenCode[Generate Unique Sequential Code: EMP-YYYY-XXXX]
    GenCode --> CreateEmpRecord[(Create Employee Record: Name, Email, Phone, Designation, Salary, JoinDate)]
    CreateEmpRecord --> CreateUserRecord[(Create Active User Account with 'employee' Role)]
    CreateUserRecord --> LinkCandidate[(Update Candidate: stage = 'hired', convertedEmployeeId = emp._id)]
    LinkCandidate --> LinkOffer[(Update JobOffer: status = 'bridged', convertedEmployeeId = emp._id)]
    LinkOffer --> WriteAudit[(Write AuditLog: 'HRMS_BRIDGE_COMPLETED')]
    WriteAudit --> DispatchWelcomeEmail[Send Corporate Welcome Email with Login Credentials]
    DispatchWelcomeEmail --> BridgeComplete([Employee Fully Onboarded in HRMS])
```

*Figure 9: Automated ATS-to-HRMS Onboarding Bridge Flowchart.*

### 10.2 Bridge B: CRM Won Deal $\rightarrow$ Inventory Stock Reservation Bridge
Figure 10 details the automated stock reservation triggered when a sales deal closes won.

```mermaid
flowchart TD
    DealWon([CRM Deal Marked Won]) --> ReadQuoteItems[(Load Accepted CPQ Quote Line Items)]
    ReadQuoteItems --> LoopItems{Iterate Over Each Product SKU}
    
    LoopItems --> CheckCatalog[(Query Item Catalog for Inventory Item)]
    CheckCatalog --> IsPhysicalItem{Item.isPhysicalInventory == true?}
    
    IsPhysicalItem -- No (Service / License) --> SkipReservation[Skip Stock Movement] --> NextItem{More Items?}
    IsPhysicalItem -- Yes --> QueryStock[(Query Available Stock in Default Warehouse)]
    
    QueryStock --> HasSufficientStock{Available Stock >= Ordered Qty?}
    HasSufficientStock -- No --> CreateBackorderAlert[Flag Item Backorder & Alert Procurement Manager] --> CreatePartialReservation
    HasSufficientStock -- Yes --> CreateFullReservation[Create StockReservation Record]
    
    CreatePartialReservation --> CommitReservation[(Atomic Transaction: Deduct Available Balance)]
    CreateFullReservation --> CommitReservation
    CommitReservation --> NextItem
    
    NextItem -- Yes --> LoopItems
    NextItem -- No --> ReservationComplete([Stock Reserved for Customer Fulfillment])
```

*Figure 10: CRM Won Deal to Inventory Stock Reservation Bridge Flowchart.*

### 10.3 Bridge C: Procurement PO $\rightarrow$ Expense Department Budget Bridge
Figure 11 details budget verification when issuing procurement purchase orders.

```mermaid
flowchart TD
    CreatePO([Procurement Officer Issues Purchase Order]) --> ReadDepartment[(Identify Originating Department from PR)]
    ReadDepartment --> LoadBudget[(Load DepartmentBudget for Current Fiscal Year)]
    
    LoadBudget --> BudgetExists{Budget Row Configured for Department?}
    BudgetExists -- No --> AllowUnrestricted[Allow PO with Budget Advisory Notice] --> CommitPO
    
    BudgetExists -- Yes --> CalcCommittedSpend[Calculate: Current Spent + Active Pending PRs + Current PO Amount]
    CalcCommittedSpend --> CompareAllocated{Projected Spend > Allocated Budget Cap?}
    
    CompareAllocated -- Yes (Over Budget) --> TriggerOverBudgetFlag[Flag PO with Amber 'Budget Commitment Exceeded']
    TriggerOverBudgetFlag --> RequireFinanceAuthorization{Finance Director Authorizes Override?}
    RequireFinanceAuthorization -- Rejected --> CancelPO[Cancel PO Creation] --> EndBudgetBridge([Halt])
    RequireFinanceAuthorization -- Approved --> RecordOverrideAudit[(Log Budget Override to AuditLog)] --> CommitPO
    
    CompareAllocated -- No (Within Budget) --> CommitPO[(Commit PurchaseOrder & Increment Committed Department Spend)]
    CommitPO --> POIssued([Purchase Order Issued to Vendor])
```

*Figure 11: Procurement Order to Department Budget Verification Bridge Flowchart.*
