# Winter Hacks (AWS) — 2-Person Team & OpenCode Rules

We are a 2-person remote team building for **Winter Hacks (AWS)**.
**Submission Deadline:** Sunday, Dec 20, 2026 at 11:59 PM IST.

## 1. Team Roles & Ownership
- **Person 1 — Backend, AWS & Infra Lead**
  - **Branch:** `feat/backend`
  - **Allowed folders:** `/backend`, `/infra`
  - **Owns:** API endpoints, AWS services (e.g., Lambda, DynamoDB, Bedrock), deployment, and `.env.example` backend keys.
- **Person 2 — Frontend, UX & Demo Lead**
  - **Branch:** `feat/frontend`
  - **Allowed folders:** `/frontend`
  - **Owns:** UI/UX, responsive layout, connecting to the live AWS API URL, and screenshots/recording the under-3-minute YouTube demo video.

## 2. Strict OpenCode Folder Boundaries
Before editing any file, confirm which developer is running this session:
- If on **Backend** (`feat/backend`): **ONLY** create, edit, or delete files inside `/backend` and `/infra`. Do **NOT** touch `/frontend`.
- If on **Frontend** (`feat/frontend`): **ONLY** create, edit, or delete files inside `/frontend`. Do **NOT** touch `/backend` or `/infra`.
- **NEVER** run project-wide auto-formatters across folders you do not own.
- **NEVER** modify root files (`.gitignore`, `AGENTS.md`, `README.md`, `/shared/api-contract.md`) without asking the user first.

## 3. Shared API Contract (`/shared/api-contract.md`)
- All API routes, JSON request bodies, and JSON response formats must match `/shared/api-contract.md`.
- If the live backend endpoint is not deployed yet, create mock data **inside `/frontend`** matching `/shared/api-contract.md`.
- Never rename JSON fields silently—flag the user so both developers stay in sync.

## 4. AWS & Security Rules
- **NEVER** hardcode AWS access keys, secret keys, or API tokens in any file.
- Always load secrets and API URLs from `.env` (gitignored) and document placeholder variable names in `.env.example`.
- Keep the AWS architecture minimal (2–3 core services) so deployment finishes before Sunday evening.

## 5. Git Sync Rules (Every 3–4 Hours)
1. Commit changes on your own branch (`feat/backend` or `feat/frontend`).
2. Never push directly to `main`.
3. Pull `origin/main` into your branch (`git fetch origin && git merge origin/main`) and resolve any conflicts locally before opening a Pull Request on GitHub.
