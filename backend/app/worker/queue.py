import asyncio
import logging
from typing import Any

from app.config import settings

logger = logging.getLogger(__name__)

job_queue: asyncio.Queue = asyncio.Queue()
running_tasks: dict[str, asyncio.Task] = {}

_semaphore: asyncio.Semaphore | None = None


async def enqueue_audit(audit_id: str, user_id: int) -> None:
    await job_queue.put({"audit_id": audit_id, "user_id": user_id})
    logger.info("Enqueued audit %s for user %d", audit_id, user_id)


async def _worker(worker_id: int) -> None:
    global _semaphore
    logger.info("Worker %d started", worker_id)
    while True:
        job = await job_queue.get()
        audit_id: str = job["audit_id"]
        user_id: int = job["user_id"]

        async with _semaphore:
            logger.info("Worker %d processing audit %s", worker_id, audit_id)
            try:
                from app.worker.pipeline import scan_pipeline
                from app.config import settings as s

                task = asyncio.ensure_future(
                    scan_pipeline(audit_id, user_id, s.DATABASE_URL)
                )
                running_tasks[audit_id] = task
                await task
            except asyncio.CancelledError:
                logger.info("Audit %s was cancelled", audit_id)
            except Exception as exc:
                logger.exception("Unhandled error in worker for audit %s: %s", audit_id, exc)
            finally:
                running_tasks.pop(audit_id, None)
                job_queue.task_done()


def start_workers(app: Any) -> None:
    global _semaphore
    _semaphore = asyncio.Semaphore(settings.MAX_CONCURRENT_SCANS)
    for i in range(settings.MAX_CONCURRENT_SCANS):
        asyncio.ensure_future(_worker(i))
    logger.info("Started %d scan workers", settings.MAX_CONCURRENT_SCANS)
