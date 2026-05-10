# Backend

## Stack

- **Language**: TypeScript 4.9 (`backend/tsconfig.json`, `backend/package.json:31`).
- **Runtime**: Node.js (no engines pin; `@types/node ^20` in `backend/package.json:18`).
- **Framework**: Express 4.19 (`backend/package.json:24`, used in `backend/src/index.ts`).
- **ORM**: Prisma 5.13 with the `prisma-client-js` generator and the `postgresql` provider (`backend/prisma/schema.prisma:8-14`).
- **Key libraries** (all from `backend/package.json:22-27`):
  - `cors ^2.8.5` — CORS middleware (configured for `http://localhost:3000` only, `backend/src/index.ts:32-35`).
  - `multer ^1.4.5-lts.1` — file uploads (PDF/DOCX, 10 MB cap, `backend/src/application/services/fileUploadService.ts`).
  - `dotenv ^16.4.5` — loads `backend/.env` at startup (`backend/src/index.ts:11`).
  - `swagger-jsdoc ^6.2.8`, `swagger-ui-express ^5.0.0` — **declared but not wired up.** The OpenAPI doc lives statically at `backend/api-spec.yaml`.
- **Dev tooling**: `ts-node-dev`, `ts-node`, `ts-jest`, `jest`, `eslint 9` + `eslint-config-prettier`, `prettier 3` (`backend/package.json:14-30`).

## Database diagram

The schema declares 12 models with foreign-key relationships derived from `backend/prisma/schema.prisma`. Migration history is in `backend/prisma/migrations/` (4 migrations dated 2024-05-28).

```mermaid
erDiagram
    Candidate ||--o{ Education : has
    Candidate ||--o{ WorkExperience : has
    Candidate ||--o{ Resume : has
    Candidate ||--o{ Application : submits
    Company ||--o{ Employee : employs
    Company ||--o{ Position : opens
    InterviewFlow ||--o{ InterviewStep : contains
    InterviewFlow ||--o{ Position : "drives flow for"
    InterviewType ||--o{ InterviewStep : "categorises"
    InterviewStep ||--o{ Application : "current step for"
    InterviewStep ||--o{ Interview : "step in"
    Position ||--o{ Application : receives
    Application ||--o{ Interview : has
    Employee ||--o{ Interview : conducts

    Candidate {
        int id PK
        string firstName "VARCHAR(100)"
        string lastName "VARCHAR(100)"
        string email UK "VARCHAR(255)"
        string phone "VARCHAR(15) nullable"
        string address "VARCHAR(100) nullable"
    }
    Education {
        int id PK
        string institution "VARCHAR(100)"
        string title "VARCHAR(250)"
        datetime startDate
        datetime endDate "nullable"
        int candidateId FK
    }
    WorkExperience {
        int id PK
        string company "VARCHAR(100)"
        string position "VARCHAR(100)"
        string description "VARCHAR(200) nullable"
        datetime startDate
        datetime endDate "nullable"
        int candidateId FK
    }
    Resume {
        int id PK
        string filePath "VARCHAR(500)"
        string fileType "VARCHAR(50)"
        datetime uploadDate
        int candidateId FK
    }
    Company {
        int id PK
        string name UK
    }
    Employee {
        int id PK
        int companyId FK
        string name
        string email UK
        string role
        bool isActive "default true"
    }
    InterviewType {
        int id PK
        string name
        string description "nullable"
    }
    InterviewFlow {
        int id PK
        string description "nullable"
    }
    InterviewStep {
        int id PK
        int interviewFlowId FK
        int interviewTypeId FK
        string name
        int orderIndex
    }
    Position {
        int id PK
        int companyId FK
        int interviewFlowId FK
        string title
        string description
        string status "default 'Draft'"
        bool isVisible "default false"
        string location
        string jobDescription
        float salaryMin "nullable"
        float salaryMax "nullable"
        datetime applicationDeadline "nullable"
    }
    Application {
        int id PK
        int positionId FK
        int candidateId FK
        datetime applicationDate
        int currentInterviewStep FK
        string notes "nullable"
    }
    Interview {
        int id PK
        int applicationId FK
        int interviewStepId FK
        int employeeId FK
        datetime interviewDate
        string result "nullable"
        int score "nullable"
        string notes "nullable"
    }
```

Visible indexes: `Candidate.email` (`@unique`, `schema.prisma:23`), `Company.name` (`@unique`, `schema.prisma:55`), `Employee.email` (`@unique`, `schema.prisma:62`).

## API documentation

REST/JSON. Server listens on hard-coded port `3010` (`backend/src/index.ts:54`). All endpoints are **unauthenticated**.

| Method | Path | Purpose | Auth | Source |
| --- | --- | --- | --- | --- |
| GET | `/` | Liveness ping — returns `"Hola LTI!"` | none | `backend/src/index.ts:56` |
| POST | `/candidates` | Create a candidate (with optional `educations`, `workExperiences`, `cv`) | none | `backend/src/routes/candidateRoutes.ts:6` |
| GET | `/candidates/:id` | Fetch a candidate by id | none | `backend/src/routes/candidateRoutes.ts:18` (→ `candidateController.getCandidateById`) |
| PUT | `/candidates/:id` | Move a candidate to a new interview step (body: `applicationId`, `currentInterviewStep`) | none | `backend/src/routes/candidateRoutes.ts:20` (→ `updateCandidateStageController`) |
| POST | `/upload` | Upload a CV (PDF/DOCX, max 10 MB; saved to `../uploads/`) | none | `backend/src/index.ts:42`, `backend/src/application/services/fileUploadService.ts` |
| GET | `/position/:id/candidates` | List candidates applying to a position with current step + average interview score | none | `backend/src/routes/positionRoutes.ts:5` |
| GET | `/position/:id/interviewflow` | Get the interview flow for a position | none | `backend/src/routes/positionRoutes.ts:6` |

Static OpenAPI documentation is at `backend/api-spec.yaml` but is not served — no Swagger UI route is registered.

## Authentication & authorization

**Not found / Not applicable.** No auth middleware, no guard decorators, no JWT/session/OAuth library. `backend/src/index.ts` registers only `express.json()`, a Prisma-injection middleware, and `cors`. Any client that can reach `:3010` can call any endpoint.

## Background jobs / async work

**Not found / Not applicable.** No cron, queue (Bull/BullMQ/Sidekiq/Celery/SQS), worker, or scheduled-task dependency in `backend/package.json`. No `setInterval`/`node-cron` usage in `backend/src/`.

## Migrations

- **Tool**: Prisma Migrate (`backend/package.json:30`).
- **Location**: `backend/prisma/migrations/` — 4 directories named `<timestamp>_` (all timestamps 2024-05-28). Each contains a `migration.sql`. A `migration_lock.toml` records the provider as `postgresql`.
- **Naming**: trailing-underscore timestamp prefixes only, no descriptive suffix.
- **Commands**:
  - Create + apply (dev): `npx prisma migrate dev`
  - Apply only (prod): `npx prisma migrate deploy`
  - Generate client: `npx prisma generate` (also exposed as `npm run prisma:generate`, `backend/package.json:9`).
  - Rollback: not supported by Prisma directly — restore from a prior migration or use `prisma migrate reset` (destructive).

## Error handling & logging

- **Per-controller try/catch** with manual status codes — `400` for client errors, `404` when entities are missing, `500` for unknowns. Examples: `backend/src/presentation/controllers/candidateController.ts:23`, `backend/src/presentation/controllers/positionController.ts:11`.
- **Global error handler**: `app.use((err, req, res, next) => { console.error(err.stack); res.status(500).send('Something broke!') })` at `backend/src/index.ts:60`.
- **Logging**: `console.log` only, including a request logger middleware at `backend/src/index.ts:46`. **Note**: that middleware is registered *after* the routes, so it never logs incoming requests — mount-order bug.
- **Structured logging**: none. No `pino`, `winston`, `bunyan`, etc.
- **Domain error reuse**: `'P2002'` (Prisma unique-constraint code) is intercepted in `candidateService.addCandidate` (`backend/src/application/services/candidateService.ts`) and rewritten to `"The email already exists in the database"`.

## Best practices & conventions

Layered architecture inspired by clean architecture / hexagonal:

- `backend/src/routes/` — Express routers, thin glue.
- `backend/src/presentation/controllers/` — request/response handling, status-code mapping (`candidateController.ts`, `positionController.ts`).
- `backend/src/application/services/` — orchestration logic (`candidateService.ts`, `positionService.ts`, `fileUploadService.ts`).
- `backend/src/application/validator.ts` — input validation (centralised).
- `backend/src/domain/models/` — 12 domain classes (`Candidate.ts`, `Application.ts`, etc.) that wrap Prisma calls. Some service code uses `PrismaClient` directly (e.g. `positionService.ts:3`), so two access patterns coexist.
- `backend/ManifestoBuenasPracticas.md` documents the team's intended conventions; consult before refactoring.

Naming: `camelCase` for files and variables, `PascalCase` for classes, `kebab-case` is not used. Tests sit alongside their unit (`*.test.ts` next to the source).

DI: none — services and the `PrismaClient` are imported directly. There is one DI seam: `req.prisma` is attached by middleware at `backend/src/index.ts:25`, but it appears unused by the controllers/services in tree.

Validation: hand-rolled in `backend/src/application/validator.ts` (no Zod / class-validator / Joi).
