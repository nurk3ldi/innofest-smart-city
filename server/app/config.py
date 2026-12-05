from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://smartcity:smartcity@localhost:5433/smartcity"
    cors_origins: str = "http://localhost:5173"
    anthropic_api_key: str = ""
    ai_model: str = "claude-opus-5-5"
    ai_brief_model: str = "claude-haiku-5-5"
    ai_timeout_seconds: float = 45.0
    seed_on_start: bool = True
    web_dist: str = ""
    max_photo_bytes: int = 10 * 1024 * 1024
    max_video_bytes: int = 20 * 1024 * 1024
    max_media_files: int = 5
    max_upload_bytes: int = 50 * 1024 * 1024
    duplicate_radius_m: float = 60.0
    warranty_radius_m: float = 40.0
    warranty_months_default: int = 36
    session_days: int = 7
    demo_password: str = ""
    demo_login: bool = True
    ai_fix_check: bool = True
    email_provider: str = "brevo"
    email_api_key: str = ""
    email_from: str = ""
    email_from_name: str = "Snappo"
    email_webhook_url: str = ""
    reset_code_minutes: int = 15
    email_dev_log: bool = False

    @field_validator("database_url")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value[len(prefix):]
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
