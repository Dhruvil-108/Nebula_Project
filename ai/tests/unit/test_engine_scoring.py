from app.engines.scoring import (
    calculate_candidate_match,
    calculate_lead_score,
    calculate_supplier_scorecard,
)


def test_calculate_lead_score_complete_profile():
    lead = {
        "leadName": "John Doe",
        "company": "Acme Corp",
        "email": "john@acme.com",
        "phone": "+1234567890",
        "source": "inbound",
        "industry": "Software",
    }
    activities = [{"type": "call", "content": "Intro call"}, {"type": "email", "content": "Sent deck"}]
    res = calculate_lead_score(lead, activities)

    # 30 base + 20 email + 15 phone + 15 comp + 20 inbound + 20 (2 acts) = 120 -> clamped 100
    assert res["qualificationScore"] == 100
    assert res["grade"] == "A"
    assert res["recommendedUrgency"] == "immediate"
    assert len(res["positiveFactors"]) >= 4


def test_calculate_lead_score_minimal_profile():
    lead = {
        "leadName": "Unknown",
        "source": "cold_call",
    }
    res = calculate_lead_score(lead, [])
    # 30 base -> Grade D
    assert res["qualificationScore"] == 30
    assert res["grade"] == "D"
    assert res["recommendedUrgency"] == "low"
    assert len(res["negativeFactors"]) >= 3


def test_calculate_candidate_match():
    candidate = {
        "skills": ["React", "TypeScript", "Node.js", "MongoDB"],
        "totalExperienceYears": 5.0,
    }
    job = {
        "title": "Full Stack Engineer",
        "experienceLevel": "mid",
        "skills": ["React", "Node.js", "TypeScript"],
    }
    res = calculate_candidate_match(candidate, job)
    # All 3 required skills matched, 5 years is perfect for mid (3-6)
    assert res["score"] >= 95
    assert len(res["matchedSkills"]) == 3
    assert len(res["missingSkills"]) == 0
    assert res["experienceFit"] == "perfect_fit"


def test_calculate_candidate_match_under_qualified():
    candidate = {
        "skills": ["HTML"],
        "totalExperienceYears": 1.0,
    }
    job = {
        "title": "Lead Architect",
        "experienceLevel": "lead",
        "skills": ["Distributed Systems", "Kubernetes", "Golang", "AWS"],
    }
    res = calculate_candidate_match(candidate, job)
    assert res["score"] <= 40
    assert res["experienceFit"] == "under_qualified"
    assert len(res["missingSkills"]) == 4


def test_calculate_supplier_scorecard_tier1():
    pos = [
        {"_id": "po1", "expectedDeliveryDate": "2026-11-10", "totalAmount": 1000.0},
    ]
    grns = [
        {
            "poId": "po1",
            "receivedDate": "2026-11-09",
            "items": [{"receivedQuantity": 100, "acceptedQuantity": 100, "rejectedQuantity": 0}],
        }
    ]
    invoices = [
        {"purchaseOrderId": "po1", "totalAmount": 1000.0},
    ]
    scorecard = calculate_supplier_scorecard(pos, grns, invoices)
    assert scorecard["compositeScore"] >= 95
    assert scorecard["tierBadge"] == "preferred"
    assert "Tier 1" in scorecard["tier"]

