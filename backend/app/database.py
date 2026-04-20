import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

import aiosqlite

from app.config import settings

logger = logging.getLogger(__name__)

SCHEMA_PATH = Path(__file__).parent / "db" / "schema.sql"


async def init_db() -> None:
    schema = SCHEMA_PATH.read_text()
    async with aiosqlite.connect(settings.DATABASE_URL) as db:
        await db.executescript(schema)
        await db.commit()
    logger.info("Database initialized")

    # Re-enqueue any audits that were pending/running at last shutdown
    await _reenqueue_orphaned_audits()


async def _reenqueue_orphaned_audits() -> None:
    from app.worker import queue as q  # lazy import to avoid circular

    async with get_db() as db:
        async with db.execute(
            "SELECT id, user_id FROM audits WHERE status IN ('pending', 'running')"
        ) as cursor:
            rows = await cursor.fetchall()

    if rows:
        logger.info("Re-enqueuing %d orphaned audits", len(rows))
        for row in rows:
            audit_id, user_id = row[0], row[1]
            await q.enqueue_audit(audit_id, user_id)


@asynccontextmanager
async def get_db():
    db = await aiosqlite.connect(settings.DATABASE_URL)
    db.row_factory = aiosqlite.Row
    try:
        yield db
    finally:
        await db.close()


async def cleanup_expired_sessions() -> None:
    async with get_db() as db:
        result = await db.execute(
            "DELETE FROM sessions WHERE expires_at < datetime('now')"
        )
        await db.commit()
        if result.rowcount:
            logger.info("Cleaned up %d expired sessions", result.rowcount)
