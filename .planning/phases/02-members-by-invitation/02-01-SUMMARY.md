---
phase: 02-members-by-invitation
plan: 01
subsystem: auth
tags: [supabase-auth, invite-link, rls, angular, chrome-devtools, tracer]

requires:
  - phase: 01-public-game-catalogue
    provides: Supabase client service, shared UI parts, render check, games migration
provides:
  - Members schema (accounts, pseudonym claims, profiles) with joining, admin role, refused email and fixed login
  - "npm run admin -- <email>" prints the admin's invite or recovery link
  - /join page that uses the one-time token only on the click
  - supabase-js loaded on first use, fixed session storage key
  - Browser driver, test helpers and serveBuild for the browser tests of the phase
affects: [02-02, 02-04, 02-05, 02-06, 02-08, 02-11, 02-12]

actuals:
  tokens: 11462
  tasks: 1
  commits: 1

plan_head_before: a2e3e3705dd1f296419fe1eccbacc20ad463df37
plan_head_after: 28ec8c11fcd6bcd16f1ab9b7f19ea1d3a745b8d9

tech-stack:
  added: []
  patterns:
    - All writes go through security definer functions; members get no write grant on any table
    - A page with two titles on one path sets the title itself, not the route
    - Browser tests use scripts/browser.mjs, no test package

key-files:
  created:
    - supabase/migrations/20261228100000_members.sql
    - scripts/stack.mjs
    - scripts/admin.mjs
    - scripts/serve-build.mjs
    - scripts/browser.mjs
    - src/app/account/index.ts
    - src/app/account/data/account-error.ts
    - src/app/account/data/account.api.ts
    - src/app/account/data/account.api.spec.ts
    - src/app/account/pages/join-page/
    - tests/integration/helpers.mjs
    - tests/browser/join.test.mjs
  modified:
    - supabase/config.jsonc
    - src/app/core/database.types.ts
    - src/app/core/supabase.service.ts
    - src/app/app.routes.ts
    - src/styles/tokens.scss
    - scripts/render.mjs
    - package.json

key-decisions:
  - "/join has no route title; the page sets 'Accept invitation' or 'Create your account', because removing the token is a navigation that would reset a route title"
  - "The token leaves the address bar only after success; a dead or unreachable link keeps it, so the retry works"
  - "No injection token for the 10 second limit, as plan 02-05 prescribes for later deadlines"

requirements-completed: []

duration: 4min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 01: Invite link from command to signed-in browser Summary

**`npm run admin` prints a one-time link; the `/join` page signs that person in on the click, with the members schema, refused email and fixed login already in the first migration.**

## Performance

- **Duration:** 4 min from the first edit (reading not included)
- **Completed:** 2026-12-27T21:27Z
- **Tasks:** 1
- **Commit:** `28ec8c1`

## Accomplishments

- The tracer works end to end: real command, real link, built app, headless Chrome, database row with role `admin`.
- Tracer verified end-to-end before closing the plan. Per the orchestrator the feedback gate was not a stop.
- `render.mjs` behaves as before with `serveBuild` moved out.

## Schema push (local)

`npx supabase db push --dry-run` before:

```
Target: local stack (127.0.0.1:54322)
DRY RUN: migrations will *not* be pushed to the database.
Would push these migrations:
 • 20261228100000_members.sql
```

`npx supabase db push --yes`:

```
Target: local stack (127.0.0.1:54322)
Applying migration 20261228100000_members.sql...
```

Then `npx supabase stop` and `start`. Before and after: 0 rows in `auth.users`, 15 games. The auth container has `GOTRUE_MAILER_OTP_EXP=86400`, `GOTRUE_PASSWORD_MIN_LENGTH=10`, the send email hook on and `GOTRUE_DISABLE_SIGNUP=true`.

## Verification

| Check | Result |
|-------|--------|
| `npx supabase db push` (local) | applied; dry run afterwards: "Local database is up to date" |
| `npx supabase db lint --schema public,private --fail-on warning` | no schema errors |
| `npx supabase test db` | 2 files, 26 tests, pass |
| `npm run test:ci` | 183 pass |
| `npm run build` | pass, initial 296.15 kB, no budget warning |
| `node --test tests/browser/join.test.mjs` | 1 pass, 0 fail (after fixing an ambiguous column in the test's own query) |
| `node scripts/render.mjs /games "Elden Ring"` | PASS |
| `node scripts/check-architecture.mjs` | 68 files, 0 problems |
| `npm run admin -- nonsense` | one line, exit 1 |

One-off check in the real browser, not kept in the repository: no token and unknown type show "This link is incomplete"; a made-up token and a used link show "This invite link no longer works"; a second link in the same tab starts again at step 1; the command run again for a confirmed, not yet joined account prints a `/join` recovery link that works; with the backend address broken the connection message shows and the button stays. The test accounts were deleted afterwards.

## Task Commits

1. **Task 1: The command creates a link, and the page accepts it** - `28ec8c1` (feat)

## Decisions Made

See `key-decisions`. The migration is the SQL of RESEARCH.md "Migration core" with the three differences of the plan.

## Deviations from Plan

**1. [Rule 2 - UI-SPEC] Token `--form-width` added now**
- **Issue:** The join page needs the form column of the UI-SPEC; plan 02-03 was to add the token.
- **Fix:** `--form-width: 24rem` added to `src/styles/tokens.scss` (not in the plan's file list).
- **For plan 02-03:** do not add it a second time.

Otherwise as written. The page title is set by the page, not the route (see `key-decisions`).

## Known Stubs

| Where | What | Resolved by |
|-------|------|-------------|
| `join-page.component.html`, step "accepted" | Only "Create your account" and the address; no password or pseudonym form | 02-06 |
| `scripts/admin.mjs` | Prints `/new-password#…` for a joined admin; that page does not exist yet | 02-11 |

## Notes for later plans

- Focus: the heading of a link problem does not take the focus yet (02-05 adds `focusHeading`, 02-06 uses it). The `h1` of step 2 does.
- A recovery link of an already joined account on `/join` still shows "Create your account"; 02-06 sends it to `/games`.
- Only `my_account` and the loading of the settings have the 10 second limit. `verifyOtp` has none until `withDeadline` (02-05, 02-06).
- If `verifyOtp` succeeds and `my_account` fails, the session is stored and the retry says the link no longer works. 02-06 covers it with the "joining" session.
- `auth.users` has its own `role` column: qualify `a.role` when joining `private.accounts`.
- The browser driver has `open`, `waitForText`, `click` (buttons and links), `js`, `close`. 02-06 adds typing and needs a way to tick a checkbox.
- Never compare a link or token with `assert.equal`: a failure prints the values.

## Before the user tries the link

The portal containers on 8080 and 8081 still run an old build without `/join`. Rebuild them (`docker compose up --build --detach --wait`) or replace the beginning of the link with the address of `ng serve`. The password form only arrives with plan 02-06.

## Next Phase Readiness

Plan 02-02 can test the protection of the links against strangers. The local stack is running.

## Self-Check: PASSED

The created files exist and `28ec8c1` is an ancestor of HEAD.
