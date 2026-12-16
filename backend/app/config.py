"""Environment-backed application configuration."""

from functools import lru_cache
import json
import os
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Settings loaded from environment variables and backend/.env."""

    app_name: str = "FinAssist ERP API"
    app_version: str = "0.1.0"
    debug: bool = False
    enable_api_docs: bool = False
    log_level: str = "INFO"

    database_url: str | None = None
    db_sslmode: str = "require"
    db_connect_timeout: int = Field(default=5, ge=1, le=60)
    db_statement_timeout_ms: int = Field(default=10000, ge=500, le=120000)

    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=30, ge=1, le=1440)

    rate_limit_auth_max: int = Field(default=10, ge=1, le=1000)
    rate_limit_window_seconds: int = Field(default=60, ge=1, le=3600)

    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_database_url(cls, value: str | None) -> str | None:
        if not isinstance(value, str):
            return value
        cleaned = value.strip()
        if cleaned.startswith("DATABASE_URL="):
            cleaned = cleaned[len("DATABASE_URL="):].strip()
        if len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in ('"', "'"):
            cleaned = cleaned[1:-1].strip()
        if cleaned.startswith("postgres://"):
            return "postgresql://" + cleaned[len("postgres://"):]
        return cleaned or None

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _parse_cors_origins(cls, value):
        if isinstance(value, str):
            raw = value.strip()
            if not raw:
                return []
            if raw.startswith("["):
                return json.loads(raw)
            return [origin.strip() for origin in raw.split(",") if origin.strip()]
        return value

    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    @property
    def is_serverless(self) -> bool:
        return bool(os.environ.get("VERCEL") or os.environ.get("AWS_LAMBDA_FUNCTION_NAME"))

    def validate_runtime(self) -> None:
        """Fail fast at server startup if mandatory security settings are invalid."""
        if not self.database_url:
            raise ValueError("DATABASE_URL is missing. Configure it in backend/.env.")
        if not self.jwt_secret_key or len(self.jwt_secret_key) < 32:
            raise ValueError("JWT_SECRET_KEY must be set to at least 32 characters.")
        if self.jwt_algorithm != "HS256":
            raise ValueError("JWT_ALGORITHM must be HS256 for this application.")


@lru_cache
def get_settings() -> Settings:
    """Return one cached settings object for the application process."""

    return Settings()


settings = get_settings()
