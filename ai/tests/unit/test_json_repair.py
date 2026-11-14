import pytest

from app.core.json_repair import repair_and_parse_json


def test_clean_json():
    raw = '{"name": "Alice", "score": 95}'
    res = repair_and_parse_json(raw)
    assert res == {"name": "Alice", "score": 95}


def test_markdown_code_fence():
    raw = """```json
    {
        "merchant": "Acme Supplies",
        "total": 120.50
    }
    ```"""
    res = repair_and_parse_json(raw)
    assert res["merchant"] == "Acme Supplies"
    assert res["total"] == 120.50


def test_conversational_wrapper():
    raw = """Here is the structured output you requested:
    {
        "action": "call",
        "urgency": "high"
    }
    Hope this helps!"""
    res = repair_and_parse_json(raw)
    assert res["action"] == "call"
    assert res["urgency"] == "high"


def test_smart_quotes_and_trailing_commas():
    raw = '{\n  “title”: “Sales Demo”,\n  “attendees”: 5,\n}'
    res = repair_and_parse_json(raw)
    assert res["title"] == "Sales Demo"
    assert res["attendees"] == 5


def test_empty_string_raises():
    with pytest.raises(ValueError):
        repair_and_parse_json("")
    with pytest.raises(ValueError):
        repair_and_parse_json("    ")

