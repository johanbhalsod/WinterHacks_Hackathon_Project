# Winter Hacks (AWS) — Team Workflow & OpenCode Rules

We are a 4-person remote team building for **Winter Hacks (AWS)** (Submission deadline: Sunday, Dec 20, 2026 at 11:59 PM IST).
Because only **2 teammates have laptops**, only **2 folders and 2 Git branches** are actively coded in OpenCode.

## 1. Team Roles & Ownership
- **Person 1 (Laptop 1) — Backend & AWS Lead**
  - **Branch:** `feat/backend`
  - **Allowed folders:** `/backend`, `/infra`
  - **Owns:** API endpoints, AWS Lambda/DynamoDB/Bedrock integration, IAM/deployment.
- **Person 2 (Laptop 2) — Frontend Lead**
  - **Branch:** `feat/frontend`
  - **Allowed folders:** `/frontend`
  - **Owns:** UI/UX, responsive mobile layout, connecting to Person 1's live AWS API URL.
- **Person 3 (Phone/Tablet) — QA, Data & Docs Lead**
  - **Owns:** Testing the deployed frontend on mobile, preparing realistic winter seed data, maintaining `/shared/api-contract.md` notes and `README.md` text.
- **Person 4 (Phone/Tablet) — Pitch, Architecture & Demo Lead**
  - **Owns:** Project write-up, architecture diagram (Canva), screenshots, and the under-3-minute YouTube demo video.

## 2. Strict OpenCode Folder Boundaries
Before editing any file, confirm which developer is running this session:
- If working on **Backend / AWS** (`feat/backend`): **ONLY** create, edit, or delete files inside `/backend` and `/infra`. Do **NOT** touch `/frontend`.
- If working on **Frontend** (`feat/frontend`): **ONLY** create, edit, or delete files inside `/frontend`. Do **NOT** touch `/backend` or `/infra`.
- **NEVER** run project-wide auto-formatters across folders you do not own.
- **NEVER** modify root configuration files (`.gitignore`, `AGENTS.md`, `/shared/api-contract.md`) without explicit permission from the user.

## 3. Shared API Contract (`/shared/api-contract.md`)
- All API routes, JSON request bodies, and JSON response formats must match `/shared/api-contract.md`.
- If the live backend endpoint is not deployed yet, create mock data **inside `/frontend`** matching `/shared/api-contract.md`.
- Never rename JSON fields silently—flag the user so both developers stay in sync.

## 4. AWS & Security Rules
- **NEVER** hardcode AWS access keys, secret keys, or API tokens in any file.
- Always load credentials and URLs from `.env` (gitignored) and document placeholder variable names in `.env.example`.
- Keep AWS architecture minimal (2–3 core services, e.g., Lambda + DynamoDB + Bedrock) so deployment finishes well before Sunday evening.

## 5. Git Sync Rules (Every 3–4 Hours)
1. Commit changes on your own branch (`feat/backend` or `feat/frontend`).
2. Never push directly to `main`.
3. Pull `origin/main` into your branch and resolve any conflicts locally before opening a Pull Request on GitHub.
