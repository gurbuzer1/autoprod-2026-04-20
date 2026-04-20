import logging
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from fastapi.responses import RedirectResponse

from app.config import settings
from app.database import get_db
from app.models.schemas import UserOut
from app.services.crypto import decrypt_token, encrypt_token
from app.services.github import exchange_code, get_user_profile

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])

GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
SCOPES = "repo,user:email"


def _is_production() -> bool:
    return settings.APP_ENV == "production"


def _set_session_cookie(response: Response, session_id: str) -> None:
    response.set_cookie(
        key="session_id",
        value=session_id,
        max_age=settings.SESSION_TTL_SECONDS,
        httponly=True,
        secure=_is_production(),
        samesite="none" if _is_production() else "lax",
    )


def _clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key="session_id",
        httponly=True,
        secure=_is_production(),
        samesite="none" if _is_production() else "lax",
    )


async def get_current_user(request: Request) -> dict:
    session_id = request.cookies.get("session_id")
    if not session_id:
        raise HTTPException(status_code=401, detail="Not authenticated")

    async with get_db() as db:
        async with db.execute(
            """
            SELECT u.id, u.github_id, u.login, u.name, u.email, u.avatar_url,
                   u.encrypted_token, u.created_at
            FROM sessions s
            JOIN users u ON s.user_id = u.id
            WHERE s.id = ? AND s.expires_at > datetime('now')
            """,
            (session_id,),
        ) as cursor:
            row = await cursor.fetchone()

    if not row:
        raise HTTPException(status_code=401, detail="Session expired or invalid")

    return dict(row)


@router.get("/github/login")
async def github_login(response: Response):
    state = secrets.token_urlsafe(32)
    # Store state in a short-lived cookie
    response = RedirectResponse(
        url=f"{GITHUB_AUTHORIZE_URL}?client_id={settings.GITHUB_CLIENT_ID}"
        f"&redirect_uri={settings.GITHUB_REDIRECT_URI}"
        f"&scope={SCOPES}&state={state}"
    )
    response.set_cookie(
        key="oauth_state",
        value=state,
        max_age=600,
        httponly=True,
        secure=_is_production(),
        samesite="none" if _is_production() else "lax",
    )
    return response


@router.get("/github/callback")
async def github_callback(
    code: str,
    state: str,
    request: Request,
):
    stored_state = request.cookies.get("oauth_state")
    if not stored_state or not secrets.compare_digest(stored_state, state):
        raise HTTPException(status_code=400, detail="Invalid OAuth state")

    token_data = await exchange_code(code, state)
    access_token = token_data.get("access_token")
    if not access_token:
        raise HTTPException(status_code=400, detail="Failed to obtain access token")

    profile = await get_user_profile(access_token)
    github_id = profile["id"]
    encrypted_token = encrypt_token(access_token)

    async with get_db() as db:
        async with db.execute(
            "SELECT id FROM users WHERE github_id = ?", (github_id,)
        ) as cursor:
            existing = await cursor.fetchone()

        if existing:
            await db.execute(
                """
                UPDATE users SET login=?, name=?, email=?, avatar_url=?,
                    encrypted_token=?, updated_at=datetime('now')
                WHERE github_id=?
                """,
                (
                    profile.get("login"),
                    profile.get("name"),
                    profile.get("email"),
                    profile.get("avatar_url"),
                    encrypted_token,
                    github_id,
                ),
            )
            user_id = existing[0]
        else:
            cursor = await db.execute(
                """
                INSERT INTO users (github_id, login, name, email, avatar_url, encrypted_token)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    github_id,
                    profile.get("login"),
                    profile.get("name"),
                    profile.get("email"),
                    profile.get("avatar_url"),
                    encrypted_token,
                ),
            )
            user_id = cursor.lastrowid

        session_id = str(uuid.uuid4())
        expires_at = (
            datetime.now(timezone.utc) + timedelta(seconds=settings.SESSION_TTL_SECONDS)
        ).strftime("%Y-%m-%d %H:%M:%S")

        await db.execute(
            "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
            (session_id, user_id, expires_at),
        )
        await db.commit()

    response = RedirectResponse(url=f"{settings.FRONTEND_URL}/dashboard")
    response.delete_cookie("oauth_state")
    _set_session_cookie(response, session_id)
    return response


@router.post("/logout")
async def logout(request: Request, response: Response):
    session_id = request.cookies.get("session_id")
    if session_id:
        async with get_db() as db:
            await db.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
            await db.commit()
    _clear_session_cookie(response)
    return {"detail": "Logged out"}


@router.get("/me", response_model=UserOut)
async def me(request: Request):
    user = await get_current_user(request)
    return UserOut(
        id=user["id"],
        github_id=user["github_id"],
        login=user["login"],
        name=user["name"],
        email=user["email"],
        avatar_url=user["avatar_url"],
        created_at=user["created_at"],
    )
