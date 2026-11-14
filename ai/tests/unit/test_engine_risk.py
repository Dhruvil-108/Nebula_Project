from app.engines.risk import calculate_deal_risk


def test_deal_risk_healthy():
    deal = {
        "dealName": "Enterprise Cloud Deal",
        "stage": "proposal",
        "amount": 75000,
        "contactId": "contact_123",
        "companyId": "company_456",
        "expectedCloseDate": "2026-12-15",
        "createdAt": "2026-11-01",
    }
    activities = [
        {"type": "meeting", "content": "Demo with VP", "createdAt": "2026-11-08"},
        {"type": "call", "content": "Pricing discussion", "createdAt": "2026-11-05"},
        {"type": "email", "content": "Sent proposal", "createdAt": "2026-11-03"},
        {"type": "call", "content": "Discovery call", "createdAt": "2026-11-01"},
    ]
    res = calculate_deal_risk(deal, activities, tenant_today="2026-11-09")
    assert res["isStalled"] is False
    assert res["healthScore"] >= 70
    assert res["sentiment"] == "positive"
    assert res["daysInCurrentStage"] == 8
    assert res["daysSinceActivity"] == 1


def test_deal_risk_stalled_stage_dwell():
    deal = {
        "dealName": "Stalled Proposal",
        "stage": "proposal",
        "amount": 20000,
        "createdAt": "2026-10-01",
        "stageHistory": [{"changedAt": "2026-10-05"}],  # > 30 days in stage
    }
    activities = [{"type": "call", "content": "Followed up", "createdAt": "2026-11-08"}]
    res = calculate_deal_risk(deal, activities, tenant_today="2026-11-09")

    assert res["isStalled"] is True
    assert "Resided in 'proposal' stage for 35 days" in res["stalledReason"]
    assert res["sentiment"] == "at_risk"
    assert len(res["riskFlags"]) >= 1


def test_deal_risk_stalled_inactivity():
    deal = {
        "dealName": "Silent Deal",
        "stage": "negotiation",
        "amount": 50000,
        "createdAt": "2026-11-01",
    }
    # Latest activity was 20 days ago
    activities = [{"type": "email", "content": "Old email", "createdAt": "2026-10-20"}]
    res = calculate_deal_risk(deal, activities, tenant_today="2026-11-09")

    assert res["isStalled"] is True
    assert "No customer interactions logged in 20 days" in res["stalledReason"]
    assert res["sentiment"] == "at_risk"


def test_deal_risk_won_and_lost():
    won_deal = {"dealName": "Won Project", "stage": "won", "amount": 100000}
    won_res = calculate_deal_risk(won_deal, [], tenant_today="2026-11-09")
    assert won_res["healthScore"] == 100
    assert won_res["winProbability"] == 100

    lost_deal = {"dealName": "Lost Project", "stage": "lost", "amount": 100000}
    lost_res = calculate_deal_risk(lost_deal, [], tenant_today="2026-11-09")
    assert lost_res["healthScore"] == 0
    assert lost_res["winProbability"] == 0

