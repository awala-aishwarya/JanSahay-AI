from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    app_name: str = "JanSahay AI"
    app_version: str = "0.1.0"
    ai_auth_mode: str = os.getenv("AI_AUTH_MODE", "gemini_api_key").strip().lower()
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "").strip()
    gcp_project_id: str = os.getenv("GCP_PROJECT_ID", os.getenv("GOOGLE_CLOUD_PROJECT", "")).strip()
    gcp_location: str = os.getenv("GCP_LOCATION", "global").strip()
    max_upload_bytes: int = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))
    max_text_chars: int = int(os.getenv("MAX_TEXT_CHARS", "12000"))
    max_output_tokens: int = int(os.getenv("MAX_OUTPUT_TOKENS", "4096"))
    thinking_level: str = os.getenv("GEMINI_THINKING_LEVEL", "low").strip().lower()
    rate_limit_per_minute: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "15"))
    allowed_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000",
        ).split(",")
        if origin.strip()
    )

    @property
    def ai_configured(self) -> bool:
        if not self.gemini_model:
            return False
        if self.ai_auth_mode == "gemini_api_key":
            return bool(self.gemini_api_key)
        if self.ai_auth_mode == "vertex_ai":
            return bool(self.gcp_project_id)
        return False


def get_settings() -> Settings:
    return Settings()
