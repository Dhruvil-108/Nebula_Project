import re
from datetime import date, datetime, timedelta
from typing import Any

from dateutil import parser as date_parser

WEEKDAYS = {
    "monday": 0,
    "tuesday": 1,
    "wednesday": 2,
    "thursday": 3,
    "friday": 4,
    "saturday": 5,
    "sunday": 6,
}


def parse_tenant_today(today_input: Any) -> date:
    """Parse tenant reference date string (YYYY-MM-DD) or fallback to UTC date."""
    if isinstance(today_input, date):
        return today_input
    if isinstance(today_input, datetime):
        return today_input.date()
    if isinstance(today_input, str) and today_input.strip():
        try:
            return date_parser.parse(today_input.strip()).date()
        except Exception:
            pass
    return date.today()


def resolve_relative_date(expression: str, reference_date: Any) -> str:
    """Resolve conversational relative date expressions relative to tenant's reference date."""
    ref_date = parse_tenant_today(reference_date)
    expr = (expression or "").lower().strip()

    if not expr:
        return ref_date.isoformat()

    # 1. Keywords (yesterday, tomorrow, today)
    if re.search(r"\byesterday\b|\bprev(?:ious)?\s+day\b", expr):
        return (ref_date - timedelta(days=1)).isoformat()
    if re.search(r"\btomorrow\b|\bnext\s+day\b", expr):
        return (ref_date + timedelta(days=1)).isoformat()
    if re.search(r"\btoday\b|\bnow\b|\bcurrent\b", expr):
        return ref_date.isoformat()

    # 2. "N days ago" or "N days before"
    match_ago = re.search(r"(\d+)\s+days?\s+(?:ago|prior|before)", expr)
    if match_ago:
        days = int(match_ago.group(1))
        return (ref_date - timedelta(days=days)).isoformat()

    # 3. "in N days" or "N days from now" or "after N days"
    match_future = re.search(r"(?:in\s+)?(\d+)\s+days?(?:\s+(?:from\s+now|later|after))?", expr)
    if match_future and "ago" not in expr and "before" not in expr:
        days = int(match_future.group(1))
        return (ref_date + timedelta(days=days)).isoformat()

    # 4. "last <weekday>" / "past <weekday>"
    for name, target_wd in WEEKDAYS.items():
        if f"last {name}" in expr or f"past {name}" in expr:
            current_wd = ref_date.weekday()
            diff = (current_wd - target_wd) % 7
            if diff == 0:
                diff = 7
            return (ref_date - timedelta(days=diff)).isoformat()

    # 5. "next <weekday>"
    for name, target_wd in WEEKDAYS.items():
        if f"next {name}" in expr:
            current_wd = ref_date.weekday()
            diff = (target_wd - current_wd) % 7
            if diff == 0:
                diff = 7
            return (ref_date + timedelta(days=diff)).isoformat()

    # 6. Attempt direct date parsing (e.g. "2026-10-15", "12 Oct 2026", "10/15/2026")
    try:
        parsed = date_parser.parse(expr, default=datetime.combine(ref_date, datetime.min.time()))
        return parsed.date().isoformat()
    except Exception:
        # If unparseable, return reference date safely
        return ref_date.isoformat()


def suggest_due_date(reference_date: Any, offset_days: int = 2) -> str:
    """Generate a recommended due date clamped between 1 and 14 days from reference date."""
    ref_date = parse_tenant_today(reference_date)
    clamped_offset = max(1, min(14, offset_days))
    return (ref_date + timedelta(days=clamped_offset)).isoformat()


def calculate_days_between(start_date: Any, end_date: Any) -> int:
    """Calculate absolute or signed calendar days between two dates."""
    d1 = parse_tenant_today(start_date)
    d2 = parse_tenant_today(end_date)
    return (d2 - d1).days


def is_leap_year(year: int) -> bool:
    """Check whether a given calendar year is a leap year."""
    return (year % 4 == 0 and year % 100 != 0) or (year % 400 == 0)

