import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.deps import verify_internal_key
from app.main import create_app


@pytest.fixture
def client():
    app = create_app()
    return TestClient(app)


def test_health_liveness(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "nebula-ai"


def test_health_readiness(client):
    response = client.get("/health/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert data["details"]["configLoaded"] is True
    assert "circuitBreaker" in data["details"]


@pytest.mark.asyncio
async def test_auth_verify_internal_key():
    # Valid key
    valid_key = "nebula_internal_dev_secret_change_in_production"
    assert await verify_internal_key(valid_key) == valid_key

    # Invalid key
    with pytest.raises(HTTPException) as exc_info:
        await verify_internal_key("wrong_secret_key")
    assert exc_info.value.status_code == 401

