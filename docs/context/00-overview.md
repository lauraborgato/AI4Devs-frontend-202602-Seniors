# Overview

**LTI – Talent Tracking System** (`README.md`, `VERSION`) — a recruitment platform where recruiters track candidates, positions, and interview flows. Pre-1.0 (`VERSION` reads `0.0.0.001`).

## Repo structure

Polyrepo-style monorepo with two top-level packages and a near-empty root `package.json` (`package.json`).

```
.
├── backend/                  # Express + Prisma API (TypeScript)
│   ├── src/
│   │   ├── index.ts          # Server entry point — starts Express on :3010
│   │   ├── application/      # Service layer + validators
│   │   ├── domain/models/    # Domain models (12 entities)
│   │   ├── presentation/     # Controllers
│   │   └── routes/           # Express route definitions
│   ├── prisma/
│   │   ├── schema.prisma     # ORM schema + ERD source of truth
│   │   └── migrations/       # 4 generated migrations from 2024-05-28
│   ├── api-spec.yaml         # Static OpenAPI 3.0 doc (not served at runtime)
│   ├── ManifestoBuenasPracticas.md
│   ├── ModeloDatos.md
│   ├── jest.config.js
│   └── package.json
├── frontend/                 # React 18 (Create React App, mixed JS+TS)
│   ├── src/
│   │   ├── index.tsx         # ReactDOM root
│   │   ├── App.js            # Active app shell + routes
│   │   ├── App.tsx           # Unused CRA template
│   │   ├── components/       # AddCandidateForm, FileUploader, Positions, RecruiterDashboard
│   │   └── services/         # candidateService.js (axios calls)
│   └── package.json
├── docker-compose.yml        # PostgreSQL container (Postgres only)
├── package.json              # Root — only dotenv + a Prisma schema pointer
├── README.md                 # Bilingual EN+ES setup guide
├── prompt.md                 # Internal exercise/prompt notes
├── LICENSE.md
└── VERSION                   # 0.0.0.001
```

## Entry points

- **Backend server**: `backend/src/index.ts` — calls `app.listen(3010)` (port hard-coded at `backend/src/index.ts:54`).
- **Frontend app**: `frontend/src/index.tsx` mounts `<App />` from `frontend/src/App.js` (note the `.js`, not `.tsx`).
- **Database**: defined in `docker-compose.yml` (Postgres image, port from `.env`'s `DB_PORT`).
- **OpenAPI spec**: `backend/api-spec.yaml` — static documentation only, not served by Swagger UI despite `swagger-jsdoc` and `swagger-ui-express` being declared in `backend/package.json:24-25`.

## Local-dev quick start

The README's flow with one fix (`ts-node` 9 in the lockfile is incompatible with TypeScript 4.9 — use `npx tsx` or upgrade `ts-node` for the Prisma seed step).

```bash
# 1. Database (uses .env at repo root for DB_USER, DB_PASSWORD, DB_NAME, DB_PORT)
docker-compose up -d

# 2. Backend
cd backend
npm install
npx prisma generate
npx prisma migrate dev          # applies migrations under backend/prisma/migrations/
# npx tsx prisma/seed.ts        # only if a seed.ts is present (not in current tree)
npm run dev                     # ts-node-dev on http://localhost:3010

# 3. Frontend (in a second terminal)
cd ../frontend
npm install
npm start                       # CRA dev server on http://localhost:3000
```

### Smoke test

```bash
curl http://localhost:3010/                                              # → "Hola LTI!"
curl -X POST http://localhost:3010/candidates -H 'Content-Type: application/json' \
  -d '{"firstName":"Ada","lastName":"Lovelace","email":"ada@example.com"}'
curl http://localhost:3010/candidates/1
```

### Run tests

```bash
cd backend && npm test          # Jest + ts-jest
cd frontend && npm test         # Jest via react-scripts
```

## What this project does NOT have

- No authentication or authorization (`backend/src/index.ts`, no middleware, no guards).
- No CI/CD pipelines (no `.github/workflows/`).
- No background jobs / queues / cron (no Bull/Sidekiq/Celery dependency, no scheduler).
- No `.env.example` template — required keys must be inferred from `docker-compose.yml` and `backend/prisma/schema.prisma`.
- No CLAUDE.md / CONTRIBUTING.md.
