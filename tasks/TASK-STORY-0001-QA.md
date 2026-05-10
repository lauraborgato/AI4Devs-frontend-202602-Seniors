# Tasks for STORY-0001: Kanban board for candidate management

**Discipline**: QA / Testing
**Total Tasks**: 2
**Coverage**: AC 1–17 (full story, via unit + manual paths)

Story file: [`docs/context/use-stories/0001-Kanban-board-for-candidate-management.md`](../docs/context/use-stories/0001-Kanban-board-for-candidate-management.md)

---

## TASK-STORY-0001-QA-001

**Title**: Author Jest unit + integration tests for the kanban data layer and container

**Parent Story**: STORY-0001-Kanban-board-for-candidate-management

**Discipline**: QA / Testing

**Depends On**: TASK-STORY-0001-FE-002, TASK-STORY-0001-FE-003, TASK-STORY-0001-FE-004

**Blocks**: None (final task in the chain)

---

### Purpose

Author the automated test suite that locks in the story's correctness contract — most importantly the **double-envelope pinning fixture**, which is the early-warning system for the day someone fixes the backend's wire-format bug. Without that test, the kanban silently breaks on the next backend cleanup PR.

Fulfills (in part) every AC by giving each one a test.

### Scope of Change

- **Create**: `frontend/jest.config.js` — the missing config file referenced by `frontend/package.json:25` (`jest --config jest.config.js`). The package.json `test` script stays unchanged; this task only makes it actually runnable. The config uses only libraries already shipped via `react-scripts 5.0.1` (jest, `babel-jest`, `babel-preset-react-app`, `jest-environment-jsdom`) plus the directly-declared `@testing-library/*` deps. **No new npm dependencies are introduced.**
- **Create**: `frontend/jest.setup.ts` — single-line setup: `import '@testing-library/jest-dom';`. Wired in via `setupFilesAfterEach` in `jest.config.js`.
- **Create**: `frontend/__mocks__/styleMock.js` — `module.exports = {};` — used by `jest.config.js`'s `moduleNameMapper` to neutralise CSS imports during tests (zero-dep alternative to `identity-obj-proxy`).
- **Create**: `frontend/src/services/__tests__/positionService.test.ts`
- **Create**: `frontend/src/components/kanban/__tests__/ScoreDots.test.tsx`
- **Create**: `frontend/src/components/kanban/__tests__/CandidateCard.test.tsx`
- **Create**: `frontend/src/components/kanban/__tests__/KanbanColumn.test.tsx`
- **Create**: `frontend/src/components/kanban/__tests__/PositionKanban.test.tsx`
- **Create**: `frontend/src/services/__tests__/fixtures/interviewflow-double-wrapped.json` — the frozen wire-shape fixture.

### Where: Impacted Files, Components, Tables, Endpoints

See *Scope of Change* — all under `frontend/src/...` and a new top-level `frontend/jest.config.js`.

### Why: Rationale & Project Analysis Linkage

- *Story* § *DoD* — explicit DoD item: "Unit test in place that pins the current double-wrapped shape of `GET /position/:id/interviewflow` — fails loudly if the backend ever flattens the response."
- *Story* § *Implementation Notes — Double-envelope* — the unwrap is the most fragile part of the story; the test is the early-warning system.
- *Codebase audit* `docs/context/30-common.md` § *Testing approach* — flags that the frontend test script is currently broken (references missing `jest.config.js`). Fixing that is a prerequisite for any frontend test in this repo.
- *Codebase audit* `docs/context/20-frontend.md` § *Testing* — `@testing-library/react` and `@testing-library/jest-dom` are already in `frontend/package.json:6-9`; no new test deps needed.

### How: Technical Approach & Implementation Steps

1. **Repair the test runner.** The `test` script in `frontend/package.json:25` already says `"jest --config jest.config.js"`. Keep it. The fix is to **create the missing config file** the script points at, using only libraries shipped transitively by `react-scripts` (no new deps).

   Create `frontend/jest.config.js`:
   ```js
   module.exports = {
     testEnvironment: 'jsdom',
     setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
     transform: {
       '^.+\\.(ts|tsx|js|jsx)$': ['babel-jest', { presets: ['react-app'] }],
     },
     moduleNameMapper: {
       '\\.(css|less|scss)$': '<rootDir>/__mocks__/styleMock.js',
     },
     testMatch: ['<rootDir>/src/**/__tests__/**/*.test.[jt]s?(x)'],
   };
   ```

   Create `frontend/jest.setup.ts`:
   ```ts
   import '@testing-library/jest-dom';
   ```

   Create `frontend/__mocks__/styleMock.js`:
   ```js
   module.exports = {};
   ```

   Verify `CI=true npm test` from `frontend/` runs to completion. Until any tests are authored, expect "No tests found" with exit 0 — proves the config is loadable and the runner starts clean. Then add the suites below.
2. **Pinning fixture** (`fixtures/interviewflow-double-wrapped.json`) — exact shape currently emitted by `backend/src/presentation/controllers/positionController.ts:22`:
   ```json
   {
     "interviewFlow": {
       "positionName": "Senior backend engineer",
       "interviewFlow": {
         "id": 1,
         "description": "Standard development interview process",
         "interviewSteps": [
           {"id": 1, "interviewFlowId": 1, "interviewTypeId": 1, "name": "Initial Screening", "orderIndex": 1},
           {"id": 2, "interviewFlowId": 1, "interviewTypeId": 2, "name": "Technical Interview", "orderIndex": 2},
           {"id": 3, "interviewFlowId": 1, "interviewTypeId": 3, "name": "Manager Interview", "orderIndex": 3}
         ]
       }
     }
   }
   ```
3. **`positionService.test.ts`** — mock `global.fetch` via `jest.spyOn(global, 'fetch')` and have it resolve `Response`-shaped objects (`{ ok: true, status: 200, json: async () => fixture }`). Restore the spy in `afterEach`.
   - `fetchPositionBoard` against the frozen double-wrapped fixture → result equals `{ positionName: "Senior backend engineer", interviewSteps: [...] }` flat. **This is the pinning test.**
   - Steps with tied `orderIndex` are returned in input order (stable sort).
   - `fetchPositionCandidates` trims whitespace on `currentInterviewStep` (feed `" Technical Interview "`).
   - `moveCard({candidateId:7, applicationId:42, destStepId:3})` calls `fetch` with URL ending in `/candidates/7`, `init.method === 'PUT'`, and `JSON.parse(init.body)` equal to `{applicationId:"42", currentInterviewStep:"3"}` — both stringified.
   - When `fetch` resolves with `{ ok: false, status: 404 }`, `apiFetch` throws an `ApiError` whose `status` is `404`; `isNotFoundError` returns `true` for it.
   - `buildStepIdByName` returns the expected `Map`; `Map.get("Unknown")` is `undefined`.
4. **`ScoreDots.test.tsx`** — pure component, no DnD context needed:
   - For each input `score`, render and assert that the wrapper `aria-label` matches `"Score: N out of 5"` with `N = Math.max(0, Math.min(5, Math.round(score)))`.
   - Cases: `0` → 0/5; `3` → 3/5; `4.4` → 4/5; `4.5` → 5/5 (rounds up); `5` → 5/5; `6` → clamped to 5/5; `-1` → clamped to 0/5.
   - For at least one filled and one empty case, assert the count of dots carrying the `filled` modifier class via `getAllByRole`/`getAllByTestId`.
5. **`CandidateCard.test.tsx`** — render under a `<DragDropContext>` wrapper helper:
   - Renders the candidate's name (text-content assertion).
   - Wraps a `ScoreDots` whose `aria-label` reflects `candidate.averageScore`.
6. **`KanbanColumn.test.tsx`** — render under both `<DragDropContext>` and `<Droppable>` placeholders (use `react-beautiful-dnd`-style test helpers from `@hello-pangea/dnd` README):
   - Renders header with `step.name`.
   - Renders one `CandidateCard` per candidate.
7. **`PositionKanban.test.tsx`** — full integration with `apiClient` mocked:
   - **Loading state**: while promises pending, finds the spinner with the "Loading board…" label.
   - **Ready state**: after both GETs resolve, renders one column per step and one card per candidate.
   - **404 path**: `global.fetch` resolves the interviewflow GET with `{ ok: false, status: 404 }` → `apiFetch` throws an `ApiError`, the container detects it via `isNotFoundError`, and the empty-state UI with back link renders; no retry button.
   - **Error path**: the candidates GET rejects with a 500 → error UI with Retry button; clicking Retry re-runs the GETs.
   - **Optimistic move + rollback**: simulate a `DropResult` to `handleDragEnd` (or fire the keyboard drag interaction). With `the mocked `fetch` PUT` resolved → card stays in destination. With `the mocked `fetch` PUT` rejected → card returns to source column AND a `Toast` appears.
   - **Same-column no-op**: `handleDragEnd` with equal source/destination droppable ids → `the mocked `fetch` PUT` is **not** called.
   - **`destination` null**: dropped outside any droppable → `the mocked `fetch` PUT` is **not** called.

### Inputs / Outputs / Contracts

- New jest config produces a working `npm test` command.
- All new test files follow the React Testing Library convention (`screen.getByRole`, `userEvent`).
- Fixtures are JSON, not inline literals, so a future reader can spot the wire shape at a glance.

### Dependencies

- FE-002 (the data layer being tested), FE-003, FE-004 must be merged first.
- No new npm dependencies (`@testing-library/*` and `jest` are already in `frontend/package.json`).

### Task-Level Acceptance Criteria

- [ ] `npm test -- --watchAll=false` runs to completion with **all** new suites passing.
- [ ] The fixture-based pinning test for `fetchPositionBoard` is named `pins the current double-wrapped wire shape` (or equivalent) and fails — by design — if the fixture is flattened to a single envelope.
- [ ] All 17 ACs from the story are covered by at least one assertion across these test files (cross-checked in COVERAGE.md).
- [ ] No test uses `done()`-style callbacks or sleeps; every async assertion uses `findBy*` / `waitFor`.
- [ ] No `any` casts in test files; the typed contracts from FE-002 are used directly.

### Test Requirements

This task **is** the test requirements for the story. Beyond the file checklist above:

**Unit tests**: covered (positionService).

**Integration tests**: covered (PositionKanban with `global.fetch` mocked via `jest.spyOn`).

**End-to-end tests**: out of scope for this task; covered by QA-002.

**Manual testing / Regression scope**:
- After this task lands, run `npm test` against the existing backend test suite (`cd backend && npm test`) to confirm no cross-package breakage. Backend tests are independent of the frontend (different jest configs) but worth a sanity run since the story references `findOneByPositionCandidateId` semantics.

### Non-Functional Requirements

- **Test runtime**: full new suite completes in ≤ 30 s on CI-like hardware.
- **Determinism**: no time-based assertions (use `jest.useFakeTimers` for the 4 s toast auto-dismiss).
- **Isolation**: each test cleans up after itself (`afterEach`); no shared module state.

### Risks & Mitigations

- **Risk**: hand-rolling jest config for CRA is fiddly and a wrong config breaks every test silently. **Mitigation**: keep the config minimal and lean on what `react-scripts 5.0.1` already ships transitively (`jest`, `babel-jest`, `babel-preset-react-app`, `jest-environment-jsdom`). Validate by running `CI=true npm test` first with **no** test files — the expected output is "No tests found" with exit 0, which proves the config is loadable. Only then add the suites.
- **Risk**: `@hello-pangea/dnd` interactions are notoriously hard to test. **Mitigation**: bypass the library by calling `handleDragEnd` directly with a synthetic `DropResult` for unit tests; reserve real DnD for QA-002 (manual). The library's repo provides a `DragDropContext` test wrapper; use it where a real render is required.
- **Risk**: the pinning test gets "fixed" along with the backend in the same PR, defeating its purpose. **Mitigation**: prominent comment block above the test — "DO NOT update this fixture without consulting STORY-0001 §Workaround 1" — and make the test name explicit about *why* it pins.

### Definition of Done

- [ ] All Task-Level Acceptance Criteria pass.
- [ ] `npm test` is no longer broken in `frontend/`.
- [ ] All new test files are reviewed.
- [ ] PR references this task ID.

---

## TASK-STORY-0001-QA-002

**Title**: Manual + cross-cutting test plan: touch DnD, keyboard a11y, mobile stacking, error injection

**Parent Story**: STORY-0001-Kanban-board-for-candidate-management

**Discipline**: QA / Testing

**Depends On**: TASK-STORY-0001-FE-004

**Blocks**: None

---

### Purpose

Cover the parts of the story that automated tests cannot reasonably cover: real touch input on a mobile device, real keyboard a11y across the DnD library's live region, real responsive layout transitions, and real error injection via the browser's network throttling. These are the highest-confidence checks before the story is considered done.

Fulfills AC 6 (mobile), AC 7 (touch), AC 10 (rollback under real failure), AC 15–17 (a11y).

### Scope of Change

- **Create**: `tasks/TASK-STORY-0001-QA-002-test-plan.md` (or equivalent in the team's QA tool) — the executable test plan referenced below.

This task does not change source code.

### Where: Impacted Files, Components, Tables, Endpoints

- A new QA artifact at `tasks/TASK-STORY-0001-QA-002-test-plan.md`. Optional: capture findings in the PR description if the team prefers ephemeral evidence.

### Why: Rationale & Project Analysis Linkage

- *Story* § *DoD* — explicit DoD items for "manual smoke test on a touch device", "manual a11y test (keyboard-only drag)", "optimistic-rollback path is verified by stubbing a 500 response".
- *Story* § *Acceptance Criteria* — AC 6, 7, 16, 17 are inherently device/UA-specific and need a human to verify.
- *Codebase audit* `docs/context/30-common.md` § *Testing approach* — there is no e2e framework configured (no Cypress, no Playwright). Adding one is out of scope; manual coverage is the pragmatic substitute.

### How: Technical Approach & Implementation Steps

1. **Set up test data.** The repo has no seed script (`docs/context/30-common.md` flags this — `npm run prisma:generate` exists but no seed). Use **Prisma Studio** as the canonical path:
   ```bash
   cd backend && npx prisma studio          # opens http://localhost:5555
   ```
   Then, in this order, create one row of each (each form's required fields are inferred from `backend/prisma/schema.prisma`):
   1. `Company` — `name` only.
   2. `InterviewFlow` — `description`.
   3. `InterviewType` — three rows (e.g. "Initial Screening", "Technical Interview", "Manager Interview"); each only needs `name`.
   4. `InterviewStep` — three rows tied to the flow + one type each, with `orderIndex` 1, 2, 3.
   5. `Position` — required: `companyId`, `interviewFlowId`, `title`, `description`, `location`, `jobDescription`. Defaults handle the rest. Note the `id` — that's the URL parameter for the kanban (`/positions/<id>/kanban`).
   6. `Candidate` — at least 3 rows (`firstName`, `lastName`, unique `email`).
   7. `Application` — three rows linking each candidate to the position; `applicationDate` = today; `currentInterviewStep` = 1, 2, 3 respectively (so each column starts with one card). Capture each `Application.id` — those are the `applicationId` values the PUT will carry.
   8. *(Optional)* `Interview` — add 1–2 rows per Application with `score: 1..5` so cards display non-zero average scores.

   Repeatability: dump the inserted rows to a SQL file once it's working, so the next run can `psql -f` it. **Alternative**: if SQL is faster than clicking, hand-write a `tasks/sample-seed.sql` and `psql $DATABASE_URL -f tasks/sample-seed.sql` instead — same result.
2. **Author the test plan** as a numbered checklist (see *Task-Level Acceptance Criteria* below).
3. **Execute on each environment**:
   - Desktop Chrome (latest), 1440 × 900.
   - Desktop Safari (latest), 1440 × 900.
   - Mobile (real iPhone or Android, or DevTools touch emulation): iPhone 12 viewport (390 × 844).
   - Tablet at 768 × 1024 — verify the breakpoint flips.
4. **Capture evidence**: screenshots or screen recording for each AC; attach to the PR.

### Inputs / Outputs / Contracts

- Inputs: a running dev environment (`docker-compose up && cd backend && npm run dev && cd frontend && npm start`) and a seeded position.
- Outputs: a completed checklist with pass/fail and evidence per item.

### Dependencies

- FE-004 deployed to a runnable dev environment.
- A seeded position in the database (the `Positions.tsx` page uses mock data; confirm the new kanban route is hit by URL with a real position id from the seeded DB).

### Task-Level Acceptance Criteria

- [ ] **AC 6** — open the kanban at 360 × 800 viewport (DevTools "iPhone SE"); columns stack vertically, each at 100% width; cards within columns render unchanged.
- [ ] **AC 6** — at 768 × 1024, columns are still stacked (the breakpoint is `≤ 768 px`).
- [ ] **AC 6** — at 769 × 1024, columns appear in a horizontal row.
- [ ] **AC 7** — on a touch device (or emulation), long-press a card and drag it to another column; the card moves and the API fires.
- [ ] **AC 10** — open DevTools → Network → Throttling → "Offline"; drag a card; the card animates back to its source column and a toast appears; restoring the network does not auto-retry.
- [ ] **AC 10** — repeat with a stubbed 500 response (use Chrome's Local Overrides or a Charles/mitmproxy rule on `PUT /candidates/:id`); same outcome as the offline case.
- [ ] **AC 11** — drop a card into its source column; the Network tab confirms no PUT is made.
- [ ] **AC 13** — visit `/positions/9999/kanban` (or any non-existent id); the empty-state UI with the back link renders.
- [ ] **AC 14** — stop the backend (`docker-compose stop` or kill the dev process); reload the kanban; the error UI with Retry button appears; restart the backend; clicking Retry re-fetches and the board renders.
- [ ] **AC 15** — keyboard-`Tab` to the back arrow; a screen reader announces "Back to positions" (verified with VoiceOver on macOS or NVDA on Windows).
- [ ] **AC 16** — `Tab` to a card, `Space` to lift, arrow-keys to choose a column, `Enter` to drop. The card moves; the PUT fires.
- [ ] **AC 17** — during the keyboard drag in the previous step, screen reader announces the drag start, target column changes, and drop (verify VoiceOver or NVDA narration).
- [ ] **No regression** — `/`, `/add-candidate`, `/positions` all still load (existing pages).
- [ ] Evidence captured for each item (screenshot or short screen recording) and attached to the PR.

### Test Requirements

This task **is** the manual test layer. No additional automated tests authored here.

**Manual testing / Regression scope**: see Task-Level ACs above.

### Non-Functional Requirements

- **Performance during drag**: subjective check that pickup-to-paint feels under ~100 ms; flag if perceptibly laggy.
- **Accessibility**: each AC labelled "AC 15", "AC 16", "AC 17" must be tested with an actual screen reader, not just by reading the DOM.

### Risks & Mitigations

- **Risk**: the team has no real touch device available. **Mitigation**: DevTools touch emulation is acceptable for AC 7 in a course environment, but the test plan must note "emulation" vs "real device".
- **Risk**: the seeded backend has no positions or no candidates, masking layout bugs. **Mitigation**: the prerequisite "set up test data" step is explicit; the tester confirms the data shape before starting.
- **Risk**: VoiceOver / NVDA learning curve for testers unfamiliar with screen readers. **Mitigation**: link the WebAIM quick-start guides in the test plan; pair-test the first run if needed.

### Definition of Done

- [ ] Every Task-Level Acceptance Criterion is checked off with attached evidence.
- [ ] A short summary of findings (any AC failures, any non-AC issues observed) is added to the story PR description.
- [ ] Any defects found are filed against this story (not as separate stories) before the story is marked Done.
- [ ] PR references this task ID.
