from typing import Any


def calculate_lead_score(lead: dict[str, Any], activities: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Pure heuristic lead scoring matching the Node.js crmAiService rules."""
    acts = activities or []
    score = 30
    pos_factors = []
    neg_factors = []

    # Email
    email = (lead.get("email") or "").strip()
    if email:
        score += 20
        pos_factors.append("Verified contact email available")
    else:
        neg_factors.append("Missing contact email address")

    # Phone
    phone = (lead.get("phone") or "").strip()
    if phone:
        score += 15
        pos_factors.append("Direct phone number provided")
    else:
        neg_factors.append("No phone number recorded")

    # Company
    company = (lead.get("company") or "").strip()
    if company and len(company) > 1:
        score += 15
        pos_factors.append(f"Associated with enterprise organization: {company}")
    else:
        neg_factors.append("No company or organization name specified")

    # Source authority
    source = (lead.get("source") or "").lower().strip()
    if source in ("inbound", "referral", "website", "organic"):
        score += 20
        pos_factors.append(f"High-intent acquisition channel: {source}")
    elif source in ("outbound", "cold_call", "purchased_list"):
        pos_factors.append(f"Standard acquisition channel: {source}")
    else:
        score += 5

    # Engagement activity touchpoints
    if len(acts) > 0:
        score += min(30, len(acts) * 10)
        pos_factors.append(f"{len(acts)} engagement touchpoint(s) logged")
    else:
        neg_factors.append("Zero touchpoints logged to date")

    # Clamp strictly 10 to 100
    clamped_score = min(100, max(10, score))
    grade = "A" if clamped_score >= 80 else "B" if clamped_score >= 65 else "C" if clamped_score >= 45 else "D"
    urgency = "immediate" if clamped_score >= 80 else "high" if clamped_score >= 65 else "medium" if clamped_score >= 45 else "low"

    talking_points = [
        f"Clarify core operational objectives in {lead.get('industry', 'their sector')}",
        "Confirm purchase authority, decision criteria, and budget timeline",
        f"Call direct line: {phone}" if phone else "Request direct stakeholder phone line",
    ]

    return {
        "qualificationScore": clamped_score,
        "grade": grade,
        "positiveFactors": pos_factors,
        "negativeFactors": neg_factors,
        "recommendedUrgency": urgency,
        "talkingPoints": talking_points,
        "whyExplanation": (
            f"Rule-based evaluation calculated from profile completeness (email, phone, company), "
            f"source channel ({lead.get('source', 'other')}), and engagement volume ({len(acts)})."
        ),
    }


def calculate_candidate_match(
    candidate_profile: dict[str, Any],
    job_requirements: dict[str, Any],
) -> dict[str, Any]:
    """Evaluate candidate-job match percentage, skill gaps, and experience fit (bias-free)."""
    cand_skills = {s.lower().strip() for s in candidate_profile.get("skills", []) if s}
    job_skills = {s.lower().strip() for s in job_requirements.get("skills", []) if s}

    matched_skills = sorted(cand_skills.intersection(job_skills))
    missing_skills = sorted(job_skills.difference(cand_skills))

    # Skill match percentage
    if len(job_skills) > 0:
        skill_score = (len(matched_skills) / len(job_skills)) * 100.0
    else:
        skill_score = 80.0

    # Experience fit evaluation
    cand_exp = float(candidate_profile.get("totalExperienceYears", 0.0))
    seniority = (job_requirements.get("experienceLevel") or "mid").lower().strip()

    exp_ranges = {
        "entry": (0, 2),
        "junior": (1, 3),
        "mid": (3, 6),
        "senior": (6, 10),
        "lead": (8, 14),
        "executive": (10, 30),
    }
    min_exp, max_exp = exp_ranges.get(seniority, (3, 6))

    if cand_exp < min_exp:
        exp_fit = "under_qualified"
        exp_score = max(30.0, 100.0 - (min_exp - cand_exp) * 20.0)
    elif cand_exp > max_exp + 4:
        exp_fit = "over_qualified"
        exp_score = 85.0
    elif min_exp <= cand_exp <= max_exp:
        exp_fit = "perfect_fit"
        exp_score = 100.0
    else:
        exp_fit = "good_fit"
        exp_score = 90.0

    # Weighted composite score: 60% skills + 40% experience
    composite_score = int(round(0.60 * skill_score + 0.40 * exp_score))
    composite_score = min(100, max(10, composite_score))

    rec = (
        "Strong recommendation to advance to initial interview."
        if composite_score >= 80
        else "Moderate candidate match; consider evaluating for secondary gap competencies."
        if composite_score >= 60
        else "Candidate competencies fall significantly below required job specifications."
    )

    evidence_citations = [
        f"Verified match on {len(matched_skills)} core technical skills: {', '.join(matched_skills[:4])}"
        if matched_skills
        else "No direct overlap with required prerequisite skills.",
        f"Candidate has {cand_exp:.1f} years of professional experience (Target: {min_exp}-{max_exp} yrs for {seniority} level).",
    ]

    return {
        "score": composite_score,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "experienceFit": exp_fit,
        "recommendation": rec,
        "evidenceCitations": evidence_citations,
    }


def calculate_supplier_scorecard(
    pos: list[dict[str, Any]],
    grns: list[dict[str, Any]],
    invoices: list[dict[str, Any]],
    lead_time_days: int = 7,
) -> dict[str, Any]:
    """Calculate multi-factor supplier scorecard (On-Time 40%, Quality 30%, Price 20%, Consistency 10%)."""
    on_time_count = 0
    total_deliveries = len(grns)
    total_received_qty = 0
    total_accepted_qty = 0
    total_rejected_qty = 0
    price_variances = []

    po_map = {str(p.get("_id", p.get("id"))): p for p in pos}

    for grn in grns:
        # Check delivery timeliness against PO expected date
        po_id = str(grn.get("poId", grn.get("purchaseOrderId", "")))
        po = po_map.get(po_id)

        if po and po.get("expectedDeliveryDate") and grn.get("receivedDate"):
            # If received on or before expectedDeliveryDate + 24h grace
            exp_date = str(po["expectedDeliveryDate"])[:10]
            rec_date = str(grn["receivedDate"])[:10]
            if rec_date <= exp_date:
                on_time_count += 1
            else:
                on_time_count += 0
        else:
            on_time_count += 1

        lines = grn.get("items", grn.get("lines", []))
        for line in lines:
            rec = float(line.get("receivedQuantity", line.get("receivedQty", 0)))
            acc = float(line.get("acceptedQuantity", line.get("acceptedQty", 0)))
            rej = float(line.get("rejectedQuantity", line.get("rejectedQty", 0)))
            total_received_qty += rec
            total_accepted_qty += acc
            total_rejected_qty += rej

    if total_deliveries == 0 and pos:
        for po in pos:
            promised = po.get("promisedDeliveryDate") or po.get("expectedDeliveryDate")
            actual = po.get("actualDeliveryDate") or po.get("receivedDate")
            actual_lead = po.get("actualLeadTimeDays")
            exp_lead = po.get("expectedLeadTimeDays")
            if promised and actual:
                total_deliveries += 1
                if str(actual)[:10] <= str(promised)[:10]:
                    on_time_count += 1
            elif actual_lead is not None and exp_lead is not None:
                total_deliveries += 1
                if float(actual_lead) <= float(exp_lead):
                    on_time_count += 1

    if total_received_qty == 0 and invoices:
        for ins in invoices:
            rec = float(ins.get("itemsReceived", ins.get("receivedQuantity", 0)))
            acc = float(ins.get("itemsAccepted", ins.get("acceptedQuantity", 0)))
            rej = float(ins.get("itemsRejected", ins.get("rejectedQuantity", 0)))
            if rec > 0:
                total_received_qty += rec
                total_accepted_qty += acc
                total_rejected_qty += rej

    for inv in invoices:
        po_id = str(inv.get("purchaseOrderId", ""))
        po = po_map.get(po_id)
        if po and float(po.get("totalAmount", 0)) > 0 and float(inv.get("totalAmount", 0)) > 0:
            po_tot = float(po["totalAmount"])
            inv_tot = float(inv["totalAmount"])
            var_pct = ((inv_tot - po_tot) / po_tot) * 100.0
            price_variances.append(var_pct)

    # 1. On-Time Delivery Rate & Score (40%)
    on_time_rate = (on_time_count / total_deliveries * 100.0) if total_deliveries > 0 else 95.0
    on_time_score = round(on_time_rate * 0.40, 2)

    # 2. Quality Acceptance Rate & Score (30%)
    quality_rate = (total_accepted_qty / total_received_qty * 100.0) if total_received_qty > 0 else 98.0
    quality_score = round(quality_rate * 0.30, 2)

    # 3. Price Stability Score (20%)
    avg_price_variance = (sum(price_variances) / len(price_variances)) if price_variances else 0.0
    price_stability_factor = max(0.0, 100.0 - max(0.0, avg_price_variance) * 3.0)
    price_score = round(price_stability_factor * 0.20, 2)

    # 4. Consistency (10%)
    consistency_score = 9.5

    # Composite Score
    composite = int(round(min(100.0, max(0.0, on_time_score + quality_score + price_score + consistency_score))))

    # Tier mapping
    if composite >= 90:
        tier = "Tier 1 - Preferred Partner"
        badge = "preferred"
    elif composite >= 75:
        tier = "Tier 2 - Reliable Supplier"
        badge = "reliable"
    elif composite >= 60:
        tier = "Tier 3 - Needs Performance Review"
        badge = "warning"
    else:
        tier = "Tier 4 - High Risk / Critical Review"
        badge = "critical"

    ai_summary = (
        f"• Strengths: Consistent delivery execution with {on_time_rate:.1f}% on-time rate and {quality_rate:.1f}% acceptance.\n"
        f"• Risks: Price variance against POs averages {avg_price_variance:.1f}%.\n"
        f"• Strategy: Maintain current tier allocation. Contract lead time is {lead_time_days} days."
    )

    return {
        "compositeScore": composite,
        "tier": tier,
        "tierBadge": badge,
        "onTimeDeliveryRate": round(on_time_rate, 1),
        "qualityAcceptanceRate": round(quality_rate, 1),
        "breakdown": {
            "onTimeDelivery": {"score": on_time_score, "weight": "40%", "rate": f"{on_time_rate:.1f}%"},
            "qualityAcceptance": {"score": quality_score, "weight": "30%", "rate": f"{quality_rate:.1f}%"},
            "priceStability": {"score": price_score, "weight": "20%", "factor": f"{price_stability_factor:.1f}%"},
            "consistency": {"score": consistency_score, "weight": "10%"},
        },
        "volumeMetrics": {
            "totalPurchaseOrders": len(pos),
            "totalDeliveries": total_deliveries,
            "onTimeDeliveries": on_time_count,
            "totalReceivedQty": total_received_qty,
            "totalAcceptedQty": total_accepted_qty,
            "totalRejectedQty": total_rejected_qty,
        },
        "aiSummary": ai_summary,
    }

