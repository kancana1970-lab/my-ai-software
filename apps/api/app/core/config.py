from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    GOOGLE_API_KEY: str = ""
    DATABASE_URL: str = "postgresql+asyncpg://upama:upama@localhost:5432/upama"
    REDIS_URL: str = "redis://localhost:6379/0"
    APP_ENV: str = "development"
    LOG_LEVEL: str = "info"
    LLM_PROVIDER: str = "google"
    LLM_MODEL: str = "gemini-1.5-flash"
    LLM_TEMPERATURE: float = 0.3

    class Config:
        env_file = ".env"


settings = Settings()