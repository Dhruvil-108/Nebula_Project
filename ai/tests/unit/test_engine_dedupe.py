from app.engines.dedupe import (
    extract_email_domain,
    find_duplicate_candidates,
    normalize_phone,
    normalize_string,
)


def test_normalization_helpers():
    assert normalize_string("  ACME   Corporation!  ") == "acme corporation!"
    assert normalize_phone("+1 (555) 123-4567") == "15551234567"
    assert extract_email_domain("john.doe@company.com") == "company.com"


def test_find_duplicate_exact_email():
    target = {"_id": "lead_1", "leadName": "Alice Smith", "email": "alice@nexus.com", "phone": "1234567890"}
    candidates = [
        {"_id": "lead_2", "leadName": "A. Smith", "email": "alice@nexus.com", "phone": "9999999999"},
        {"_id": "lead_3", "leadName": "Bob Jones", "email": "bob@other.com"},
    ]
    res = find_duplicate_candidates(target, candidates, score_threshold=40.0)
    assert len(res["duplicates"]) == 1
    dup = res["duplicates"][0]
    assert dup["candidateId"] == "lead_2"
    assert "email" in dup["matchingFields"]
    assert dup["similarityScore"] >= 60


def test_find_duplicate_fuzzy_name_and_company():
    target = {"_id": "comp_1", "name": "Google LLC", "company": "Google", "phone": "18005550199"}
    candidates = [
        {"_id": "comp_2", "name": "Google Inc", "company": "Google", "phone": "18005550199"},
    ]
    res = find_duplicate_candidates(target, candidates, score_threshold=40.0)
    assert len(res["duplicates"]) == 1
    dup = res["duplicates"][0]
    assert dup["confidence"] == "high"
    assert "phone" in dup["matchingFields"]
    assert "company" in dup["matchingFields"]


def test_no_duplicate_found():
    target = {"_id": "1", "leadName": "Charlie Brown", "email": "charlie@peanuts.org"}
    candidates = [
        {"_id": "2", "leadName": "Lucy van Pelt", "email": "lucy@psychiatry.net"},
        {"_id": "3", "leadName": "Snoopy Dog", "email": "snoopy@ace.com"},
    ]
    res = find_duplicate_candidates(target, candidates, score_threshold=50.0)
    assert len(res["duplicates"]) == 0

