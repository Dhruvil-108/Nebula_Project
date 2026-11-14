from typing import Any

from app.core.gateway import run_task
from app.engines.scoring import calculate_candidate_match
from app.modules.recruitment.fallbacks import (
    fallback_candidate_match,
    fallback_interview_kit,
    fallback_jd_synthesize,
    fallback_linkedin_post,
    fallback_recruiter_copilot,
    fallback_resume_parse,
    fallback_social_posts,
)
from app.schemas.common import Meta, TenantContext
from app.schemas.recruitment import (
    CandidateMatchOutput,
    CandidateMatchPayload,
    InterviewKitOutput,
    InterviewKitPayload,
    JdSynthesizeOutput,
    JdSynthesizePayload,
    LinkedInPostOutput,
    LinkedInPostPayload,
    RecruiterCopilotOutput,
    RecruiterCopilotPayload,
    ResumeParserOutput,
    ResumeParserPayload,
    SocialPostsOutput,
    SocialPostsPayload,
)


async def parse_resume(
    tenant: TenantContext, payload: ResumeParserPayload
) -> tuple[ResumeParserOutput, Meta]:
    """Parse raw resume text into structured candidate profile."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_resume_parse(p.get("resumeText", ""), p.get("rawFileName"))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="resume_parser",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=ResumeParserOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return ResumeParserOutput(**data_dict), meta


async def match_candidate(
    tenant: TenantContext, payload: CandidateMatchPayload
) -> tuple[CandidateMatchOutput, Meta]:
    """Score blinded candidate against job requirements with deterministic rule grounding."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_candidate_match(p.get("candidateProfile", {}), p.get("jobRequirements", {}))
        return res.model_dump()

    def _business_validator(result: dict[str, Any], raw_input: dict[str, Any]) -> dict[str, Any]:
        # Rule 1: Code computes scores; LLM narrates. Re-verify score using deterministic engine.
        computed = calculate_candidate_match(
            raw_input.get("candidateProfile", {}),
            raw_input.get("jobRequirements", {}),
        )
        # Ensure score and experienceFit are strictly bound to deterministic calculation
        result["score"] = computed["score"]
        result["experienceFit"] = computed["experienceFit"]
        if not result.get("matchedSkills"):
            result["matchedSkills"] = computed["matchedSkills"]
        if not result.get("missingSkills"):
            result["missingSkills"] = computed["missingSkills"]
        return result

    data_dict, meta = await run_task(
        task="match_scoring",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=CandidateMatchOutput,
        fallback_fn=_fallback,
        business_validator=_business_validator,
        use_cache=True,
    )
    return CandidateMatchOutput(**data_dict), meta


async def synthesize_jd(
    tenant: TenantContext, payload: JdSynthesizePayload
) -> tuple[JdSynthesizeOutput, Meta]:
    """Generate comprehensive job description and run DEI inclusivity audit."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_jd_synthesize(JdSynthesizePayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="jd_synthesizer",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=JdSynthesizeOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return JdSynthesizeOutput(**data_dict), meta


async def generate_interview_kit(
    tenant: TenantContext, payload: InterviewKitPayload
) -> tuple[InterviewKitOutput, Meta]:
    """Generate structured competency interview question kit."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_interview_kit(
            p.get("jobTitle", "Engineer"),
            p.get("skills", []),
            p.get("roundType", "technical"),
            p.get("candidateGaps", []),
        )
        return res.model_dump()

    data_dict, meta = await run_task(
        task="interview_question_kit",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=InterviewKitOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return InterviewKitOutput(**data_dict), meta


async def generate_linkedin_post(
    tenant: TenantContext, payload: LinkedInPostPayload
) -> tuple[LinkedInPostOutput, Meta]:
    """Generate tone-calibrated LinkedIn job opening post."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_linkedin_post(LinkedInPostPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="linkedin_post",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=LinkedInPostOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return LinkedInPostOutput(**data_dict), meta


async def generate_social_posts(
    tenant: TenantContext, payload: SocialPostsPayload
) -> tuple[SocialPostsOutput, Meta]:
    """Generate recruitment announcements across 5 channels."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_social_posts(SocialPostsPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="social_multichannel",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=SocialPostsOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return SocialPostsOutput(**data_dict), meta


async def run_recruiter_copilot(
    tenant: TenantContext, payload: RecruiterCopilotPayload
) -> tuple[RecruiterCopilotOutput, Meta]:
    """Synthesize candidate dossier, panel scorecards, and calibrated recommendations."""
    def _fallback(_t: TenantContext, p: dict[str, Any]) -> dict[str, Any]:
        res = fallback_recruiter_copilot(RecruiterCopilotPayload(**p))
        return res.model_dump()

    data_dict, meta = await run_task(
        task="recruiter_copilot",
        tenant=tenant,
        payload=payload.model_dump(),
        output_schema=RecruiterCopilotOutput,
        fallback_fn=_fallback,
        use_cache=True,
    )
    return RecruiterCopilotOutput(**data_dict), meta
