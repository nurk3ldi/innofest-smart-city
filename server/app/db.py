from collections.abc import AsyncIterator

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.config import settings

engine = create_async_engine(settings.database_url, pool_pre_ping=True)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session


async def create_tables() -> None:
    from app import models

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    async with engine.begin() as connection:
        for statement in ADDED_COLUMNS:
            await connection.execute(text(statement))


ADDED_COLUMNS = [
    "ALTER TABLE issues ADD COLUMN IF NOT EXISTS contractor VARCHAR(200)",
    "ALTER TABLE issues ADD COLUMN IF NOT EXISTS warranty_until TIMESTAMP WITH TIME ZONE",
    "ALTER TABLE issues ADD COLUMN IF NOT EXISTS warranty_of_id INTEGER REFERENCES issues(id)",
    "ALTER TABLE issues ADD COLUMN IF NOT EXISTS warranty_ai_match BOOLEAN",
    "ALTER TABLE issues ADD COLUMN IF NOT EXISTS warranty_ai_comment TEXT",
    "CREATE INDEX IF NOT EXISTS ix_issues_warranty_of_id ON issues (warranty_of_id)",
    "ALTER TABLE organizations ADD COLUMN IF NOT EXISTS legal_name VARCHAR(300) NOT NULL DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN IF NOT EXISTS bin VARCHAR(12) NOT NULL DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN IF NOT EXISTS address VARCHAR(300) NOT NULL DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN IF NOT EXISTS head_position VARCHAR(200) NOT NULL DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN IF NOT EXISTS head_name VARCHAR(200) NOT NULL DEFAULT ''",
    "ALTER TABLE organizations ADD COLUMN IF NOT EXISTS phone VARCHAR(50) NOT NULL DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS notifications_read_at TIMESTAMP WITH TIME ZONE",
    "ALTER TABLE repair_reports ADD COLUMN IF NOT EXISTS after_photo_id VARCHAR(36) REFERENCES media(id)",
    "ALTER TABLE repair_reports ADD COLUMN IF NOT EXISTS note TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE repair_reports ADD COLUMN IF NOT EXISTS warranty_months INTEGER NOT NULL DEFAULT 36",
    "ALTER TABLE repair_reports ADD COLUMN IF NOT EXISTS fix_verified BOOLEAN",
    "ALTER TABLE repair_reports ADD COLUMN IF NOT EXISTS fix_comment TEXT",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_id VARCHAR(36) REFERENCES media(id) ON DELETE SET NULL",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS reporter_id VARCHAR(64)",
    "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_reporter_id ON users (reporter_id)",
]
