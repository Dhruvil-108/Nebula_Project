# Chapter 6: Recruitment & Applicant Tracking System (ATS) Module

**Document Reference:** `DOC-06-MODULE-RECRUITMENT`  
**Classification:** Academic Final-Year Project Report Specification  
**System Module:** ATS / Talent Acquisition Subsystem  
**System Name:** Nebula HUB  

---

## 6.1 Purpose & Business Value

The Recruitment & Applicant Tracking System (ATS) module governs the complete corporate talent intake lifecycleâ€”from initial manpower budget requisition to public career posting, automated candidate resume parsing, structured scorecard evaluations, formal offer letters with cryptographic digital signatures, and direct provisioning into the core HRMS employee registry.

### Business Value
1. **Reduces Time-to-Hire:** Streamlines applicant screening by parsing PDF/DOCX resumes and calculating skill-match scores against job requirements in under 1.5 seconds.
2. **Eliminates Hiring Bias:** Enforces sealed, immutable interview scorecards that prevent evaluators from seeing peer ratings prior to submitting their independent evaluation.
3. **Guarantees Budget Compliance:** Prevents rogue hiring by mandating approved `ManpowerRequisition` records tied to authorized compensation bands.
4. **Automated Onboarding Continuity:** Eliminates manual re-entry errors by automatically converting accepted candidate offers into active HRMS `Employee` profiles.

---

## 6.2 Features Inventory & Implementation Status

| Feature ID | Feature Name | Status | Key Source Files | Description |
|---|---|---|---|---|
| `REC-FEAT-01` | Manpower Requisitions | **[Implemented]** | `requisitionController.js`, `Requisition.js`, `RequisitionsPage.tsx` | Headcount authorization workflow with budget salary bands. |
| `REC-FEAT-02` | Job Opening Publisher | **[Implemented]** | `jobOpeningController.js`, `JobOpening.js`, `JobsPage.tsx` | Internal & external job vacancy management with custom rubrics. |
| `REC-FEAT-03` | Public Careers Portal | **[Implemented]** | `publicCareersController.js`, `CareersPortalPage.tsx`, `PublicJobDetailsPage.tsx` | Responsive public careers site allowing unauthenticated candidate applications. |
| `REC-FEAT-04` | Candidate Ingestion & Resume Parsing | **[Implemented]** | `candidateController.js`, `recruitmentAiController.js`, `ai/app/modules/recruitment/` | PDF/DOCX parsing via PyMuPDF/RapidOCR into structured skill matrices. |
| `REC-FEAT-05` | Interactive ATS Kanban Pipeline | **[Implemented]** | `recruitmentPipelineController.js`, `RecruitmentKanban.tsx`, `PipelinePage.tsx` | Drag-and-drop applicant board across 7 stages with SLA alerts. |
| `REC-FEAT-06` | Interview Round Scheduler | **[Implemented]** | `interviewController.js`, `Interview.js`, `InterviewsPage.tsx` | Multi-panel interview scheduling with calendar invites. |
| `REC-FEAT-07` | Sealed Interview Scorecards | **[Implemented]** | `scorecardController.js`, `Scorecard.js`, `ScorecardTemplate.js` | Competency-based rubric ratings sealed upon submission. |
| `REC-FEAT-08` | Digital Offer Generation | **[Implemented]** | `offerController.js`, `JobOffer.js`, `pdfService.js`, `OffersPage.tsx` | Vector PDF offer letters rendered dynamically via PDFKit. |
| `REC-FEAT-09` | Cryptographic E-Signature Portal | **[Implemented]** | `publicOfferController.js`, `CandidateOfferSigningPage.tsx` | Candidate browser mouse/touch signature with SHA-256 audit log. |
| `REC-FEAT-10` | Automated HRMS Bridge | **[Implemented]** | `hiringHrmsBridgeController.js`, `onboardingBridgeService.js` | Seamless conversion of signed candidate into HRMS `Employee`. |
| `REC-FEAT-11` | EEO Compliance Isolation | **[Implemented]** | `eeoComplianceController.js`, `EeoSurvey.js`, `EeoCompliancePage.tsx` | Anonymized demographic capture separated from candidate profiles. |
| `REC-FEAT-12` | Talent Pool & Referrals | **[Implemented]** | `talentPoolController.js`, `referralController.js`, `TalentPoolsPage.tsx` | Passive candidate sourcing repository and employee referral payouts. |
| `REC-FEAT-13` | Third-Party Job Board Multiposting | **[Planned]** | `Backend/src/services/recruitmentService.js` | Direct API syndication to LinkedIn, Indeed, and Glassdoor. |

---

## 6.3 Actors and Roles

- **Department Hiring Manager (`manager`):** Submits manpower requisitions, reviews screened candidates, and participates in interview scorecard evaluations.
- **Talent Acquisition Specialist (`recruiter`):** Sinks candidate applications, schedules interviews, tracks candidates across pipeline stages, and triggers AI resume matching.
- **HR Director (`hr` / `admin`):** Authorizes requisitions, approves final compensation offers, and oversees EEO compliance metrics.
- **Job Candidate (External Public User):** Browses public careers page, uploads resume, tracks application status, and digitally signs offer letters.
- **Compliance Auditor (`auditor`):** Conducts read-only inspection of hiring turnaround velocity, rejection rationales, and anonymized EEO statistics.

---

## 6.4 Use Case Specifications

```mermaid
flowchart TD
    Recruiter((Recruiter))
    Manager((Hiring Manager))
    Candidate((Candidate))
    HRAdmin((HR Admin))

    subgraph ATSUseCases["Recruitment & ATS Module"]
        UC1[Create Manpower Requisition]
        UC2[Approve Requisition]
        UC3[Publish Job Opening]
        UC4[Apply to Job / Upload Resume]
        UC5[Parse & Score Resume (AI)]
        UC6[Advance Pipeline Stage]
        UC7[Submit Sealed Scorecard]
        UC8[Issue & E-Sign Offer Letter]
        UC9[Bridge to HRMS Employee]
    end

    Manager --> UC1
    HRAdmin --> UC2
    Recruiter --> UC3
    Candidate --> UC4
    Recruiter --> UC5
    Recruiter --> UC6
    Manager --> UC7
    Recruiter --> UC8
    Candidate --> UC8
    HRAdmin --> UC9
```

*Figure 6.1: Use Case Diagram for Recruitment & ATS Lifecycle.*

### Detailed Use Case 1: Issue & E-Sign Job Offer (`UC-REC-08`)
- **Primary Actor:** Recruiter & Candidate
- **Preconditions:** Candidate has reached the `offer` stage with positive scorecard recommendations. Requisition salary band is verified.
- **Main Flow:**
  1. Recruiter enters annual compensation, joining date, and designation, selecting `Issue Offer`.
  2. The system invokes `pdfService.js` to render a standardized vector PDF offer letter incorporating corporate branding and statutory terms.
  3. The system computes a SHA-256 document hash and generates a time-limited, signed access token (`offerToken`).
  4. An email is dispatched to the candidate containing the secure signing URL.
  5. Candidate navigates to the public portal (`/offers/sign/:token`), reviews the document, and draws their signature on the HTML5 canvas.
  6. The system captures the visual signature, timestamp, and signer IP, updating the status to `accepted`.
- **Alternate Flow:**
  - *Candidate Declines:* Candidate selects 'Decline Offer' and provides rejection feedback. Status transitions to `rejected`, alerting the recruiter.
- **Postconditions:** Document is locked. SHA-256 hash ensures document integrity. The candidate is ready for the HRMS transition bridge.

---

## 6.5 User Interface Navigation Flow

```mermaid
flowchart LR
    RecNav[Recruitment Hub] --> ReqView[Requisitions]
    RecNav --> JobsView[Job Openings]
    RecNav --> CandView[Candidates List]
    RecNav --> KanbanView[ATS Kanban Board]
    RecNav --> IntView[Interview Schedule]
    RecNav --> OfferView[Offers Management]
    RecNav --> AnalyticsView[Recruitment Analytics]

    JobsView --> JobModal[Create / Edit Job Modal]
    CandView --> CandDrawer[Candidate 360 Slide-over Drawer]
    KanbanView --> CandDrawer
    CandDrawer --> AiScoreView[AI Match Score & Skill Gaps]
    OfferView --> CreateOfferModal[Generate Offer Modal]
```

*Figure 6.2: Frontend UI Screen Hierarchy and Navigation Paths.*

### UI Screen Directory
| Screen Route | React Component File | Primary User Actions |
|---|---|---|
| `/dashboard/recruitment` | `RecruitmentDashboardPage.tsx` | Overview of hiring KPIs, active requisitions, upcoming interviews. |
| `/dashboard/recruitment/requisitions`| `RequisitionsPage.tsx` | Create, approve, and track headcount budget requests. |
| `/dashboard/recruitment/jobs` | `JobsPage.tsx` | Create job vacancies, view applicant counts, launch AI JD synthesizer. |
| `/dashboard/recruitment/candidates`| `CandidatesPage.tsx` | Search, filter, batch-tag, and export candidate records. |
| `/dashboard/recruitment/pipeline` | `PipelinePage.tsx` | Drag-and-drop Kanban board with stage dwell alerts. |
| `/dashboard/recruitment/interviews`| `InterviewsPage.tsx` | Schedule rounds, assign interviewers, inspect scorecards. |
| `/dashboard/recruitment/offers` | `OffersPage.tsx` | Manage offer statuses, download PDFs, trigger HRMS bridge. |
| `/careers/:orgSlug` | `CareersPortalPage.tsx` | Public job listing portal for external applicants. |
| `/careers/:orgSlug/jobs/:id` | `PublicJobDetailsPage.tsx` | Public job description with online resume upload form. |
| `/offers/sign/:token` | `CandidateOfferSigningPage.tsx` | Public responsive digital e-signing portal. |

---

## 6.6 Backend Workflows & Sequence Diagrams

### 6.6.1 Automated HRMS Employee Provisioning Bridge
Figure 6.3 illustrates the execution flow when an accepted job offer is bridged into an active HRMS employee record.

```mermaid
sequenceDiagram
    autonumber
    actor HR as HR Administrator
    participant Ctr as hiringHrmsBridgeController.js
    participant Offer as JobOffer Model
    participant Candidate as Candidate Model
    participant Employee as Employee Model
    participant User as User Model
    participant Audit as AuditLog Model

    HR->>Ctr: POST /api/v1/recruitment/offers/:id/bridge-hrms
    Ctr->>Offer: findById(offerId) where status = 'accepted'
    Offer-->>Ctr: Offer Record (Compensation, CandidateId, OrgId)
    Ctr->>Candidate: findById(candidateId)
    Candidate-->>Ctr: Candidate Record (Name, Email, Phone, Skills)
    
    Note over Ctr: Check for existing User/Employee<br/>by email to prevent duplicates
    
    Ctr->>Employee: Employee.create({ organizationId, fullName, email, phone, designation, dateOfJoining, salaryStructure })
    Employee-->>Ctr: New Employee Created (_id: "emp_99")
    
    Ctr->>User: User.create({ organizationId, email, fullName, role: "employee", status: "active" })
    User-->>Ctr: New User Account Created (_id: "usr_99")
    
    Ctr->>Candidate: updateOne({ stage: "hired", convertedEmployeeId: "emp_99" })
    Ctr->>Offer: updateOne({ status: "bridged", convertedEmployeeId: "emp_99" })
    
    Ctr->>Audit: AuditLog.create({ action: "HRMS_BRIDGE_COMPLETED", targetId: "emp_99" })
    Ctr-->>HR: HTTP 200 OK { success: true, employeeId: "emp_99" }
```

*Figure 6.3: Candidate Offer to HRMS Employee Bridge Sequence.*

---

## 6.7 State Lifecycle Diagrams

### 6.7.1 Complete Candidate Hiring Pipeline Lifecycle

```mermaid
stateDiagram-v2
    [*] --> applied: Candidate Applies (Web / Recruiter Ingest)
    applied --> screening: Resume AI Parsed & Screened
    screening --> interview: Shortlisted for Evaluation
    screening --> rejected: Unqualified / Skills Mismatch
    
    interview --> scorecard: Round Conducted
    scorecard --> interview: Additional Round Scheduled
    scorecard --> offer: Positive Hiring Consensus
    scorecard --> rejected: Culture / Technical Mismatch
    
    offer --> sent: Offer PDF Generated & Emailed
    sent --> accepted: Candidate Digitally E-Signs
    sent --> rejected: Candidate Declines
    sent --> expired: Signing Window Passes (14 Days)
    
    accepted --> hired: Executed HRMS Bridge
    hired --> [*]
    rejected --> [*]
```

*Figure 6.4: Finite State Machine for Candidate Hiring Lifecycle.*

---

## 6.8 Business Rules and Validations

1. **Requisition Band Governance:** A job offer cannot exceed the maximum salary specified on the approving `ManpowerRequisition` without administrative override approval.
2. **Sealed Scorecard Rule:** Once an interviewer submits a scorecard (`isSealed: true`), the rating cannot be edited. Non-administrators cannot view submitted scorecards for a candidate until their own evaluation is submitted.
3. **Offer Letter Immutability:** Once a candidate digitally signs an offer, the document hash (`documentHash`) and signature base64 are locked. Any subsequent change invalidates the audit seal.
4. **EEO Confidentiality Boundary:** Data captured in `EeoSurvey` (race, gender, veteran status, disability) is strictly excluded from candidate profile queries executed by recruiters and interviewers.

---

## 6.9 Module Integrations

- **HRMS Module:** Direct transition of hired candidates into active employees, syncing personal info, starting salary, department, and role credentials.
- **Unified Analytics:** Real-time metrics streaming: applicant-to-offer funnel ratios, time-to-hire (days), sourcing channel effectiveness, and offer acceptance rates.
- **AI Microservice:** Real-time integration with `ai/app/routers/recruitment.py` for resume parsing, job description generation, and interview question synthesis.

---

## 6.10 AI Features in this Module

1. **AI-REC-01: Intelligent Resume Parser:** Extracts name, contacts, skills, employment history, and education from PDF/DOCX resumes.
2. **AI-REC-02: Candidate-Job Match Scorer:** Evaluates candidate competency fit against job descriptions, outputting a match score (0â€“100%) and identifying skill gaps.
3. **AI-REC-03: Job Description Synthesizer:** Generates comprehensive, bias-free job descriptions based on title, department, seniority level, and required skills.
4. **AI-REC-04: Competency Interview Kit Builder:** Synthesizes structured behavioral and situational interview questions with scoring rubrics tailored to the target role.
5. **AI-REC-05: Social Media Job Post Generator:** Formats promotional job opening announcements tailored for LinkedIn and multi-channel boards.
6. **AI-REC-06: Recruiter Copilot Assistant:** Interactive chat copilot capable of summarizing pipeline bottlenecks and candidate pools.

---

## 6.11 Known Limitations

- Direct two-way synchronization with paid job board APIs (LinkedIn Recruiter XML feed, Indeed Apply API) is currently architected as a manual export/import workflow.
- Background check provider integration (e.g., Checkr API) is planned for future releases.
