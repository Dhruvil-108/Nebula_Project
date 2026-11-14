import pytest

from app.core.errors import RateLimitExceededError
from app.core.ratelimit import TenantRateLimiter


@pytest.mark.asyncio
async def test_tenant_burst_limit():
    limiter = TenantRateLimiter()
    limiter.burst_cap = 3
    limiter.daily_cap = 100

    # 3 calls should succeed
    await limiter.check_and_increment("tenant_a")
    await limiter.check_and_increment("tenant_a")
    await limiter.check_and_increment("tenant_a")

    # 4th call within 60s should trigger burst rate limit
    with pytest.raises(RateLimitExceededError) as exc_info:
        await limiter.check_and_increment("tenant_a")
    assert exc_info.value.retry_after > 0

    # Other tenant should not be blocked
    await limiter.check_and_increment("tenant_b")


@pytest.mark.asyncio
async def test_tenant_daily_limit():
    limiter = TenantRateLimiter()
    limiter.burst_cap = 50
    limiter.daily_cap = 2

    await limiter.check_and_increment("tenant_c")
    await limiter.check_and_increment("tenant_c")

    with pytest.raises(RateLimitExceededError) as exc_info:
        await limiter.check_and_increment("tenant_c")
    assert "daily AI quota" in exc_info.value.message

