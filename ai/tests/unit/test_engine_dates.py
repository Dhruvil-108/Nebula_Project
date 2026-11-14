from datetime import date

from app.engines.dates import (
    calculate_days_between,
    is_leap_year,
    parse_tenant_today,
    resolve_relative_date,
    suggest_due_date,
)


def test_parse_tenant_today():
    d = parse_tenant_today("2026-11-09")
    assert d == date(2026, 11, 9)

    fallback = parse_tenant_today("")
    assert isinstance(fallback, date)


def test_resolve_relative_date():
    ref = "2026-11-09"  # Monday

    assert resolve_relative_date("today", ref) == "2026-11-09"
    assert resolve_relative_date("yesterday", ref) == "2026-11-08"
    assert resolve_relative_date("tomorrow", ref) == "2026-11-10"

    assert resolve_relative_date("3 days ago", ref) == "2026-11-06"
    assert resolve_relative_date("in 5 days", ref) == "2026-11-14"

    # Last Friday from Monday 2026-11-09 is 2026-11-06
    assert resolve_relative_date("last friday", ref) == "2026-11-06"
    # Next Friday from Monday 2026-11-09 is 2026-11-13
    assert resolve_relative_date("next friday", ref) == "2026-11-13"


def test_suggest_due_date_clamping():
    ref = "2026-11-09"
    # Normal default
    assert suggest_due_date(ref, offset_days=2) == "2026-11-11"
    # Clamp below 1 -> 1
    assert suggest_due_date(ref, offset_days=0) == "2026-11-10"
    assert suggest_due_date(ref, offset_days=-5) == "2026-11-10"
    # Clamp above 14 -> 14
    assert suggest_due_date(ref, offset_days=25) == "2026-11-23"


def test_calculate_days_between():
    assert calculate_days_between("2026-11-01", "2026-11-10") == 9
    assert calculate_days_between("2026-11-10", "2026-11-01") == -9
    assert calculate_days_between("2026-11-10", "2026-11-10") == 0


def test_leap_years():
    assert is_leap_year(2024) is True
    assert is_leap_year(2026) is False
    assert is_leap_year(2000) is True
    assert is_leap_year(1900) is False

    # Leap day date math
    leap_ref = "2024-02-28"
    assert resolve_relative_date("tomorrow", leap_ref) == "2024-02-29"
    assert resolve_relative_date("in 2 days", leap_ref) == "2024-03-01"

