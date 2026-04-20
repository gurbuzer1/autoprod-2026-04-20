# VibeAudit

> Your AI-built app, finally explained.

VibeAudit scans your GitHub repository and generates a plain-English **Owner's Manual** for non-technical founders — covering what your app does, a security scorecard, and a pitch-ready summary.

## Target User
Non-technical solo founders and indie hackers who built their app using vibe coding tools (Lovable, Bolt, Replit, Cursor) and now need to understand, present, or hand off what they built.

## Core Problem
63% of active vibe coders are non-developers. Once they ship, they face:
- **Comprehension gap** — Can't explain their codebase to investors or co-founders
- **Security blindspot** — AI-generated code contains OWASP vulnerabilities they can't detect
- **Cost/ops blindspot** — Don't know what infrastructure they're running or what it costs

## MVP Features
1. **Codebase Plain-English Explainer** — GitHub OAuth login, repo picker, LLM-generated owner's manual (routes, DB tables, integrations explained in plain English)
2. **Vibe Security Scorecard** — Static scan for hardcoded secrets, missing auth, XSS, SQL injection, exposed API keys — red/yellow/green scorecard in plain English
3. **Pitch Summary Generator** — 150-word investor/co-founder-ready technical summary with infra cost estimate, exportable as a shareable link

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) + Tailwind CSS + shadcn/ui |
| Backend | FastAPI (Python) |
| Database | SQLite via aiosqlite |
| LLM | Anthropic Claude claude-sonnet-4-6 |
| Security Scan | Regex patterns + semgrep (subprocess) |
| Auth | GitHub OAuth with session cookies |
| FE Deploy | Vercel |
| BE Deploy | Railway |

## How to Run

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # fill in your secrets
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local  # fill in your vars
npm run dev
# Opens at http://localhost:3000
```

### Environment Variables Required
**Backend `.env`:**
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` — GitHub OAuth App credentials
- `ANTHROPIC_API_KEY` — Anthropic API key
- `FERNET_KEY` — Token encryption key (`python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`)
- `SECRET_KEY` — Session signing key (`openssl rand -hex 32`)
- `FRONTEND_URL` — e.g. `http://localhost:3000`

**Frontend `.env.local`:**
- `NEXT_PUBLIC_API_URL` — e.g. `http://localhost:8000`

## Why Now (April 2026)
- Lovable hit $300M ARR; Bolt, Replit at millions of MAU builders — a massive cohort of "I built it but don't own it intellectually" founders just crossed a critical mass threshold
- ArXiv paper "Is Vibe Coding Safe?" went viral: only 8.25% of Claude-generated code is both correct AND secure
- Investors are adding technical due diligence questions to seed rounds — founders need to describe their own architecture
- Vibe coding market: $4.7B in 2026, projected $12.3B by 2027 (38% CAGR)

## Auto-generated
This product was auto-generated on 2026-04-20 by the autoprod pipeline.
