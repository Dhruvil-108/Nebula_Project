# Module 1: Recruitment & Applicant Tracking System (ATS)

**System:** Nebula HUB Multi-Tenant Business ERP  
**Category:** Module Technical Specification & AI Feature Guide  
**Language/Tone:** Simple Technical Terms (Evaluation & Report Ready)

---

## 1. Module Overview

The **Recruitment & Applicant Tracking System (ATS)** module is designed to automate and streamline how a company hires new employees. It tracks a candidate from the moment a manager asks for a new hire, through public job postings, resume parsing, interview scheduling, scorecard reviews, digital job offers with cryptographic e-signatures, and final automatic transfer into the company's employee records (HRMS).

### Who Uses It?
- **Hiring Managers:** Request new team members, define required skills, review shortlisted candidates, and conduct interviews.
- **Recruiters & Talent Acquisition:** Post job openings, screen incoming applicants, coordinate interview rounds, and prepare offer letters.
- **Job Applicants (Public Users):** Browse the public careers portal, apply with their resume, track their application, and digitally sign job offers.
- **HR & Super Admins:** Authorize hiring budgets, manage salary bands, and oversee hiring compliance.

---

## 2. Core Functional Features (In Simple Technical Terms)

### 2.1 Manpower Requisitions (`Requisition`)
- **What it does:** Ensures that nobody can hire someone without official approval and an allocated budget.
- **How it works technically:** A department manager submits a requisition specifying the target job title, number of openings, justification (e.g., expansion or replacement), and budgeted salary range. The system puts this in a `pending_approval` state. Once an authorized HR Admin approves it, the requisition is unlocked to create job openings.
- **Key Models:** `ManpowerRequisition`, `Department`, `Designation`.

### 2.2 Public Careers Portal & Job Publisher (`JobOpening`)
- **What it does:** Allows the company to publish open roles to a public, branded careers page where anyone on the internet can apply.
- **How it works technically:** When an opening is set to `published`, it becomes accessible via public API routes (`GET /api/v1/public/careers/jobs`) without requiring login credentials. Candidates can browse job requirements, salary bands, and employment types (full-time, remote, contract) and submit their applications.
- **Key Models:** `JobOpening`, `Department`.

### 2.3 Candidate Ingestion & Profile Management (`Candidate`, `Application`)
- **What it does:** Collects and organizes applicant data, resumes, contact information, portfolios, and past work history.
- **How it works technically:** When a candidate applies, the system uploads their PDF/DOCX file into secure local storage, creates a `Candidate` profile, and links it to an `Application` record for that specific job. Candidates can apply for multiple jobs without duplicating their personal profile.
- **Key Models:** `Candidate`, `Application`.

### 2.4 Interactive Drag-and-Drop ATS Kanban Board
- **What it does:** Visualizes the hiring pipeline as a Kanban board where recruiters can drag candidates between hiring stages.
- **How it works technically:** Candidates move through 7 defined stages: `Applied` $\rightarrow$ `Screening` $\rightarrow$ `Interview` $\rightarrow$ `Technical Evaluation` $\rightarrow$ `Offer Extended` $\rightarrow$ `Hired` (or `Rejected`). Moving a card updates the application status in the database, timestamps the stage transition, and checks Stalled SLAs (flags candidates stuck in one stage for more than 14 days).
- **Key Models:** `Application`, `RecruitmentActivity`.

### 2.5 Multi-Panel Interview Scheduler (`Interview`)
- **What it does:** Coordinates interviews between multiple interviewers and the applicant.
- **How it works technically:** Allows recruiters to book interview rounds (e.g., Screening, System Design, HR culture fit), assign specific team members as panelists, attach video meeting links, and automatically send email invitations with calendar attachments.
- **Key Models:** `Interview`, `User`, `Candidate`.

### 2.6 Sealed Interview Scorecards (`Scorecard`, `ScorecardTemplate`)
- **What it does:** Prevents interviewer bias by ensuring ratings remain private until everyone has submitted their feedback.
- **How it works technically:** Each interviewer grades the candidate against defined competencies (e.g., problem solving, communication, domain expertise) on a 1-to-5 scale. Once submitted, the scorecard is cryptographically sealed: interviewers cannot edit their responses or view their colleagues' scores until all panelists have submitted.
- **Key Models:** `Scorecard`, `ScorecardTemplate`.

### 2.7 Digital Job Offers with Cryptographic E-Signatures (`JobOffer`)
- **What it does:** Generates formal PDF offer letters and lets candidates sign them directly in their browser using mouse or touch.
- **How it works technically:** 
  1. The HR manager defines annual CTC, joining date, and designation.
  2. The backend dynamically compiles a vector PDF using `PDFKit` with the company letterhead.
  3. A secure, signed HMAC token URL is emailed to the candidate.
  4. The candidate opens the signing portal, draws their signature, and submits.
  5. The system records the candidate's IP address, browser user-agent, timestamp, and calculates an immutable **SHA-256 cryptographic hash** of the final signed document.
- **Key Models:** `JobOffer`.

### 2.8 Automated HRMS Onboarding Bridge
- **What it does:** Instantly converts an accepted applicant into an active company employee without any manual re-typing.
- **How it works technically:** Upon successful offer acceptance, a database transaction triggers the creation of a new `Employee` record in the HRMS database, copies over contact details and bank information, provisions a corporate user account, assigns the initial shift schedule, and generates onboarding checklist tasks.
- **Key Models:** `JobOffer`, `Employee`, `User`, `OnboardingCase`.

---

## 3. AI-Powered Features (In Simple Technical Terms)

Nebula HUB features 5 dedicated AI tools in the Recruitment module, powered by high-speed Large Language Models (LLMs) via the Python FastAPI microservice:

```
[Candidate PDF Resume] ──> [Python AI Microservice] ──> [Structured JSON Data]
                                  │
                  ┌───────────────┼───────────────┐
                  ▼               ▼               ▼
            Resume Parser    Skill Matcher   Question Gen
```

### 3.1 AI Resume Parsing & Entity Extraction
- **What it does:** Reads uploaded resume files (PDF or DOCX) and automatically extracts name, email, phone number, work experience, college education, and skills.
- **Simple Technical Flow:**
  1. The candidate uploads a resume file.
  2. Python's `PyMuPDF` or `RapidOCR` extracts raw text from the document.
  3. The text is fed to the LLM with an enforced JSON schema.
  4. The LLM extracts and normalizes entities (e.g., identifies "React.js", "Express", and "PostgreSQL" as technical skills; calculates total years of experience).
  5. The frontend auto-fills the candidate's profile so recruiters do not have to type anything manually.
- **Error Handling:** If the AI service cannot read the file or encounters an error, a user-friendly error toast is displayed immediately (`"AI resume parsing failed: Unable to extract text from document"`).

### 3.2 AI Candidate-to-Job Skill Matching
- **What it does:** Compares a candidate's resume against the requirements of the job opening and gives a Match Score from 0% to 100%.
- **Simple Technical Flow:**
  1. The system combines the job's required skills and description with the candidate's parsed skills.
  2. The LLM evaluates semantic overlap (understanding that "FastAPI experience" is relevant to a "Python backend" role).
  3. Returns a structured JSON object containing:
     - `matchScore`: Percentage score (e.g., `87%`).
     - `strengths`: Bullet points of where the candidate excels.
     - `missingSkills`: Specific requirements the candidate lacks.
     - `recommendation`: Clear tag (`Strong Match`, `Moderate Match`, or `Low Match`).

### 3.3 AI Job Description Generator
- **What it does:** Writes a complete, professional, and inclusive job description in seconds from just a job title and department.
- **Simple Technical Flow:**
  1. The recruiter enters basic inputs: Title (e.g., "Senior DevOps Engineer"), Department ("Infrastructure"), and Experience Level ("5+ years").
  2. The AI generates:
     - Role summary and business mission.
     - 5-7 key operational responsibilities.
     - Required technical qualifications and nice-to-have tools.
     - Company culture and benefits summary.
  3. The recruiter can review, edit, and publish with one click.

### 3.4 AI Interview Question Generator
- **What it does:** Generates custom technical and behavioral interview questions specifically tailored to a candidate's exact resume and the target role.
- **Simple Technical Flow:**
  1. Takes the candidate's past work history (e.g., "Led migration of monolith to microservices at XYZ Corp") and the job requirements.
  2. The AI generates role-specific scenario questions (e.g., *"Can you explain how you handled database consistency during your microservices migration at XYZ Corp?"*).
  3. Supplies the interviewer with expected answer benchmarks and follow-up probing questions.

### 3.5 AI Candidate Executive Summary
- **What it does:** Condenses a 4-page resume and multiple interview notes into a quick 3-sentence summary for busy hiring managers.
- **Simple Technical Flow:**
  1. Takes candidate profile details and interview scorecard notes.
  2. The LLM generates a quick brief: career trajectory, key strengths, potential red flags (e.g., short job tenures), and salary expectation fit.

---

## 4. End-to-End Recruitment Workflow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Recruiter
    actor Candidate
    participant Frontend as Web App
    participant Backend as Node.js API
    participant AI as Python AI Service
    participant DB as MongoDB

    Recruiter->>Frontend: Create Job Opening
    Frontend->>AI: Generate Job Description (Title, Dept)
    AI-->>Frontend: Structured Description & Skills
    Frontend->>Backend: Save Job Opening
    Backend->>DB: Status: Published

    Candidate->>Frontend: Submit Application + Upload Resume (PDF)
    Frontend->>Backend: Upload File
    Backend->>AI: Parse Resume & Match Score
    AI-->>Backend: Parsed Entities + 88% Match Score
    Backend->>DB: Save Candidate & Application

    Recruiter->>Frontend: Drag Candidate to 'Interview' Stage
    Recruiter->>Frontend: Schedule Panel & Submit Sealed Scorecards
    Backend->>DB: Store Scorecards (Status: Sealed)

    Recruiter->>Frontend: Issue Digital Job Offer
    Backend->>Frontend: Render PDF Offer with SHA-256 Token
    Candidate->>Frontend: Draw Digital Signature (Mouse/Touch)
    Frontend->>Backend: Submit E-Signature
    Backend->>DB: Mark Offer Accepted
    Backend->>DB: Auto-provision HRMS Employee Record
```

---

## 5. Summary of Benefits & Real-World Impact

1. **80% Faster Screening:** Recruiters no longer read 50 resumes manually; the AI parses and ranks candidate suitability instantly.
2. **Zero Bias:** Sealed scorecards ensure fair evaluations based on competencies rather than peer influence.
3. **Legal Compliance & Security:** Digital offers include tamper-evident SHA-256 cryptographic signatures with complete IP/device audit trails.
4. **Frictionless Hiring-to-Work:** Accepted candidates become active employees automatically with onboarding checklists ready on day one.
