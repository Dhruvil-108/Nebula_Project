import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app

VALID_INTERNAL_KEY = "nebula_internal_dev_secret_change_in_production"
AUTH_HEADERS = {"X-Internal-Key": VALID_INTERNAL_KEY}
TEST_TENANT = {
    "organizationId": "org_recruitment_test_123",
    "userId": "user_hr_456",
    "today": "2026-11-09",
    "timezone": "UTC",
    "language": "en",
}


@pytest.fixture
def app():
    return create_app()


@pytest.mark.asyncio
async def test_recruitment_unauthorized_without_internal_key(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Invalid key returns 401
        res = await client.post(
            "/v1/recruitment/resume-parse",
            headers={"X-Internal-Key": "invalid_wrong_secret"},
            json={"tenant": TEST_TENANT, "payload": {"resumeText": "Some sample text"}},
        )
        assert res.status_code == 401

        # Missing header returns 422 unprocessable entity
        res_missing = await client.post(
            "/v1/recruitment/resume-parse",
            json={"tenant": TEST_TENANT, "payload": {"resumeText": "Some sample text"}},
        )
        assert res_missing.status_code in (401, 422)


@pytest.mark.asyncio
async def test_recruitment_missing_tenant_returns_400(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/resume-parse",
            headers=AUTH_HEADERS,
            json={"tenant": {"organizationId": ""}, "payload": {"resumeText": "John Doe engineer"}},
        )
        assert res.status_code in (400, 422)


@pytest.mark.asyncio
async def test_parse_resume_endpoint(app):
    resume_sample = """
    Jane Doe
    jane.doe@example.com | (555) 019-2834
    Senior Backend Engineer with 6 years of experience building distributed systems.
    Skills: Python, FastAPI, Docker, Kubernetes, PostgreSQL, Redis.
    Work History:
    Senior Developer at TechScale Corp (2021 - Present)
    Education: B.S. in Computer Science from State Tech University (2018)
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/resume-parse",
            headers=AUTH_HEADERS,
            json={
                "tenant": TEST_TENANT,
                "payload": {
                    "resumeText": resume_sample,
                    "rawFileName": "jane_doe_cv.pdf",
                },
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert "data" in body
        assert "meta" in body
        data = body["data"]
        assert data["fullName"] == "Jane Doe"
        assert "jane.doe@example.com" in data["email"]
        assert any("Python" in s for s in data["skills"])
        assert data["confidenceScore"] >= 70
        assert body["meta"]["isFallback"] is True or body["meta"]["provider"] in ("groq", "fallback")


@pytest.mark.asyncio
async def test_candidate_match_endpoint(app):
    payload = {
        "candidateProfile": {
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            "totalExperienceYears": 5.0,
            "summary": "Proven backend specialist",
            "workHistory": [],
            "education": [],
        },
        "jobRequirements": {
            "title": "Senior Python Engineer",
            "experienceLevel": "senior",
            "requirements": ["Design REST APIs", "Scale database systems"],
            "skills": ["Python", "FastAPI", "PostgreSQL", "Kubernetes"],
            "description": "Looking for a seasoned backend engineer.",
        },
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/candidate-match",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert data["score"] >= 60
        matched_lower = [s.lower() for s in data["matchedSkills"]]
        missing_lower = [s.lower() for s in data["missingSkills"]]
        assert "python" in matched_lower
        assert "kubernetes" in missing_lower
        assert data["experienceFit"] in ("under_qualified", "good_fit", "perfect_fit", "over_qualified")
        assert len(data["evidenceCitations"]) > 0


@pytest.mark.asyncio
async def test_jd_synthesize_endpoint(app):
    payload = {
        "title": "Senior Frontend Engineer",
        "department": "Engineering",
        "experienceLevel": "senior",
        "employmentType": "full_time",
        "keySkills": ["React", "TypeScript", "Tailwind CSS", "Next.js"],
        "companyOverview": "Nebula HUB is an enterprise SaaS platform.",
        "locationType": "hybrid",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/jd-synthesize",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert data["title"] == "Senior Frontend Engineer"
        assert len(data["responsibilities"]) >= 2
        assert len(data["requirements"]) >= 2
        assert data["inclusivityReport"]["score"] >= 80


@pytest.mark.asyncio
async def test_interview_kit_endpoint(app):
    payload = {
        "jobTitle": "Lead DevOps Architect",
        "skills": ["Kubernetes", "Terraform", "AWS", "CI/CD"],
        "experienceLevel": "lead",
        "candidateSkills": ["AWS", "Docker"],
        "candidateGaps": ["Terraform", "Kubernetes"],
        "roundType": "technical_deep_dive",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/interview-kit",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert len(data["questions"]) >= 3
        q1 = data["questions"][0]
        assert "competency" in q1
        assert "question" in q1
        assert "probeFollowUp" in q1
        assert "whatToLookFor" in q1
        assert "redFlags" in q1


@pytest.mark.asyncio
async def test_linkedin_post_endpoint(app):
    payload = {
        "jobTitle": "Cloud Infrastructure Lead",
        "departmentName": "Platform Engineering",
        "companyName": "Nebula Cloud",
        "employmentType": "full_time",
        "locationText": "Remote (US/EU)",
        "salaryText": "$160,000 - $190,000",
        "skillsText": "AWS, Kubernetes, Terraform",
        "description": "Architect core cloud fabric for high concurrency.",
        "tone": "engineering",
        "customNotes": "Equity options & 401k match included",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/linkedin-post",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert "Nebula Cloud" in data["post"]
        assert len(data["hashtags"]) >= 3
        assert "LinkedIn" in data["suggestedChannels"]


@pytest.mark.asyncio
async def test_social_posts_endpoint(app):
    payload = {
        "jobTitle": "Product Designer",
        "companyName": "Nebula Design Labs",
        "departmentName": "Product",
        "locationText": "San Francisco, CA",
        "salaryText": "$130k - $150k",
        "skillsText": "Figma, Design Systems, User Research",
        "description": "Crafting premium user interfaces.",
        "tone": "dynamic",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/social-posts",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert "linkedin" in data and len(data["linkedin"]) > 30
        assert "naukri" in data and len(data["naukri"]) > 30
        assert "indeed" in data and len(data["indeed"]) > 30
        assert "whatsapp" in data and len(data["whatsapp"]) > 20
        assert "twitter" in data and len(data["twitter"]) > 20


@pytest.mark.asyncio
async def test_recruiter_copilot_endpoint(app):
    payload = {
        "action": "summarize_dossier",
        "candidateName": "David Miller",
        "jobTitle": "Staff Software Engineer",
        "scorecards": [
            {
                "overallRating": 4.5,
                "recommendation": "strong_hire",
                "strengths": "Deep systems knowledge, clear architecture diagrams.",
                "areasOfConcern": "May need onboarding into our specific telemetry stack.",
            },
            {
                "overallRating": 4.0,
                "recommendation": "hire",
                "strengths": "Pragmatic problem solver with strong mentoring presence.",
                "areasOfConcern": "None noted.",
            },
        ],
        "skills": ["Go", "Distributed Systems", "Kafka", "PostgreSQL"],
        "notes": "Candidate completed interview cycle with high panel enthusiasm.",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/copilot",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert "David Miller" in data["title"]
        assert "Hire" in data["overallRecommendation"]
        assert len(data["keyStrengths"]) > 0
        assert len(data["suggestedNextSteps"]) > 0


@pytest.mark.asyncio
async def test_recruiter_copilot_stream_endpoint(app):
    payload = {
        "action": "summarize_dossier",
        "candidateName": "Elena Rostova",
        "jobTitle": "Principal Architect",
        "scorecards": [{"overallRating": 5.0, "strengths": "Outstanding vision"}],
        "skills": ["Architecture", "Kubernetes"],
        "notes": "Fast-track candidate",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/copilot/stream",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        assert "text/event-stream" in res.headers["content-type"]
        text = res.text
        assert "event: meta" in text
        assert "event: section" in text
        assert "event: complete" in text
        assert "data: [DONE]" in text
