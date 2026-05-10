# CLAUDE.md — Project context for AI sessions

This file is auto-loaded by Claude Code when working in this repository. Keep it short; link to canonical docs.

## Coding standards

@docs/CODING-STANDARDS.md

Apply those rules to **all** code you write or review in this repo. They are non-negotiable for new code; for legacy code, follow the **Boy Scout Rule** — leave each touched file slightly cleaner than you found it.

## Project context

This is the **LTI Talent Tracking System** — a full-stack recruitment app: React (CRA) frontend + Express + Prisma + PostgreSQL backend.

The `docs/context/` folder is the canonical onboarding docs:

- [`docs/context/INDEX.md`](docs/context/INDEX.md) — start here
- [`docs/context/00-overview.md`](docs/context/00-overview.md) — repo layout, entry points, local-dev quick start
- [`docs/context/10-backend.md`](docs/context/10-backend.md) — backend stack, ERD, API endpoints, conventions
- [`docs/context/20-frontend.md`](docs/context/20-frontend.md) — frontend stack, routing, state, build tooling
- [`docs/context/30-common.md`](docs/context/30-common.md) — env, testing, CI/CD, integrations

Read whichever of those is relevant to the task before making non-trivial changes. Re-read them periodically — they may drift from reality as the codebase evolves.

## Known caveats — verify before relying on them

These were captured in `docs/context/INDEX.md` and are **still true** at the time of writing. If you're about to act on any of them, re-check the source first.

- **Hard-coded DB credentials** in `backend/prisma/schema.prisma` (datasource `url` is a literal string, not `env("DATABASE_URL")`).
- **Zero authentication** on every endpoint.
- **API URL hard-coded** as `http://localhost:3010` in three legacy files: `frontend/src/services/candidateService.js`, `frontend/src/components/FileUploader.js`, `frontend/src/components/AddCandidateForm.js`. New code reads `process.env.REACT_APP_API_BASE_URL` via `frontend/src/services/apiClient.ts`.
- **HTTP-call pattern**: the dominant pattern in this project is the platform **`fetch`** (`FileUploader.js`, `AddCandidateForm.js`, the new `apiClient.ts` / `positionService.ts`). The lone `axios` import in `frontend/src/services/candidateService.js` is a **legacy outlier**; `axios` is also undeclared in `frontend/package.json` and only works as a transitive dep of `react-scripts`. **Do not use `axios` in new code** — use the `apiFetch` helper from `frontend/src/services/apiClient.ts`.
- **`npm test` in `frontend/` is broken** — script references a missing `frontend/jest.config.js`. The repair path is to change the script to `react-scripts test` and add a one-line `frontend/src/setupTests.ts`.
- **Request logger middleware** in `backend/src/index.ts` is mounted *after* the routes, so it never fires.
- **Env-var name mismatch**: root `.env` defines `USER_PORT` but `docker-compose.yml` reads `DB_PORT`.
- **`frontend/src/App.tsx`** is unused CRA boilerplate — `App.js` is the live shell.

## Endpoint contract — source of truth

Live routes (verified in `backend/src/index.ts` and `backend/src/routes/*.ts`). The course-exercise brief in `docs/context/use-stories/0001-…` lists slightly different paths (plural / camelCase / `/stage` suffix); **the live routes below win** unless an explicit story decides to rename them.

| Verb | Path | Source |
| --- | --- | --- |
| `POST` | `/candidates` | `backend/src/routes/candidateRoutes.ts:6` |
| `GET` | `/candidates/:id` | `backend/src/routes/candidateRoutes.ts:20` |
| `PUT` | `/candidates/:id` | `backend/src/routes/candidateRoutes.ts:22` (`:id` is the candidate id; body carries `applicationId` and `currentInterviewStep`) |
| `POST` | `/upload` | `backend/src/index.ts:44` |
| `GET` | `/position/:id/candidates` | `backend/src/routes/positionRoutes.ts:6` (singular `position`) |
| `GET` | `/position/:id/interviewflow` | `backend/src/routes/positionRoutes.ts:7` (singular, lowercase) |

Also: `GET /position/:id/interviewflow` returns a **double-wrapped envelope** (controller adds an extra `interviewFlow:` wrapper around an already-wrapped service result — see `backend/src/presentation/controllers/positionController.ts:22`). Frontend code should unwrap it once at the service layer; do not duplicate the unwrap throughout components.

## Skills, stories, and tasks

- **Skills** live under `.claude/skills/`. Project-local: `init-project-context`, `enriched-user-stories`, `task-writer`.
- **User stories** live under `docs/context/use-stories/<NNNN>-<slug>.md`.
- **Tasks** generated from stories live under `tasks/TASK-STORY-<NNNN>-<DISCIPLINE>.md` plus a `…-COVERAGE.md`.

When a user asks for new docs/stories/tasks, prefer invoking the corresponding skill (`/init-project-context`, `/enriched-user-stories`, `/task-writer`) over hand-rolling the output.

## Style preferences for this repo

- **New components**: TypeScript (`.tsx`) — follow the convention set by `frontend/src/components/Positions.tsx`, not the older `.js` files.
- **New backend code**: TypeScript, Prisma for data access, controller → service → model layering (see `backend/ManifestoBuenasPracticas.md` for the team's existing intent).
- **Tests**: co-located with the code (e.g. `candidateService.test.ts` next to `candidateService.ts`).
- **Commit messages**: no enforced convention yet. Conventional Commits is a reasonable default if introducing one.
