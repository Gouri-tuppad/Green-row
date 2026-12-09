from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    env: str = "dev"
    database_url: str = "sqlite:///./treegrid.db"
    jwt_secret: str = "dev-only-secret-change-me-dev-only-secret-change-me"
    jwt_minutes: int = 60 * 24
    dev_otp: str = "123456"          # dev only; replace with an SMS gateway
    demo_mode: bool = True            # lets a farmer link sample parcels; OFF in production
    data_source: str = "db"           # db | mock | gov_api
    cors_origins: list[str] = ["http://localhost:5173"]


settings = Settings()
