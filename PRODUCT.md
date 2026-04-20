# VibeAudit — Full Product Specification

Generated: 2026-04-20

## Idea

**Name:** VibeAudit
**One-liner:** Scans AI-built GitHub repos and generates a plain-English "owner's manual" for non-technical founders.
**Target user:** Non-technical solo founders who built apps with Lovable/Bolt/Replit/Cursor.
**Core problem:** Comprehension gap, security blindspot, ops blindspot after vibe-coding an app.

### MVP Features
1. GitHub OAuth → connect repo → LLM-generated plain-English owner's manual
2. Lightweight security scorecard (regex + semgrep patterns)
3. 150-word pitch summary with infra cost estimate

### Why Now
- Vibe coding market $4.7B → $12.3B (2027), 38% CAGR
- "Is Vibe Coding Safe?" ArXiv paper viral — only 8.25% of AI code is correct+secure
- Laminar ($3M seed, YC-backed) validated "understand what AI built" category
- r/vibecoding "I don't know what my app does" thread: 1,200 upvotes, 400 comments
- Seed investors adding technical due diligence requirements in 2026

### Market Size Signal
- 63% of r/vibecoding's 153K members are non-developers
- Factory ($1.5B), InsightFinder ($15M), Laminar ($3M) all funded in same thesis
- Vibe coders pay $47–197/agent for cognitive overhead reduction tools

---

## Backend Plan

### Stack
- FastAPI (Python), aiosqlite (SQLite), httpx, anthropic>=0.89.0
- GitHub OAuth with CSRF state parameter
- Fernet-encrypted token storage (key from env var only)
- SameSite=None; Secure cookies for cross-domain auth
- asyncio.Queue in-process job queue with task cancellation registry
- Semgrep via subprocess (async-safe)
- Deployment: Railway with persistent volume for SQLite

### Data Model
- `users` — github_id, login, email, encrypted token, avatar
- `sessions` — uuid, user_id, expires_at
- `audits` — uuid, user_id, repo info, status, current_step, file_count
- `audit_files` — audit_id, file_path, language, content
- `audit_results` — audit_id, explainer_markdown, security_score, findings_json, pitch_summary, tech_stack_json

### Key Endpoints
- GET /auth/github/login — redirect to GitHub OAuth with state param
- GET /auth/github/callback — exchange code, validate state, set session cookie
- POST /auth/logout
- GET /auth/me
- GET /repos — list user's GitHub repos
- POST /audits — create audit + enqueue job (rate limited: 5/hour/user)
- GET /audits — list user's audits
- GET /audits/{id} — status + current_step
- GET /audits/{id}/results — full results
- POST /audits/{id}/cancel — cancel running audit via task registry
- GET /health

### Background Pipeline
1. Ingestion — fetch file tree (filter: <100KB, code extensions, skip node_modules/dist, cap 100 files, 150K chars total)
2. Security Scan — semgrep subprocess + regex patterns for 6 categories; score 0-100
3. LLM Analysis — single Claude call with structured output (explainer + pitch in one prompt to save API round-trips)
4. Persist results + status = complete

### Validator Corrections Applied
- BE-1: anthropic>=0.89.0 (was 0.40.0)
- BE-2: Removed python-jose (CVE + unnecessary)
- BE-3: semgrep via asyncio.create_subprocess_exec
- SEC-1: OAuth state CSRF parameter added
- SEC-2: SameSite=None + CORS with explicit origin
- SEC-3: Fernet key from env var only, refuse startup if absent
- SEC-4: File content stripped of prompt injection delimiters before LLM
- SEC-5: Per-user rate limit (5 audits/hour)
- COH-1: Task cancellation registry (running_tasks dict)
- COH-2: current_step column + returned in GET /audits/{id}
- SCOPE-2: Repo size guard (100 files, 150K chars)
- SCOPE-3: Startup re-enqueue of pending/running audits

---

## Frontend Plan

### Stack
- Next.js 14 (App Router), Tailwind CSS, shadcn/ui
- TanStack React Query v5 (5.40.0)
- Dark-first design (violet brand color)
- Deployment: Vercel

### Pages
- `/` — Landing + GitHub login CTA
- `/dashboard` — Repo picker (auth-guarded)
- `/audit/[auditId]/progress` — Status polling page
- `/audit/[auditId]/results` — Tabbed results (Manual / Scorecard / Pitch)
- `/history` — Past audits list

### Key Hooks
- useSession — GET /api/auth/session
- useRepos — GET /repos (paginated)
- useStartAudit — POST /audits
- useAuditStatus — GET /audits/{id} polling every 3s (stops when terminal)
- useAuditResults — GET /audits/{id}/results (enabled when status=complete)
- useAuditHistory — GET /audits

### Validator Corrections Applied
- COH-4: Removed /auth/callback page (backend redirects directly to /dashboard)
- FE-1: sonner pinned to @1.5.0 explicitly
- FE-2: TanStack Query v5 patterns (no onSuccess/onError on useQuery)
- SEC-2: credentials: 'include' + CORS fix on backend side
