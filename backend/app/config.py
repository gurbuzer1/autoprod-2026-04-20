import logging
from pydantic_settings import BaseSettings
from pydantic import field_validator

logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    APP_ENV: str = "development"
    SECRET_KEY: str = "change-me-in-production"
    DATABASE_URL: str = "./vibeaudit.db"

    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""
    GITHUB_REDIRECT_URI: str = "http://localhost:8000/auth/github/callback"

    FERNET_KEY: str = ""

    ANTHROPIC_API_KEY: str = ""

    FRONTEND_URL: str = "http://localhost:3000"

    MAX_CONCURRENT_SCANS: int = 3
    SESSION_TTL_SECONDS: int = 86400

    MAX_FILES_PER_REPO: int = 100
    MAX_FILE_SIZE_BYTES: int = 102400
    MAX_REPO_TOTAL_CHARS: int = 150000

    AUDIT_RATE_LIMIT_PER_HOUR: int = 5

    @field_validator("FERNET_KEY")
    @classmethod
    def fernet_key_must_be_set(cls, v: str) -> str:
        if not v:
            logger.error(
                "FERNET_KEY is not set. This is required for encrypting GitHub tokens. "
                "Generate one with: python -c \"from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())\""
            )
            raise ValueError("FERNET_KEY is required but not set")
        return v

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
