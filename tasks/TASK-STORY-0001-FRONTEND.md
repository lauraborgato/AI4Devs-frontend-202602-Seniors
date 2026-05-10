# Tasks for STORY-0001: Kanban board for candidate management

**Discipline**: Frontend
**Total Tasks**: 4
**Coverage**: AC 1–17 (full story)

Story file: [`docs/context/use-stories/0001-Kanban-board-for-candidate-management.md`](../docs/context/use-stories/0001-Kanban-board-for-candidate-management.md)

---

## TASK-STORY-0001-FE-001

**Title**: Add `@hello-pangea/dnd` and introduce env-driven `apiClient`

**Parent Story**: STORY-0001-Kanban-board-for-candidate-management

**Discipline**: Frontend

**Depends On**: None

**Blocks**: TASK-STORY-0001-FE-002

---

### Purpose

Lay the project-level foundation for the kanban story: install the drag-and-drop library, and create a single `fetch`-based helper plus an env-driven base-URL constant so the rest of this story (and future stories) stops hard-coding `http://localhost:3010`. The dominant HTTP-call pattern in this project is **`fetch`** (`frontend/src/components/FileUploader.js`, `frontend/src/components/AddCandidateForm.js`); the lone `axios` import in `frontend/src/services/candidateService.js` is the legacy outlier (also undeclared in `package.json`) and is not used by new code. Fulfills no AC directly but is a precondition for AC 1, 7, 16 (DnD must be installed) and AC 8 (PUT call needs a base URL).

### Scope of Change

- **Create**: `frontend/src/services/apiClient.ts` — exports an `apiFetch<T>` helper around the platform `fetch`, plus an `API_BASE_URL` constant and an `ApiError` class with `status` and `body` fields. No new npm dependencies.
- **Create**: `frontend/.env.example` (new file at repo root) listing `REACT_APP_API_BASE_URL=http://localhost:3010`.
- **Modify**: `frontend/package.json` — add `@hello-pangea/dnd` as a dependency.
- **Modify**: `frontend/package-lock.json` — committed lockfile.
- **Modify**: `docs/context/INDEX.md` — strike the "hard-coded API URL" caveat once the new client lands (this story doesn't migrate the four legacy call sites; the caveat stays for those, but is reframed as "limited to legacy components AddCandidateForm.js, FileUploader.js, candidateService.js").

### Where: Impacted Files, Components, Tables, Endpoints

- `frontend/package.json`
- `frontend/package-lock.json`
- `frontend/src/services/apiClient.ts` (new)
- `frontend/.env.example` (new)
- `docs/context/INDEX.md`

### Why: Rationale & Project Analysis Linkage

- *Story Implementation Notes* — "do not copy the hard-coded `http://localhost:3010` from `frontend/src/services/candidateService.js`. Introduce a single constant…".
- *Story Implementation Notes* — `@hello-pangea/dnd` is the chosen DnD library because of built-in keyboard sensor and screen-reader announcements (covers AC 16 and AC 17 with no extra a11y plumbing).
- *Codebase audit* `docs/context/INDEX.md` — flags the hard-coded URL as a known issue.
- *Codebase audit* `docs/context/20-frontend.md` § *API client layer* — confirms there is no shared HTTP client today; each call site builds its own `fetch` invocation. The new `apiClient.ts` consolidates the common shape (base URL, JSON content-type, status-aware error throwing) without introducing a new HTTP library.

### How: Technical Approach & Implementation Steps

1. From `frontend/`, run `npm install --save @hello-pangea/dnd` (current 17.x). Commit both `package.json` and `package-lock.json`.
2. Create `frontend/src/services/apiClient.ts`:
   ```ts
   const DEFAULT_API_BASE_URL = 'http://localhost:3010';
   const NO_CONTENT_STATUS = 204;
   const NOT_FOUND_STATUS = 404;

   export const API_BASE_URL =
     process.env.REACT_APP_API_BASE_URL ?? DEFAULT_API_BASE_URL;

   export class ApiError extends Error {
     constructor(public readonly status: number, public readonly body: string) {
       super(`API request failed with status ${status}`);
       this.name = 'ApiError';
     }
   }

   export const isNotFoundError = (error: unknown): error is ApiError =>
     error instanceof ApiError && error.status === NOT_FOUND_STATUS;

   export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
     const response = await fetch(`${API_BASE_URL}${path}`, {
       ...init,
       headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
     });
     if (!response.ok) throw new ApiError(response.status, await response.text().catch(() => ''));
     if (response.status === NO_CONTENT_STATUS) return undefined as T;
     return response.json() as Promise<T>;
   }
   ```
3. Create `frontend/.env.example` with the single key `REACT_APP_API_BASE_URL=http://localhost:3010` and a one-line comment explaining CRA only forwards `REACT_APP_*` vars.
4. Update `docs/context/INDEX.md` to scope the hard-coded-URL caveat to the legacy files (do not migrate them in this story).
5. Run `npm run build` to confirm no TypeScript regressions.

### Inputs / Outputs / Contracts

- **Public exports** from `apiClient.ts`:
  - `API_BASE_URL: string`
  - `class ApiError extends Error` with `status: number` and `body: string`
  - `isNotFoundError(error: unknown): error is ApiError`
  - `apiFetch<T>(path: string, init?: RequestInit): Promise<T>` — prepends `API_BASE_URL`, sets `Content-Type: application/json`, throws `ApiError` on non-2xx, returns parsed JSON on 2xx (or `undefined` on 204)

### Dependencies

- None upstream. Blocks FE-002, FE-003, FE-004 (all consume `apiClient`).

### Task-Level Acceptance Criteria

- [ ] `npm ls @hello-pangea/dnd` resolves a single 17.x version with no peer-dep warnings on React 18.
- [ ] `apiClient.ts` exports the named symbols above and is consumed without error from a fresh import in any new file.
- [ ] `frontend/.env.example` exists with the documented key.
- [ ] `npm run build` succeeds with no new errors or warnings.
- [ ] `docs/context/INDEX.md` reflects the narrowed-scope caveat.

### Test Requirements

**Unit tests**: none for this task (configuration-only). The data layer task (FE-002) and presentational tasks add unit coverage that exercises `apiClient` indirectly.

**Integration tests**: none.

**End-to-end tests**: none.

**Manual testing / Regression scope**:
- Start the dev server (`npm start`); confirm the app still mounts at `/` with no console errors. Existing `AddCandidateForm.js` and `FileUploader.js` continue to function (they still hit their hard-coded URLs — this task does not migrate them).

### Non-Functional Requirements

- **Bundle size**: `@hello-pangea/dnd` adds ≈ 25 KB gzipped. Acceptable for an internal recruiter tool.
- **No security regression**: the new client does not inject credentials or cookies (`withCredentials` left as default `false`).

### Risks & Mitigations

- **Risk**: `@hello-pangea/dnd` peer-dep conflict with React 18.3. **Mitigation**: pinned to 17.x, which lists React 18 as a peer; verify with `npm ls`.
- **Risk**: existing call sites silently break if someone "helpfully" migrates them in this PR. **Mitigation**: PR description explicitly scopes the change to additive files; legacy migration is a separate follow-up.

### Definition of Done

- [ ] All Task-Level Acceptance Criteria pass.
- [ ] PR labelled `STORY-0001` and references this task ID.
- [ ] Lockfile updated and committed.
- [ ] No new ESLint or TypeScript errors.

---

## TASK-STORY-0001-FE-002

**Title**: Build `positionService` with double-envelope unwrap and step-name→id map

**Parent Story**: STORY-0001-Kanban-board-for-candidate-management

**Discipline**: Frontend

**Depends On**: TASK-STORY-0001-FE-001

**Blocks**: TASK-STORY-0001-FE-003, TASK-STORY-0001-FE-004, TASK-STORY-0001-QA-001

---

### Purpose

Encapsulate every backend quirk inside a single data-layer module so the components see a clean, flat shape. This module:
- Unwraps the controller's double-`interviewFlow` envelope (Workaround 1 in the story).
- Builds the name→id lookup needed to translate the destination column's name to a step id before the PUT (Workaround 2).
- Owns the PUT-on-drop call.

Fulfills (in part) AC 5, AC 8, AC 13.

### Scope of Change

- **Create**: `frontend/src/services/positionService.ts` — three exported functions and the shared TypeScript types.

### Where: Impacted Files, Components, Tables, Endpoints

- `frontend/src/services/positionService.ts` (new)

Backend endpoints consumed (read-only — no backend change):
- `GET /position/:id/interviewflow` — `backend/src/routes/positionRoutes.ts:7`
- `GET /position/:id/candidates` — `backend/src/routes/positionRoutes.ts:6`
- `PUT /candidates/:id` — `backend/src/routes/candidateRoutes.ts:20`

### Why: Rationale & Project Analysis Linkage

- *Story* § *API contract resolution → Workaround 1* — the wire response is double-wrapped because `backend/src/presentation/controllers/positionController.ts:22` does `res.json({ interviewFlow })` on top of a service that already returns `{ positionName, interviewFlow }`. Concentrating the unwrap in one place prevents component code from depending on the wire shape.
- *Story* § *API contract resolution → Workaround 2* — `currentInterviewStep` arrives as a name string from `backend/src/application/services/positionService.ts:25`; the PUT body needs the id. Building the map at load time, not on every drop, avoids re-derivation.
- *Story* § *Implementation Notes — Optimistic update pattern* — service exposes a single `moveCard` that returns a Promise so the container can roll back on rejection.
- *Codebase audit* `docs/context/20-frontend.md` § *Stack* — react-bootstrap is the existing UI tool; the dominant HTTP-call pattern is the platform `fetch`. The new `apiClient.ts` keeps that and only adds an env-driven base URL plus a typed error class — no new HTTP library.

### How: Technical Approach & Implementation Steps

1. Define and export TypeScript types:
   ```ts
   export type InterviewStep = { id: number; name: string; orderIndex: number };
   export type PositionBoard = { positionName: string; interviewSteps: InterviewStep[] };
   export type CandidateCardData = {
     applicationId: number;
     candidateId: number;
     fullName: string;
     averageScore: number;
     currentInterviewStep: string;   // step name, as returned by API
   };
   ```
2. Implement `fetchPositionBoard(positionId)`:
   ```ts
   const data = await apiFetch<DoubleWrappedInterviewFlowResponse>(`/position/${positionId}/interviewflow`);
   return {
     positionName: data.interviewFlow.positionName,
     interviewSteps: [...data.interviewFlow.interviewFlow.interviewSteps]
       .sort((a, b) => a.orderIndex - b.orderIndex),
   };
   ```
   The double `.interviewFlow.interviewFlow` is intentional — see Workaround 1.
3. Implement `fetchPositionCandidates(positionId)` returning `CandidateCardData[]`. Trim whitespace on `currentInterviewStep` (per AC 5: "Match is exact; whitespace-trim only").
4. Implement `moveCard({ candidateId, applicationId, destStepId })`:
   ```ts
   await apiFetch<void>(`/candidates/${candidateId}`, {
     method: 'PUT',
     body: JSON.stringify({
       applicationId: String(applicationId),
       currentInterviewStep: String(destStepId),
     }),
   });
   ```
   Strings are sent because the brief example uses strings; the controller `parseInt`s, so either works. Sending strings keeps us aligned with the brief.
5. Export a small helper `buildStepIdByName(steps: InterviewStep[]): Map<string, number>` for the container to consume.

### Inputs / Outputs / Contracts

- `fetchPositionBoard(id: number) → Promise<PositionBoard>`
- `fetchPositionCandidates(id: number) → Promise<CandidateCardData[]>`
- `moveCard(args: { candidateId: number; applicationId: number; destStepId: number }) → Promise<void>`
- `buildStepIdByName(steps: InterviewStep[]) → Map<string, number>`

Errors propagate as `ApiError` instances thrown by `apiFetch` (the container's `useEffect` catch and the `handleDragEnd` catch handle them); no swallowing.

### Dependencies

- TASK-STORY-0001-FE-001 must be merged so `apiClient` exists.

### Task-Level Acceptance Criteria

- [ ] All four exported functions/types present in `positionService.ts` and consumed by FE-003/FE-004 without modification.
- [ ] `fetchPositionBoard` returns a flat `{ positionName, interviewSteps }`.
- [ ] `interviewSteps` is sorted ascending by `orderIndex` with stable order on ties.
- [ ] `fetchPositionCandidates` trims whitespace on `currentInterviewStep`.
- [ ] `moveCard` sends both `applicationId` and `currentInterviewStep` as strings (matches brief).
- [ ] Module imports nothing from `candidateService.js` (the legacy module).

### Test Requirements

**Unit tests** (defined here, authored under TASK-STORY-0001-QA-001):
- `fetchPositionBoard` against a frozen fixture matching the **current** double-wrapped wire shape; asserts the flat output.
- `fetchPositionBoard` sorts steps with `orderIndex` ties stably.
- `fetchPositionCandidates` trims whitespace.
- `moveCard` calls `fetch` with the correct URL, method `PUT`, and body shape (`global.fetch` mocked via `jest.spyOn`).
- `buildStepIdByName` produces the expected map; throws / returns sentinel for an unknown name when consumed.

**Integration tests**: covered by FE-004 / QA tasks.

**End-to-end tests**: covered by QA-002.

**Manual testing / Regression scope**: not applicable to this isolated module.

### Non-Functional Requirements

- **Performance**: the unwrap and sort are O(n) over the step count (≤ 10 in practice). No measurable impact.
- **Bundle**: tree-shakeable named exports only; no default export; no side-effects in module body other than the type declarations.

### Risks & Mitigations

- **Risk**: the backend is "fixed" later (the double wrap is a real bug — `positionController.ts:22`) and the unwrap silently breaks. **Mitigation**: the unit test in QA-001 pins the wrapped fixture; the test fails loudly if the wire shape ever flattens, which is the intended early warning.
- **Risk**: a step name with leading/trailing whitespace fails the AC-5 column match. **Mitigation**: trim on both sides — when reading the candidate's `currentInterviewStep` and when keying the lookup map.

### Definition of Done

- [ ] All Task-Level Acceptance Criteria pass.
- [ ] Module is the only place in the new code that touches `apiClient` for position/candidate endpoints.
- [ ] Types are exported and used by FE-003 / FE-004 without `any`.
- [ ] PR references this task ID.

---

## TASK-STORY-0001-FE-003

**Title**: Build `CandidateCard` and `KanbanColumn` presentational components

**Parent Story**: STORY-0001-Kanban-board-for-candidate-management

**Discipline**: Frontend

**Depends On**: TASK-STORY-0001-FE-001, TASK-STORY-0001-FE-002

**Blocks**: TASK-STORY-0001-FE-004

---

### Purpose

Two purely presentational, stateless components that the container composes into the board. Splitting them out keeps the container lean and the components independently testable.

Fulfills AC 3 (column structure), AC 4 (card content), AC 6 (mobile layout — column-side), partially AC 16 (focusable cards).

### Scope of Change

- **Create**: `frontend/src/components/kanban/CandidateCard.tsx`
- **Create**: `frontend/src/components/kanban/KanbanColumn.tsx`
- **Create**: `frontend/src/components/kanban/ScoreDots.tsx` — small presentational component that renders the dot row used by `CandidateCard`.
- **Create**: `frontend/src/components/kanban/kanban.module.css` (or equivalent, scoped styles for the responsive grid + dot styles)

### Where: Impacted Files, Components, Tables, Endpoints

- `frontend/src/components/kanban/CandidateCard.tsx` (new)
- `frontend/src/components/kanban/KanbanColumn.tsx` (new)
- `frontend/src/components/kanban/kanban.module.css` (new) — or a single `<style>` block per component using Bootstrap utility classes; see Implementation Notes
- Imports: `@hello-pangea/dnd` (`Draggable`, `Droppable`), types from `frontend/src/services/positionService.ts`

### Why: Rationale & Project Analysis Linkage

- *Story* § *Affected Systems & Domains* — names the two presentational components and the container; this task delivers the leaves of that tree.
- *Story* § *AC 4* — score is rendered as a **5-dot row**, not a number, per the design mockup (`docs/context/use-stories/docs/context/1718804691847.avif`). Encoded in the new `ScoreDots` component so the rendering rule is in one place.
- *Story* § *AC 6* — mobile stacking is delivered by the column's container query / breakpoint; this task owns the CSS.
- *Codebase audit* `docs/context/20-frontend.md` § *UX/UI conventions* — react-bootstrap is the styling baseline.

### How: Technical Approach & Implementation Steps

1. **`ScoreDots.tsx`** (new, build first):
   - Props: `score: number`.
   - Computes `n = Math.max(0, Math.min(5, Math.round(score)))`.
   - Renders five `<span>` dots in a row; the first `n` get the `filled` modifier class, the rest get the `empty` modifier class.
   - Wrapping element has `role="img"` and `aria-label={`Score: ${n} out of 5`}` so screen readers announce the value.
   - Dots use brand-green via Bootstrap utility (`bg-success`) for filled and a neutral border-only style for empty; size ~12 × 12 px with 4 px gap.
2. **`CandidateCard.tsx`**:
   - Props: `candidate: CandidateCardData`, `index: number` (for `Draggable`).
   - Render a `<Draggable draggableId={String(applicationId)} index={index}>` wrapping a `Card` with body containing `fullName` (h6) and `<ScoreDots score={candidate.averageScore} />`.
   - Apply `provided.draggableProps` and `provided.dragHandleProps` to the card root; cards are draggable from anywhere on the card (not a separate handle).
2. **`KanbanColumn.tsx`**:
   - Props: `step: InterviewStep`, `candidates: CandidateCardData[]`.
   - Render a `<Droppable droppableId={String(step.id)}>` wrapping a column container with a header (the step name) and the candidate cards.
   - Use `step.id` as the droppable id (numeric, stringified) so the drop handler in FE-004 can convert directly to the PUT body's `currentInterviewStep` field — no extra map lookup needed at drop time.
3. **Mobile responsive layout**:
   - Desktop (≥ 769 px): horizontal flex row, each column min-width 240 px, gap 16 px, the row scrolls horizontally if the position has more than ~4 steps.
   - Mobile (≤ 768 px): vertical stack, each column 100 % width, no horizontal scroll. Use either a CSS module with a media query or Bootstrap's responsive grid utilities (`d-md-flex flex-column flex-md-row`).
4. **Styling**: prefer Bootstrap utility classes for spacing/typography (consistent with `Positions.tsx`); use a small CSS module only for the responsive grid and column min-widths.

### Inputs / Outputs / Contracts

- `CandidateCard` props:
  ```ts
  type CandidateCardProps = {
    candidate: CandidateCardData;
    index: number;
  };
  ```
- `KanbanColumn` props:
  ```ts
  type KanbanColumnProps = {
    step: InterviewStep;
    candidates: CandidateCardData[];
  };
  ```

Components emit no events; they are pure presentational. Drag/drop events are picked up by the parent `<DragDropContext>` in FE-004.

### Dependencies

- FE-002 for the `CandidateCardData` and `InterviewStep` types.
- FE-001 for `@hello-pangea/dnd`.

### Task-Level Acceptance Criteria

- [ ] `ScoreDots` renders exactly 5 dots in row order; the first `Math.round(score)` are filled, the rest are empty (clamped to `[0, 5]`).
- [ ] `ScoreDots` exposes `aria-label="Score: N out of 5"` where `N` is the rounded-and-clamped integer.
- [ ] `CandidateCard` renders `fullName` and a `<ScoreDots>` wired to `candidate.averageScore`.
- [ ] `KanbanColumn` renders a header with `step.name` and a list of `CandidateCard`s wrapped in a `<Droppable>`.
- [ ] At ≤ 768 px viewport width (verified manually with DevTools), columns stack vertically at 100 % width.
- [ ] At ≥ 769 px, columns render in a horizontal flex row with the documented min-width.
- [ ] No prop drilling to `apiClient` — the components are pure.

### Test Requirements

**Unit tests** (authored under QA-001):
- `ScoreDots`: `score=0` → 0 filled / 5 empty; `score=3` → 3 / 2; `score=4.4` → 4 / 1; `score=4.5` → 5 / 0 (rounds up via `Math.round`); `score=5` → 5 / 0; `score=6` → clamped to 5 / 0; `score=-1` → clamped to 0 / 5.
- `ScoreDots` exposes the documented `aria-label` for each of the cases above.
- `CandidateCard` renders the candidate name and a `ScoreDots` wired to `candidate.averageScore`.
- `KanbanColumn` renders `step.name` and one `CandidateCard` per candidate.

**Integration tests**: covered by FE-004's render-the-board test.

**End-to-end tests**: covered by QA-002 (mobile + desktop layout, manual).

**Manual testing / Regression scope**:
- DevTools responsive view at 360 / 768 / 1024 / 1440 — confirm stacking transitions cleanly.

### Non-Functional Requirements

- **Accessibility**: cards have `role="button"` (added by `@hello-pangea/dnd`'s `dragHandleProps`); keyboard focus ring visible (use Bootstrap's default focus styles, do not strip).
- **Bundle**: components are tree-shakeable named exports.

### Risks & Mitigations

- **Risk**: choosing CSS modules adds Webpack config friction in CRA. **Mitigation**: CRA supports `*.module.css` out of the box; no config change needed. If even that feels heavy, fall back to a plain `<style>` block in the column component.
- **Risk**: horizontal scroll on desktop is jarring if the position has many steps. **Mitigation**: out of scope for this story; flag as a follow-up if observed.

### Definition of Done

- [ ] All Task-Level Acceptance Criteria pass.
- [ ] Presentational components import only types and the DnD library — no `apiClient`, no `positionService` calls. Network access lives in the container only.
- [ ] Manual responsive check completed and documented in PR description.
- [ ] PR references this task ID.

---

## TASK-STORY-0001-FE-004

**Title**: Build `PositionKanban` page, wire routing, orchestrate optimistic updates

**Parent Story**: STORY-0001-Kanban-board-for-candidate-management

**Discipline**: Frontend

**Depends On**: TASK-STORY-0001-FE-002, TASK-STORY-0001-FE-003

**Blocks**: TASK-STORY-0001-QA-001, TASK-STORY-0001-QA-002

---

### Purpose

The container component that ties the story together: data fetch, loading/error/empty states, the `DragDropContext`, optimistic-update orchestration with rollback, the page header with back link, the error toast, and the `/positions/:id/kanban` route.

Fulfills AC 1, 2, 5, 7–17 (everything not delivered by the leaf components).

### Scope of Change

- **Create**: `frontend/src/components/kanban/PositionKanban.tsx`
- **Modify**: `frontend/src/App.js` — add the new route entry under `/positions/:id/kanban`.

### Where: Impacted Files, Components, Tables, Endpoints

- `frontend/src/components/kanban/PositionKanban.tsx` (new)
- `frontend/src/App.js` — add `<Route path="/positions/:id/kanban" element={<PositionKanban />} />`

Consumes:
- `frontend/src/services/positionService.ts` (FE-002)
- `frontend/src/components/kanban/{KanbanColumn,CandidateCard}.tsx` (FE-003)
- `react-bootstrap` `Spinner`, `Toast`, `ToastContainer`, `Button`
- `react-router-dom` `Link`, `useParams`, `useNavigate`

### Why: Rationale & Project Analysis Linkage

- *Story* § *Implementation Notes — State management* — local `useState`/`useReducer`, no global store.
- *Story* § *Implementation Notes — Optimistic update pattern* — keep a previous-state snapshot on drag-start; restore on PUT failure; do not re-fetch the entire board on every move.
- *Story* § *AC 8 / AC 11* — same-column drop is a no-op, no API call.
- *Story* § *AC 13 — empty state on 404* — the controller throws "Position not found" → `getInterviewFlowByPosition` (`backend/src/presentation/controllers/positionController.ts:25`) returns `404` with `{ message: "Position not found", … }`. Detect via the exported `isNotFoundError(error)` from `apiClient.ts`, which checks `error instanceof ApiError && error.status === 404`.
- *Codebase audit* `docs/context/20-frontend.md` § *Routing* — `App.js` is where new routes go.

### How: Technical Approach & Implementation Steps

1. **State** (`useReducer` recommended for the move/rollback flow):
   ```ts
   type State =
     | { phase: 'loading' }
     | { phase: 'empty-404' }
     | { phase: 'error'; message: string }
     | { phase: 'ready'; board: PositionBoard; candidates: CandidateCardData[]; toast?: { message: string } };
   ```
2. **Initial fetch** (`useEffect` on mount, depends on `id`): run `fetchPositionBoard(id)` and `fetchPositionCandidates(id)` in parallel via `Promise.all`. On success, transition to `ready`. On failure, classify as `empty-404` if `err.response?.status === 404`, else `error`.
3. **Header**:
   - Back link: `<Link to="/positions" aria-label="Back to positions">` with a left-arrow icon (from `react-bootstrap-icons`, already a dep).
   - Title: `<h1>{board.positionName}</h1>`.
4. **Body** (when `phase === 'ready'`):
   - Wrap the columns in `<DragDropContext onDragEnd={handleDragEnd}>`.
   - Group candidates by step name → step id, render one `KanbanColumn` per step (sorted ascending — already done by FE-002).
5. **`handleDragEnd`** (the heart of the story):
   ```ts
   function handleDragEnd(result: DropResult) {
     const { source, destination, draggableId } = result;
     if (!destination) return;                                       // dropped outside
     if (destination.droppableId === source.droppableId) return;     // AC 11 — no-op
     const applicationId = Number(draggableId);
     const destStepId = Number(destination.droppableId);
     // 1. snapshot for rollback
     const prevCandidates = state.candidates;
     // 2. optimistic update
     dispatch({ type: 'OPTIMISTIC_MOVE', applicationId, destStepId, destStepName });
     // 3. PUT
     try {
       await moveCard({ candidateId, applicationId, destStepId });
     } catch (err) {
       dispatch({ type: 'ROLLBACK', candidates: prevCandidates,
                  toastMessage: 'Could not move candidate. Try again.' });
       console.warn('moveCard failed', err);
     }
   }
   ```
   - The `candidateId` is looked up from the in-memory candidate list (one map keyed by `applicationId`).
   - No retries — the user retries by dragging again.
6. **Loading state** (AC 12): centered `<Spinner animation="border" />` with a `<span className="visually-hidden">Loading board…</span>` and an adjacent visible label.
7. **404 / empty state** (AC 13): friendly message + the back link reused at full size.
8. **Error state** (AC 14): error message + `<Button onClick={retry}>Retry</Button>` that re-runs the initial fetch.
9. **Error toast** (AC 10): `<ToastContainer position="bottom-end">` rendered when `state.toast` is truthy; auto-dismisses after 4 s.
10. **Routing** (AC 1): add the new `<Route>` in `frontend/src/App.js`. Use `useParams<{ id: string }>()` inside `PositionKanban` to read the position id.

### Inputs / Outputs / Contracts

- Route param: `id: string` (numeric position id; cast with `Number(id)` and reject `NaN` early).
- No props.
- Calls into `positionService` only.

### Dependencies

- FE-002 must expose `fetchPositionBoard`, `fetchPositionCandidates`, `moveCard`, `buildStepIdByName`.
- FE-003 must export `KanbanColumn` and `CandidateCard`.

### Task-Level Acceptance Criteria

- [ ] Visiting `/positions/:id/kanban` mounts `PositionKanban` (AC 1).
- [ ] Header displays `positionName` and a back link with the documented `aria-label` (AC 2, AC 15).
- [ ] On first paint while either GET is in flight, the spinner with "Loading board…" label is shown (AC 12).
- [ ] When the interviewflow GET returns 404, the empty-state UI renders with the back link only (AC 13).
- [ ] When either GET fails for any other reason, an error UI with a Retry button is shown; clicking Retry re-fetches (AC 14).
- [ ] In the ready state, columns render sorted by `orderIndex` with cards in the matching column by name (AC 3, AC 5).
- [ ] Drag a card to a different column → UI updates immediately, PUT fires with `{ applicationId, currentInterviewStep: destStepId }` (AC 7, AC 8).
- [ ] On a 2xx PUT, the card stays in the new column (AC 9).
- [ ] On a non-2xx PUT or network error, the card animates back and a Toast appears; no retry is attempted (AC 10).
- [ ] Drop a card into its source column — no PUT is fired (AC 11).
- [ ] Keyboard drag (Tab → Space → arrows → Enter) successfully moves a card (AC 16, AC 17 — verified manually).

### Test Requirements

**Unit tests** (authored under QA-001):
- Reducer reducer-only test: `OPTIMISTIC_MOVE` then `ROLLBACK` returns the original state.
- `handleDragEnd` short-circuits when `destination` is null and when source/destination droppable ids are equal (no service call).

**Integration tests** (authored under QA-001):
- Mount the component with `global.fetch` mocked via `jest.spyOn`: assert spinner → ready, drag-drop fires `PUT` once, rollback on 500.

**End-to-end tests**: covered by QA-002 (browser, real server).

**Manual testing / Regression scope**:
- Click through the route from a fresh load.
- Touch-drag verified on a real device or DevTools touch emulation (AC 7).
- Keyboard drag verified (AC 16).
- DevTools "Network → Throttling: Offline" mid-drag triggers the rollback path (AC 10).
- Confirm `/positions` (the existing list page using mock data) is still reachable and renders (no regression).

### Non-Functional Requirements

- **Performance**: initial paint ≤ 1.5 s on a position with up to 100 candidates over a 4G profile (story NFR).
- **Drag interaction**: pickup-to-paint ≤ 100 ms; PUT round-trip ≤ 500 ms p95 on localhost.
- **Accessibility**: WCAG 2.1 AA — keyboard-focusable back link, draggable cards, visible focus, color contrast on column headers and score badges.
- **Observability**: `console.warn` on PUT failure, including HTTP status and source/destination column ids (no telemetry stack today, story constraint).

### Risks & Mitigations

- **Risk**: same step-name reused across two steps (data quirk) means cards land in the wrong column. **Mitigation**: `KanbanColumn`'s droppableId is the step **id** (FE-003), and the optimistic-move reducer keys cards by `applicationId`, not by step name — name collisions only matter when bucketing the **initial** dataset; if observed, surface a console warning.
- **Risk**: a user drags rapidly while a PUT is still in flight. **Mitigation**: lock drag during pending PUT (DnD library supports `isDropDisabled`); if locking is too jarring, accept the race and rely on last-write-wins (acceptable per story's "no real-time sync" out-of-scope note).
- **Risk**: route param `id` is non-numeric (`/positions/abc/kanban`). **Mitigation**: validate on mount; navigate to `/positions` if `Number.isNaN`.

### Definition of Done

- [ ] All Task-Level Acceptance Criteria pass.
- [ ] Manual smoke test recorded in the PR description (touch device, keyboard, error injection, mobile stacking).
- [ ] No `any` types except where third-party library types require it.
- [ ] PR references this task ID.
- [ ] `INDEX.md` caveat about the hard-coded API URL is reduced to legacy files only (per FE-001's plan).
