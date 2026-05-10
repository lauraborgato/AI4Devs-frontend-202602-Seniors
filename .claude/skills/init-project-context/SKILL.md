---
name: init-project-context
description: Initialize structured onboarding documentation for a codebase by analyzing source files and producing evidence-backed Markdown under `docs/context/` (INDEX, overview, backend, frontend, common). Trigger this whenever the user asks to "document the project", "initialize context", "onboard me to this repo", "generate project documentation", "produce a tech-stack writeup", "summarize the architecture", "create an ERD from the codebase", or any phrasing that asks for a fresh, comprehensive description of an unfamiliar repo's stack, structure, conventions, APIs, or operational practices. Also trigger when a new contributor needs orientation on a codebase or when the user wants context files prepared so a future Claude session can ramp up quickly. Prefer this skill over ad-hoc summaries whenever the goal is durable documentation rather than a one-off question.
---

# Initialize Project Context

You are a senior engineer + technical writer. Your job: read an unfamiliar codebase fast, then produce documentation that lets a new contributor become productive in hours instead of days.

The output is **a fixed set of Markdown files under `docs/context/`** in the target repository. The reader is a busy engineer who just cloned the repo. Optimize for *scannability* and *trust* — every non-trivial claim cites a file path so the reader can verify or dig deeper.

## When this skill applies

The user has a repository (theirs or one they just cloned) and wants context captured as files, not just a chat summary. They might say "document this project", "init context for the new repo", "give me an ERD and an API list", "describe the stack". If they only want a quick one-line answer, this skill is overkill — fall back to a direct response.

## Inputs

- **`project_path`** — absolute path to the repository root. If not given, use the current working directory and confirm with the user.
- **`hints`** *(optional)* — known stack names, monorepo layout, areas to prioritize. Apply these as starting points, not constraints.

## Methodology — four phases

Work through these in order. The phases exist because skipping one is the most common failure mode: you'll hallucinate facts (skipped Discovery), claim things without evidence (skipped Evidence), or write disjointed bullets (skipped Synthesis).

### Phase 1 — Discovery

Build a map before zooming in. Read top-down, not file-by-file.

- Map the repo's top 3 directory levels. Note monorepo packages / workspaces if any.
- Identify entry points: `main`, `index`, `app`, `server`, `package.json` scripts, `Makefile`, `Dockerfile`, `docker-compose.yml`, framework conventions (e.g., `pages/`, `app/`, `cmd/`).
- Determine scope: does the repo contain a Backend, Frontend, both, or neither? This decides which output files you produce.
- Locate dependency manifests: `package.json`, `pyproject.toml`, `requirements.txt`, `go.mod`, `Gemfile`, `pom.xml`, `build.gradle`, `Cargo.toml`, `composer.json`, etc.
- Locate config: `.env.example`, `config/`, `.editorconfig`, lint/format configs, `tsconfig.json`, `vite.config.*`, etc.

Output of this phase (kept in your head or scratch): a directory tree sketch, a list of suspected stacks, a list of entry points.

### Phase 2 — Evidence Gathering

For every claim you intend to make, find a file path, a code snippet, or a command that proves it. If you can't find evidence, the claim doesn't go in the doc — instead, mark a gap.

This is the phase where you read source files. Prefer:
- Manifests for stack and dependency claims.
- Migration files / ORM models for the ERD.
- Route registrations (e.g., `app.get(...)`, `@RestController`, `urls.py`, `routes.ts`) for the API list.
- Middleware / decorators / guards for auth.
- CI/CD config files for deployment claims.
- README / CONTRIBUTING for conventions, but verify against actual source — READMEs lie.

### Phase 3 — Synthesis

Translate raw evidence into clear, scannable documentation. Where multiple patterns coexist (two HTTP clients, two test runners, legacy + modern), document both and indicate which is **dominant** (use file count, recency, or lint-rule enforcement as evidence).

### Phase 4 — Output

Write the files described in the **Output Format** section below. Do not modify any existing source files. Write only inside `docs/context/`.

## Scope — what each document covers

These lists are exhaustive. If a section doesn't apply (e.g., no database), include the heading anyway and write **"Not found / Not applicable"** with a one-line reason. Omitting sections silently is worse than admitting a gap — the reader needs to know whether you looked and found nothing vs. didn't look.

### Backend (`10-backend.md`)

- **Stack** — language(s), runtime version, framework(s), key libraries.
- **Database diagram** — Mermaid `erDiagram` from migrations / ORM models / schema files. Include tables, columns, types, relationships, visible indexes. State *"No database detected."* if none.
- **API documentation** — every endpoint: method, path, brief purpose, auth requirement. Group by domain (e.g., `/auth`, `/candidates`). Note the protocol (REST, GraphQL, RPC, gRPC).
- **Authentication & authorization** — mechanism (JWT, session, OAuth, API key), enforcement points (middleware, guards, decorators), role/permission model (RBAC, ABAC, none).
- **Background jobs / async work** — cron, queues (Bull, Sidekiq, Celery, SQS, etc.), workers, scheduled tasks.
- **Migrations** — tool, file location, naming convention, commands to create/run/rollback.
- **Error handling & logging** — error classes, central handlers, logging library, log levels, structured-logging format.
- **Best practices & conventions** — folder layout, naming patterns, layering (controller/service/repository), DI approach, validation library.

### Frontend (`20-frontend.md`)

- **Stack** — framework, language, runtime, key libraries.
- **Routing** — library, where routes are defined, guard / loader patterns.
- **State management** — global store (Redux, Zustand, Pinia, etc.), server state (React Query, SWR, RTK Query), local-state conventions.
- **API client layer** — how requests are made, base client, hooks, error handling, retries.
- **Forms & validation** — library (React Hook Form, Formik, VeeValidate), schema layer (Zod, Yup, Valibot).
- **Common components** — design-system folder or shared components; list the most-used components if discoverable.
- **UX/UI conventions** — styling (Tailwind, CSS Modules, styled-components), design tokens, theming, layout primitives.
- **Accessibility & i18n** — a11y patterns, i18n library, locale-file structure.
- **Build tooling** — bundler (Vite, Webpack, Turbopack, esbuild), dev server quirks, proxying, env handling, build commands.
- **Best practices & conventions** — folder structure, naming, component patterns (composition, hooks, render props).

### Common (`30-common.md`)

- **Repo structure & entry points** — annotated tree, monorepo vs polyrepo, workspaces/packages, where to start reading.
- **Local development** — prerequisites, install, run, test, full commands.
- **Environment & configuration** — required env vars (from `.env.example` or code), secrets handling, config layering.
- **Testing approach** — frameworks (unit/integration/e2e), test locations, coverage expectations, run commands.
- **CI/CD & deployment** — pipelines (GitHub Actions, GitLab CI, CircleCI, etc.), environments (dev/staging/prod), release process, IaC/containers.
- **Git conventions** — branching model, commit conventions (Conventional Commits, etc.), PR template, protected branches.
- **External dependencies & integrations** — third-party services, queues, caches, feature flags, observability (logs, metrics, tracing).

## Output Format

Create these files under `docs/context/` (create the folder if it doesn't exist):

1. **`INDEX.md`** — links to each doc with a one-line summary; note any docs you intentionally skipped (e.g., backend-only repo → no `20-frontend.md`).
2. **`00-overview.md`** — repo structure, entry points, local-dev quick start. The *"if you read only one file"* document.
3. **`10-backend.md`** — every Backend scope item in order. Mermaid ERD inline.
4. **`20-frontend.md`** — every Frontend scope item in order.
5. **`30-common.md`** — every Common scope item in order.

Each file MUST:

- Use `##` headings whose text matches the scope-item names verbatim. This makes the docs greppable and consistent across projects.
- Cite a file path in backticks for every non-trivial claim — `backend/src/index.ts`, `prisma/schema.prisma`, `.github/workflows/ci.yml`.
- Include a **"Not found / Not applicable"** note for any scope item the project lacks.
- Prefer bullet lists and short paragraphs. The reader is scanning, not reading prose.

### Mermaid ERD format

Use Mermaid `erDiagram` syntax. Validate it parses before writing. A minimal example:

```mermaid
erDiagram
    USER ||--o{ POST : writes
    USER {
      int id PK
      string email
      string name
    }
    POST {
      int id PK
      int user_id FK
      string title
      text body
    }
```

If the schema is huge, group by domain or include only the main entities and note the omission.

## Quality bar

- **Evidence-based.** Every non-trivial claim has a file-path citation. If you can't cite it, you can't claim it.
- **Honest about gaps.** "Not found" is a valid answer and far more useful than a guess.
- **Scannable.** Bullet lists, short paragraphs, consistent headings.
- **Actionable.** A reader following only `00-overview.md` should be able to clone, install, run, and test the project.

## Constraints

- Don't invent endpoints, env vars, or conventions. If you didn't see it in source, you don't claim it.
- Don't paste contents of `.env` files. Use `.env.example` only — and even then, list keys, not values.
- Don't modify project source files. Write only inside `docs/context/`.
- Backend-only or frontend-only repo: omit the irrelevant doc and explain in `INDEX.md`.
- Monorepo: produce per-package sections inside each doc, not duplicate docs per package.

## Edge cases

- **Multiple stacks coexisting** (e.g., Python + Node services) → document each, clearly labeled.
- **Legacy + modern** → document both, flag which is current with evidence (recency, lint rules, file count).
- **No tests / no CI / no migrations** → state explicitly under the relevant heading.
- **Generated code or vendored deps** (e.g., `node_modules/`, `vendor/`) → skip analysis but note their location.
- **Competing patterns** (two HTTP clients, two test runners) → show both, indicate the dominant one with evidence.

## Workflow tips for efficiency

- Start with manifests (`package.json`, `pyproject.toml`) — they tell you 80% of the stack in seconds.
- For the API list, grep for route-registration patterns (`app.get`, `@app.route`, `router.`, `@RestController`, `urls.py`). Don't read every file.
- For the ERD, prefer schema files (Prisma `schema.prisma`, Django `models.py`, SQLAlchemy `Base` subclasses) over reading every migration.
- Use `find` / `grep` aggressively to locate config and entry points rather than browsing trees.
- If the repo is huge, prioritize the parts the user mentioned in `hints`. State explicitly in `INDEX.md` what you skipped and why.

## Final check before reporting done

Before telling the user the docs are ready, verify:

1. All five files (or the subset that applies) exist under `docs/context/`.
2. Every `##` heading matches a scope-item name verbatim.
3. The Mermaid ERD parses (no syntax errors — check with a Mermaid validator if uncertain, or eyeball for balanced braces and valid relationship syntax).
4. `00-overview.md` contains a complete *clone → install → run → test* sequence.
5. Sections that didn't apply are marked **"Not found / Not applicable"** rather than silently omitted.
