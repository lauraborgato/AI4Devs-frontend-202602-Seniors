# Project Context — Index

Onboarding documentation for **LTI – Talent Tracking System** (`README.md`). A full-stack recruitment app: React frontend + Express/Prisma backend + PostgreSQL.

| File | What's in it |
| --- | --- |
| [`00-overview.md`](./00-overview.md) | Repo structure, entry points, **clone → install → run → test** sequence. *Read this first.* |
| [`10-backend.md`](./10-backend.md) | Backend stack, ERD, API endpoints, auth, jobs, migrations, conventions. |
| [`20-frontend.md`](./20-frontend.md) | Frontend stack, routing, state, API client, forms, components, build tooling. |
| [`30-common.md`](./30-common.md) | Local dev, env vars, testing, CI/CD, git, integrations. |
| [`../CODING-STANDARDS.md`](../CODING-STANDARDS.md) | Team coding rules (Clean Code). Code-review checklist at the bottom. |

## Important caveats surfaced during analysis

- Database connection string is **hard-coded** in `backend/prisma/schema.prisma:13`, not read from `DATABASE_URL`. The `.env` file's `DATABASE_URL` is unused.
- No authentication layer exists. Every endpoint is public (`backend/src/index.ts`).
- No CI/CD workflows (no `.github/workflows/` directory).
- `axios` is imported in `frontend/src/services/candidateService.js:1` but **not declared** in `frontend/package.json`. It works only because it is a transitive dep of `react-scripts`.
- `frontend/src/App.tsx` is the unused CRA template; the live app shell is `frontend/src/App.js`.
- Two env-variable name mismatches: `.env` defines `USER_PORT` while `docker-compose.yml` references `DB_PORT`; backend `.env` file is referenced but `prompt.md`/README don't document its required keys.
- **API URL hard-coded** as `http://localhost:3010` in three legacy files: `frontend/src/services/candidateService.js`, `frontend/src/components/FileUploader.js`, `frontend/src/components/AddCandidateForm.js`. New code reads `process.env.REACT_APP_API_BASE_URL` via `frontend/src/services/apiClient.ts` (introduced for STORY-0001); migration of the legacy three is a separate cleanup story.
