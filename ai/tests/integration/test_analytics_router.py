import pytest
from httpx import ASGITransport, AsyncClient

from app.config import get_settings
from app.core import groq_client
from app.main import create_app

VALID_INTERNAL_KEY = "nebula_internal_dev_secret_change_in_production"
AUTH_HEADERS = {"X-Internal-Key": VALID_INTERNAL_KEY}
TEST_TENANT = {
    "organizationId": "org_analytics_test_123",
    "userId": "user_admin_789",
    "today": "2026-11-14",
    "timezone": "UTC",
    "language": "en",
}


@pytest.fixture
def app(monkeypatch):
    monkeypatch.setenv("AI_MODE", "offline")
    get_settings.cache_clear()
    groq_client._groq_client_instance = None
    app_instance = create_app()
    yield app_instance
    get_settings.cache_clear()
    groq_client._groq_client_instance = None


@pytest.mark.asyncio
async def test_analytics_unauthorized_without_key(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/analytics/executive-summary",
            headers={"X-Internal-Key": "invalid_key"},
            json={"tenant": TEST_TENANT, "payload": {"metrics": {}}},
        )
        assert res.status_code == 401


@pytest.mark.asyncio
async def test_executive_summary_endpoint(app):
    payload = {
        "scope": "tenant",
        "metrics": {
            "monthlyRunRate": 150000,
            "totalOperatingSpend": 95000,
            "activeHeadcount": 48,
            "openPipelineValue": 450000,
            "enterpriseHealthScore": 88,
        },
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/analytics/executive-summary",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        assert "data" in body
        assert "meta" in body
        data = body["data"]
        assert "summary" in data
        assert len(data["keyWins"]) > 0
        assert data["enterpriseHealthAssessment"] in ["Optimal", "Stable", "Attention Required"]


@pytest.mark.asyncio
async def test_natural_language_query_endpoint(app):
    payload = {
        "query": "What is our monthly run rate?",
        "contextMetrics": {
            "monthly_run_rate": 150000,
            "active_headcount": 48,
        },
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/analytics/natural-language-query",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert "answer" in data
        assert data["confidence"] > 0


@pytest.mark.asyncio
async def test_anomaly_explainer_endpoint(app):
    payload = {
        "metricName": "daily_expense_claims",
        "currentValue": 8500,
        "baselineMean": 2100,
        "baselineStd": 650,
        "metadata": {"department": "Engineering"},
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/analytics/anomaly-explainer",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        data = body["data"]
        assert data["anomalyDetected"] is True
        assert data["severity"] in ["high", "critical"]
        assert "explanation" in data
