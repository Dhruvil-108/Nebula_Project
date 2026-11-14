import time
from typing import Optional

import pytest
from pydantic import BaseModel, Field

from app.core.groq_client import CircuitBreaker, make_strict_json_schema


class DummySchema(BaseModel):
    name: str = Field(..., description="Entity name")
    score: int = Field(default=0)
    notes: Optional[str] = None


def test_make_strict_json_schema():
    strict = make_strict_json_schema(DummySchema)
    assert strict.get("type") == "object"
    assert strict.get("additionalProperties") is False
    assert set(strict.get("required", [])) == {"name", "score", "notes"}


@pytest.mark.asyncio
async def test_circuit_breaker_flow():
    cb = CircuitBreaker(failure_threshold=3, cooldown_seconds=30.0)
    assert cb.state == "CLOSED"
    assert await cb.can_attempt() is True

    # 1st failure
    await cb.record_failure()
    assert cb.state == "CLOSED"

    # 2nd failure
    await cb.record_failure()
    assert cb.state == "CLOSED"

    # 3rd failure -> trips OPEN
    await cb.record_failure()
    assert cb.state == "OPEN"
    assert await cb.can_attempt() is False

    # Simulate elapsed cooldown by setting last_failure_time in the past
    cb.last_failure_time = time.time() - 40.0

    # Should allow attempt and transition to HALF_OPEN
    assert await cb.can_attempt() is True
    assert cb.state == "HALF_OPEN"

    # Success in half open resets to CLOSED
    await cb.record_success()
    assert cb.state == "CLOSED"
    assert cb.failure_count == 0
