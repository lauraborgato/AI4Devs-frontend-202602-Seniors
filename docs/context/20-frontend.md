# Frontend

## Stack

- **Framework**: React 18.3 (`frontend/package.json:14-15`).
- **Language**: mixed TypeScript + JavaScript. Components like `App.js`, `AddCandidateForm.js`, `RecruiterDashboard.js`, `services/candidateService.js` are JS; `index.tsx`, `Positions.tsx`, `App.tsx` (unused) are TS. `tsconfig.json` is present at `frontend/tsconfig.json`.
- **Build tooling / runtime**: Create React App via `react-scripts 5.0.1` (`frontend/package.json:21`). Underlying bundler is webpack — no Vite/Turbopack.
- **Key libraries** (from `frontend/package.json:5-22`):
  - `react-router-dom ^6.23.1` — routing.
  - `bootstrap ^5.3.3`, `react-bootstrap ^2.10.2`, `react-bootstrap-icons ^1.11.4` — styling and UI primitives.
  - `react-datepicker ^6.9.0` — date input.
  - `dotenv ^16.4.5` — declared but unused in the frontend tree (CRA injects `REACT_APP_*` env vars itself).
  - `web-vitals ^2.1.4` — perf reporting via `reportWebVitals.ts`.
  - **HTTP calls** — the dominant pattern is the platform `fetch`, used in `frontend/src/components/FileUploader.js` and `frontend/src/components/AddCandidateForm.js`. New code uses `frontend/src/services/apiClient.ts` (`apiFetch<T>` + `ApiError`), which is a thin wrapper around `fetch` — no HTTP library is added. The lone `axios` import in `frontend/src/services/candidateService.js:1` is a legacy outlier (also undeclared in `package.json`); it works only as a transitive dep of `react-scripts` and should not be used by new code.
- **Testing**: `@testing-library/react ^13.4.0`, `@testing-library/jest-dom`, `@testing-library/user-event`, Jest via `react-scripts` (`frontend/package.json:6-9`). Note `npm test` invokes `jest --config jest.config.js` (`frontend/package.json:25`) but **`jest.config.js` is not present** in `frontend/` — running tests as configured will fail until that file is added or the script reverts to `react-scripts test`.

## Routing

- **Library**: `react-router-dom 6.23` (data routers not used; classic `<BrowserRouter>` API).
- **Definition**: `frontend/src/App.js` registers all routes inline. Three routes:
  - `/` → `RecruiterDashboard` (`frontend/src/components/RecruiterDashboard.js`)
  - `/add-candidate` → `AddCandidate` (alias for `AddCandidateForm`, `frontend/src/components/AddCandidateForm.js`)
  - `/positions` → `Positions` (`frontend/src/components/Positions.tsx`)
- **Guards / loaders**: none. No `loader`/`action` data router functions, no auth guard wrapper, no `redirect` calls.

## State management

- **Global store**: none. No Redux, Zustand, Jotai, MobX, or Context-based store in `frontend/src/`.
- **Server state**: none. No React Query / SWR / RTK Query — data is fetched ad-hoc via the platform `fetch` (`AddCandidateForm.js`, `FileUploader.js`, the new `services/apiClient.ts` + `services/positionService.ts` for STORY-0001) and component-local `useState`/`useEffect` / `useReducer`. The lone `axios` call in `candidateService.js` is the legacy outlier.
- **Local state**: plain React hooks (`useState`, `useEffect`).

## API client layer

Two coexisting modules — the new shared one is the standard going forward; the older one is kept as legacy.

- **`frontend/src/services/apiClient.ts`** *(standard for new code, introduced for STORY-0001)*:
  - Exports `API_BASE_URL` (read from `process.env.REACT_APP_API_BASE_URL`, defaulting to `http://localhost:3010`), `ApiError` class with `status` and `body`, `isNotFoundError(error)` type guard, and `apiFetch<T>(path, init?)` — a thin wrapper around the platform `fetch` that prepends the base URL, sets `Content-Type: application/json`, throws `ApiError` on non-2xx, returns parsed JSON on 2xx (or `undefined` on 204).
  - Domain modules consume this. Example: `frontend/src/services/positionService.ts` builds `fetchPositionBoard`, `fetchPositionCandidates`, `moveCard` on top of `apiFetch`.
- **`frontend/src/services/candidateService.js`** *(legacy outlier)*:
  - Uses `axios` (which is **not declared** in `package.json`; available only as a transitive dep of `react-scripts`). New code does not use this module.
  - Hard-coded `http://localhost:3010` at `candidateService.js:8` (`/upload`) and `:21` (`/candidates`).
  - Functions: `uploadCV(file)` — `POST /upload` multipart; `sendCandidateData(candidateData)` — `POST /candidates` JSON.
  - Error handling: `new Error('…', error.response.data)` — passes the server body as `Error`'s `cause`-style second arg, which `Error` silently ignores; the server-side detail is lost.
- **Retries / interceptors / auth header**: none in either module. Backend has no auth today; if a future story adds one, the token header is added inside `apiFetch` for the new module (single point of change) and migration of the legacy module is a separate cleanup.

## Forms & validation

- **Form library**: none. Forms are plain controlled React components (e.g. `AddCandidateForm.js`).
- **Schema layer**: none (no Zod, Yup, Valibot).
- **Date picker**: `react-datepicker ^6.9.0` (`frontend/package.json:13`).

## Common components

`frontend/src/components/` (4 components):

- `RecruiterDashboard.js` — landing-page dashboard for recruiters (route `/`).
- `AddCandidateForm.js` — candidate intake form (route `/add-candidate`).
- `FileUploader.js` — wraps `uploadCV` for the CV upload flow.
- `Positions.tsx` — positions listing (route `/positions`); the only TypeScript component in the directory.

There is no shared design-system folder (`ui/`, `primitives/`, etc.). React-Bootstrap supplies the buttons, modals, and form controls.

## UX/UI conventions

- **Styling**: Bootstrap 5.3 imported globally via `import 'bootstrap/dist/css/bootstrap.min.css'` in `frontend/src/App.js:2`. Components use the `react-bootstrap` component API.
- **Custom CSS**: `frontend/src/App.css` and `frontend/src/index.css` (CRA defaults, lightly customised).
- **Design tokens / theming**: none — colours and spacing come from default Bootstrap.
- **Layout primitives**: provided by `react-bootstrap` (`Container`, `Row`, `Col`).

## Accessibility & i18n

- **a11y patterns**: not explicitly addressed in code; relies on whatever Bootstrap and `react-bootstrap` provide out of the box.
- **i18n**: **Not found / Not applicable.** No `i18next`, `react-intl`, `vue-i18n` etc. Some user-facing copy is bilingual (Spanish + English) hard-coded into the JSX (e.g. `RecruiterDashboard.js`, `App.js` comments).

## Build tooling

- **Bundler**: webpack via `react-scripts 5.0.1`.
- **Dev server**: `npm start` runs `react-scripts start` on `http://localhost:3000` (`frontend/package.json:24`, `frontend/README.md`).
- **Production build**: `npm run build` (`frontend/package.json:25`) — outputs to `frontend/build/` (not present in tree).
- **Proxy**: not configured. The frontend hits the backend's absolute URL `http://localhost:3010` rather than going through a CRA proxy.
- **Env handling**: CRA convention — only variables prefixed `REACT_APP_*` are exposed to the bundle. None are referenced in `frontend/src/`, so the included `dotenv` dependency is dead weight.
- **Eject**: available via `npm run eject` (`frontend/package.json:27`) but not used.
- **Browserslist**: defined in `frontend/package.json:31-43` (production targets `>0.2%`, `not dead`, `not op_mini all`).

## Best practices & conventions

- **Folder structure**: flat under `frontend/src/`, with `components/`, `services/`, and `assets/`. No feature-folder grouping.
- **File naming**: `PascalCase.js`/`PascalCase.tsx` for components, `camelCase.js` for services.
- **Component pattern**: function components + hooks. No class components observed.
- **Mixed JS/TS**: net-new components should follow `Positions.tsx` (the TS example) rather than the older `.js` files. Migrating gradually requires renaming and adding props/return types.
- **Dead code**: `frontend/src/App.tsx` is the unused CRA template (the TS-styled `App.tsx` is imported by `index.tsx`'s sibling `App` resolution which picks up `App.js` first thanks to CRA's default resolver). Recommend deleting `App.tsx` once the team commits to one or the other.
