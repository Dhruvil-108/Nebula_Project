import re
from typing import Any

from app.engines.scoring import calculate_candidate_match
from app.schemas.recruitment import (
    CandidateMatchOutput,
    EducationItem,
    InclusivityFlag,
    InclusivityReport,
    InterviewKitOutput,
    InterviewQuestionItem,
    JdSynthesizeOutput,
    JdSynthesizePayload,
    LinkedInPostOutput,
    LinkedInPostPayload,
    RecruiterCopilotOutput,
    RecruiterCopilotPayload,
    ResumeParserOutput,
    SocialPostsOutput,
    SocialPostsPayload,
    WorkHistoryItem,
)

COMMON_TECH_SKILLS = [
    "python", "javascript", "typescript", "react", "node.js", "nodejs",
    "fastapi", "express", "mongodb", "postgresql", "mysql", "redis",
    "docker", "kubernetes", "aws", "gcp", "azure", "git", "ci/cd",
    "html", "css", "tailwind", "graphql", "rest", "linux", "c++", "java",
]

INCLUSIVE_BIAS_RULES = [
    ("ninja", "Aggressive/jargon language", "specialist or expert"),
    ("rockstar", "Exclusionary culture term", "high-impact engineer"),
    ("guru", "Vague cultural jargon", "subject matter expert"),
    ("work hard play hard", "Implies burnout culture", "collaborative, sustainable environment"),
    ("crushing it", "Aggressive slang", "consistently delivering value"),
    ("dominate", "Hyper-masculine phrasing", "lead or establish leadership in"),
]


def fallback_resume_parse(resume_text: str, file_name: str | None = None) -> ResumeParserOutput:
    """Deterministic resume parsing via regex and keyword extraction."""
    # 1. Email extraction
    email_match = re.search(r"[\w\.-]+@[\w\.-]+\.\w+", resume_text)
    email = email_match.group(0) if email_match else ""

    # 2. Phone extraction
    phone_match = re.search(r"(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}", resume_text)
    phone = phone_match.group(0) if phone_match else ""

    # 3. Full Name heuristic (look at first non-empty line)
    lines = [line.strip() for line in resume_text.splitlines() if line.strip()]
    full_name = "Candidate"
    if lines:
        first_line = lines[0]
        if len(first_line) < 40 and not any(char in first_line for char in "@/:\\0123456789"):
            full_name = first_line.title()

    # 4. Experience years heuristic
    exp_matches = re.findall(r"(\d+(?:\.\d+)?)\+?\s*(?:years|yrs)", resume_text, re.IGNORECASE)
    exp_years = max([float(m) for m in exp_matches], default=0.0)

    # 5. Skills keyword extraction
    lower_text = resume_text.lower()
    matched_skills = [
        skill.title() if len(skill) > 3 else skill.upper()
        for skill in COMMON_TECH_SKILLS
        if re.search(rf"\b{re.escape(skill)}\b", lower_text)
    ]

    # Confidence calculation
    conf = 60
    if email:
        conf += 10
    if phone:
        conf += 10
    if matched_skills:
        conf += 10

    return ResumeParserOutput(
        fullName=full_name,
        email=email,
        phone=phone,
        currentCompany="Extracted from Resume",
        currentDesignation="Software Engineer",
        totalExperienceYears=exp_years,
        skills=matched_skills or ["General Software Development"],
        education=[EducationItem(degree="Bachelor of Science", institution="University", year="")],
        workHistory=[WorkHistoryItem(role="Software Engineer", company="Technology Corp", duration="", highlights=[])],
        summary=f"Professional candidate with {exp_years} years of demonstrated experience in {', '.join(matched_skills[:4]) if matched_skills else 'software engineering'}.",
        confidenceScore=min(100, conf),
    )


def fallback_candidate_match(
    candidate_profile: dict[str, Any],
    job_requirements: dict[str, Any],
) -> CandidateMatchOutput:
    """Deterministic algorithmic scoring and recommendation."""
    result = calculate_candidate_match(candidate_profile, job_requirements)
    return CandidateMatchOutput(**result)


def fallback_jd_synthesize(payload: JdSynthesizePayload) -> JdSynthesizeOutput:
    """Deterministic JD synthesis with inclusive language verification."""
    skills_str = ", ".join(payload.keySkills) if payload.keySkills else "modern software engineering stack"

    # Audit inclusivity
    combined_text = f"{payload.title} {payload.companyOverview}"
    flags = []
    lower_text = combined_text.lower()
    for phrase, issue, suggestion in INCLUSIVE_BIAS_RULES:
        if phrase in lower_text:
            flags.append(InclusivityFlag(phrase=phrase, issue=issue, suggestion=suggestion))

    inclusivity_score = 100 - (len(flags) * 15)

    summary = (
        f"We are seeking an accomplished {payload.title} to join our {payload.department} team. "
        f"In this role, you will design, scale, and deliver resilient product capabilities while "
        f"collaborating across teams to drive operational excellence in a {payload.locationType} setup."
    )

    responsibilities = [
        f"Lead the design, implementation, and deployment of mission-critical {payload.title} initiatives.",
        "Partner closely with product managers and cross-functional teams to define architecture and requirements.",
        "Ensure exceptional system performance, reliability, code quality, and security standards.",
        "Mentor team members and foster an inclusive, high-velocity engineering culture.",
    ]

    requirements = [
        f"Proven background as a {payload.title} with solid depth in {skills_str}.",
        f"Demonstrated track record meeting {payload.experienceLevel}-level engineering deliverables.",
        "Strong foundation in system architecture, automated testing, and CI/CD pipelines.",
        "Excellent communication skills and passion for collaborative problem solving.",
    ]

    nice_to_have = [
        "Experience with cloud-native distributed infrastructure and microservices.",
        "Active involvement in open-source projects or developer communities.",
    ]

    return JdSynthesizeOutput(
        title=payload.title,
        summary=summary,
        responsibilities=responsibilities,
        requirements=requirements,
        niceToHave=nice_to_have,
        inclusivityReport=InclusivityReport(
            score=max(50, inclusivity_score),
            flags=flags,
            summary="Job description employs collaborative, gender-neutral, and accessible phrasing." if not flags else "Suggested adjustments to eliminate aggressive or burnout-associated jargon.",
        ),
    )


def fallback_interview_kit(
    job_title: str,
    skills: list[str],
    round_type: str = "technical",
    candidate_gaps: list[str] | None = None,
) -> InterviewKitOutput:
    """Deterministic interview question kit tailored to role and gaps."""
    gaps = candidate_gaps or []
    gap_topic = gaps[0] if gaps else (skills[0] if skills else "System Architecture")

    questions = [
        InterviewQuestionItem(
            competency=f"{gap_topic} Depth & Practical Application",
            question=f"Walk us through a production challenge you tackled involving {gap_topic}. What architecture tradeoffs did you evaluate?",
            probeFollowUp="How did you measure the impact, and what would you do differently with today's constraints?",
            whatToLookFor="Specific metrics, discussion of alternatives, depth of reasoning, acknowledgment of failure modes.",
            redFlags="Surface-level textbook definitions, inability to explain tradeoffs, blaming tools or colleagues.",
        ),
        InterviewQuestionItem(
            competency="System Resilience & Scalability",
            question="Describe how you design an API or service to handle sudden 10x traffic spikes while preventing cascading failures.",
            probeFollowUp="Where would you place rate limiters, circuit breakers, and caches?",
            whatToLookFor="Clear understanding of backpressure, idempotent requests, graceful degradation, observability.",
            redFlags="Assuming infinite resources, overlooking database bottlenecks, zero consideration of latency budgets.",
        ),
        InterviewQuestionItem(
            competency="Code Quality & Collaborative Review",
            question="How do you balance shipping features quickly against managing technical debt and maintaining high test coverage?",
            probeFollowUp="Give an example where you successfully advocated for refactoring a critical system.",
            whatToLookFor="Pragmatism, alignment with business goals, clear refactoring metrics, respectful code review approach.",
            redFlags="Perfectionist gridlock OR complete disregard for technical debt, confrontational code review style.",
        ),
    ]

    tips = [
        "Dedicate the first 5 minutes to building rapport and clarifying the problem bounds.",
        "Focus on reasoning and problem-solving velocity rather than memorized API syntax.",
        "Leave at least 10 minutes at the end for the candidate's questions.",
    ]

    return InterviewKitOutput(
        roundType=round_type,
        questions=questions,
        interviewerTips=tips,
    )


def fallback_linkedin_post(payload: LinkedInPostPayload) -> LinkedInPostOutput:
    """Deterministic LinkedIn post generator matching tone preferences."""
    clean_role = re.sub(r"[^a-zA-Z0-9]", "", payload.jobTitle)
    clean_dept = re.sub(r"[^a-zA-Z0-9]", "", payload.departmentName)

    hashtags = [
        "#WeAreHiring",
        f"#{clean_role}",
        f"#{clean_dept}Jobs",
        "#TechCareers",
        "#JoinOurTeam",
    ]

    skills_snippet = payload.skillsText if payload.skillsText else "Modern Technology Stack"
    salary_line = f"💰 Compensation: {payload.salaryText}\n" if payload.salaryText else ""
    notes_line = f"\n💡 Special Note: {payload.customNotes}\n" if payload.customNotes else ""

    if payload.tone == "engineering":
        post_text = (
            f"🛠️ Engineers: We're scaling our core systems at {payload.companyName} and hiring a {payload.jobTitle}.\n\n"
            f"If you love tackling complex technical challenges, resilient architectures, and shipping clean code, this is for you.\n\n"
            f"🔍 Tech Stack / Focus: {skills_snippet}\n"
            f"📍 Location: {payload.locationText}\n"
            f"💼 Setup: {payload.employmentType.replace('_', ' ').title()}\n"
            f"{salary_line}"
            f"⚡ What you'll own:\n"
            f"• End-to-end design, implementation, and deployment of mission-critical features\n"
            f"• Writing robust, well-tested code that scales reliably\n"
            f"• Elevating engineering best practices across the team\n"
            f"{notes_line}\n"
            f"📩 Apply directly or send a message to learn more!\n\n"
            f"{' '.join(hashtags)}"
        )
    elif payload.tone == "corporate":
        post_text = (
            f"We are pleased to announce an exciting opportunity for an experienced {payload.jobTitle} to join {payload.companyName}.\n\n"
            f"Department: {payload.departmentName}\n"
            f"Location: {payload.locationText}\n"
            f"Employment: {payload.employmentType.replace('_', ' ').title()}\n"
            f"{salary_line}"
            f"Key Requirements & Expertise: {skills_snippet}\n\n"
            f"We invite qualified candidates committed to professional excellence to submit their applications.\n"
            f"{notes_line}\n"
            f"{' '.join(hashtags)}"
        )
    else:  # dynamic
        post_text = (
            f"🚀 WE ARE HIRING! Are you ready to build the future with us?\n\n"
            f"{payload.companyName} is expanding our {payload.departmentName} team and looking for an exceptional {payload.jobTitle}!\n\n"
            f"📍 Location: {payload.locationText}\n"
            f"💼 Type: {payload.employmentType.replace('_', ' ').upper()}\n"
            f"{salary_line}"
            f"🎯 Tech Stack & Skills: {skills_snippet}\n\n"
            f"⚡ What you will be doing:\n"
            f"• Driving high-impact projects from architecture to production\n"
            f"• Collaborating closely with cross-functional product teams\n"
            f"• Building scalable, resilient systems that delight users\n"
            f"{notes_line}\n"
            f"Interested or know someone who would be a great fit? Send a DM or apply today!\n\n"
            f"{' '.join(hashtags)}"
        )

    return LinkedInPostOutput(
        post=post_text,
        hashtags=hashtags,
        suggestedChannels=["LinkedIn", "Twitter/X"],
    )


def fallback_social_posts(payload: SocialPostsPayload) -> SocialPostsOutput:
    """Deterministic multi-channel posts for LinkedIn, Naukri, Indeed, WhatsApp, and Twitter."""
    salary_str = payload.salaryText or "Competitive market compensation"
    skills_str = payload.skillsText or "Relevant technical competencies"

    linkedin_text = (
        f"🚀 {payload.companyName} is hiring: {payload.jobTitle} ({payload.locationText})!\n\n"
        f"We're looking for an experienced {payload.jobTitle} to join our {payload.departmentName} team. "
        f"If you're passionate about {skills_str}, let's talk!\n\n"
        f"💰 Compensation: {salary_str}\n"
        f"Apply now or reach out directly to connect!\n\n#Hiring #TechJobs #CareerOpportunity"
    )

    naukri_text = (
        f"Job Title: {payload.jobTitle}\n"
        f"Company: {payload.companyName}\n"
        f"Department: {payload.departmentName}\n"
        f"Location: {payload.locationText}\n"
        f"Compensation: {salary_str}\n\n"
        f"Key Functional Skills: {skills_str}\n\n"
        f"Role Summary: Responsible for end-to-end execution, system delivery, and cross-functional collaboration. "
        f"Immediate joiners preferred. Apply with updated resume."
    )

    indeed_text = (
        f"{payload.jobTitle} - {payload.companyName} - {payload.locationText}\n\n"
        f"Salary: {salary_str}\n\n"
        f"Responsibilities & Requirements:\n"
        f"• Demonstrated experience in {skills_str}\n"
        f"• Track record of high-quality execution in {payload.departmentName}\n"
        f"• Collaborative mindset and strong problem-solving skills\n\n"
        f"Click Apply Now to submit your application directly."
    )

    whatsapp_text = (
        f"🚀 *We are Hiring at {payload.companyName}!* \n\n"
        f"📌 *Role:* {payload.jobTitle}\n"
        f"📍 *Location:* {payload.locationText}\n"
        f"💼 *Salary:* {salary_str}\n"
        f"🔑 *Key Skills:* {skills_str}\n\n"
        f"Interested or know someone? DM or reply to share your resume! 📲"
    )

    twitter_text = (
        f"We're hiring a {payload.jobTitle} at @{payload.companyName.replace(' ', '')}! "
        f"Stack: {skills_str[:50]}... "
        f"Location: {payload.locationText} | Apply now: #Hiring #TechJobs"
    )

    return SocialPostsOutput(
        linkedin=linkedin_text,
        naukri=naukri_text,
        indeed=indeed_text,
        whatsapp=whatsapp_text,
        twitter=twitter_text[:280],
    )


def fallback_recruiter_copilot(payload: RecruiterCopilotPayload) -> RecruiterCopilotOutput:
    """Deterministic executive dossier debrief from scorecards."""
    scores = [s.get("overallRating", 3) for s in payload.scorecards if "overallRating" in s]
    avg_score = sum(scores) / len(scores) if scores else 3.5

    if avg_score >= 4.2:
        recommendation = "Strong Hire: Candidate demonstrated mastery across evaluation dimensions with strong panel endorsement."
    elif avg_score >= 3.5:
        recommendation = "Hire: Solid performance meeting core job criteria. Proceed to offer calibration."
    elif avg_score >= 2.8:
        recommendation = "Calibrated Debrief: Mixed panel ratings observed. Convene hiring committee to debrief technical tradeoffs."
    else:
        recommendation = "No Hire: Did not meet the minimum bar for critical required competencies."

    strengths = []
    concerns = []

    for s in payload.scorecards:
        if s.get("strengths"):
            strengths.append(str(s["strengths"]))
        if s.get("areasOfConcern"):
            concerns.append(str(s["areasOfConcern"]))

    if not strengths:
        strengths = [
            f"Demonstrated technical competence in {', '.join(payload.skills[:3]) if payload.skills else 'core competencies'}.",
            "Positive demeanor and communicative problem-solving approach during panel discussions.",
        ]

    if not concerns:
        concerns = [
            "Verify salary expectations and target onboarding timeline prior to final offer generation.",
        ]

    return RecruiterCopilotOutput(
        title=f"Executive Dossier Synthesis: {payload.candidateName} for {payload.jobTitle}",
        executiveSummary=(
            f"The candidate was evaluated across {len(payload.scorecards)} panel scorecard(s) with an "
            f"aggregate rating of {avg_score:.1f}/5.0. {payload.notes or 'Evaluation completed according to standardized rubrics.'}"
        ),
        keyStrengths=strengths[:4],
        areasOfConcern=concerns[:3],
        overallRecommendation=recommendation,
        suggestedNextSteps=[
            "Schedule calibrated hiring committee debrief",
            "Perform references check for recent supervisory roles",
            "Prepare compensation benchmark package",
        ],
    )
