from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file="../.env", extra="ignore")

    database_url: str = "postgresql+psycopg2://medstock:medstock_dev_secret@localhost:5502/medstock"
    celery_broker_url: str = "redis://localhost:6382/0"
    celery_result_backend: str = "redis://localhost:6382/1"
    jwt_secret: str = "medstock_local_jwt_secret_change_in_production_32chars"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 480
    cors_origins: str = "http://localhost:4102,http://127.0.0.1:4102"


settings = Settings()
