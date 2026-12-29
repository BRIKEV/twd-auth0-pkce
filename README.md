# TWD + Auth0 PKCE: a mini tutorial

A small app for private notes, built with React and the [Auth0 React SDK](https://github.com/auth0/auth0-react) (Authorization Code flow with PKCE), and tested with [TWD (Test While Developing)](https://twd.dev/). Use it to see how to test an app whose access token comes from an SDK, one step at a time.

![TWD sidebar next to a React app that signs in with the Auth0 PKCE SDK: a test revokes a session from the account page, and then all fifteen tests run, including three expired sessions that end on the login page](docs/twd-sidebar.gif)

Those are real tests, clicking through the real app in the browser. There is no Auth0 tenant and no backend running: the tests stub one hook and TWD mocks every request.

| Step | What you get |
|---|---|
| [1. Watch tests in the browser](#1-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [2. Read a test](#2-read-a-test) | Choose a user, mock the API, use the page, check the result |
| [3. Test an app that uses the Auth0 SDK](#3-test-an-app-that-uses-the-auth0-sdk) | Signed in, signed out and expired, and what this does not prove |
| [4. Run them headlessly](#4-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [5. Contract testing](#5-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [6. Code coverage](#6-code-coverage) | Which lines your tests never reach |
| [7. Video of a test](#7-video-of-a-test) | A clip for whoever reviews your pull request |
| [8. All of it in CI](#8-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The TWD sidebar is on the left.

You need no `.env` file and no backend to run the tests. To sign in for real, see [Use the app by hand](#use-the-app-by-hand).

## 1. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`src/twd-test/app.twd.test.ts`](src/twd-test/app.twd.test.ts) and save. The page reloads with your change, ready to run again.

All it takes is one plugin in [`vite.config.ts`](vite.config.ts), and it only runs in the dev server:

```ts
twd({
  testFilePattern: '/**/*.twd.test.ts',
  search: true, // filter box
  pace: true, // speed selector
}),
```

## 2. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `app.twd.test.ts`:

```ts
it("should add a note", async () => {
  // 1. Be someone, and mock the API, always before the visit
  signedIn();
  await mockNotes(); // GET /api/notes answers with an empty list
  await twd.mockRequest("createNote", {
    method: "POST",
    url: "/api/notes",
    response: noteCreatedMock,
    status: 201,
  });

  // 2. Use the page as a person would
  await twd.visit("/");
  await userEvent.type(await screenDom.findByLabelText("Title"), "Rotate the API keys");
  await userEvent.click(await screenDom.findByRole("button", { name: "Add note" }));

  // 3. Check what happened
  const rule = await twd.waitForRequest("createNote");
  expect(rule.request).to.deep.equal({ title: "Rotate the API keys", content: "" });
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 3. Test an app that uses the Auth0 SDK

### Login state is a hook

Here the browser does the login. The SDK redirects to Auth0, exchanges the code for tokens and gives the app `isAuthenticated`, `user` and `getAccessTokenSilently()`. None of that is a request to our API that TWD could mock, so the tests replace the hook.

For that, components never import `useAuth0`. They go through [`src/hooks/useAuth.ts`](src/hooks/useAuth.ts), which exports an object. A test cannot replace a named export of an ES module, but it can replace a property of an object:

```ts
Sinon.stub(authSession, "useAuth").returns({
  isAuthenticated: true,
  isLoading: false,
  user: userMock,
  getAccessTokenSilently: Sinon.stub().resolves("fake-token"),
  loginWithRedirect: Sinon.stub().resolves(),
  logout: Sinon.stub().resolves(),
});
```

[`src/twd-test/authUtils.ts`](src/twd-test/authUtils.ts) wraps this in `signedIn()`, `signedOut()` and `checkingSession()`. Call one of them before `twd.visit()`, and `Sinon.restore()` in `beforeEach`, so no test inherits the user of the one before.

### A session can end in two places

| What happens | How the test does it | Requests to the API |
|---|---|---|
| Auth0 does not renew the token | `getAccessTokenSilently` rejects with `login_required` | None |
| The API refuses the token | The mock of `GET /api/notes` answers 401 | One |

An app that only looks for a 401 misses the first case. Both end on the login page with a message that explains why.

Logging in again loads the whole page, so React state and router state are lost. If the session expires while you save your profile, the app keeps your changes in `sessionStorage` and brings them back after the login. A test in [`account.twd.test.ts`](src/twd-test/account.twd.test.ts) follows that path. Storage outlives a test, so `beforeEach` clears it too.

![Two TWD tests in a React app with the Auth0 PKCE SDK: a session expires while saving the profile and the changes come back after the login, and then a session is revoked from a table after a confirmation](docs/account-page.gif)

### Find what is on screen

The panels of the account page stay mounted behind the tabs, so `findByText` also finds text in a closed panel. Look for the panel by role, which skips hidden elements:

```ts
twd.should(await findByRole("tabpanel", { name: "Security" }), "contain.text", "Email and password");
```

### Check the token that was sent

`waitForRequest` gives you the body of a request, not its headers. To check the token, spy on the API client:

```ts
const get = Sinon.spy(api, "get");
// ...visit the page and wait for the notes...
expect(get.firstCall.args[1]?.headers).to.deep.equal({ Authorization: "Bearer fake-token" });
```

### What these tests do not prove

They prove what the app does with each answer. They do not prove that:

- The PKCE exchange works: the real SDK code behind `useAuth` does not run.
- The callback URL, client ID and audience are right in your Auth0 tenant.
- The token is renewed, or survives a page reload.
- The API accepts a real token. The tests in `backend-service` replace `checkJwt` too.

Check those with a real login against a test tenant.

### Which approach is this?

[twd-auth0](https://github.com/BRIKEV/twd-auth0) is a similar app with the login on the other side. This is what the code of each one does:

| | This repo | twd-auth0 |
|---|---|---|
| Who talks to Auth0 | The SDK, in the browser | The backend |
| What the browser holds | The access token | An HttpOnly session cookie |
| How the API knows the user | `Authorization: Bearer`, checked on every request | The session it looks up from the cookie |
| What the tests replace | The `useAuth` hook, and the API | Only the API |

This one fits a single-page app that calls an API which keeps no sessions. JavaScript in the page can use the token, so a script injected in the page could too. If you have a backend that can keep sessions and you want no token in the browser, look at the other one.

## 4. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the dev server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "go back to login"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser:

```sh
npm run lint:twd
```

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/api-3.0.json`](contracts/api-3.0.json), the OpenAPI spec of `backend-service`.

Try it. In [`src/twd-test/mocks/notes.json`](src/twd-test/mocks/notes.json), add a field to the note that the API does not have:

```diff
  "id": 1,
+ "pinned": true,
  "userId": "auth0|marta",
```

Run `npm run test:ci` again. The tests still pass, but the run now fails, with one of these for each time the mock was used:

```
MOCK ✗ GET /notes (200) — mock "getNotes" — in "Notes > should send the access token to the API"
  → response.notes[0].pinned: unexpected property "pinned"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/api-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

You will also see a warning (⚠) for the 204 of `DELETE /account/sessions/{id}`, which has no content to describe. It does not fail the run.

The errors are in the spec too. A 401 from this API is the HTML error page of Express, not JSON, so the mock sets `responseHeaders` to `text/html`.

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

If `npm run dev` is still running, stop it first. `twd-cli` would use that server, which has no coverage turned on.

Look at the uncovered lines, not at the branch percentage. React Compiler adds cache checks to every component, and those count as branches: `LoginButton.tsx` has no `if` and still shows 50%.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
npx twd-cli run --record --test "add a note"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#2](https://github.com/BRIKEV/twd-auth0-pkce/pull/2), which adds an account page.

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | Pushes and pull requests to `main` | Lints and runs the tests, comments the contract report on the pull request and prints the coverage |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

No secrets are needed. The `VITE_AUTH0_*` values in both workflows are placeholders.

## Use the app by hand

You need an Auth0 tenant with a single-page application and an API. In the application, add `http://localhost:5173` to the allowed callback, logout and web origin URLs.

Copy `.env.example` to `.env` in the root and in `backend-service`, and fill in your domain, client ID and audience. The audience is the identifier of the API and must be the same in both. Then:

```sh
npm install   # first: the backend uses a package from the root
cd backend-service
npm install
npm run db:push   # creates or updates the SQLite tables
npm run dev       # http://localhost:3000
```

And, in another terminal, `npm run dev` in the root.

The backend has its own tests: `npm test` in `backend-service`.

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
backend-service/         # Express API: validates the token, stores notes, profiles and sessions in SQLite
src/
├── api/                 # API client
├── components/          # Shell, notes, login and logout buttons, PrivateRoute
├── hooks/useAuth.ts     # The only door to the Auth0 SDK
├── hooks/useApiData.ts  # Loads data with the token, or goes to login
├── lib/session.ts       # Decides if an error means the session is over
├── lib/profileDraft.ts  # Keeps unsaved profile changes during a login
├── pages/               # Notes, account and login
└── twd-test/            # TWD tests, their mocks and the session helpers
twd.config.json          # twd-cli: dev server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds for production, without TWD or its service worker |
| `npm run preview` | Serves the production build |
| `npm run lint` | Lints the app and the tests |

## Learn more

- [TWD documentation](https://twd.dev/), with a page about [mocking modules](https://twd.dev/module-mocking)
- [Authorization Code flow with PKCE](https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce) in the Auth0 docs
- More examples: [Auth0 with a backend session](https://github.com/BRIKEV/twd-auth0), [React Router](https://github.com/BRIKEV/twd-react-router) and [Vue](https://github.com/BRIKEV/twd-vue-example)

This is a TWD example. It is not affiliated with Auth0.
