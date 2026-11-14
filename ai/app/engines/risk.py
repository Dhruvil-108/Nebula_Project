from datetime import date
from typing import Any

from app.engines.dates import calculate_days_between, parse_tenant_today

STAGE_BASE_PROBABILITIES = {
    "discovery": 20,
    "qualification": 40,
    "proposal": 60,
    "negotiation": 80,
    "won": 100,
    "lost": 0,
}


def calculate_deal_risk(
    deal: dict[str, Any],
    activities: list[dict[str, Any]] | None = None,
    tenant_today: str | date | None = None,
) -> dict[str, Any]:
    """Pure heuristic deal velocity and risk analysis matching Node.js crmAiService."""
    ref_date = parse_tenant_today(tenant_today)
    acts = activities or []
    stage = (deal.get("stage") or "discovery").lower().strip()

    # 1. Compute Days in Stage
    stage_history = deal.get("stageHistory") or []
    if stage_history and len(stage_history) > 0:
        last_transition = stage_history[-1].get("changedAt")
        days_in_stage = max(0, calculate_days_between(last_transition, ref_date))
    elif deal.get("updatedAt"):
        days_in_stage = max(0, calculate_days_between(deal["updatedAt"], ref_date))
    elif deal.get("createdAt"):
        days_in_stage = max(0, calculate_days_between(deal["createdAt"], ref_date))
    else:
        days_in_stage = 0

    # 2. Compute Days Since Last Activity
    if acts and len(acts) > 0 and acts[0].get("createdAt"):
        days_since_activity = max(0, calculate_days_between(acts[0]["createdAt"], ref_date))
    else:
        days_since_activity = None

    # 3. Stalled Deal Detection (Stage dwell > 14 days OR Activity hiatus > 10 days)
    is_stalled = False
    stalled_reasons = []

    if days_in_stage > 14:
        is_stalled = True
        stalled_reasons.append(f"Resided in '{stage}' stage for {days_in_stage} days (threshold: 14d)")

    if days_since_activity is not None and days_since_activity > 10:
        is_stalled = True
        stalled_reasons.append(f"No customer interactions logged in {days_since_activity} days (threshold: 10d)")
    elif days_since_activity is None:
        is_stalled = True
        stalled_reasons.append("Zero customer engagement activities on record")

    # 4. Check Expected Close Date Slippage
    is_close_date_elapsed = False
    expected_close = deal.get("expectedCloseDate")
    if expected_close:
        days_to_close = calculate_days_between(ref_date, expected_close)
        if days_to_close < 0:
            is_close_date_elapsed = True

    # 5. Compute Win Probability
    if stage == "won":
        win_prob = 100
        is_stalled = False
        stalled_reasons = []
    elif stage == "lost":
        win_prob = 0
        is_stalled = False
        stalled_reasons = []
    else:
        base_prob = STAGE_BASE_PROBABILITIES.get(stage, 30)
        win_prob = base_prob

        if is_stalled:
            win_prob -= 25
        if is_close_date_elapsed:
            win_prob -= 15
        if len(acts) > 3:
            win_prob += 10
        if deal.get("contactId"):
            win_prob += 5

        win_prob = max(0, min(100, win_prob))

    # 6. Compute Health Score & Sentiment
    if stage == "won":
        health_score = 100
        sentiment = "positive"
    elif stage == "lost":
        health_score = 0
        sentiment = "at_risk"
    elif is_stalled or is_close_date_elapsed:
        health_score = max(15, min(45, win_prob))
        sentiment = "at_risk"
    elif win_prob >= 70:
        health_score = max(75, win_prob)
        sentiment = "positive"
    else:
        health_score = max(45, min(74, win_prob))
        sentiment = "neutral"

    # 7. Strengths & Risk Flags
    risk_flags = []
    if is_stalled:
        risk_flags.extend(stalled_reasons)
    if is_close_date_elapsed:
        risk_flags.append(f"Target close date ({expected_close}) has elapsed without closing")
    if not deal.get("contactId"):
        risk_flags.append("No primary decision-maker contact assigned to opportunity")
    if not deal.get("amount") or float(deal.get("amount", 0)) == 0:
        risk_flags.append("Deal value is not quantified ($0)")

    key_strengths = []
    if len(acts) > 3:
        key_strengths.append(f"{len(acts)} documented customer touchpoints")
    if win_prob >= 60:
        key_strengths.append(f"Strong win probability ({win_prob}%) for current pipeline phase")
    if deal.get("companyId"):
        key_strengths.append("Linked to verified corporate account")

    # Next Best Action
    if not deal.get("contactId"):
        nba = "Assign primary decision-maker contact to opportunity."
    elif is_stalled:
        nba = "Dispatch executive re-engagement email with updated solution brief."
    elif stage in ("proposal", "negotiation"):
        nba = "Schedule commercial and contractual review to finalize terms."
    else:
        nba = "Conduct discovery demo with buying committee."

    return {
        "winProbability": win_prob,
        "healthScore": health_score,
        "sentiment": sentiment,
        "isStalled": is_stalled,
        "stalledReason": "; ".join(stalled_reasons) if is_stalled else "Deal is progressing along normal stage velocity.",
        "riskFlags": risk_flags,
        "keyStrengths": key_strengths,
        "nextBestAction": nba,
        "whyExplanation": (
            f"Rule-based diagnostic based on {days_in_stage} days in '{stage}', "
            f"{len(acts)} recorded activities, and close date timing."
        ),
        "daysInCurrentStage": days_in_stage,
        "daysSinceActivity": days_since_activity,
    }
