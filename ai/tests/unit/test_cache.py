import time

import pytest

from app.core.cache import CacheService, InMemoryLRUTTLCache


@pytest.mark.asyncio
async def test_cache_set_and_get():
    cache = InMemoryLRUTTLCache(max_items=10, default_ttl=60)
    await cache.set("k1", {"foo": "bar"})
    val = await cache.get("k1")
    assert val == {"foo": "bar"}

    missing = await cache.get("k2")
    assert missing is None


@pytest.mark.asyncio
async def test_cache_ttl_expiration():
    cache = InMemoryLRUTTLCache(max_items=10, default_ttl=60)
    await cache.set("expired_item", "val")
    # Manually backdate the expiration timestamp to simulate elapsed TTL
    cache._cache["expired_item"] = (time.time() - 10.0, "val")

    assert await cache.get("expired_item") is None


@pytest.mark.asyncio
async def test_cache_lru_eviction():
    cache = InMemoryLRUTTLCache(max_items=2, default_ttl=60)
    await cache.set("a", 1)
    await cache.set("b", 2)
    # Access "a" so "b" becomes the least recently used
    assert await cache.get("a") == 1
    # Adding "c" should evict "b"
    await cache.set("c", 3)

    assert await cache.get("a") == 1
    assert await cache.get("c") == 3
    assert await cache.get("b") is None


def test_cache_key_generation():
    k1 = CacheService.generate_key("org123", "lead_score", "v1.0", {"name": "Alice"})
    k2 = CacheService.generate_key("org123", "lead_score", "v1.0", {"name": "Alice"})
    k3 = CacheService.generate_key("org123", "lead_score", "v1.0", {"name": "Bob"})
    k4 = CacheService.generate_key("org999", "lead_score", "v1.0", {"name": "Alice"})

    assert k1 == k2
    assert k1 != k3
    assert k1 != k4
    assert len(k1) == 64  # SHA-256 hex string
