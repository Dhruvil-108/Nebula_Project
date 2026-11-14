from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Global configuration parsed from environment and .env file."""

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Server & Environment
    HOST: str = "127.0.0.1"
    PORT: int = 8001
    DEBUG: bool = False
    ENVIRONMENT: str = "development"

    # Internal Authentication Key
    INTERNAL_API_KEY: str = Field(
        default="nebula_internal_dev_secret_change_in_production",
        description="Shared secret for Node <-> Python communication",
    )

    # Mode: "live" requires valid GROQ_API_KEY; "offline" forces deterministic fallbacks
    AI_MODE: Literal["live", "offline"] = "offline"
    AI_STRICT_MODE: bool = False

    # Groq API Configuration
    GROQ_API_KEY: str = Field(default="", description="Groq API key")
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    GROQ_FALLBACK_MODEL: str = "openai/gpt-oss-20b"
    GROQ_TIMEOUT_SECONDS: float = 25.0
    GROQ_COPILOT_TIMEOUT_SECONDS: float = 45.0
    GROQ_MAX_RETRIES: int = 2

    # Circuit Breaker
    CIRCUIT_BREAKER_FAILURE_THRESHOLD: int = 5
    CIRCUIT_BREAKER_COOLDOWN_SECONDS: float = 30.0

    # Cache Settings
    CACHE_TTL_SECONDS: int = 86400
    CACHE_MAX_ITEMS: int = 10000
    REDIS_URL: str | None = None

    # Rate Limiting
    RATE_LIMIT_DAILY_CAP: int = 500
    RATE_LIMIT_BURST_PER_MINUTE: int = 60

    # OCR Settings
    OCR_CONFIDENCE_THRESHOLD: float = 0.60
    OCR_VISION_PROVIDER: str = "none"

    @model_validator(mode="after")
    def validate_groq_key_if_live(self) -> "Settings":
        if self.AI_MODE == "live":
            if not self.GROQ_API_KEY or "placeholder" in self.GROQ_API_KEY.lower():
                raise ValueError(
                    "GROQ_API_KEY must be provided and cannot be a placeholder when AI_MODE=live. "
                    "Configure a valid key in ai/.env or set AI_MODE=offline."
                )
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()

