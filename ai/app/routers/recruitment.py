import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.deps import verify_internal_key
from app.modules.recruitment import service
from app.schemas.common import BaseRequest, BaseResponse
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

router = APIRouter(
    prefix="/v1/recruitment",
    tags=["Recruitment"],
    dependencies=[Depends(verify_internal_key)],
)


@router.post("/resume-parse", response_model=BaseResponse[ResumeParserOutput])
async def parse_resume_endpoint(
    req: BaseRequest[ResumeParserPayload],
) -> BaseResponse[ResumeParserOutput]:
    """Parse unstructured resume text into a normalized candidate profile."""
    data, meta = await service.parse_resume(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/candidate-match", response_model=BaseResponse[CandidateMatchOutput])
async def candidate_match_endpoint(
    req: BaseRequest[CandidateMatchPayload],
) -> BaseResponse[CandidateMatchOutput]:
    """Score a blinded candidate profile against job requirements with deterministic rule grounding."""
    data, meta = await service.match_candidate(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/jd-synthesize", response_model=BaseResponse[JdSynthesizeOutput])
async def jd_synthesize_endpoint(
    req: BaseRequest[JdSynthesizePayload],
) -> BaseResponse[JdSynthesizeOutput]:
    """Synthesize job description and perform DEI / inclusivity bias audit."""
    data, meta = await service.synthesize_jd(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/interview-kit", response_model=BaseResponse[InterviewKitOutput])
async def interview_kit_endpoint(
    req: BaseRequest[InterviewKitPayload],
) -> BaseResponse[InterviewKitOutput]:
    """Generate structured competency interview question kit with probe rubrics."""
    data, meta = await service.generate_interview_kit(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/linkedin-post", response_model=BaseResponse[LinkedInPostOutput])
async def linkedin_post_endpoint(
    req: BaseRequest[LinkedInPostPayload],
) -> BaseResponse[LinkedInPostOutput]:
    """Generate tone-calibrated LinkedIn job post with hashtags and call to action."""
    data, meta = await service.generate_linkedin_post(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/social-posts", response_model=BaseResponse[SocialPostsOutput])
async def social_posts_endpoint(
    req: BaseRequest[SocialPostsPayload],
) -> BaseResponse[SocialPostsOutput]:
    """Generate omni-channel recruitment announcements (LinkedIn, Naukri, Indeed, WhatsApp, Twitter)."""
    data, meta = await service.generate_social_posts(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot", response_model=BaseResponse[RecruiterCopilotOutput])
async def recruiter_copilot_endpoint(
    req: BaseRequest[RecruiterCopilotPayload],
) -> BaseResponse[RecruiterCopilotOutput]:
    """Synthesize candidate dossier, panel scorecards, and calibrated recommendations."""
    data, meta = await service.run_recruiter_copilot(req.tenant, req.payload)
    return BaseResponse(data=data, meta=meta)


@router.post("/copilot/stream")
async def recruiter_copilot_stream_endpoint(
    req: BaseRequest[RecruiterCopilotPayload],
) -> StreamingResponse:
    """Stream recruiter copilot synthesis via Server-Sent Events (SSE)."""
    data, meta = await service.run_recruiter_copilot(req.tenant, req.payload)

    async def event_generator() -> AsyncGenerator[str, None]:
        # Yield metadata first
        yield f"event: meta\ndata: {json.dumps(meta.model_dump())}\n\n"

        # Stream sections of the executive summary & dossier
        sections = [
            {"type": "title", "text": data.title},
            {"type": "summary", "text": data.executiveSummary},
            {"type": "strengths", "items": data.keyStrengths},
            {"type": "concerns", "items": data.areasOfConcern},
            {"type": "recommendation", "text": data.overallRecommendation},
            {"type": "nextSteps", "items": data.suggestedNextSteps},
        ]

        for sec in sections:
            yield f"event: section\ndata: {json.dumps(sec)}\n\n"

        # Final complete payload event
        yield f"event: complete\ndata: {json.dumps(data.model_dump())}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
