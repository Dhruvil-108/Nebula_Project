import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app

VALID_INTERNAL_KEY = "nebula_internal_dev_secret_change_in_production"
AUTH_HEADERS = {"X-Internal-Key": VALID_INTERNAL_KEY}
TEST_TENANT = {
    "organizationId": "org_inventory_test_123",
    "userId": "user_warehouse_456",
    "today": "2026-11-09",
    "timezone": "UTC",
    "language": "en",
}


@pytest.fixture
def app():
    return create_app()


@pytest.mark.asyncio
async def test_inventory_unauthorized_without_key(app):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/demand-forecast",
            headers={"X-Internal-Key": "wrong_key"},
            json={"tenant": TEST_TENANT, "payload": {"onHandStock": 50}},
        )
        assert res.status_code == 401


@pytest.mark.asyncio
async def test_demand_forecast_endpoint(app):
    payload = {
        "itemId": "item_drill_01",
        "onHandStock": 15.0,
        "consumptionSeries": [5.0] * 30,  # 5 units/day for 30 days
        "leadTimeDays": 7,
        "lookbackDays": 30,
        "forecastDays": 14,
        "standardCost": 45.0,
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/demand-forecast",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        body = res.json()
        assert "data" in body
        data = body["data"]
        assert data["dailyRunRate"] == 5.0
        # 15 on hand with 5/day run-rate is 3 days of supply
        assert data["daysOfSupply"] == 3
        assert data["isStockoutRisk"] is True
        assert data["reorderQuantity"] > 0
        assert len(data["forecastPoints"]) == 14


@pytest.mark.asyncio
async def test_requisition_builder_endpoint(app):
    payload = {
        "itemsToReorder": [
            {
                "itemId": "item_drill_01",
                "itemName": "Hammer Drill 20V",
                "sku": "DRL-20V",
                "reorderQuantity": 40.0,
                "standardCost": 50.0,
            },
            {
                "itemId": "item_bits_02",
                "itemName": "Titanium Bit Set",
                "sku": "BIT-SET-01",
                "reorderQuantity": 100.0,
                "standardCost": 10.0,
            },
        ],
        "departmentId": "dept_mfg_01",
        "notes": "Urgent restock to avoid manufacturing line stoppage.",
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/requisition-builder",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["lineItems"]) == 2
        # (40 * 50) + (100 * 10) = 2000 + 1000 = 3000.0
        assert data["estimatedTotalCost"] == 3000.0
        assert "DRL-20V" in data["lineItems"][0]["sku"]


@pytest.mark.asyncio
async def test_doc_ocr_endpoint_grounded(app):
    raw_doc_text = """
    PURCHASE ORDER: PO-2026-9042
    Vendor: Apex Industrial Supplies Ltd.
    Date: 2026-11-05
    Line Items:
    1. Steel Fasteners M8 x 500 pcs - $250.00
    2. Hex Bolts Grade 8 x 200 pcs - $180.00
    Subtotal: $430.00
    Total Amount: $430.00
    Authorized Signature: J. Miller
    """
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/doc-ocr",
            headers=AUTH_HEADERS,
            json={
                "tenant": TEST_TENANT,
                "payload": {
                    "rawText": raw_doc_text,
                    "fileName": "po_9042.txt",
                },
            },
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["documentType"] == "purchase_order"
        assert "9042" in data["documentNumber"]
        assert data["grandTotal"] == 430.0
        assert data["isGroundingVerified"] is True


@pytest.mark.asyncio
async def test_doc_ocr_zero_fabrication(app):
    corrupted_text = "damaged waterlogged scan ?? ***"
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/doc-ocr",
            headers=AUTH_HEADERS,
            json={
                "tenant": TEST_TENANT,
                "payload": {"rawText": corrupted_text, "fileName": "damaged_po.pdf"},
            },
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["grandTotal"] == 0.0
        assert data["needsManualReview"] is True
        assert data["isGroundingVerified"] is False


@pytest.mark.asyncio
async def test_stock_anomaly_endpoint(app):
    payload = {
        "items": [
            {"_id": "it_1", "name": "Power Drill", "sku": "DRL-01", "currentStock": 50, "standardCost": 100.0},
        ],
        "ledgers": [
            {"itemId": "it_1", "transactionType": "adjustment_out", "quantity": 25, "warehouseId": "w_1"},
        ],
        "grns": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/stock-anomaly",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["anomalies"]) >= 1
        anom = data["anomalies"][0]
        assert anom["anomalyType"] == "shrinkage_spike"
        assert anom["severity"] in ("critical", "warning")


@pytest.mark.asyncio
async def test_supplier_score_endpoint(app):
    payload = {
        "supplierId": "sup_apex_01",
        "purchaseOrders": [
            {"_id": "po1", "promisedDeliveryDate": "2026-10-10", "actualDeliveryDate": "2026-10-10", "expectedLeadTimeDays": 7, "actualLeadTimeDays": 7},
            {"_id": "po2", "promisedDeliveryDate": "2026-10-20", "actualDeliveryDate": "2026-10-20", "expectedLeadTimeDays": 7, "actualLeadTimeDays": 7},
        ],
        "deliveries": [],
        "qualityInspections": [
            {"itemsReceived": 100, "itemsAccepted": 100},
            {"itemsReceived": 100, "itemsAccepted": 98},
        ],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/supplier-score",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["compositeScore"] >= 80
        assert data["onTimeDeliveryRate"] == 100.0
        assert data["status"] in ("preferred", "approved")


@pytest.mark.asyncio
async def test_inventory_copilot_endpoint(app):
    payload = {
        "prompt": "Which items are at risk of stockout?",
        "items": [
            {"name": "Industrial Gloves", "sku": "GLV-01", "currentStock": 2, "reorderPoint": 15},
            {"name": "Safety Helmets", "sku": "HLM-02", "currentStock": 50, "reorderPoint": 10},
        ],
        "anomalies": [],
        "forecasts": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/copilot",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "Industrial Gloves" in data["answer"]
        assert len(data["suggestedActions"]) > 0


@pytest.mark.asyncio
async def test_inventory_copilot_stream(app):
    payload = {
        "prompt": "Show dead stock",
        "items": [],
        "anomalies": [
            {"anomalyType": "dead_stock", "title": "Stagnant Screws", "description": "No movement 90 days"}
        ],
        "forecasts": [],
    }
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/copilot/stream",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        assert "text/event-stream" in res.headers["content-type"]
        text = res.text
        assert "event: meta" in text
        assert "event: answer" in text
        assert "event: actions" in text
        assert "data: [DONE]" in text

