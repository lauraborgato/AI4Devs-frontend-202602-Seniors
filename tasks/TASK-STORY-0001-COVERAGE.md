# Coverage & Validation Report: STORY-0001

**Story**: [Kanban board for candidate management](../docs/context/use-stories/0001-Kanban-board-for-candidate-management.md)
**Total ACs**: 17
**Total tasks**: 6 (4 Frontend + 2 QA)
**Disciplines in scope**: Frontend, QA
**Disciplines explicitly out of scope**: Database, Backend, API, DevOps, Security, Observability, Documentation
*(Out-of-scope rationale below.)*

---

## Coverage Matrix

| AC # | Acceptance Criterion (paraphrased) | Implementing task(s) | Verifying task(s) | Disciplines |
| --- | --- | --- | --- | --- |
| 1 | `/positions/:id/kanban` renders the board | FE-004 | QA-001, QA-002 | Frontend, QA |
| 2 | Header shows `positionName` + back arrow to `/positions` | FE-002, FE-004 | QA-001 | Frontend, QA |
| 3 | One column per `interviewStep`, ordered by `orderIndex` | FE-002, FE-003, FE-004 | QA-001 | Frontend, QA |
| 4 | Cards render `fullName` + `averageScore` (formatted) | FE-003 | QA-001 | Frontend, QA |
| 5 | Card sits in column whose `name` matches `currentInterviewStep` (whitespace-trimmed) | FE-002, FE-004 | QA-001 | Frontend, QA |
| 6 | Mobile (≤ 768 px) — columns stack 100 % wide | FE-003, FE-004 | QA-002 | Frontend, QA |
| 7 | Mouse / touch drag-and-drop between columns | FE-004 | QA-002 | Frontend, QA |
| 8 | Drop fires `PUT /candidates/:id` with `{applicationId, currentInterviewStep:destStepId}` | FE-002, FE-004 | QA-001 | Frontend, QA |
| 9 | 2xx PUT keeps optimistic state | FE-004 | QA-001 | Frontend, QA |
| 10 | Non-2xx / network error: card animates back, toast, no retries | FE-004 | QA-001, QA-002 | Frontend, QA |
| 11 | Same-column drop = no-op, no API call | FE-004 | QA-001 | Frontend, QA |
| 12 | First-paint loading spinner with "Loading board…" label | FE-004 | QA-001 | Frontend, QA |
| 13 | 404 on interviewflow → empty state with back link | FE-004 | QA-001, QA-002 | Frontend, QA |
| 14 | Other GET failure → error state + Retry button | FE-004 | QA-001, QA-002 | Frontend, QA |
| 15 | Back arrow has `aria-label="Back to positions"` | FE-004 | QA-002 | Frontend, QA |
| 16 | Cards keyboard-draggable (Tab / Space / arrows / Enter) | FE-001, FE-004 | QA-002 | Frontend, QA |
| 17 | DnD library announces moves to screen readers | FE-001, FE-004 | QA-002 | Frontend, QA |

**Coverage**: 17 / 17 ACs covered (**100 %**). Every AC has at least one implementing task and at least one verifying task.

### Cross-cutting deliverables (no AC ↔ task line, but tracked)

| Concern | Where it's handled | Source in story |
| --- | --- | --- |
| Pinning unit test for the double-wrapped wire shape | QA-001 | Story DoD; Workaround 1 |
| Introduce `REACT_APP_API_BASE_URL` (opportunistic tech-debt fix) | FE-001 | Story Implementation Notes; INDEX.md |
| `frontend/jest.config.js` repair (tooling prerequisite) | QA-001 | `docs/context/30-common.md` § Testing approach |
| `console.warn` on PUT failure (lightweight observability) | FE-004 | Story Observability section |

---

## Out-of-scope disciplines (justification)

Per the skill's selection rule, only generate files for disciplines the story actually impacts. The following do not get a file:

- **Database** — Story § *Data Model Changes*: "**None.** The existing Prisma schema already supports this story". Zero schema/migration work.
- **Backend** — Story § *Affected Systems & Domains*: "Backend — **no source changes**". The story explicitly absorbs all API mismatches in the frontend service module (Workarounds 1 + 2).
- **API / Contract** — Story § *API Contract Changes*: "**None.** The backend is left untouched". No endpoint added, modified, or versioned.
- **DevOps / Infrastructure** — No CI exists in the repo (`docs/context/30-common.md` § *CI/CD & deployment* — "Not found / Not applicable"). Course-environment story; no feature flag, no deploy. The single env-var addition is a one-line `.env.example` handled inside FE-001.
- **Security** — Story § *Security & Privacy*: "no new endpoint introduced, so no new attack surface". The board displays already-authorized recruiter data. Backend has no auth today, but adding auth is explicitly out of scope.
- **Observability** — Story § *Observability*: "Metrics / tracing: none — the frontend has no telemetry stack today and adding one is out of scope". The single `console.warn` line lives inside FE-004; not enough to justify a discipline file.
- **Documentation** — The only doc tweak is the `INDEX.md` rewording about hard-coded URLs, handled inside FE-001's DoD. No runbook, API reference, or user-facing docs needed for a course exercise.

---

## Task Dependency Graph

```
                                       ┌──────────────────────┐
                                       │ TASK-FE-001          │
                                       │ deps + apiClient     │
                                       └─────────┬────────────┘
                                                 │
                                                 ▼
                                       ┌──────────────────────┐
                                       │ TASK-FE-002          │
                                       │ positionService      │
                                       │ (unwrap + map + PUT) │
                                       └─────────┬────────────┘
                                                 │
                                                 ▼
                                       ┌──────────────────────┐
                                       │ TASK-FE-003          │
                                       │ Card + Column        │
                                       │ (presentational)     │
                                       └─────────┬────────────┘
                                                 │
                                                 ▼
                                       ┌──────────────────────┐
                                       │ TASK-FE-004          │
                                       │ PositionKanban page  │
                                       │ + routing wiring     │
                                       └─────────┬────────────┘
                                                 │
                                  ┌──────────────┴──────────────┐
                                  ▼                             ▼
                       ┌──────────────────────┐   ┌──────────────────────┐
                       │ TASK-QA-001          │   │ TASK-QA-002          │
                       │ Jest unit + integ    │   │ Manual + a11y        │
                       └──────────────────────┘   └──────────────────────┘
```

- **Strictly ordered chain**: FE-001 → FE-002 → FE-003 → FE-004
- **Parallel terminals**: QA-001 and QA-002 both depend on FE-004 and can run in parallel
- **No circular dependencies**

### Critical path

`FE-001 → FE-002 → FE-003 → FE-004 → QA-001` is the longest chain. QA-002 piggybacks on FE-004 in parallel with QA-001, so it does not extend the critical path.

---

## Validation Results

### Validation Level: deep

#### Basic Validation: ✅ Pass

- [x] All required sections present in every task (Header, Purpose, Scope, Where, Why, How, Inputs/Outputs, Dependencies, Acceptance Criteria, Test Requirements, NFRs, Risks & Mitigations, Definition of Done).
- [x] Task IDs follow `TASK-STORY-0001-[DISCIPLINE]-[SEQ]` naming.
- [x] Dependencies correctly specify other task IDs.
- [x] Coverage matrix includes all 17 ACs.

#### Deep Validation: ✅ Pass

- [x] Acceptance criteria are specific (no "should work" / "as needed" / "properly"). Each task-level AC names the file, function, observable behaviour, or HTTP code.
- [x] Project analysis references are explicit. Every task's *Why* section cites concrete documents and section anchors (`docs/context/20-frontend.md` § *Stack*, `backend/src/presentation/controllers/positionController.ts:22`, etc.) instead of "per analysis".
- [x] Task dependencies form correct ordering. Strictly DB → Backend → Frontend → QA is **vacuously satisfied** — DB and Backend are absent because they have no work; Frontend → QA ordering is preserved.
- [x] No circular dependencies. The graph above is a DAG.
- [x] Every AC covered. 17 / 17 in the matrix.
- [x] No out-of-scope tasks. Each task fulfills at least one AC or is a documented prerequisite (FE-001 unblocks the chain; QA-001 repairs the test runner so AC verification can run at all).
- [x] Discipline-specific enrichment rules followed:
  - **Frontend** — every task names affected screens/components, user-facing behaviour per AC, state and data flow, validation/error/empty/loading states, accessibility, responsiveness, and (where relevant) i18n. (i18n is acknowledged and explicitly deferred per the story's "English-only for this story" NFR.)
  - **QA** — QA-001 specifies test types and test cases mapped to ACs; QA-002 specifies environments, regression scope, and evidence capture.
- [x] Test requirements are testable, not vague. Every test names a function or DOM observable.
- [x] Risks have mitigations. Six risks identified across the six tasks; each has a concrete mitigation.
- [x] Definitions of Done are actionable checklists.

### Issues found and addressed

| # | Issue | Resolution |
| --- | --- | --- |
| 1 | Story body claims "all **18** acceptance criteria" in DoR/DoD — actual count is 17. | Cosmetic; not blocking. Recommend a one-character edit in the story file to change "18" → "17" on the next pass. |
| 2 | Frontend test runner is currently broken (`npm test` references missing `frontend/jest.config.js`). | Repaired as the first step of QA-001 — this is a hard prerequisite for any AC verification, so it precedes the actual test authoring within the same task. |
| 3 | The double-envelope unwrap is brittle. | Mitigated by the **pinning fixture test** in QA-001 with an explicit "DO NOT update without consulting Workaround 1" comment. |

### Issues remaining (not blocking)

- **Cosmetic AC count mismatch** in the story (17 vs "18") — pure documentation drift, recommend a follow-up edit.
- **No e2e framework** in the repo. QA-002 substitutes a manual test plan; if/when Cypress or Playwright is introduced, the manual checklist becomes a candidate for automation.

---

## Summary

This story is **start-ready** subject to the three remaining DoR items in the story file (DnD library approval, mockup review, NFR sign-off). The 6 tasks above cover every AC, are correctly ordered, and have no circular dependencies. The single highest-leverage task in the suite is **QA-001's pinning fixture test** — it is the only mechanism that protects the story against a future backend cleanup of the double-envelope bug.
