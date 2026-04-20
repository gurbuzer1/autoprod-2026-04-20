from fastapi import APIRouter, Depends, Query, Request

from app.models.schemas import RepoOut
from app.routers.auth import get_current_user
from app.services.crypto import decrypt_token
from app.services.github import list_repos

router = APIRouter(prefix="/repos", tags=["repos"])


@router.get("", response_model=list[RepoOut])
async def get_repos(
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(30, ge=1, le=100),
    sort: str = Query("updated", pattern="^(updated|created|pushed|full_name)$"),
    user: dict = Depends(get_current_user),
):
    access_token = decrypt_token(user["encrypted_token"])
    repos = await list_repos(access_token, page=page, per_page=per_page, sort=sort)

    return [
        RepoOut(
            id=r["id"],
            name=r["name"],
            full_name=r["full_name"],
            private=r["private"],
            description=r.get("description"),
            html_url=r["html_url"],
            default_branch=r.get("default_branch", "main"),
            language=r.get("language"),
            updated_at=r.get("updated_at"),
            stargazers_count=r.get("stargazers_count", 0),
        )
        for r in repos
    ]
