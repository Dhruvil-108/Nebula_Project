import secrets

from fastapi import Header, HTTPException, status

from app.config import get_settings


async def verify_internal_key(
    x_internal_key: str = Header(..., alias="X-Internal-Key", description="Internal authentication key")
) -> str:
    """Validate internal secret key with constant-time comparison to prevent timing attacks."""
    settings = get_settings()
    expected_key = settings.INTERNAL_API_KEY

    if not secrets.compare_digest(x_internal_key, expected_key):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Internal-Key header.",
            headers={"WWW-Authenticate": "InternalKey"},
        )
    return x_internal_key

