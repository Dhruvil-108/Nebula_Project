from typing import Any, Literal

from pydantic import BaseModel, Field

# ==============================================================================
# 1. Resume Parser (Task 13)
# ==============================================================================

class EducationItem(BaseModel):
    degree: str = "Degree"
    institution: str = "University"
    year: str = ""


class WorkHistoryItem(BaseModel):
    role: str = "Position"
    company: str = "Organization"
    duration: str = ""
    highlights: list[str] = Field(default_factory=list)


class ResumeParserPayload(BaseModel):
    resumeText: str = Field(..., min_length=10, description="Raw text extracted from candidate resume")
    rawFileName: str | None = Field(default="resume.pdf", description="Original file name")


class ResumeParserOutput(BaseModel):
    fullName: str = "Candidate"
    email: str = ""
    phone: str = ""
    currentCompany: str = ""
    currentDesignation: str = ""
    totalExperienceYears: float = 0.0
    skills: list[str] = Field(default_factory=list)
    education: list[EducationItem] = Field(default_factory=list)
    workHistory: list[WorkHistoryItem] = Field(default_factory=list)
    summary: str = ""
    confidenceScore: int = Field(default=85, ge=0, le=100)


# ==============================================================================
# 2. Blind Candidate Match Scoring (Task 14)
# ==============================================================================

class BlindedCandidateProfile(BaseModel):
    skills: list[str] = Field(default_factory=list)
    totalExperienceYears: float = 0.0
    summary: str = ""
    workHistory: list[dict[str, Any]] = Field(default_factory=list)
    education: list[dict[str, Any]] = Field(default_factory=list)


class JobRequirements(BaseModel):
    title: str
    experienceLevel: str = "mid"
    requirements: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    description: str = ""


class CandidateMatchPayload(BaseModel):
    candidateProfile: BlindedCandidateProfile
    jobRequirements: JobRequirements


class CandidateMatchOutput(BaseModel):
    score: int = Field(..., ge=0, le=100)
    matchedSkills: list[str] = Field(default_factory=list)
    missingSkills: list[str] = Field(default_factory=list)
    experienceFit: Literal["under_qualified", "good_fit", "perfect_fit", "over_qualified"] = "good_fit"
    recommendation: str
    evidenceCitations: list[str] = Field(default_factory=list)


# ==============================================================================
# 3. Job Description Synthesizer & Inclusivity Audit (Task 15)
# ==============================================================================

class InclusivityFlag(BaseModel):
    phrase: str
    issue: str
    suggestion: str


class InclusivityReport(BaseModel):
    score: int = Field(default=95, ge=0, le=100)
    flags: list[InclusivityFlag] = Field(default_factory=list)
    summary: str = "Job description uses inclusive, gender-neutral, accessible terminology."


class JdSynthesizePayload(BaseModel):
    title: str = Field(..., min_length=2)
    department: str = "Engineering"
    experienceLevel: str = "mid"
    employmentType: str = "full_time"
    keySkills: list[str] = Field(default_factory=list)
    companyOverview: str = ""
    locationType: str = "hybrid"


class JdSynthesizeOutput(BaseModel):
    title: str
    summary: str
    responsibilities: list[str]
    requirements: list[str]
    niceToHave: list[str] = Field(default_factory=list)
    inclusivityReport: InclusivityReport = Field(default_factory=InclusivityReport)


# ==============================================================================
# 4. Interview Question Kit (Task 16)
# ==============================================================================

class InterviewQuestionItem(BaseModel):
    competency: str
    question: str
    probeFollowUp: str
    whatToLookFor: str
    redFlags: str


class InterviewKitPayload(BaseModel):
    jobTitle: str
    skills: list[str] = Field(default_factory=list)
    experienceLevel: str = "mid"
    candidateSkills: list[str] = Field(default_factory=list)
    candidateGaps: list[str] = Field(default_factory=list)
    roundType: str = "technical"


class InterviewKitOutput(BaseModel):
    roundType: str
    questions: list[InterviewQuestionItem]
    interviewerTips: list[str] = Field(default_factory=list)


# ==============================================================================
# 5. LinkedIn Job Post (Task 17)
# ==============================================================================

class LinkedInPostPayload(BaseModel):
    jobTitle: str
    departmentName: str = "Engineering"
    companyName: str = "Our Company"
    employmentType: str = "full_time"
    locationText: str = "Hybrid"
    salaryText: str | None = None
    skillsText: str = ""
    description: str = ""
    tone: Literal["dynamic", "engineering", "corporate"] = "dynamic"
    customNotes: str = ""


class LinkedInPostOutput(BaseModel):
    post: str
    hashtags: list[str] = Field(default_factory=list)
    suggestedChannels: list[str] = Field(default_factory=lambda: ["LinkedIn"])


# ==============================================================================
# 6. Multi-Channel Social Posts (Task 18)
# ==============================================================================

class SocialPostsPayload(BaseModel):
    jobTitle: str
    companyName: str = "Our Company"
    departmentName: str = "Engineering"
    locationText: str = "Hybrid"
    salaryText: str = "Competitive compensation"
    skillsText: str = ""
    description: str = ""
    tone: Literal["professional", "dynamic", "casual", "executive"] = "dynamic"


class SocialPostsOutput(BaseModel):
    linkedin: str
    naukri: str
    indeed: str
    whatsapp: str
    twitter: str


# ==============================================================================
# 7. Recruiter Copilot (Task 19)
# ==============================================================================

class RecruiterCopilotPayload(BaseModel):
    action: Literal["summarize_dossier", "compare_candidates", "briefing_notes"] = "summarize_dossier"
    candidateName: str = "Candidate"
    jobTitle: str = "Target Role"
    candidateNames: list[str] = Field(default_factory=list)
    scorecards: list[dict[str, Any]] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    notes: str = ""


class RecruiterCopilotOutput(BaseModel):
    title: str
    executiveSummary: str
    keyStrengths: list[str]
    areasOfConcern: list[str]
    overallRecommendation: str
    suggestedNextSteps: list[str]
