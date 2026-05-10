# STORY-0001 Kanban board for candidate management

**Status:** Draft
**Created:** 2026-05-10
**Last Updated:** 2026-05-10
**Owner:** Frontend (primary), Backend (verification only)

---

## 📖 Narrative & Business Value

### User Story

> **As a** recruiter using the LTI Talent Tracking System,
> **I want** to see all candidates applying to a single position laid out as a kanban board with one column per interview phase, and to advance a candidate by dragging their card into the next column,
> **so that** I can take in the entire pipeline at a glance and update each candidate's stage in one gesture instead of opening a per-candidate edit form.

### Business Value

- **Recruiter productivity.** Today, after `GET /position/:id/candidates` returns a flat list (`backend/src/routes/positionRoutes.ts:5`), a recruiter who wants to advance a candidate must (a) read the textual `currentInterviewStep`, (b) open a separate edit flow, (c) submit the change. The kanban replaces that with a single drag.
- **Pipeline visibility.** A column-per-phase layout makes bottleneck stages instantly visible (e.g. "8 candidates stuck in Technical Interview") — information that the current list view does not surface.
- **Onboarding the existing data model.** All required data is already exposed by existing endpoints (`docs/context/10-backend.md` § API documentation). The story unlocks recruiter value with frontend work only.

### Out of Scope

- **No CRUD for interview steps** — the columns are read-only mirrors of the position's `InterviewFlow`. Adding, renaming, reordering, or deleting steps belongs to a future "Interview flow editor" story.
- **No card creation / candidate edit on the board** — clicking a card may open a detail view in a later story; this story is move-only.
- **No filtering, sorting, or search across columns** — recruiters see every candidate for the position.
- **No real-time / multi-user sync** — if two recruiters move the same card concurrently, last-write-wins.
- **No bulk move** (selecting multiple cards and moving them together).
- **No board-level undo/redo** beyond the immediate optimistic-update rollback on a failed PUT.
- **No export, print, or share** of the board.

---

## ✅ Acceptance Criteria

### Layout & navigation

- [ ] Visiting `/positions/:id/kanban` (or equivalent URL agreed during planning) renders the board for position `:id`. *(Routing source: extend `frontend/src/App.js`'s `<Routes>` block.)*
- [ ] The page header displays the position title (`positionName` from `GET /position/:id/interviewflow`) and a left-pointing back-arrow link to `/positions`.
- [ ] The board displays exactly one column per item in `interviewFlow.interviewSteps`, ordered by `orderIndex` ascending; column headers show `interviewSteps[i].name`.
- [ ] Cards render only the candidate's `fullName` and `averageScore`. The score is shown as a **row of five dots** (per the design mockup at `docs/context/use-stories/docs/context/1718804691847.avif`): the first `N` dots are filled (brand-green), the remaining `5 − N` are empty/outline-only, where `N = max(0, min(5, Math.round(averageScore)))`. The dot row exposes an accessible name of `"Score: N out of 5"` (via `aria-label`) so screen readers announce the value.
- [ ] A card sits in the column whose `name` matches its `currentInterviewStep` string. *(Match is exact; whitespace-trim only.)*
- [ ] **Mobile (≤ 768px)** — columns stack vertically, each taking 100% width. Card layout inside columns is unchanged.

### Drag-and-drop interaction

- [ ] A recruiter can pick up any card with mouse or touch and drop it into another column.
- [ ] On drop, the UI moves the card immediately (optimistic update) and fires `PUT /candidates/:id` (where `:id` is the **candidate id**) with body `{ applicationId, currentInterviewStep }` and `currentInterviewStep` set to the **id** of the destination step. *(Route declared at `backend/src/routes/candidateRoutes.ts:22` as `router.put('/:id', …)`; the controller treats `:id` as the candidate id and reads `applicationId` from the body — see "API contract resolution" below.)*
- [ ] On a `2xx` response, the optimistic state is kept.
- [ ] On a non-`2xx` response or a network error, the card animates back to its source column and a non-blocking error toast appears (`react-bootstrap`'s `Toast`); no further retries are attempted.
- [ ] Dropping a card into the same column it came from is a no-op — no API call is made.

### Loading & error states

- [ ] While either endpoint is in-flight on first paint, the board area shows a `react-bootstrap` `Spinner` with the label "Loading board…".
- [ ] If `GET /position/:id/interviewflow` returns `404` (position not found), the page shows a friendly empty state with the back link instead of the spinner.
- [ ] If either GET fails for any other reason, the page shows an error state with a "Retry" button that re-fetches.

### Accessibility

- [ ] The back-arrow has an `aria-label="Back to positions"`.
- [ ] Cards are keyboard-draggable: `Tab` to focus, `Space` to lift, arrow-keys to choose target column, `Enter` to drop. *(Provided out-of-the-box by `@hello-pangea/dnd`'s built-in keyboard sensor — see Implementation Notes.)*
- [ ] Drag handles announce themselves to screen readers via the DnD library's default live-region announcements.

---

## 🏗️ Technical Design

### Affected Systems & Domains

- **Frontend** (primary)
  - New route entry in `frontend/src/App.js` (sibling to `/positions`).
  - New top-level component, e.g. `frontend/src/components/PositionKanban.tsx` — write in TypeScript per the convention in `docs/context/20-frontend.md` § Best practices.
  - New presentational components: `KanbanColumn.tsx`, `CandidateCard.tsx`.
  - New service module `frontend/src/services/positionService.js` (or extend `candidateService.js`) for the two GET calls and the PUT.
- **Backend** — **no source changes**. The few mismatches between the brief and the live API are absorbed entirely by the new frontend service module (see *API contract resolution* below).

### API contract resolution ✅ Decided — frontend absorbs all gaps

The course brief embedded in this story (Appendix A) lists three endpoints that **do not match the current backend** (`docs/context/10-backend.md` § API documentation). **Decision: keep the backend as-is.** The new service module unwraps and translates so the rest of the frontend code never sees the discrepancies.

| Brief says | Codebase actually has | Action |
| --- | --- | --- |
| `GET /positions/:id/interviewFlow` | `GET /position/:id/interviewflow` (singular path, lowercase suffix) — `backend/src/routes/positionRoutes.ts:6` | **Confirmed.** Frontend will call the lowercase singular form. |
| `GET /positions/:id/candidates` | `GET /position/:id/candidates` — `backend/src/routes/positionRoutes.ts:5` | **Confirmed.** Same — frontend uses the singular path. |
| `PUT /candidates/:id/stage` with body `{applicationId, currentInterviewStep}` | `PUT /candidates/:id` (no `/stage`) with body `{applicationId, currentInterviewStep}` — `backend/src/routes/candidateRoutes.ts:20`, `backend/src/presentation/controllers/candidateController.ts` `updateCandidateStageController` | **Confirmed.** Frontend uses `PUT /candidates/:id` and sends both fields as strings (the controller calls `parseInt`). |
| Brief field `current_interview_step`, `score`, `name` | API actually returns `currentInterviewStep`, `averageScore`, `fullName` (camelCase) — `backend/src/application/services/positionService.ts` `getCandidatesByPositionService` | **Confirmed.** Use camelCase. |
| `interviewFlow.interviewSteps` two steps both with `orderIndex: 2` | Real data depends on seed; treat as a typo in the example | Not blocking — frontend just sorts ascending by `orderIndex` and tolerates ties stably. |

`getCandidatesByPositionService` returns each row as `{ fullName, currentInterviewStep, averageScore, id, applicationId }` — note both `id` (candidate id) and `applicationId` are present. The PUT URL takes the **candidate id** (`:id` parameter) and the body's `applicationId` field — both are required and must come from the same row of the GET response. The controller resolves the `Application` via `Application.findOneByPositionCandidateId(applicationId, candidateId)` (`backend/src/domain/models/Application.ts:54`), which despite its name actually queries by application id + candidate id.

#### Workaround 1 — Unwrap the double envelope

`backend/src/application/services/positionService.ts:54` already returns `{ positionName, interviewFlow }`, but `backend/src/presentation/controllers/positionController.ts:22` wraps that whole object in another `interviewFlow` envelope. The actual on-the-wire response is therefore:

```json
{
  "interviewFlow": {
    "positionName": "Senior backend engineer",
    "interviewFlow": { "id": 1, "interviewSteps": [...] }
  }
}
```

The new service module does the unwrap exactly once and exposes a flat object to the components:

```ts
// frontend/src/services/positionService.ts
export async function fetchPositionBoard(positionId: number) {
  const data = await apiFetch<DoubleWrappedInterviewFlowResponse>(
    `/position/${positionId}/interviewflow`,
  );
  return {
    positionName: data.interviewFlow.positionName,
    interviewSteps: data.interviewFlow.interviewFlow.interviewSteps,
  };
}
```

A unit test must pin this exact wrapped shape so a future "cleanup" on the backend cannot break the page silently.

#### Workaround 2 — Build a `name → id` map at load time

`GET /position/:id/candidates` returns `currentInterviewStep` as a step **name string**, while `PUT /candidates/:id` expects the step **id**. Both pieces are available in the interview-flow response, so the lookup is built once at load time and reused on every drop:

```ts
const stepIdByName = new Map(
  interviewSteps.map(s => [s.name, s.id])
);

async function moveCard(candidateId: number, applicationId: number, destColumnName: string) {
  const destStepId = stepIdByName.get(destColumnName);
  if (destStepId == null) throw new Error(`Unknown step: ${destColumnName}`);
  await apiFetch<void>(`/candidates/${candidateId}`, {
    method: 'PUT',
    body: JSON.stringify({
      applicationId: String(applicationId),
      currentInterviewStep: String(destStepId),
    }),
  });
}
```

Strings are sent in the body to match the brief's example; the controller calls `parseInt` on both fields, so numeric values would also work — strings are chosen for safety.

### Data Model Changes

**None.** The existing Prisma schema (`backend/prisma/schema.prisma`, see ERD in `docs/context/10-backend.md`) already supports this story:

- `Position` → `InterviewFlow` → `InterviewStep` (with `orderIndex`) provides the columns.
- `Application` (with `positionId`, `candidateId`, `currentInterviewStep` FK) provides the cards.
- `Interview.score` is averaged in the existing service (`positionService.ts` `calculateAverageScore`).

### API Contract Changes

**None.** The backend is left untouched for this story; both endpoints are reused as-is and the discrepancies are absorbed by the frontend service module (see *Workaround 1* and *Workaround 2* above).

### Implementation Notes

- **Drag-and-drop library**: `@hello-pangea/dnd` (the maintained fork of `react-beautiful-dnd`). Reasons:
  - Built-in keyboard sensor and screen-reader announcements satisfy the a11y AC out of the box.
  - React 18 compatible (the codebase is on React `^18.3.1` per `frontend/package.json`).
  - License-compatible (MIT).
  - Smaller surface area than `dnd-kit` for the column-and-card use case.
- **State management**: local `useState`/`useReducer` inside `PositionKanban.tsx`. Do not introduce Redux/Zustand for this story — the codebase has no global store today (`docs/context/20-frontend.md` § State management) and a single-page board does not warrant introducing one.
- **Server state**: the codebase does not use React Query or SWR. For this story, plain `useEffect` + the `apiFetch` helper (a thin wrapper around the platform `fetch` — the dominant HTTP-call pattern in this project, used by `frontend/src/components/FileUploader.js` and `frontend/src/components/AddCandidateForm.js`) is acceptable. If/when the frontend later adopts a server-state library, the data layer can move there without touching the UI components.
- **Optimistic update pattern**: keep a previous-state snapshot on drag-start; on PUT failure, restore from the snapshot and surface a Toast. *Do not* re-fetch the entire board on every move — that defeats the optimistic UX.
- **Card-to-column mapping by name vs id**: handled centrally in the new service module via the `stepIdByName` map shown in *Workaround 2*. UI components only deal with names; the service translates to ids before the PUT.
- **Double-envelope on `GET …/interviewflow`**: handled centrally in the new service module via `fetchPositionBoard` (*Workaround 1*). UI components receive a flat `{ positionName, interviewSteps }` object. **Pin the wrapped shape with a unit test** so a future backend cleanup that flattens the response cannot break the page silently — the test is the early-warning system for that day.
- **API base URL**: do **not** copy the hard-coded `http://localhost:3010` from `frontend/src/services/candidateService.js`. Introduce a single constant (e.g. `REACT_APP_API_BASE_URL` from `process.env`, defaulting to `http://localhost:3010`) used by the new service module — this is the right moment to start fixing that tech debt (`docs/context/INDEX.md` lists the hard-coding as a known issue).
- **CORS**: already permissive for `http://localhost:3000` (`backend/src/index.ts:32`) — no change.
- **Mixed JS/TS**: write the new components in TypeScript per the existing convention guidance in `docs/context/20-frontend.md`.

### Non-Functional Requirements

- **Performance — initial paint**: board renders in ≤ 1.5 s on a position with up to 100 candidates over a 4G profile, on a mid-tier laptop. Beyond 100 candidates, virtualization is *not* required for this story (out of scope) but the team should re-measure.
- **Performance — drag interaction**: card pickup-to-paint ≤ 100 ms; PUT round-trip ≤ 500 ms p95 on localhost.
- **Accessibility**: WCAG 2.1 AA for the new page — keyboard-draggable cards, focus visible on the back link and on focused cards, color contrast on column headers and score badges.
- **Security**: there is no auth on the API today (`docs/context/10-backend.md` § Authentication & authorization). This story does not add auth; if a parallel auth story is delivered, the new service module must add the token header inside `apiFetch` (single point of change).
- **Browser support**: matches the existing CRA browserslist (`frontend/package.json` `browserslist`).
- **i18n**: copy is English-only for this story (the codebase mixes EN/ES today; consolidating is out of scope).

### Dependencies

- **External** — add `@hello-pangea/dnd` to `frontend/package.json`. No transitive concerns.
- **Backend** — depends on the `positionName` decision (above). If the team chooses option (a), one ~5-line backend change is required before frontend integration; sequence accordingly.
- **Stories** — no upstream story dependencies in this backlog.

### Observability

- **Frontend logs (console)**: warn-level log on PUT failure, including HTTP status and the source/destination column ids.
- **Metrics / tracing**: none — the frontend has no telemetry stack today (`docs/context/30-common.md` § External dependencies & integrations) and adding one is out of scope. *Recommended follow-up story: introduce client-side error reporting (Sentry or equivalent).*
- **Backend logs**: the existing `console.error` on the catch path of `updateCandidateStageController` (`backend/src/presentation/controllers/candidateController.ts`) is sufficient for this story.

### Security & Privacy

- The board displays candidate full names — already considered visible to authenticated recruiters per the existing list view, so no new exposure.
- No new endpoint introduced, so no new attack surface.
- Average score is exposed today via the same endpoint; no change.

### Rollout & Rollback Plan

- **Feature flag**: not required for a course/exercise environment. If used in production: gate behind `REACT_APP_FEATURE_KANBAN` defaulting to off; release to internal recruiters first, then to all.
- **Rollout sequence**:
  1. Merge backend `positionName` change (if option (a) is chosen).
  2. Merge frontend story behind the flag.
  3. Smoke-test on a seeded position.
  4. Enable flag.
- **Rollback**: front-end-only rollback by disabling the flag (or reverting the merge). The conditional backend additive field is safe to leave in place.

---

## 🔗 Project Analysis Linkage

> **Honest gap**: this is a course/training exercise. There is no formal discovery doc, OKR, or ADR in the repository. The "analysis" available is the original exercise brief (Appendix A) and the codebase audit produced by the `init-project-context` skill. Treating those as the analysis layer for traceability.

### Referenced Analysis Documents

- **Exercise brief** — Appendix A in this file (formerly the entire content of this file before enrichment). Source of the functional requirements, the UI mockup, and the original API contract description.
- **Codebase audit — `docs/context/00-overview.md`** — confirms repo layout, entry points, and that the kanban must extend `frontend/src/App.js`.
- **Codebase audit — `docs/context/10-backend.md`** — § *API documentation* and § *Authentication & authorization* are the source of truth for the real endpoint paths, the missing `positionName` field, and the lack of auth.
- **Codebase audit — `docs/context/20-frontend.md`** — § *Stack*, § *Routing*, § *State management* drive the technical decisions (no global store, react-bootstrap, react-router 6, mixed JS/TS).
- **Codebase audit — `docs/context/30-common.md`** — § *External dependencies & integrations* drives the "no telemetry" decision in Observability.
- **UI mockup** — `docs/context/use-stories/docs/context/1718804691847.avif` (referenced in the original brief; layout requirement source).

### Traceability to Business Goals

- **Recruiter productivity (no formal OKR)** — drag-to-advance replaces a multi-step edit flow. AC 8 ("PUT fires on drop") and AC 11 ("optimistic, no full re-fetch") directly measure progress.
- **Pipeline visibility** — column-per-phase layout. AC 3 ("one column per interview step") directly measures progress.
- **Pay down hard-coded API URL tech debt** — surfaced in `docs/context/INDEX.md`. Addressed by Implementation Notes ("introduce `REACT_APP_API_BASE_URL`"); this is opportunistic, not a goal of the story.

### Assumptions & Constraints Inherited from Analysis

- **Assumption**: `currentInterviewStep` from `GET /position/:id/candidates` returns a step **name string**, not an id. Source: `backend/src/application/services/positionService.ts` `getCandidatesByPositionService`. *Impact*: frontend must build a name→id map. *Review*: if the backend ever returns the id directly, simplify the drag handler.
- **Assumption**: an `Application` has exactly one current step. Source: `backend/prisma/schema.prisma` `Application.currentInterviewStep` is a single FK. *Impact*: no multi-column placement.
- **Assumption**: average score is meaningful when there are zero interviews (returns `0`). Source: `calculateAverageScore` in `positionService.ts`. *Impact*: card shows `0` for new candidates without a "—" or "no interviews yet" state. *Review*: if recruiters confuse `0` with "scored zero", revisit display.
- **Assumption**: a position has fewer than ~100 candidates in active pipeline. *Impact*: virtualization not implemented. *Review*: monitor; revisit if exceeded.
- **Constraint**: no auth — the board is reachable by anyone who can reach `:3010` and the frontend. Inherited from `docs/context/10-backend.md`.

### How to Keep This Story Synced as Analysis Evolves

- If the API ever moves to plural paths (`/positions/:id/...`) or adds a `/stage` segment to the PUT, update the *API contract resolution* table and the new service module.
- If the candidates endpoint starts returning `currentInterviewStepId` directly, drop the name→id translation step in the drag handler.
- If a global state library is adopted, migrate the optimistic-update logic out of the component.
- If client-side observability is introduced, replace the `console.warn` on PUT failure with the new mechanism.
- **Sync cadence**: re-read the four `docs/context/*.md` files at the start of every sprint that touches this story.

---

## 📋 Definition of Ready (DoR)

- [x] ~~Backend `positionName` decision is made and tracked.~~ **Resolved 2026-05-10**: backend is left as-is; the frontend service module unwraps the double envelope (see *Workaround 1*). No backend PR is required for this story.
- [x] Narrative is clear; engineers understand why drag-and-drop replaces an edit form.
- [x] All 18 acceptance criteria above are testable as written.
- [x] ~~Drag-and-drop library is approved.~~ **Approved 2026-05-10**: `@hello-pangea/dnd` 17.x. Chosen for built-in keyboard sensor and screen-reader announcements (covers AC 16 + AC 17 with no extra a11y plumbing); React-18-compatible peer dependency.
- [x] ~~Mockup file reviewed.~~ **Reviewed 2026-05-10**: layout matches AC 3 (column-per-step) and the card structure for AC 4. Surfaced one design intent the original AC 4 missed — score rendered as **dots, not a number** — and AC 4 has been updated accordingly.
- [x] Confirmed there are no concurrent stories renaming the affected endpoints.
- [x] ~~NFR performance numbers are agreed.~~ **Accepted 2026-05-10** as written: ≤ 1.5 s initial paint on a 100-candidate position over 4G; ≤ 100 ms drag pickup; ≤ 500 ms PUT p95 on localhost; WCAG 2.1 AA; CRA browserslist; `console.warn` observability.
- [x] Rollout plan is acknowledged; flag name is approved (or skipped for course environment).

## ✨ Definition of Done (DoD)

- [ ] All 18 acceptance criteria pass on a seeded position with at least three steps and at least three candidates per step.
- [ ] PR(s) merged; story id (`STORY-0001`) referenced in commit messages.
- [ ] `npm run build` succeeds for the frontend with no new TypeScript errors.
- [ ] Unit test in place that pins the current double-wrapped shape of `GET /position/:id/interviewflow` (per *Workaround 1*) — fails loudly if the backend ever flattens the response.
- [ ] Manual smoke test on a touch device (or DevTools touch emulation) confirms mobile stacking and touch-drag.
- [ ] Manual a11y test: a card can be picked up, moved across columns, and dropped using only the keyboard.
- [ ] Optimistic-rollback path is verified by stubbing a 500 response from the PUT.
- [ ] No new ESLint warnings introduced (`backend/.eslintrc` style is enforced via `eslint-plugin-prettier`; the frontend uses CRA's `react-app` config — both must pass).
- [ ] `INDEX.md` (in `docs/context/`) is updated to remove "hard-coded API URL" if that tech-debt item gets fixed as part of this story.

---

## Appendix A — Original course exercise brief (verbatim)

> *Preserved unedited so the original requirements remain auditable. Discrepancies between this brief and the actual codebase are flagged in **API contract resolution** above.*

### 2. Complete the exercise

Your mission in this exercise is to create the **"position"** interface — a page where you can view and manage the different candidates for a specific position.

It has been decided that the interface should be a **kanban-style** board, showing candidates as cards in different columns that represent the phases of the hiring process, and allowing the phase a candidate is in to be updated simply by dragging their card. Here is an example of a possible interface:

Some of the requirements from the design team that can be seen in the example are:

- The position title must be shown at the top, to provide context.
- Add an arrow to the left of the title that allows the user to return to the positions list.
- As many columns must be shown as there are phases in the process.
- Each candidate's card must be placed in the corresponding phase, and must display their full name and their average score.
- If possible, it should display properly on mobile (phases stacked vertically, taking up the full width).

#### UI design
![candidates view](docs/context/1718804691847.avif)

Some notes:

- Assume that the positions page already exists.
- Assume that the global page structure already exists, including common elements such as the top menu and footer. What you are creating is the internal content of the page.

To implement the page's functionality, you have several API endpoints prepared by the backend team:

#### `GET /positions/:id/interviewFlow`

This endpoint returns information about the hiring process for a given position:

- **positionName**: Title of the position
- **interviewSteps**: id and name of the different phases that make up the hiring process

```json
{
    "positionName": "Senior backend engineer",
    "interviewFlow": {
        "id": 1,
        "description": "Standard development interview process",
        "interviewSteps": [
            {"id": 1, "interviewFlowId": 1, "interviewTypeId": 1, "name": "Initial Screening", "orderIndex": 1},
            {"id": 2, "interviewFlowId": 1, "interviewTypeId": 2, "name": "Technical Interview", "orderIndex": 2},
            {"id": 3, "interviewFlowId": 1, "interviewTypeId": 3, "name": "Manager Interview", "orderIndex": 2}
        ]
    }
}
```

#### `GET /positions/:id/candidates`

This endpoint returns all candidates in process for a given position — that is, all applications for a given `positionID`. It provides the following information:

- **name**: Candidate's full name
- **current_interview_step**: which phase of the process the candidate is in
- **score**: The candidate's average score

```json
[
    {"fullName": "Jane Smith", "currentInterviewStep": "Technical Interview", "averageScore": 4},
    {"fullName": "Carlos García", "currentInterviewStep": "Initial Screening", "averageScore": 0},
    {"fullName": "John Doe", "currentInterviewStep": "Manager Interview", "averageScore": 5}
]
```

#### `PUT /candidates/:id/stage`

This endpoint updates the stage of the moved candidate. It allows you to modify the current phase of the interview process a specific candidate is in, via the `new_interview_step` parameter and by providing the `interview_step_id` corresponding to the column the candidate is now in.

**Request:**
```json
{"applicationId": "1", "currentInterviewStep": "3"}
```

**Response:**
```json
{
    "message": "Candidate stage updated successfully",
    "data": {
        "id": 1, "positionId": 1, "candidateId": 1,
        "applicationDate": "2024-06-04T13:34:58.304Z",
        "currentInterviewStep": 3, "notes": null, "interviews": []
    }
}
```

### Inconsistencies in the original brief

- In the `interviewFlow` example, two steps both have `orderIndex: 2` — likely a typo.
- The endpoint description mentions a `new_interview_step` parameter, but the example body uses `currentInterviewStep`.
- The `/candidates` endpoint description lists fields as `name`, `current_interview_step`, `score`, but the JSON uses camelCase.
- The PUT path in the brief is `/candidates/:id/stage`; the actual codebase uses `PUT /candidates/:id`.
- The two GET paths in the brief are plural (`/positions/...`); the actual codebase uses singular (`/position/...`).
