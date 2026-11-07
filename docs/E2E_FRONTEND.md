# Frontend E2E workflow

The frontend E2E suite uses Playwright against the real Rust API and its dedicated PostgreSQL
E2E database. Angular runs on `http://localhost:4200`, the API runs on
`http://localhost:3000/api`.

The backend database is destructive test infrastructure. Never point the E2E commands at a
development or production database.

## Prerequisites

- Frontend dependencies installed with `pnpm install`
- Playwright Chromium installed with `pnpm exec playwright install chromium`
- The server repository available with Rust, Cargo, Docker, and Compose v2
- Ports `3000`, `4200`, and `5433` available
- A local, untracked `.env.e2e` in this repository

## Step 1 — Configure the frontend

Copy `.env.e2e.example` to `.env.e2e`, then use the same account values configured in the server
repository:

```dotenv
E2E_BASE_URL=http://localhost:4200
E2E_API_URL=http://localhost:3000/api
E2E_USERNAME=e2e-driver
E2E_PASSWORD=<the local E2E password>
```

`.env.e2e` and generated authentication state under `playwright/.auth/` are ignored by Git.

## Step 2 — Prepare and start the backend

Run these commands from the server repository. Start the database once, prepare a fresh dataset
before every complete Playwright run, and leave the server running in its terminal:

```sh
cargo e2e-db-start
cargo e2e-prepare
cargo start-e2e
```

From another server terminal, readiness and the complete backend HTTP contract can be verified with:

```sh
cargo e2e-health
cargo e2e-smoke
```

The readiness endpoint is `http://localhost:3000/api/health/database`.

`cargo e2e-prepare` resets, migrates and seeds the dedicated E2E database. Run it before every
complete frontend suite because the session/setup mutation tests deliberately change and delete
their assigned fixtures. Follow the backend instructions if its server must be stopped before
preparing the database again.

## Step 3 — Run the frontend suite

Playwright starts and stops the Angular development server automatically. With the prepared backend
still running, execute from this repository:

```sh
pnpm e2e --project=guest-chromium --project=chromium
```

The `setup` project runs automatically as a dependency of `chromium`. It checks backend readiness,
logs in through the real UI, and writes the cookie state to `playwright/.auth/user.json`.

### Other useful commands

Authenticated Chromium tests and their setup dependency:
```sh
pnpm e2e --project=chromium
```

Guest tests only:
```sh
pnpm e2e --project=guest-chromium
```

Visible browser:
```sh
pnpm e2e:headed --project=chromium
```

Interactive runner and trace viewer:
```sh
pnpm e2e:ui
```

Open the latest HTML report:
```sh
pnpm e2e:report
```

Set `E2E_EXTERNAL_WEB_SERVER=true` only when Angular is already served separately. Otherwise,
Playwright owns the Angular process.

## Step 4 — Reset or clean up

The visibility, favorite and deletion scenarios modify their dedicated records. Before repeating
the complete suite, stop the backend server if required by its workflow, then prepare the database
and start the server again:

```sh
cargo e2e-prepare
cargo start-e2e
```

Run the frontend command from Step 3 after the backend becomes healthy.

When E2E work is finished, stop the backend process, then remove only the dedicated local E2E
database container and volume from the server repository:

```sh
cargo e2e-cleanup
```

## Suite organization

- `auth.setup.ts`: backend readiness, real UI login and reusable cookie state
- `guest.spec.ts`: protected-route redirect and invalid-login behavior
- `authentication.spec.ts`: guest-only redirects and logout behavior
- `dashboard.spec.ts`: seeded dashboard activity and navigation
- `session.spec.ts`: read-only session details, laps and analysis
- `setup.spec.ts`: read-only setup metadata and values
- `leaderboards.spec.ts`: category restoration, rankings, lap times and links
- `setup-comparison.spec.ts`: three-setup selection and matrix rendering
- `session-mutations.spec.ts`: visibility and deletion using dedicated session fixtures
- `setup-mutations.spec.ts`: favorite, visibility and deletion using dedicated setup fixtures

The suite currently uses one worker with parallel execution disabled. The backend fixtures are
shared and deterministic, so do not enable parallel workers until each worker has its own isolated
dataset.

The logout test starts with empty browser storage and performs its own login. Keep that isolation in
place: logging out the reusable session created by `auth.setup.ts` invalidates the cookie used by all
later authenticated tests.

## Seeded fixture ownership

Read-only and mutable tests use separate records. Stable identifiers are defined in
`e2e/fixtures/backend.ts`.

| Purpose            | Identifier                             |
| ------------------ | -------------------------------------- |
| Session detail     | `00000000-0000-4e2e-8000-000000000201` |
| Session visibility | `00000000-0000-4e2e-8000-000000000202` |
| Session deletion   | `00000000-0000-4e2e-8000-000000000203` |
| Setup detail       | `00000000-0000-4e2e-8000-000000000101` |
| Setup favorite     | `00000000-0000-4e2e-8000-000000000102` |
| Setup visibility   | `00000000-0000-4e2e-8000-000000000103` |
| Setup deletion     | `00000000-0000-4e2e-8000-000000000104` |

Do not reuse a mutation fixture in another destructive test.

## Debugging failures

Playwright retains screenshots, videos and traces for failures under `test-results/`. These files
are ignored by Git.

```sh
pnpm exec playwright show-trace test-results/<test>/trace.zip
pnpm e2e:report
```

If mutation tests fail after previously passing, reseed with `cargo e2e-prepare` before diagnosing
the frontend.

## Full local quality gate

After preparing the backend, the complete frontend verification is:

```sh
pnpm lint
pnpm test -- --watch=false --code-coverage
pnpm build
pnpm e2e --project=guest-chromium --project=chromium
```

## CI sequence

A combined CI job must keep PostgreSQL, the Rust server and Playwright in the same job or reachable
network namespace:

1. Start an isolated PostgreSQL service.
2. Generate the backend `.env.e2e` from protected CI variables.
3. Run `cargo e2e-check-safety` and `cargo e2e-prepare`.
4. Start `cargo start-e2e` and capture its log.
5. Wait with `cargo e2e-health`; optionally run `cargo e2e-smoke`.
6. Install frontend dependencies and Chromium.
7. Generate the frontend `.env.e2e` without printing its password.
8. Run `pnpm e2e --project=guest-chromium --project=chromium`.
9. Upload `playwright-report/`, `test-results/`, and the backend log on failure.
