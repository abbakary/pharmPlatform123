from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = Field(
        default="sqlite:///./medicare.db",
        validation_alias=AliasChoices("DATABASE_URL", "database_url"),
    )
    secret_key: str = Field(
        default="dev-secret-change-with-MEDICARE_SECRET_KEY",
        validation_alias=AliasChoices("MEDICARE_SECRET_KEY", "SECRET_KEY", "secret_key"),
    )
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24
    cors_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        validation_alias=AliasChoices("CORS_ORIGINS", "cors_origins"),
    )
    # Base URL for customer mobile links in API responses (match NEXT_PUBLIC_CUSTOMER_APP_BASE_URL in Next.js).
    public_customer_app_base_url: str = Field(
        default="http://localhost:3000",
        validation_alias=AliasChoices(
            "PUBLIC_CUSTOMER_APP_BASE_URL",
            "NEXT_PUBLIC_CUSTOMER_APP_BASE_URL",
            "public_customer_app_base_url",
        ),
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
