import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app

VALID_INTERNAL_KEY = "nebula_internal_dev_secret_change_in_production"
AUTH_HEADERS = {"X-Internal-Key": VALID_INTERNAL_KEY}
TEST_TENANT = {
    "organizationId": "org_crm_test_123",
    "userId": "user_sales_789",
    "today": "2026-11-09",
    "timezone": "UTC",
    "language": "en",
}


@pytest.fixture
def app():
    return create_app()


@pytest.mark.asyncio
async def test_crm_unauthorized_without_key(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/lead-score",
            headers={"X-Internal-Key": "wrong"},
            json={"tenant": TEST_TENANT, "payload": {"lead": {"leadName": "Alice"}}},
        )
        assert res.status_code == 401


@pytest.mark.asyncio
async def test_lead_score_endpoint(app):
    payload = {
        "lead": {
            "leadName": "Enterprise Prospect",
            "company": "Acme Global",
            "email": "contact@acmeglobal.com",
            "phone": "555-0199",
            "source": "referral",
            "status": "qualified",
        },
        "activities": [{"type": "call", "createdAt": "2026-11-08T10:00:00Z"}],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/lead-score",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        assert "data" in body
        data = body["data"]
        assert data["qualificationScore"] >= 60
        assert data["grade"] in ("A", "B", "C", "D")
        assert len(data["positiveFactors"]) > 0


@pytest.mark.asyncio
async def test_deal_risk_endpoint(app):
    payload = {
        "deal": {
            "dealName": "Project Falcon Enterprise",
            "stage": "negotiation",
            "amount": 75000.0,
            "expectedCloseDate": "2026-11-20",
            "contactId": "c_1",
            "companyId": "comp_1",
            "createdAt": "2026-10-15T00:00:00Z",
        },
        "activities": [
            {"type": "meeting", "createdAt": "2026-11-05T10:00:00Z"},
            {"type": "call", "createdAt": "2026-11-02T10:00:00Z"},
        ],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/deal-risk",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert data["winProbability"] >= 50
        assert data["healthScore"] > 0
        assert data["sentiment"] in ("positive", "neutral", "at_risk")


@pytest.mark.asyncio
async def test_next_best_action_endpoint(app):
    payload = {
        "entityType": "deal",
        "entity": {
            "dealName": "Cloud Migration Agreement",
            "stage": "proposal",
        },
        "activities": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/next-best-action",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Proposal" in data["title"]
        assert data["actionType"] in ("call", "email", "meeting", "task")
        assert data["priority"] in ("low", "medium", "high", "urgent")


@pytest.mark.asyncio
async def test_email_assist_endpoint(app):
    payload = {
        "mode": "draft",
        "recipientName": "Sarah Connor",
        "companyName": "Cyberdyne Systems",
        "goal": "schedule platform security review",
        "tone": "executive",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/email-assist",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Sarah Connor" in data["body"]
        assert "Cyberdyne Systems" in data["body"] or "Cyberdyne Systems" in data["subject"]


@pytest.mark.asyncio
async def test_meeting_notes_endpoint(app):
    payload = {
        "notes": """Discussed annual software expansion.
        Client agreed to proceed with 50-user tier.
        TODO: send revised quote with 10% volume discount
        Action: schedule onboarding kickoff for next Monday
        Overall mood was very positive and excited.""",
        "dealOrLeadContext": {"stage": "negotiation"},
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/meeting-notes",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "annual software expansion" in data["executiveSummary"].lower()
        assert len(data["actionItems"]) >= 2
        assert data["sentiment"] == "positive"


@pytest.mark.asyncio
async def test_ask_crm_endpoint(app):
    payload = {
        "prompt": "Show me stalled deals in negotiation over 50k",
        "entityType": "deal",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/ask-crm",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["entity"] == "deal"
        assert "negotiation" in data["filters"]["stage"]
        assert data["filters"]["minAmount"] == 50000.0
        assert data["filters"]["isStalled"] is True


@pytest.mark.asyncio
async def test_duplicate_suggestions_endpoint(app):
    payload = {
        "targetRecord": {
            "_id": "lead_101",
            "name": "Acme International",
            "company": "Acme",
            "phone": "18005550199",
            "email": "info@acme.com",
        },
        "candidateRecords": [
            {
                "_id": "lead_102",
                "name": "Acme Intl Inc",
                "company": "Acme",
                "phone": "18005550199",
                "email": "info@acme.com",
            }
        ],
        "scoreThreshold": 40.0,
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/duplicate-suggestions",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["duplicates"]) == 1
        dup = data["duplicates"][0]
        assert dup["similarityScore"] >= 70
        assert "email" in dup["matchingFields"]


@pytest.mark.asyncio
async def test_lead_enrich_endpoint(app):
    payload = {
        "lead": {
            "leadName": "Marcus Vance",
            "company": "Starlight Robotics",
            "industry": "Industrial Automation",
        },
        "activities": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/lead-enrich",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Starlight Robotics" in data["summary"]
        assert len(data["talkingPoints"]) >= 2


@pytest.mark.asyncio
async def test_quote_builder_endpoint(app):
    payload = {
        "prompt": "Create proposal for 10 licenses at $1,200 each with 10% discount and 5% tax",
        "deal": {"dealName": "Omni Corp 10-Seat Expansion"},
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/quote-builder",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["lineItems"]) >= 1
        assert data["grandTotal"] > 0
        assert data["currency"] == "USD"


@pytest.mark.asyncio
async def test_forecast_narrative_endpoint(app):
    payload = {
        "period": "Q4",
        "deals": [
            {"dealName": "Deal A", "amount": 50000.0, "stage": "negotiation", "probability": 80},
            {"dealName": "Deal B", "amount": 30000.0, "stage": "proposal", "probability": 50},
        ],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/forecast-narrative",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "$50,000.00" in data["headline"]
        assert data["projectedCloseAmount"] == 50000.0


@pytest.mark.asyncio
async def test_account_360_endpoint(app):
    payload = {
        "company": {"name": "Titan Aerospace", "industry": "Defense"},
        "deals": [{"dealName": "Titan Contract", "amount": 45000.0, "stage": "won"}],
        "tickets": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/account-360",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Titan Aerospace" in data["executiveSummary"]
        assert data["relationshipTier"] in ("strategic", "core", "emerging", "at_risk")


@pytest.mark.asyncio
async def test_daily_briefing_endpoint(app):
    payload = {
        "userName": "Alex Mercer",
        "openDeals": [{"dealName": "Deal Alpha", "amount": 25000.0, "stage": "negotiation"}],
        "openTasks": [{"title": "Call client back", "priority": "high"}],
        "newLeads": [{"leadName": "New Inbound Lead"}],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/daily-briefing",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Alex Mercer" in data["greeting"]
        assert len(data["dealsToWatch"]) == 1
        assert len(data["urgentTasks"]) == 1
        assert len(data["leadsToContact"]) == 1

