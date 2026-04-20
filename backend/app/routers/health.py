from fastapi import APIRouter
from app.database import get_db

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check():
    try:
        async with get_db() as db:
            await db.execute("SELECT 1")
        db_status = "ok"
    except Exception as e:
        db_status = f"error: {e}"

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "db": db_status,
    }
