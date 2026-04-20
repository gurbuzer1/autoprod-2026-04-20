import asyncio
import json
import logging
import re
from datetime import datetime, timezone

import aiosqlite
import anthropic

from app.config import settings
from app.services.crypto import decrypt_token
from app.services.github import get_file_content, get_repo_tree

logger = logging.getLogger(__name__)

BINARY_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico", ".woff", ".woff2",
    ".ttf", ".eot", ".mp4", ".webm", ".mov", ".zip", ".tar", ".gz",
    ".bz2", ".rar", ".7z", ".pdf", ".bin", ".exe", ".dll", ".so",
    ".pyc", ".pyo", ".class", ".jar",
}

SKIP_PREFIXES = (
    "node_modules/", ".git/", "dist/", "build/",
    "__pycache__/", ".next/", ".nuxt/", "vendor/",
)

SECURITY_RULES: list[tuple[str, str, str]] = [
    (
        "hardcoded_secret",
        "critical",
        r'(?i)(password|secret|api_key|token|passwd)\s*=\s*["\'][^"\']{8,}["\']',
    ),
    (
        "exposed_aws_key",
        "critical",
        r'AKIA[0-9A-Z]{16}',
    ),
    (
        "sql_injection",
        "high",
        r'execute\(.*%s|f["\']SELECT.*\{.*\}',
    ),
    (
        "xss",
        "high",
        r'innerHTML\s*=',
    ),
    (
        "open_redirect",
        "medium",
        r'redirect\(.*request\.(args|form|GET|POST)\[',
    ),
    (
        "hardcoded_ip",
        "low",
        r'\b(?:http://|https://)?(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b',
    ),
]

SEVERITY_DEDUCTIONS = {"critical": 20, "high": 10, "medium": 5, "low": 2}

INJECTION_PATTERN = re.compile(
    r"(<\|im_start\||<\|system\||<\|user\||<\|assistant\||SYSTEM:|###\s*System)"
)

KEY_FILE_PATTERNS = re.compile(
    r"(main|app|index|server|package\.json|requirements\.txt|"
    r"pyproject\.toml|routes|models|schema|db|database)",
    re.IGNORECASE,
)


async def _update_audit(db: aiosqlite.Connection, audit_id: str, **fields) -> None:
    if not fields:
        return
    fields["updated_at"] = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    set_clause = ", ".join(k + "=?" for k in fields)
    values = list(fields.values()) + [audit_id]
    await db.execute("UPDATE audits SET " + set_clause + " WHERE id=?", values)
    await db.commit()


def _should_skip(path: str) -> bool:
    if any(path.startswith(p) for p in SKIP_PREFIXES):
        return True
    dot = path.rfind(".")
    if dot != -1 and path[dot:].lower() in BINARY_EXTENSIONS:
        return True
    return False


def _run_security_scan(
    files: list[tuple[str, str]],
) -> tuple[int, list[dict]]:
    findings: list[dict] = []
    score = 100
    is_js_ts = re.compile(r"\.(js|ts|jsx|tsx|mjs|cjs)$", re.IGNORECASE)

    for rule_name, severity, pattern in SECURITY_RULES:
        compiled = re.compile(pattern)
        for path, content in files:
            # xss rule applies to JS/TS only
            if rule_name == "xss" and not is_js_ts.search(path):
                continue
            for lineno, line in enumerate(content.splitlines(), start=1):
                match = compiled.search(line)
                if match:
                    snippet = line.strip()[:120]
                    findings.append(
                        {
                            "rule": rule_name,
                            "severity": severity,
                            "path": path,
                            "line": lineno,
                            "snippet": snippet,
                        }
                    )
                    score -= SEVERITY_DEDUCTIONS[severity]
                    # one deduction per rule per file to avoid score sinkhole
                    break

    return max(0, score), findings


def _build_llm_context(
    file_tree: list[str],
    files: list[tuple[str, str]],
) -> str:
    tree_section = "## File Tree\n" + "\n".join(file_tree) + "\n\n"

    key_files: list[tuple[str, str]] = [
        (p, c) for p, c in files if KEY_FILE_PATTERNS.search(p)
    ]
    # Always include the first fetched file as an entry-point hint
    if files and files[0] not in key_files:
        key_files.insert(0, files[0])

    content_section = "## Key File Contents\n"
    budget = settings.MAX_REPO_TOTAL_CHARS - len(tree_section)

    for path, content in key_files:
        if budget <= 0:
            break
        safe_content = INJECTION_PATTERN.sub("[REDACTED]", content)
        cap = min(len(safe_content), max(0, budget - 100))
        chunk = "### " + path + "\n```\n" + safe_content[:cap] + "\n```\n\n"
        content_section += chunk
        budget -= len(chunk)

    return tree_section + content_section


async def scan_pipeline(audit_id: str, user_id: int, db_url: str) -> None:
    async with aiosqlite.connect(db_url) as db:
        db.row_factory = aiosqlite.Row
        try:
            await _run_pipeline(audit_id, user_id, db)
        except asyncio.CancelledError:
            logger.info("Pipeline cancelled for audit %s", audit_id)
            raise
        except Exception as exc:
            logger.exception("Pipeline failed for audit %s: %s", audit_id, exc)
            await _update_audit(
                db,
                audit_id,
                status="failed",
                current_step="failed",
                error_message=str(exc)[:1000],
            )


async def _run_pipeline(audit_id: str, user_id: int, db: aiosqlite.Connection) -> None:
    # ------------------------------------------------------------------ #
    # Phase 1 — Ingestion                                                 #
    # ------------------------------------------------------------------ #
    await _update_audit(db, audit_id, status="running", current_step="ingesting")

    # Fetch user and decrypt access token
    async with db.execute(
        "SELECT encrypted_token FROM users WHERE id=?", (user_id,)
    ) as cur:
        user_row = await cur.fetchone()
    if not user_row:
        raise ValueError("User " + str(user_id) + " not found")

    access_token = decrypt_token(user_row["encrypted_token"])

    # Fetch audit metadata
    async with db.execute(
        "SELECT repo_owner, repo_name, branch FROM audits WHERE id=?", (audit_id,)
    ) as cur:
        audit_row = await cur.fetchone()
    if not audit_row:
        raise ValueError("Audit " + audit_id + " not found")

    owner = audit_row["repo_owner"]
    repo = audit_row["repo_name"]
    branch = audit_row["branch"]

    # Fetch repo tree
    tree_data = await get_repo_tree(access_token, owner, repo, branch)
    all_items = tree_data.get("tree", [])

    # Filter to scannable text files within size limits
    filtered = [
        item for item in all_items
        if item.get("type") == "blob"
        and not _should_skip(item["path"])
        and item.get("size", 0) <= settings.MAX_FILE_SIZE_BYTES
    ]
    filtered = filtered[: settings.MAX_FILES_PER_REPO]

    file_tree = [item["path"] for item in all_items if item.get("type") == "blob"]

    # Fetch file contents with a small delay to stay within GitHub rate limits
    files: list[tuple[str, str]] = []
    total_chars = 0

    for item in filtered:
        if total_chars >= settings.MAX_REPO_TOTAL_CHARS:
            break
        try:
            content = await get_file_content(access_token, owner, repo, item["path"])
            files.append((item["path"], content))
            total_chars += len(content)
            await db.execute(
                "INSERT INTO audit_files (audit_id, path, content, size_bytes) VALUES (?,?,?,?)",
                (audit_id, item["path"], content, len(content.encode("utf-8"))),
            )
        except Exception as exc:
            logger.warning("Skipping %s — fetch error: %s", item["path"], exc)
        await asyncio.sleep(0.05)

    await db.commit()
    await _update_audit(db, audit_id, file_count=len(files), total_chars=total_chars)
    logger.info("Audit %s: ingested %d files (%d chars)", audit_id, len(files), total_chars)

    # ------------------------------------------------------------------ #
    # Phase 2 — Security Scan                                             #
    # ------------------------------------------------------------------ #
    await _update_audit(db, audit_id, current_step="scanning")

    security_score, findings = _run_security_scan(files)
    logger.info(
        "Audit %s: security score %d, %d findings", audit_id, security_score, len(findings)
    )

    # ------------------------------------------------------------------ #
    # Phase 3 — LLM Analysis                                              #
    # ------------------------------------------------------------------ #
    await _update_audit(db, audit_id, current_step="analyzing")

    llm_context = _build_llm_context(file_tree, files)

    system_prompt = (
        "You are a technical analyst helping non-technical founders understand their codebase. "
        "Analyze the provided code and return a JSON object with exactly these fields: "
        "explainer_markdown (string: plain-English explanation of what the app does, routes, "
        "DB tables, and integrations in markdown format, 300-500 words), "
        "tech_stack (array of strings), "
        "routes (array of strings), "
        "db_tables (array of strings), "
        "integrations (array of strings), "
        "pitch_summary (string: 150-word investor-ready technical summary mentioning the tech "
        "stack and estimated monthly infra cost), "
        "infra_cost_estimate (string: e.g. '~$15-25/mo on Railway'). "
        "Return ONLY valid JSON, no other text."
    )

    llm_result: dict = {}
    try:
        client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
        message = client.messages.create(
            model="claude-opus-4-5",
            max_tokens=2048,
            system=system_prompt,
            messages=[{"role": "user", "content": llm_context}],
        )
        raw_text = message.content[0].text.strip()
        # Strip markdown code fences if Claude wraps the JSON
        if raw_text.startswith("```"):
            raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
            raw_text = re.sub(r"\s*```$", "", raw_text)
        llm_result = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        logger.warning(
            "Audit %s: LLM returned invalid JSON — using defaults (%s)", audit_id, exc
        )
        llm_result = {}
    except Exception as exc:
        logger.warning("Audit %s: LLM call failed — using defaults (%s)", audit_id, exc)
        llm_result = {}

    # Ensure all expected keys are present
    llm_result.setdefault("explainer_markdown", "Analysis unavailable.")
    llm_result.setdefault("tech_stack", [])
    llm_result.setdefault("routes", [])
    llm_result.setdefault("db_tables", [])
    llm_result.setdefault("integrations", [])
    llm_result.setdefault("pitch_summary", "")
    llm_result.setdefault("infra_cost_estimate", "")

    # ------------------------------------------------------------------ #
    # Phase 4 — Persist results                                           #
    # ------------------------------------------------------------------ #
    await _update_audit(db, audit_id, current_step="complete")

    await db.execute(
        """
        INSERT INTO audit_results
            (audit_id, security_score, security_findings, explainer_markdown,
             tech_stack, routes, db_tables, integrations, pitch_summary, infra_cost_estimate)
        VALUES (?,?,?,?,?,?,?,?,?,?)
        """,
        (
            audit_id,
            security_score,
            json.dumps(findings),
            llm_result["explainer_markdown"],
            json.dumps(llm_result["tech_stack"]),
            json.dumps(llm_result["routes"]),
            json.dumps(llm_result["db_tables"]),
            json.dumps(llm_result["integrations"]),
            llm_result["pitch_summary"],
            llm_result["infra_cost_estimate"],
        ),
    )

    completed_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    await db.execute(
        "UPDATE audits SET status='complete', current_step='complete', "
        "completed_at=?, updated_at=? WHERE id=?",
        (completed_at, completed_at, audit_id),
    )
    await db.commit()
    logger.info("Audit %s complete", audit_id)
