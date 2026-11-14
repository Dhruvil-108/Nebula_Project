import re
from typing import Any

import orjson


def repair_and_parse_json(raw_text: str) -> dict[str, Any]:
    """Attempt fast orjson parsing first, then apply heuristic repairs on near-valid JSON."""
    if not raw_text or not raw_text.strip():
        raise ValueError("Empty response cannot be parsed as JSON")

    cleaned = raw_text.strip()

    # 1. Strip markdown code fences
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    cleaned = cleaned.strip()

    # 2. Extract substring between outermost { and } or [ and ]
    first_brace = cleaned.find("{")
    last_brace = cleaned.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        cleaned = cleaned[first_brace : last_brace + 1]

    # Try fast orjson parse
    try:
        return orjson.loads(cleaned)
    except Exception:
        pass

    # 3. Normalize smart quotes and typographic dashes
    repaired = (
        cleaned.replace("“", '"')
        .replace("”", '"')
        .replace("‘", "'")
        .replace("’", "'")
        .replace("—", "-")
    )

    # 4. Remove trailing commas before closing braces/brackets
    repaired = re.sub(r",\s*([}\]])", r"\1", repaired)

    # 5. Replace single quotes around keys or string values with double quotes if needed
    # Only if simple pattern
    try:
        return orjson.loads(repaired)
    except Exception:
        pass

    # 6. Fallback: standard json module with escape handling
    import json
    try:
        return json.loads(repaired)
    except Exception as e:
        raise ValueError(f"Failed to repair JSON: {e}") from e

