import time
from datetime import UTC, datetime

from app.config import get_settings
from app.core.errors import RateLimitExceededError


class TenantRateLimiter:
    """In-memory rate limiter tracking daily requests and per-minute burst rate per tenant."""

    def __init__(self):
        settings = get_settings()
        self.daily_cap = settings.RATE_LIMIT_DAILY_CAP
        self.burst_cap = settings.RATE_LIMIT_BURST_PER_MINUTE

        # { org_id: { "date": "YYYY-MM-DD", "count": int } }
        self._daily_counts: dict[str, dict[str, int | str]] = {}
        # { org_id: [timestamp1, timestamp2, ...] }
        self._minute_windows: dict[str, list[float]] = {}

    async def check_and_increment(self, organization_id: str) -> None:
        """Verify tenant has remaining quota for both daily cap and per-minute burst."""
        now = time.time()
        today_str = datetime.now(UTC).strftime("%Y-%m-%d")

        # 1. Daily Quota Check
        tenant_daily = self._daily_counts.get(organization_id)
        if not tenant_daily or tenant_daily["date"] != today_str:
            self._daily_counts[organization_id] = {"date": today_str, "count": 1}
        else:
            current_count = int(tenant_daily["count"])
            if current_count >= self.daily_cap:
                raise RateLimitExceededError(
                    f"Tenant daily AI quota of {self.daily_cap} requests has been exceeded.",
                    retry_after=3600,
                )
            tenant_daily["count"] = current_count + 1

        # 2. Per-Minute Burst Check
        timestamps = self._minute_windows.setdefault(organization_id, [])
        one_minute_ago = now - 60.0
        # Evict timestamps older than 60 seconds
        self._minute_windows[organization_id] = [t for t in timestamps if t > one_minute_ago]

        if len(self._minute_windows[organization_id]) >= self.burst_cap:
            oldest_in_window = self._minute_windows[organization_id][0]
            retry_after = max(1, int(60.0 - (now - oldest_in_window)))
            raise RateLimitExceededError(
                f"Tenant rate limit exceeded: maximum {self.burst_cap} requests per minute.",
                retry_after=retry_after,
            )

        self._minute_windows[organization_id].append(now)

    async def reset(self) -> None:
        """Reset all counters (used primarily for test cleanup)."""
        self._daily_counts.clear()
        self._minute_windows.clear()


# Global rate limiter singleton
_rate_limiter_instance: TenantRateLimiter | None = None


def get_rate_limiter() -> TenantRateLimiter:
    global _rate_limiter_instance
    if _rate_limiter_instance is None:
        _rate_limiter_instance = TenantRateLimiter()
    return _rate_limiter_instance
