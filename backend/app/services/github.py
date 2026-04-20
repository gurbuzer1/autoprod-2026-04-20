import base64
import logging
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

GITHUB_API_BASE = "https://api.github.com"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"


def _auth_headers(access_token: str) -> dict[str, str]:
    return {
        "Authorization": f"Bearer {access_token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }


async def exchange_code(code: str, state: str) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.post(
            GITHUB_TOKEN_URL,
            json={
                "client_id": settings.GITHUB_CLIENT_ID,
                "client_secret": settings.GITHUB_CLIENT_SECRET,
                "code": code,
                "redirect_uri": settings.GITHUB_REDIRECT_URI,
            },
            headers={"Accept": "application/json"},
        )
        resp.raise_for_status()
        data = resp.json()
        if "error" in data:
            raise ValueError(f"GitHub OAuth error: {data.get('error_description', data['error'])}")
        return data


async def get_user_profile(access_token: str) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=30) as client:
        headers = _auth_headers(access_token)

        user_resp = await client.get(f"{GITHUB_API_BASE}/user", headers=headers)
        user_resp.raise_for_status()
        profile = user_resp.json()

        if not profile.get("email"):
            emails_resp = await client.get(f"{GITHUB_API_BASE}/user/emails", headers=headers)
            if emails_resp.status_code == 200:
                emails = emails_resp.json()
                primary = next(
                    (e["email"] for e in emails if e.get("primary") and e.get("verified")),
                    None,
                )
                profile["email"] = primary

        return profile


async def list_repos(
    access_token: str,
    page: int = 1,
    per_page: int = 30,
    sort: str = "updated",
) -> list[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(
            f"{GITHUB_API_BASE}/user/repos",
            headers=_auth_headers(access_token),
            params={
                "page": page,
                "per_page": min(per_page, 100),
                "sort": sort,
                "affiliation": "owner,collaborator,organization_member",
            },
        )
        resp.raise_for_status()
        return resp.json()


async def get_repo_tree(
    access_token: str,
    owner: str,
    repo: str,
    branch: str = "main",
) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/trees/{branch}",
            headers=_auth_headers(access_token),
            params={"recursive": "1"},
        )
        if resp.status_code == 404 and branch == "main":
            # Retry with master
            resp = await client.get(
                f"{GITHUB_API_BASE}/repos/{owner}/{repo}/git/trees/master",
                headers=_auth_headers(access_token),
                params={"recursive": "1"},
            )
        resp.raise_for_status()
        return resp.json()


async def get_file_content(
    access_token: str,
    owner: str,
    repo: str,
    path: str,
) -> str:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(
            f"{GITHUB_API_BASE}/repos/{owner}/{repo}/contents/{path}",
            headers=_auth_headers(access_token),
        )
        resp.raise_for_status()
        data = resp.json()
        if data.get("encoding") == "base64":
            return base64.b64decode(data["content"]).decode("utf-8", errors="replace")
        return data.get("content", "")
