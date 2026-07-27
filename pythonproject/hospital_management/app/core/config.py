from pathlib import Path
from typing import Optional
from pydantic import validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Hospital Management"
    debug: bool = True
    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "your_database_name"
    db_user: str = "postgres"
    db_password: str = "your_password"
    database_url: Optional[str] = None

    @validator("database_url", pre=True, always=True)
    def build_database_url(cls, v, values):
        if v:
            return v
        # Prefer explicit DB settings for PostgreSQL. Do not auto-select SQLite.
        return (
            f"postgresql://{values['db_user']}:{values['db_password']}@"
            f"{values['db_host']}:{values['db_port']}/{values['db_name']}"
        )

    class Config:
        env_file = str(Path(__file__).resolve().parents[2] / ".env")
