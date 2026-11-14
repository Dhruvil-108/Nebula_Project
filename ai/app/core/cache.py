import hashlib
import time
from collections import OrderedDict
from typing import Any

import orjson

from app.config import get_settings


class InMemoryLRUTTLCache:
    """Async-safe in-memory LRU cache with per-item TTL expiration."""

    def __init__(self, max_items: int = 10000, default_ttl: int = 86400):
        self._max_items = max_items
        self._default_ttl = default_ttl
        self._cache: OrderedDict[str, tuple[float, Any]] = OrderedDict()

    async def get(self, key: str) -> Any | None:
        if key not in self._cache:
            return None
        expires_at, val = self._cache[key]
        if time.time() > expires_at:
            del self._cache[key]
            return None
        # Move to end (most recently used)
        self._cache.move_to_end(key)
        return val

    async def set(self, key: str, value: Any, ttl: int | None = None) -> None:
        expires_at = time.time() + (ttl if ttl is not None else self._default_ttl)
        if key in self._cache:
            self._cache.move_to_end(key)
        self._cache[key] = (expires_at, value)
        if len(self._cache) > self._max_items:
            # Evict oldest
            self._cache.popitem(last=False)

    async def delete(self, key: str) -> None:
        self._cache.pop(key, None)

    async def clear(self) -> None:
        self._cache.clear()


class CacheService:
    """Unified cache interface supporting In-Memory LRU or optional Redis."""

    def __init__(self):
        settings = get_settings()
        self._in_memory = InMemoryLRUTTLCache(
            max_items=settings.CACHE_MAX_ITEMS,
            default_ttl=settings.CACHE_TTL_SECONDS,
        )
        self._redis_client = None

    @staticmethod
    def generate_key(organization_id: str, task: str, prompt_version: str, payload_obj: Any) -> str:
        """Create deterministic SHA-256 cache key from tenant context, task, version, and payload."""
        try:
            payload_str = orjson.dumps(payload_obj, option=orjson.OPT_SORT_KEYS).decode("utf-8")
        except Exception:
            payload_str = str(payload_obj)

        raw = f"{organization_id}:{task}:{prompt_version}:{payload_str}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    async def get(self, key: str) -> Any | None:
        return await self._in_memory.get(key)

    async def set(self, key: str, value: Any, ttl: int | None = None) -> None:
        await self._in_memory.set(key, value, ttl=ttl)

    async def clear(self) -> None:
        await self._in_memory.clear()


# Global cache singleton
_cache_instance: CacheService | None = None


def get_cache_service() -> CacheService:
    global _cache_instance
    if _cache_instance is None:
        _cache_instance = CacheService()
    return _cache_instance
