import json
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Request

from app.config import settings
from app.database import get_db
from app.models.schemas import AuditCreate, AuditOut, AuditResultOut, SecurityFinding
from app.routers.auth import get_current_user
from app.worker import queue as q

router = APIRouter(prefix="/audits", tags=["audits"])


def _row_to_audit(row) -> AuditOut:
    r = dict(row)
    return AuditOut(
        id=r["id"],
        user_id=r["user_id"],
        repo_owner=r["repo_owner"],
        repo_name=r["repo_name"],
        repo_url=r["repo_url"],
        branch=r["branch"],
        status=r["status"],
        current_step=r["current_step"],
        file_count=r["file_count"] or 0,
        total_chars=r["total_chars"] or 0,
        error_message=r.get("error_message"),
        created_at=r["created_at"],
        updated_at=r["updated_at"],
        completed_at=r.get("completed_at"),
    )


@router.post("", response_model=AuditOut, status_code=201)
async def create_audit(
    body: AuditCreate,
    request: Request,
    user: dict = Depends(get_current_user),
):
    user_id = user["id"]

    async with get_db() as db:
        # Rate limit: count audits created in the past hour
        async with db.execute(
            """
            SELECT COUNT(*) FROM audits
            WHERE user_id = ? AND created_at > datetime('now', '-1 hour')
            """,
            (user_id,),
        ) as cursor:
            (count,) = await cursor.fetchone()

        if count >= settings.AUDIT_RATE_LIMIT_PER_HOUR:
            raise HTTPException(
                status_code=429,
                detail=f"Rate limit: max {settings.AUDIT_RATE_LIMIT_PER_HOUR} audits per hour",
            )

        # Conflict: running/pending audit for same repo
        async with db.execute(
            """
            SELECT id FROM audits
            WHERE user_id = ? AND repo_owner = ? AND repo_name = ?
              AND status IN ('pending', 'running')
            """,
            (user_id, body.repo_owner, body.repo_name),
        ) as cursor:
            existing = await cursor.fetchone()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="An audit is already running for this repository",
            )

        audit_id = str(uuid.uuid4())
        await db.execute(
            """
            INSERT INTO audits (id, user_id, repo_owner, repo_name, repo_url, branch, status, current_step)
            VALUES (?, ?, ?, ?, ?, ?, 'pending', 'queued')
            """,
            (audit_id, user_id, body.repo_owner, body.repo_name, body.repo_url, body.branch),
        )
        await db.commit()

        async with db.execute(
            "SELECT * FROM audits WHERE id = ?", (audit_id,)
        ) as cursor:
            row = await cursor.fetchone()

    await q.enqueue_audit(audit_id, user_id)
    return _row_to_audit(row)


@router.get("", response_model=list[AuditOut])
async def list_audits(
    request: Request,
    user: dict = Depends(get_current_user),
):
    async with get_db() as db:
        async with db.execute(
            "SELECT * FROM audits WHERE user_id = ? ORDER BY created_at DESC",
            (user["id"],),
        ) as cursor:
            rows = await cursor.fetchall()

    return [_row_to_audit(r) for r in rows]


@router.get("/{audit_id}", response_model=AuditOut)
async def get_audit(
    audit_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
):
    async with get_db() as db:
        async with db.execute(
            "SELECT * FROM audits WHERE id = ? AND user_id = ?",
            (audit_id, user["id"]),
        ) as cursor:
            row = await cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Audit not found")
    return _row_to_audit(row)


@router.get("/{audit_id}/results", response_model=AuditResultOut)
async def get_audit_results(
    audit_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
):
    async with get_db() as db:
        async with db.execute(
            "SELECT status FROM audits WHERE id = ? AND user_id = ?",
            (audit_id, user["id"]),
        ) as cursor:
            audit_row = await cursor.fetchone()

    if not audit_row:
        raise HTTPException(status_code=404, detail="Audit not found")

    if dict(audit_row)["status"] != "complete":
        raise HTTPException(
            status_code=404,
            detail=f"Results not available — audit status is '{dict(audit_row)['status']}'",
        )

    async with get_db() as db:
        async with db.execute(
            "SELECT * FROM audit_results WHERE audit_id = ?", (audit_id,)
        ) as cursor:
            row = await cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Results not found")

    r = dict(row)
    findings_raw = json.loads(r.get("security_findings", "[]"))
    findings = [SecurityFinding(**f) for f in findings_raw]

    return AuditResultOut(
        audit_id=r["audit_id"],
        security_score=r["security_score"],
        security_findings=findings,
        explainer_markdown=r["explainer_markdown"],
        tech_stack=json.loads(r.get("tech_stack", "[]")),
        routes=json.loads(r.get("routes", "[]")),
        db_tables=json.loads(r.get("db_tables", "[]")),
        integrations=json.loads(r.get("integrations", "[]")),
        pitch_summary=r["pitch_summary"],
        infra_cost_estimate=r["infra_cost_estimate"],
        created_at=r["created_at"],
    )


@router.post("/{audit_id}/cancel", response_model=AuditOut)
async def cancel_audit(
    audit_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
):
    async with get_db() as db:
        async with db.execute(
            "SELECT * FROM audits WHERE id = ? AND user_id = ?",
            (audit_id, user["id"]),
        ) as cursor:
            row = await cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Audit not found")

    audit = dict(row)
    if audit["status"] not in ("pending", "running"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel audit with status '{audit['status']}'",
        )

    # Cancel the asyncio task if running
    task = q.running_tasks.get(audit_id)
    if task and not task.done():
        task.cancel()

    async with get_db() as db:
        await db.execute(
            "UPDATE audits SET status='cancelled', current_step='cancelled', updated_at=datetime('now') WHERE id=?",
            (audit_id,),
        )
        await db.commit()
        async with db.execute(
            "SELECT * FROM audits WHERE id = ?", (audit_id,)
        ) as cursor:
            updated = await cursor.fetchone()

    return _row_to_audit(updated)


@router.delete("/{audit_id}", status_code=204)
async def delete_audit(
    audit_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
):
    async with get_db() as db:
        async with db.execute(
            "SELECT status FROM audits WHERE id = ? AND user_id = ?",
            (audit_id, user["id"]),
        ) as cursor:
            row = await cursor.fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Audit not found")

    if dict(row)["status"] not in ("complete", "failed", "cancelled"):
        raise HTTPException(
            status_code=400,
            detail="Can only delete audits in terminal state (complete/failed/cancelled)",
        )

    async with get_db() as db:
        await db.execute("DELETE FROM audits WHERE id = ?", (audit_id,))
        await db.commit()
