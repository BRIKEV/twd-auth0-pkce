# TWD Project Patterns

## Project Configuration

- **Framework**: React 19 + React Router 7
- **Vite base path**: /
- **Dev server port**: 5173
- **App URL**: http://localhost:5173
- **Dev command**: npm run dev
- **Default branch**: main
- **Entry point**: src/main.tsx
- **Public folder**: public/
- **Test location**: src/twd-test/, with JSON mocks in src/twd-test/mocks/
- **Type-check and build**: npm run build
- **Lint**: npm run lint (app and tests), npm run lint:twd (tests only)
- **Closing run**: full suite

TWD is wired through the `twd()` Vite plugin in `vite.config.ts` — there is no TWD code in `src/main.tsx`.

### Runner Commands

twd-cli drives its own headless browser and starts the app from `webServer` in `twd.config.json` (`npm run dev:ci -- --strictPort`) when `http://localhost:5173` is not already answering.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should render the list"
npx twd-cli run --test "should create" --test "should show the error"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should render the list"
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```typescript
import Sinon from "sinon";
import { beforeEach, describe, it } from "twd-js/runner";
import { expect, screenDom, twd, userEvent } from "twd-js";
import { mockNotes, signedIn, signedOut, unauthorized } from "./authUtils";
```

## Visit Paths

```typescript
await twd.visit("/");
await twd.visit("/account"); // ?tab=security, ?tab=sessions
await twd.visit("/login");
```

## Standard beforeEach

```typescript
beforeEach(() => {
  Sinon.restore(); // the stubbed session
  twd.clearRequestMockRules();
  dropDraft(userMock.sub); // only in account tests: the draft lives in sessionStorage
});
```

Do not call `sessionStorage.clear()`: TWD keeps its own state there. No other store or cache to reset: the data lives in component state, and `twd.visit()` leaves the current screen first.

The account panels stay mounted behind the tabs. Use role queries, which skip hidden elements: `findByText` finds text in a closed panel.

After saving, the app loads the list again. Mock the `GET` with the new data before the submit.

## Contract Validation

`twd.config.json` checks the mocks under `/api` against `contracts/api-3.0.json` in strict `error` mode. The spec describes `backend-service/routes`. 401 and 500 are the HTML error page of Express: set `responseHeaders: { "Content-Type": "text/html" }` in the mock. Other errors are JSON: `{ "error": "..." }`.

## API Service Types

Service/API types are located in: `src/api/` (axios client in `client.ts`, `notes.ts`)

Read files in this folder to understand endpoint URLs and response shapes when writing mock data.

## CSS / Component Library

- **Library**: Tailwind CSS 4 + shadcn/ui (`src/components/ui/`)
- **Docs**: https://ui.shadcn.com/docs/components

When writing tests, refer to library docs for correct ARIA roles and component structure.

## Third-Party Modules

"Test what you own, mock what you don't." These external modules should be stubbed in tests:

| Module | Import Pattern | Stub Strategy |
|--------|---------------|---------------|
| `@auth0/auth0-react` | `src/hooks/useAuth.ts` exports `{ useAuth }`; components call `Auth.useAuth()`, never `useAuth0()` | `signedIn()`, `signedOut()`, `checkingSession()` or `signedInWithoutToken()` from `src/twd-test/authUtils.ts`. Each one returns its stubs, to assert `loginWithRedirect` or `logout` |

Call the session helper before `twd.visit(...)`.

A session can end in two places. Cover both when a feature calls the API:

- Auth0 does not renew the token: `signedInWithoutToken()`. No request is made.
- The API refuses the token: spread `unauthorized` in the mock of the request.

`waitForRequest` returns the body, not the headers. To assert the token, `Sinon.spy(api, "get")`.

Use placeholder users (`auth0|marta`, `marta@example.com`), never a real tenant, client id or user id. `<Auth0Provider>` in `src/main.tsx` reads `VITE_AUTH0_*` (see `.env.example`); CI uses placeholders.

## Portals and Dialogs

Use `screenDomGlobal` instead of `screenDom` for elements rendered in portals (modals, dropdowns, tooltips):

```typescript
import { screenDomGlobal } from "twd-js";
const modal = screenDomGlobal.getByRole("dialog");
```
