from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "postgresql+psycopg://campus:unused@localhost:5432/campusflow"
    internal_api_token: str
    student_password: str
    public_origin: str = "http://localhost:8080"
    allowed_origins: str = ""
    ai_mode: str = "fixture"
    allow_test_fixtures: bool = False
    openai_api_key: str = ""
    openai_model: str = "gpt-4.1-mini-2025-04-14"
    session_hours: int = 12
    lease_seconds: int = 180
    max_attempts: int = 3
    n8n_status_enabled: bool = False

    def origin_set(self) -> set[str]:
        extra = {item.strip() for item in self.allowed_origins.split(",") if item.strip()}
        return {self.public_origin, *extra}

    @property
    def fixtures_allowed(self) -> bool:
        return self.ai_mode == "fixture" and self.allow_test_fixtures

    def validate_runtime(self):
        if len(self.internal_api_token) < 32 or len(self.student_password) < 16:
            raise ValueError("Generate INTERNAL_API_TOKEN (32+) and STUDENT_PASSWORD (16+) first")
        if self.ai_mode not in {"fixture", "live"}:
            raise ValueError("AI_MODE must be fixture or live")
        if self.ai_mode == "live" and not self.openai_api_key:
            raise ValueError("AI_MODE=live requires OPENAI_API_KEY")


@lru_cache
def settings():
    config = Settings()
    config.validate_runtime()
    return config
