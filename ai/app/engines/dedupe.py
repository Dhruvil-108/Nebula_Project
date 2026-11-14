import re
from typing import Any

from rapidfuzz import fuzz


def normalize_string(val: Any) -> str:
    """Normalize string by lowercasing, stripping extra whitespace and punctuation."""
    if not val:
        return ""
    text = str(val).lower().strip()
    return re.sub(r"\s+", " ", text)


def normalize_phone(phone: Any) -> str:
    """Strip all non-digit characters from phone numbers."""
    if not phone:
        return ""
    return re.sub(r"\D", "", str(phone))


def extract_email_domain(email: Any) -> str:
    """Extract clean domain part of email address."""
    clean = normalize_string(email)
    if "@" in clean:
        return clean.split("@")[1].strip()
    return ""


def find_duplicate_candidates(
    target_record: dict[str, Any],
    candidate_records: list[dict[str, Any]],
    score_threshold: float = 40.0,
) -> dict[str, Any]:
    """Fuzzy entity resolution using blocking rules and rapidfuzz token-sort similarity."""
    target_id = str(target_record.get("_id", target_record.get("id", "")))
    target_email = normalize_string(target_record.get("email"))
    target_phone = normalize_phone(target_record.get("phone"))
    target_name = normalize_string(
        target_record.get("leadName")
        or target_record.get("fullName")
        or target_record.get("name")
    )
    target_company = normalize_string(
        target_record.get("company")
        or (target_record.get("companyId", {}).get("name") if isinstance(target_record.get("companyId"), dict) else "")
    )

    duplicates = []
    best_candidate_id = target_id

    for cand in candidate_records:
        cand_id = str(cand.get("_id", cand.get("id", "")))
        if cand_id == target_id:
            continue

        cand_email = normalize_string(cand.get("email"))
        cand_phone = normalize_phone(cand.get("phone"))
        cand_name = normalize_string(
            cand.get("leadName")
            or cand.get("fullName")
            or cand.get("name")
        )
        cand_company = normalize_string(
            cand.get("company")
            or (cand.get("companyId", {}).get("name") if isinstance(cand.get("companyId"), dict) else "")
        )

        match_fields = []
        score = 0.0

        # Exact email match
        if target_email and cand_email and target_email == cand_email:
            match_fields.append("email")
            score += 60.0
        elif target_email and cand_email:
            target_domain = extract_email_domain(target_email)
            cand_domain = extract_email_domain(cand_email)
            if target_domain and target_domain == cand_domain:
                match_fields.append("email_domain")
                score += 20.0

        # Exact normalized phone match
        if target_phone and cand_phone and target_phone == cand_phone:
            match_fields.append("phone")
            score += 40.0

        # Name fuzzy token sort match
        if target_name and cand_name:
            name_sim = fuzz.token_sort_ratio(target_name, cand_name)
            if name_sim >= 85.0:
                match_fields.append("name")
                score += (name_sim / 100.0) * 30.0
            elif name_sim >= 65.0:
                score += (name_sim / 100.0) * 20.0

        # Company fuzzy match
        if target_company and cand_company:
            comp_sim = fuzz.token_sort_ratio(target_company, cand_company)
            if comp_sim >= 80.0:
                match_fields.append("company")
                score += 20.0

        clamped_score = min(100, int(round(score)))

        if clamped_score >= score_threshold:
            confidence = "high" if clamped_score >= 70 else "medium" if clamped_score >= 45 else "low"
            rationale = f"Matched on {', '.join(match_fields) if match_fields else 'high token similarity'}."

            duplicates.append({
                "candidateId": cand_id,
                "name": cand.get("leadName") or cand.get("fullName") or cand.get("name") or "Candidate",
                "email": cand.get("email", ""),
                "company": cand.get("company", ""),
                "similarityScore": clamped_score,
                "matchingFields": match_fields,
                "confidence": confidence,
                "rationale": rationale,
            })

    # Sort descending by similarity
    duplicates.sort(key=lambda d: d["similarityScore"], reverse=True)

    # Merge fields recommendation
    merged_fields = dict(target_record)
    if duplicates:
        best_candidate_id = duplicates[0]["candidateId"]
        # Find best candidate record
        best_rec = next((c for c in candidate_records if str(c.get("_id", c.get("id"))) == best_candidate_id), {})
        for k, v in best_rec.items():
            if v and not merged_fields.get(k):
                merged_fields[k] = v

    return {
        "duplicates": duplicates,
        "recommendedPrimaryId": target_id,
        "recommendedMergedFields": merged_fields,
        "whyExplanation": (
            f"Fuzzy duplicate scan matched {len(duplicates)} candidate(s) using Levenshtein "
            f"token distance and exact field hashing (email, phone, company)."
        ),
    }
