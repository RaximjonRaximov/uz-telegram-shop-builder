"""Application settings."""
from __future__ import annotations

from pathlib import Path
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    """Loads config from environment / .env file."""

    database_url: str = "sqlite:///./telegram_shop.db"
    api_prefix: str = "/api"
    cors_origins: str = "http://localhost:5173,http://localhost:8000"
    trusted_hosts: str = "localhost,127.0.0.1,*.devinapps.com,*.loca.lt"
    site_url: str = "https://tshops.uz"
    secret_key: str = "change-me-in-production-please-32chars"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    bot_token: Optional[str] = None

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
