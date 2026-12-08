from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    OPENAI_API_KEY: str = ""
    DATABASE_URL: str = "postgresql+asyncpg://upama:upama@localhost:5432/upama"
    REDIS_URL: str = "redis://localhost:6379/0"
    EMBEDDING_MODEL: str = "BAAI/bge-m3"
    EMBEDDING_DEVICE: str = "cpu"

    class Config:
        env_file = ".env"


settings = Settings()