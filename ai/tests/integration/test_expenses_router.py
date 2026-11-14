import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app

VALID_INTERNAL_KEY = "nebula_internal_dev_secret_change_in_production"
AUTH_HEADERS = {"X-Internal-Key": VALID_INTERNAL_KEY}
TEST_TENANT = {
    "organizationId": "org_expenses_test_123",
    "userId": "user_emp_456",
    "today": "2026-11-09",
    "timezone": "UTC",
    "language": "en",
}


@pytest.fixture
def app():
    return create_app()


@pytest.mark.asyncio
async def test_expenses_unauthorized_without_key(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/nl-parse",
            headers={"X-Internal-Key": "wrong_key"},
            json={"tenant": TEST_TENANT, "payload": {"text": "Lunch for $25"}},
        )
        assert res.status_code == 401


@pytest.mark.asyncio
async def test_receipt_ocr_grounded_success(app):
    raw_receipt_text = """
    Starbucks Coffee #1042
    123 Market Street, San Francisco, CA
    Date: 2026-11-08
    1x Caramel Macchiato    $5.45
    1x Blueberry Muffin     $3.75
    Subtotal:               $9.20
    Tax:                    $0.80
    Grand Total:            $10.00
    Payment Method: VISA ending in 4242
    Thank you for your visit!
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/receipt-ocr",
            headers=AUTH_HEADERS,
            json={
                "tenant": TEST_TENANT,
                "payload": {
                    "rawText": raw_receipt_text,
                    "fileName": "starbucks_receipt.txt",
                    "categoryNames": ["Meals & Entertainment", "Travel", "Office Supplies"],
                },
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert "data" in body
        extracted = body["data"]["extractedData"]
        assert extracted["amount"] == 10.00
        assert extracted["isGroundingVerified"] is True
        assert extracted["needsManualReview"] is False
        assert "Starbucks" in extracted["merchant"]


@pytest.mark.asyncio
async def test_receipt_ocr_zero_fabrication_rule(app):
    # Completely blurry or corrupted text with no legible monetary amounts
    unreadable_text = "blurry garbled artifact noise ??? ###"
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/receipt-ocr",
            headers=AUTH_HEADERS,
            json={
                "tenant": TEST_TENANT,
                "payload": {
                    "rawText": unreadable_text,
                    "fileName": "corrupted_receipt.jpg",
                },
            },
        )
        assert res.status_code == 200
        extracted = res.json()["data"]["extractedData"]
        # Rule 2: Zero-fabrication: must return 0.0 and flag for manual review
        assert extracted["amount"] == 0.0
        assert extracted["needsManualReview"] is True
        assert extracted["isGroundingVerified"] is False


@pytest.mark.asyncio
async def test_expense_nl_parse_relative_date(app):
    text = "Team dinner with client at Nobu for $185.50 yesterday billable for Project Titan"
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/nl-parse",
            headers=AUTH_HEADERS,
            json={
                "tenant": TEST_TENANT,
                "payload": {
                    "text": text,
                    "categoryNames": ["Meals & Entertainment", "Travel"],
                },
            },
        )
        assert res.status_code == 200
        parsed = res.json()["data"]["parsedData"]
        assert parsed["amount"] == 185.50
        assert "Nobu" in parsed["merchant"]
        assert parsed["isBillable"] is True
        # "yesterday" relative to 2026-11-09 is 2026-11-08
        assert parsed["expenseDate"] == "2026-11-08"


@pytest.mark.asyncio
async def test_spend_copilot_vendor_query(app):
    payload = {
        "prompt": "Who are our top vendors by spend this quarter?",
        "claims": [
            {
                "items": [
                    {"merchant": "Amazon Web Services", "amount": 12500.0},
                    {"merchant": "Google Cloud", "amount": 8300.0},
                    {"merchant": "Uber", "amount": 120.0},
                ]
            }
        ],
        "budgets": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/copilot",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Amazon Web Services" in data["answer"]
        assert len(data["data"]) >= 2
        assert len(data["suggestedFollowUps"]) > 0


@pytest.mark.asyncio
async def test_spend_copilot_stream(app):
    payload = {
        "prompt": "Show me our budget utilization",
        "claims": [],
        "budgets": [
            {"departmentName": "Engineering", "allocatedAmount": 100000.0, "spentAmount": 65000.0}
        ],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/copilot/stream",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        assert "text/event-stream" in res.headers["content-type"]
        text = res.text
        assert "event: meta" in text
        assert "event: answer" in text
        assert "event: data" in text
        assert "data: [DONE]" in text

