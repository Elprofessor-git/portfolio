import warnings
from functools import lru_cache
from typing import List

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=('.env', '.env.local'),
        env_file_encoding='utf-8',
        case_sensitive=False,
        extra='ignore',
    )

    # ── Application ──────────────────────────────────────
    APP_NAME: str = 'FastAPI Portfolio Backend'
    PORTFOLIO_OWNER_NAME: str = 'Boubaker'
    ENVIRONMENT: str = 'development'
    DEBUG: bool = True
    SECRET_KEY: str = 'change-me-in-production'
    API_V1_STR: str = '/api/v1'

    # ── Base de données ──────────────────────────────────
    DATABASE_URL: str

    @field_validator('DATABASE_URL')
    @classmethod
    def validate_db_url(cls, v: str) -> str:
        if 'asyncpg' not in v or 'postgresql' not in v:
            raise ValueError(
                "DATABASE_URL doit être au format postgresql+asyncpg://user:pass@host/db"
            )
        return v

    # ── OpenAI ───────────────────────────────────────────
    OPENAI_API_KEY: str
    OPENAI_EMBEDDING_MODEL: str = 'text-embedding-3-small'
    OPENAI_CHAT_MODEL: str = 'gpt-4o'

    @field_validator('OPENAI_API_KEY')
    @classmethod
    def validate_openai_key(cls, v: str) -> str:
        if not v.startswith('sk-') and v != 'sk-test':
            raise ValueError(
                "OPENAI_API_KEY invalide — doit commencer par 'sk-' "
                "(utilisez 'sk-test' pour les tests sans backend OpenAI)"
            )
        return v

    # ── Supabase (Storage + PostgreSQL) ────────────────
    SUPABASE_URL: str | None = None            # ex: https://abcd.supabase.co
    SUPABASE_SERVICE_ROLE_KEY: str | None = None
    SUPABASE_BUCKET: str = 'portfolio'
    MAX_FILE_SIZE_MB: int = 5

    # ── AWS / S3 ─────────────────────────────────────────
    # ⚠️ MASQUÉ — gardé pour un éventuel retour à AWS S3.
    # Le service actif est Supabase (storage_service.py). Réactiver AWS :
    #   1. remplacer l'import `storage_service` par `s3_service` dans les routers
    #   2. décommenter AWS_* / S3_* dans l'env dédié
    AWS_ACCESS_KEY_ID: str | None = None
    AWS_SECRET_ACCESS_KEY: str | None = None
    AWS_REGION: str = 'eu-west-3'
    S3_BUCKET_NAME: str | None = None
    S3_PUBLIC_URL: str | None = None

    # ── Sécurité ─────────────────────────────────────────
    ADMIN_API_KEY: str
    RAG_API_KEY: str | None = None
    NEXTJS_REVALIDATE_URL: str = 'http://localhost:3000'
    NEXTJS_REVALIDATE_SECRET: str = 'secret-local'

    # ── CORS ─────────────────────────────────────────────
    CORS_ORIGINS: List[str] = ['http://localhost:3000']
    CORS_ORIGINS_REGEX: str | None = None

    # ── Security headers ─────────────────────────────────
    SECURITY_HSTS_MAX_AGE: int = 63072000
    SECURITY_CSP: str | None = None
    SECURITY_REFERRER_POLICY: str = 'strict-origin-when-cross-origin'
    SECURITY_PERMISSIONS_POLICY: str = (
        'camera=(), microphone=(), geolocation=(), payment=()'
    )
    SECURITY_X_FRAME_OPTIONS: str = 'DENY'

    # ── Validation croisée ────────────────────────────────
    @model_validator(mode='after')
    def validate_production_requirements(self) -> 'Settings':
        if self.ENVIRONMENT != 'production':
            return self

        missing = []
        if not self.SUPABASE_URL:
            missing.append('SUPABASE_URL')
        if not self.SUPABASE_SERVICE_ROLE_KEY:
            missing.append('SUPABASE_SERVICE_ROLE_KEY')
        if self.ADMIN_API_KEY == 'secret-local':
            missing.append('ADMIN_API_KEY (valeur "secret-local" interdite en prod)')
        if self.SECRET_KEY == 'change-me-in-production':
            missing.append('SECRET_KEY (valeur par défaut interdite en prod)')
        if missing:
            raise ValueError(
                f"Variables manquantes / invalides pour la production : "
                f"{', '.join(missing)}"
            )

        bad_cors = [o for o in self.CORS_ORIGINS if 'localhost' in o]
        if bad_cors:
            warnings.warn(
                f"CORS_ORIGINS contient des origines localhost en production : {bad_cors}",
                stacklevel=2,
            )
        return self

    # ── Propriétés utilitaires ────────────────────────────
    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == 'production'

    @property
    def db_url_sync(self) -> str:
        """URL synchrone pour Alembic (psycopg2)."""
        return self.DATABASE_URL.replace(
            'postgresql+asyncpg://', 'postgresql+psycopg2://'
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
