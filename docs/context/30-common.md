# Common

## Repo structure & entry points

- **Layout**: polyrepo-style monorepo with two top-level packages — `backend/` and `frontend/`. The root `package.json` is **not** an npm workspace; it only declares `dotenv` and a Prisma schema pointer (`package.json:3-7`). Each package manages its own `node_modules`.
- **Workspaces / packages**: none configured.
- **Where to start reading**: `README.md` (bilingual EN+ES) → `backend/src/index.ts` (server bootstrap) → `frontend/src/App.js` (UI shell + routes) → `backend/prisma/schema.prisma` (data model).

## Local development

### Prerequisites

- Docker (or a local PostgreSQL 12+; `docker-compose.yml` uses the `postgres` image with no tag → `latest`).
- Node.js 20+ recommended (matches `@types/node ^20.12.12` in `backend/package.json:18`).
- npm 9+ (or compatible). No package-manager pin via `engines` or Corepack.

### Install + run

See `00-overview.md` for the full sequence. Summary:

```bash
docker-compose up -d
(cd backend && npm install && npx prisma generate && npx prisma migrate dev && npm run dev)
(cd frontend && npm install && npm start)
```

### Common scripts

| Where | Command | What it does |
| --- | --- | --- |
| `backend/` | `npm run dev` | `ts-node-dev --respawn --transpile-only src/index.ts` (`backend/package.json:6`) |
| `backend/` | `npm run build` | `tsc` → `backend/dist/` |
| `backend/` | `npm start` | `node dist/index.js` (after build) |
| `backend/` | `npm run start:prod` | build then start |
| `backend/` | `npm test` | Jest with the `ts-jest` preset (`backend/jest.config.js`) |
| `backend/` | `npm run prisma:generate` | regenerate Prisma client |
| `frontend/` | `npm start` | CRA dev server on `:3000` |
| `frontend/` | `npm run build` | production bundle to `frontend/build/` |
| `frontend/` | `npm test` | **broken** — script references a missing `frontend/jest.config.js` |
| `frontend/` | `npm run eject` | CRA eject (do not use without team agreement) |

## Environment & configuration

There is **no `.env.example`** in the repo. Required variables, inferred from `docker-compose.yml`, `backend/.env`, and `backend/prisma/schema.prisma`:

| Variable | Used by | Notes |
| --- | --- | --- |
| `DB_USER` | `docker-compose.yml` (`POSTGRES_USER`) | required to start the DB container |
| `DB_PASSWORD` | `docker-compose.yml` (`POSTGRES_PASSWORD`) | required |
| `DB_NAME` | `docker-compose.yml` (`POSTGRES_DB`) | required |
| `DB_PORT` | `docker-compose.yml` (host port → 5432) | the `.env` file in this repo currently sets `USER_PORT` instead — name mismatch |
| `DATABASE_URL` | declared in `backend/.env` | **currently ignored** — `backend/prisma/schema.prisma:13` hard-codes the connection string `postgresql://ltidbuser:D1ymf8wyQEGthFR1E9xhCq@localhost:5432/LTIdb` |

### Secrets handling

- Plain `.env` files (no Vault/SOPS/AWS Parameter Store/etc.). Both `.env` and `backend/.env` are present in the working tree — verify they are gitignored before committing.
- The hard-coded credentials in `schema.prisma` are a **secrets-leak risk** if the repo is published. Recommend switching to `url = env("DATABASE_URL")` and rotating the credential.

### Config layering

Single layer — `dotenv.config()` at process start (`backend/src/index.ts:11`). No environment-specific overlays.

## Testing approach

- **Backend**: Jest + `ts-jest` (preset configured in `backend/jest.config.js`). Tests live next to the source: `backend/src/application/services/candidateService.test.ts`, `backend/src/application/services/positionService.test.ts`, `backend/src/presentation/controllers/candidateController.test.ts`, `backend/src/presentation/controllers/positionController.test.ts` — 4 files in tree.
- **Frontend**: `@testing-library/react` + `@testing-library/jest-dom` are installed (`frontend/package.json:6-9`) but **no test files exist** under `frontend/src/`. The `npm test` script also references a missing `jest.config.js`.
- **e2e / integration**: none.
- **Coverage**: no enforced coverage threshold. No `--coverage` flag in any script.
- **Run commands**: `cd backend && npm test`. Frontend tests are not currently runnable.

## CI/CD & deployment

**Not found / Not applicable.**

- No `.github/workflows/`, `.gitlab-ci.yml`, `.circleci/`, or `azure-pipelines.yml`.
- No `Dockerfile` for backend or frontend (only `docker-compose.yml` for the Postgres dependency).
- No IaC (no Terraform, Pulumi, CloudFormation).
- No release process, changelog automation, or version-bump scripts. `VERSION` is a static text file at the repo root holding `0.0.0.001`.

## Git conventions

- **Branching**: `main` is the default and active branch (current working state). Initial commit `77ac387` is the only one in the visible history — branching/PR conventions are not yet established.
- **Commit messages**: no Conventional Commits, no enforced style. No `commitlint`, `husky`, or git hooks present.
- **PR template**: no `.github/pull_request_template.md`.
- **Protected branches**: not visible from the working tree (would be configured remotely).

## External dependencies & integrations

- **Database**: PostgreSQL via the official `postgres` Docker image (`docker-compose.yml:5`).
- **Caches / queues / message brokers**: none.
- **Feature flags**: none.
- **Observability** (logs, metrics, tracing): none. Logging is `console.log` (see `10-backend.md`). No Sentry, Datadog, OpenTelemetry, Pino, or similar.
- **Third-party APIs**: none called from server-side code.
- **Email / SMS / payments**: none.
- **Internal docs**: `backend/ManifestoBuenasPracticas.md` (team conventions) and `backend/ModeloDatos.md` (data-model rationale) are good companion reads.
