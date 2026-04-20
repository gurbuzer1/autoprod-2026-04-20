import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import cleanup_expired_sessions, init_db
from app.routers import audits, auth, health, repos
from app.worker.queue import start_workers

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting VibeAudit API (env=%s)", settings.APP_ENV)
    await init_db()
    start_workers(app)
    yield
    await cleanup_expired_sessions()
    logger.info("VibeAudit API shut down")


app = FastAPI(
    title="VibeAudit API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type", "Cookie"],
)

app.include_router(auth.router)
app.include_router(repos.router)
app.include_router(audits.router)
app.include_router(health.router)


@app.get("/")
async def root():
    return {"name": "VibeAudit API", "version": "1.0.0", "status": "ok"}
