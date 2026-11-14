import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app

app_instance = create_app()

AUTH_HEADERS = {
    "X-Internal-Key": "nebula_internal_dev_secret_change_in_production",
    "Content-Type": "application/json",
}

TEST_TENANT = {
    "organizationId": "eval_org_7777",
    "userId": "eval_user_8888",
    "roles": ["admin", "recruiter", "sales_lead"],
    "today": "2026-11-09",
}

# ==============================================================================
# DOMAIN 1: RECRUITMENT EVALS (5 Golden Cases)
# ==============================================================================

@pytest.mark.asyncio
async def test_eval_recruitment_resume_parser():
    """Golden Case 1: Complex multi-role resume extraction and scoring."""
    payload = {
        "resumeText": (
            "Alex Mercer, Staff Infrastructure Engineer. alex@cloudcorp.io | +1 555-0199\n"
            "Summary: 10 years architecting scalable Kubernetes clusters and microservices in Go and Python.\n"
            "Experience: Principal SRE at FinTech Global (2020-Present), Senior Systems Engineer at CloudScale (2016-2020).\n"
            "Education: BS in Computer Engineering, Georgia Tech.\n"
            "Skills: Kubernetes, Terraform, Docker, Go, Python, AWS, Prometheus, CI/CD."
        ),
        "rawFileName": "alex_mercer_staff_sre.pdf",
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/resume-parse",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["email"] == "alex@cloudcorp.io"
        assert len(data["skills"]) >= 3
        assert data["confidenceScore"] >= 50


@pytest.mark.asyncio
async def test_eval_recruitment_candidate_match():
    """Golden Case 2: Blind candidate evaluation against stringent job criteria."""
    payload = {
        "candidateProfile": {
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "Machine Learning"],
            "totalExperienceYears": 6.0,
            "summary": "Full stack AI engineer experienced in building production inference pipelines.",
        },
        "jobRequirements": {
            "title": "Senior Backend AI Engineer",
            "experienceLevel": "senior",
            "requirements": ["5+ years backend", "Production API design"],
            "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
            "description": "Design and scale microservices for enterprise ERP.",
        },
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/candidate-match",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert 0 <= data["score"] <= 100
        assert data["score"] >= 70
        assert len(data["matchedSkills"]) >= 3


@pytest.mark.asyncio
async def test_eval_recruitment_jd_synthesize():
    """Golden Case 3: Enterprise Job Description Generation & DEI Audit."""
    payload = {
        "title": "Lead Staff Architect",
        "department": "Core Platform",
        "experienceLevel": "lead",
        "keySkills": ["Distributed Systems", "Raft", "Rust", "Go"],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/jd-synthesize",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["responsibilities"]) >= 3
        assert len(data["requirements"]) >= 3
        assert data["inclusivityReport"]["score"] >= 80


@pytest.mark.asyncio
async def test_eval_recruitment_interview_kit():
    """Golden Case 4: Competency & Behavioral Interview Rubric."""
    payload = {
        "jobTitle": "Engineering Manager",
        "skills": ["Team Leadership", "Agile", "Hiring", "Architecture"],
        "experienceLevel": "senior",
        "candidateSkills": ["Agile", "Team Leadership"],
        "roundType": "behavioral",
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/interview-kit",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["questions"]) >= 3
        for q in data["questions"]:
            assert "question" in q
            assert "competency" in q


@pytest.mark.asyncio
async def test_eval_recruitment_social_posts():
    """Golden Case 5: Omnichannel Talent Outreach Formatting."""
    payload = {
        "jobTitle": "Senior Frontend Developer",
        "companyName": "Nebula ERP",
        "departmentName": "User Experience",
        "locationText": "Remote / New York",
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/recruitment/social-posts",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "linkedin" in data
        assert "naukri" in data
        assert "indeed" in data


# ==============================================================================
# DOMAIN 2: CRM EVALS (5 Golden Cases)
# ==============================================================================

@pytest.mark.asyncio
async def test_eval_crm_lead_score():
    """Golden Case 6: Inbound Enterprise Lead Scoring & Urgency."""
    payload = {
        "lead": {
            "leadName": "Marcus Vance",
            "company": "Vance BioTech",
            "email": "m.vance@vancebio.com",
            "phone": "+1 212-555-0199",
            "industry": "Pharmaceuticals",
            "dealValue": 120000.0,
            "source": "Inbound Demo Request",
        },
        "activities": [
            {"type": "demo", "content": "Full platform demonstration completed with VP of Ops."},
            {"type": "call", "content": "Budget approved for Q4 enterprise rollout."},
        ],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/lead-score",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["qualificationScore"] >= 75
        assert data["grade"] in ["A", "B"]
        assert data["recommendedUrgency"] in ["immediate", "high"]


@pytest.mark.asyncio
async def test_eval_crm_deal_risk():
    """Golden Case 7: High-Value Stalled Deal Stagnation Risk."""
    payload = {
        "deal": {
            "dealName": "Global Logistics Platform License",
            "amount": 250000.0,
            "stage": "negotiation",
            "expectedCloseDate": "2026-11-15",
        },
        "activities": [],  # 0 activities in negotiation = high risk
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/deal-risk",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert 0 <= data["healthScore"] <= 100
        assert 0 <= data["winProbability"] <= 100
        assert "sentiment" in data


@pytest.mark.asyncio
async def test_eval_crm_quote_builder():
    """Golden Case 8: Natural Language CPQ Quote Compilation (Math verified)."""
    payload = {
        "prompt": "Create enterprise quote for 50 Enterprise Licenses at $100/mo and 1 Onboarding Training for $5000 with 10% discount.",
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/quote-builder",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["lineItems"]) >= 1
        expected = round(data["subtotal"] - data["totalDiscount"] + data["totalTax"], 2)
        assert abs(data["grandTotal"] - expected) < 0.05


@pytest.mark.asyncio
async def test_eval_crm_meeting_notes():
    """Golden Case 9: Executive Meeting Action Item Extraction."""
    payload = {
        "notes": (
            "Discussed enterprise contract with CTO. They agreed on 3-year term.\n"
            "Action item: Send revised security compliance packet by Friday to legal.\n"
            "Action item: Schedule technical review for API integrations next Tuesday."
        ),
        "dealOrLeadContext": {"name": "Atlas Cloud Enterprise", "stage": "proposal"},
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/meeting-notes",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["actionItems"]) >= 2
        assert data["sentiment"] in ["positive", "neutral"]


@pytest.mark.asyncio
async def test_eval_crm_dedupe_merge():
    """Golden Case 10: Fuzzy Levenshtein Duplicate Matching."""
    payload = {
        "targetRecord": {"id": "1", "name": "Robert B. Robertson", "company": "Acme Industrial", "email": "bob@acme.com"},
        "candidateRecords": [
            {"id": "2", "name": "Bob Robertson", "company": "Acme Industrial Inc", "email": "bob.r@acme.com"},
            {"id": "3", "name": "Sarah Connor", "company": "Cyberdyne", "email": "sconnor@cyberdyne.com"},
        ],
        "scoreThreshold": 40.0,
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/crm/duplicate-suggestions",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["duplicates"]) >= 1
        assert data["duplicates"][0]["candidateId"] == "2"


# ==============================================================================
# DOMAIN 3: EXPENSES EVALS (5 Golden Cases)
# ==============================================================================

@pytest.mark.asyncio
async def test_eval_expenses_receipt_zero_fabrication():
    """Golden Case 11: Zero-fabrication check on ungrounded/illegible receipt."""
    payload = {
        "rawText": "Thank you for visiting! Have a wonderful day.",
        "categoryNames": ["Meals", "Travel", "Office"],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/receipt-ocr",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        extracted = data["extractedData"]
        assert extracted["amount"] == 0.0
        assert extracted["needsManualReview"] is True


@pytest.mark.asyncio
async def test_eval_expenses_receipt_grounded_extraction():
    """Golden Case 12: Receipt with grounded total and merchant."""
    payload = {
        "rawText": "ACME CAFE & DELI\nDate: 2026-11-08\nCoffee & Croissant: $14.50\nTax: $1.20\nTotal: $15.70\nPaid via Visa 4421",
        "categoryNames": ["Meals", "Travel", "Software"],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/receipt-ocr",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        extracted = data["extractedData"]
        assert extracted["amount"] == 15.70
        assert "acme" in extracted["merchant"].lower()
        assert extracted["suggestedCategory"] == "Meals"


@pytest.mark.asyncio
async def test_eval_expenses_parse_nl_relative_date():
    """Golden Case 13: Natural language expense with relative date 'yesterday'."""
    payload = {
        "text": "Taxi to airport $45 yesterday for client Acme Corp",
        "categoryNames": ["Travel", "Meals", "Supplies"],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/nl-parse",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        parsed = data["parsedData"]
        assert parsed["amount"] == 45.0
        assert parsed["expenseDate"] == "2026-11-08"
        assert parsed["suggestedCategory"] == "Travel"
        assert parsed["isBillable"] is True


@pytest.mark.asyncio
async def test_eval_expenses_parse_nl_foreign_currency():
    """Golden Case 14: Foreign currency symbol parsing (€ / EUR)."""
    payload = {
        "text": "Team dinner at Bistro Paris €120.50",
        "categoryNames": ["Meals", "Entertainment"],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/nl-parse",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        parsed = data["parsedData"]
        assert parsed["amount"] == 120.50
        assert parsed["currency"] == "EUR"


@pytest.mark.asyncio
async def test_eval_expenses_spend_copilot():
    """Golden Case 15: Natural language spend analytics copilot."""
    payload = {
        "prompt": "What was our highest expense category this month?",
        "claims": [
            {"amount": 1200.0, "category": "Travel"},
            {"amount": 350.0, "category": "Meals"},
            {"amount": 4500.0, "category": "Software Subscriptions"},
        ],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/expenses/copilot",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert "answer" in data
        assert len(data["answer"]) > 10


# ==============================================================================
# DOMAIN 4: INVENTORY EVALS (5 Golden Cases)
# ==============================================================================

@pytest.mark.asyncio
async def test_eval_inventory_demand_forecast():
    """Golden Case 16: Statistical Demand Forecast & Days of Supply."""
    payload = {
        "itemId": "sku_steel_rod_01",
        "onHandStock": 100.0,
        "consumptionSeries": [10.0] * 30,  # 10 units/day
        "leadTimeDays": 5,
        "lookbackDays": 30,
        "forecastDays": 14,
        "standardCost": 25.0,
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/demand-forecast",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["dailyRunRate"] == 10.0
        assert data["daysOfSupply"] == 10
        assert len(data["forecastPoints"]) == 14


@pytest.mark.asyncio
async def test_eval_inventory_requisition_builder():
    """Golden Case 17: Deterministic Purchase Requisition Compilation."""
    payload = {
        "itemsToReorder": [
            {"itemId": "item1", "name": "Bearing Assembly", "sku": "BRG-001", "reorderQuantity": 50, "unitCost": 12.0},
            {"itemId": "item2", "name": "Hydraulic Oil", "sku": "OIL-100", "reorderQuantity": 10, "unitCost": 45.0},
        ],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/requisition-builder",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["estimatedTotalCost"] == 1050.0
        assert len(data["lineItems"]) == 2


@pytest.mark.asyncio
async def test_eval_inventory_doc_ocr_grounding():
    """Golden Case 18: Zero-fabrication check on Delivery Challan OCR."""
    payload = {
        "rawText": "Delivery Challan #DC-9921\nVendor: Fasteners Corp\nTotal Units: 500\nTotal Invoice Amount: $2500.00",
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/doc-ocr",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["grandTotal"] == 2500.0
        assert data["isGroundingVerified"] is True


@pytest.mark.asyncio
async def test_eval_inventory_stock_anomaly_detection():
    """Golden Case 19: Anomaly detection on dead stock and scrap spikes."""
    payload = {
        "items": [
            {"id": "dead_sku", "name": "Legacy Motherboard", "currentStock": 50, "standardCost": 100.0, "lastMovementDays": 120},
            {"id": "normal_sku", "name": "Current RAM Module", "currentStock": 20, "standardCost": 50.0, "lastMovementDays": 5},
        ],
    }
    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/v1/inventory/stock-anomaly",
            headers=AUTH_HEADERS,
            json={"tenant": TEST_TENANT, "payload": payload},
        )
        assert res.status_code == 200
        data = res.json()["data"]
        assert data["scannedCount"] == 2
        assert len(data["anomalies"]) >= 1


@pytest.mark.asyncio
async def test_eval_inventory_supplier_scorecard():
    """Golden Case 20: Multi-factor supplier scorecard (OTD + Quality)."""
    payload = {
        "supplierId": "sup_alpha_01",
        "purchaseOrders": [
            {"_id": "po1", "promisedDeliveryDate": "2026-10-10", "actualDeliveryDate": "2026-10-10"},
            {"_id": "po2", "promisedDeliveryDate": "2026-10-20", "actualDeliveryDate": "2026-10-20"},
        ],
        "qualityInspections": [
            {"itemsReceived": 500, "itemsAccepted": 495},
        ],
    }
    transport = ASGITransport(app=app_instance)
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
        assert data["grade"] in ["A", "B"]
