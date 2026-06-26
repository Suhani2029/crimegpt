import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    SECRET_KEY: str = "9a2b5e28a5c24e93f8b0561e1b8bdfb12c8a7cfd193e870192eefd0cb93a1cf5"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 600
    DATABASE_URL: str = "sqlite:///./crimegpt.db"
    GEMINI_API_KEY: str = ""
    MEDIA_DIR: str = "media"

    # Allow reading from .env file
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Ensure media directory exists
os.makedirs(settings.MEDIA_DIR, exist_ok=True)
