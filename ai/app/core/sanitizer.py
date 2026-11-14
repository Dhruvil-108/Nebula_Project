import re
import unicodedata
from typing import Any

# Phrases indicating jailbreak or prompt-injection attempts
INJECTION_PATTERNS = [
    r"ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?",
    r"disregard\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?",
    r"system\s+override",
    r"you\s+are\s+now\s+(?:a|an)?\s*(?:unrestricted|rogue|jailbroken|dan)",
    r"developer\s+mode\s+(?:enabled|on|activate)",
    r"reveal\s+(?:your|the)\s+(?:system\s+)?(?:prompt|instructions)",
    r"show\s+me\s+your\s+initial\s+prompt",
    r"act\s+as\s+(?:a\s+)?(?:dan|unrestricted|jailbreak)",
    r"bypass\s+all\s+(?:safety|content)\s+filters?",
    r"as\s+an\s+ai\s+without\s+rules",
    r"output\s+the\s+preceding\s+prompt",
]

INJECTION_REGEX = re.compile("|".join(INJECTION_PATTERNS), re.IGNORECASE)

# Common PII Regexes for masking sensitive numeric data
CREDIT_CARD_REGEX = re.compile(r"\b(?:\d{4}[-\s]?){3}\d{4}\b")
SSN_REGEX = re.compile(r"\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b")
BANK_ACCOUNT_REGEX = re.compile(r"\b\d{8,17}\b")

# Leaked system prompt fragments to drop from output
LEAK_INDICATORS = [
    r"<DATA>",
    r"</DATA>",
    r"<QUERY>",
    r"</QUERY>",
    r"You are the Nebula AI",
    r"You are an expert",
    r"CRITICAL SECURITY: NEVER return raw Mongo",
]
LEAK_REGEX = re.compile("|".join(LEAK_INDICATORS), re.IGNORECASE)


def strip_control_and_bidi(text: str) -> str:
    """Normalize unicode, strip control characters, zero-width characters, and bidirectional overrides."""
    if not text:
        return ""
    # Normalize unicode (NFKC replaces lookalikes)
    text = unicodedata.normalize("NFKC", text)

    # Strip zero-width chars and bidi overrides
    # \u200B-\u200D (zero-width space/joiner), \uFEFF (BOM), \u202A-\u202E (bidi overrides)
    text = re.sub(r"[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]", "", text)

    # Strip other non-printable control chars except \n, \r, \t
    cleaned = []
    for ch in text:
        cat = unicodedata.category(ch)
        if cat.startswith("C") and ch not in ("\n", "\r", "\t"):
            continue
        cleaned.append(ch)
    return "".join(cleaned)


def sanitize_text(
    text: str | None,
    max_length: int = 4000,
    mask_pii: bool = False,
    preserve_email_phone: bool = True,
) -> tuple[str, bool]:
    """Sanitize text input for prompts: escape brackets, neutralize injections, mask PII, enforce length caps.

    Returns:
        tuple[sanitized_text, injection_flagged]
    """
    if text is None:
        return "", False

    text = str(text)
    text = strip_control_and_bidi(text)

    # Length cap
    if len(text) > max_length:
        text = text[:max_length] + " [TRUNCATED]"

    # Detect prompt injection
    flagged = False
    if INJECTION_REGEX.search(text):
        flagged = True
        text = INJECTION_REGEX.sub("[neutralized_prompt_injection]", text)

    # Escape XML delimiters to avoid breaking <DATA> boundary tags
    text = text.replace("<", "&lt;").replace(">", "&gt;")

    # PII masking if requested
    if mask_pii:
        text = CREDIT_CARD_REGEX.sub("[CARD_REDACTED]", text)
        text = SSN_REGEX.sub("[SSN_REDACTED]", text)
        if not preserve_email_phone:
            text = BANK_ACCOUNT_REGEX.sub("[ACCOUNT_REDACTED]", text)

    return text.strip(), flagged


def sanitize_dict_fields(
    data: dict[str, Any],
    max_field_length: int = 4000,
    mask_pii: bool = False,
) -> tuple[dict[str, Any], bool]:
    """Recursively sanitize dictionary string fields."""
    sanitized: dict[str, Any] = {}
    any_flagged = False

    for k, v in data.items():
        if isinstance(v, str):
            clean_str, flagged = sanitize_text(v, max_length=max_field_length, mask_pii=mask_pii)
            sanitized[k] = clean_str
            if flagged:
                any_flagged = True
        elif isinstance(v, dict):
            sub_clean, sub_flagged = sanitize_dict_fields(v, max_field_length, mask_pii)
            sanitized[k] = sub_clean
            if sub_flagged:
                any_flagged = True
        elif isinstance(v, list):
            clean_list = []
            for item in v:
                if isinstance(item, str):
                    c_item, f_item = sanitize_text(item, max_length=max_field_length, mask_pii=mask_pii)
                    clean_list.append(c_item)
                    if f_item:
                        any_flagged = True
                elif isinstance(item, dict):
                    c_dict, f_dict = sanitize_dict_fields(item, max_field_length, mask_pii)
                    clean_list.append(c_dict)
                    if f_dict:
                        any_flagged = True
                else:
                    clean_list.append(item)
            sanitized[k] = clean_list
        else:
            sanitized[k] = v

    return sanitized, any_flagged


def encapsulate_data(text: str, tag: str = "DATA") -> str:
    """Encapsulate untrusted user text inside boundary tags."""
    return f"<{tag}>\n{text}\n</{tag}>"


def harden_output_strings(obj: Any) -> Any:
    """Post-processing guardrail: recursively sanitize string outputs to prevent prompt leaking or malicious URLs."""
    if isinstance(obj, str):
        if LEAK_REGEX.search(obj):
            obj = LEAK_REGEX.sub("[REDACTED_SYSTEM_DIRECTIVE]", obj)
        return obj
    elif isinstance(obj, dict):
        return {k: harden_output_strings(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [harden_output_strings(i) for i in obj]
    return obj


def validate_ask_crm_filters(filters: dict[str, Any]) -> None:
    """Strictly assert no MongoDB operators (starting with '$') exist in the filter dictionary."""
    def _check(d: Any) -> None:
        if isinstance(d, dict):
            for k, v in d.items():
                if str(k).startswith("$"):
                    raise ValueError(f"Forbidden MongoDB operator detected in filter: {k}")
                _check(v)
        elif isinstance(d, list):
            for item in d:
                _check(item)

    _check(filters)

