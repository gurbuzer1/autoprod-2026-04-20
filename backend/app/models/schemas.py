from typing import Any
from pydantic import BaseModel


class UserOut(BaseModel):
    id: int
    github_id: int
    login: str
    name: str | None
    email: str | None
    avatar_url: str | None
    created_at: str


class AuditCreate(BaseModel):
    repo_owner: str
    repo_name: str
    repo_url: str
    branch: str = "main"


class AuditOut(BaseModel):
    id: str
    user_id: int
    repo_owner: str
    repo_name: str
    repo_url: str
    branch: str
    status: str
    current_step: str
    file_count: int
    total_chars: int
    error_message: str | None
    created_at: str
    updated_at: str
    completed_at: str | None


class SecurityFinding(BaseModel):
    rule: str
    severity: str
    path: str
    line: int
    snippet: str


class AuditResultOut(BaseModel):
    audit_id: str
    security_score: int
    security_findings: list[SecurityFinding]
    explainer_markdown: str
    tech_stack: list[str]
    routes: list[str]
    db_tables: list[str]
    integrations: list[str]
    pitch_summary: str
    infra_cost_estimate: str
    created_at: str


class RepoOut(BaseModel):
    id: int
    name: str
    full_name: str
    private: bool
    description: str | None
    html_url: str
    default_branch: str
    language: str | None
    updated_at: str | None
    stargazers_count: int
