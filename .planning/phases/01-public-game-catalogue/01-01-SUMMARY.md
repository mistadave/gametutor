---
phase: 01-public-game-catalogue
plan: 01
subsystem: database
tags: [supabase, postgres, rls, angular, resource, supabase-js, headless-chrome]

requires: []
provides:
  - "Local Supabase stack with closed sign-up and explicit grants"
  - "public.games with access rule and the 15 approved starting games"
  - "SupabaseService (lazy client from config.json) and GamesApi (one query, 10 s deadline)"
  - "Lazy /games route with a minimal page listing the game names"
  - "scripts/render.mjs: check of the built app in headless Chrome, foreign hosts included"
affects: [01-02, 01-03, 01-05, 01-09, 01-10, 01-12]

actuals:
  tokens: 13084
  tasks: 2
  commits: 2
plan_head_before: 98590dd111cc162cbe812ced28f0ab9dd78869ca
plan_head_after: 27cb52f080ebf8e2275bdaf88f72de3437e6d8bf

tech-stack:
  added:
    - "@supabase/supabase-js 2.121.0"
    - "supabase CLI 3.8.0 (dev, pinned)"
    - "@fontsource/jersey-10 6.0.0 (installed, not yet used)"
    - "@fontsource/atkinson-hyperlegible 6.0.0 (installed, not yet used)"
  patterns:
    - "Grants, row level security and policy in the same hand-written migration as the table"
    - "Client created on first use from config.json; supabase-js only behind lazy routes"
    - "Async reads through resource(); template order loading, error, value"

key-files:
  created:
    - supabase/config.jsonc
    - supabase/migrations/20261227120000_games.sql
    - public/config.json
    - src/app/core/supabase.service.ts
    - src/app/catalogue/index.ts
    - src/app/catalogue/data/games.api.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
    - scripts/render.mjs
  modified:
    - package.json
    - package-lock.json
    - tsconfig.json
    - angular.json
    - .gitignore
    - src/app/app-routing.module.ts

key-decisions:
  - "render.mjs fails when the network log holds no request started by the page, so the foreign-host check cannot pass without looking"
  - "render.mjs searches the visible body text (tags, scripts and comments removed), not the raw DOM"
  - "The three runtime packages keep npm's caret ranges; the lock file pins the approved versions"

requirements-completed: [CAT-01]

coverage:
  - id: D1
    description: "A visitor opens /games without an account and sees the names of the 15 starting games from the local database"
    requirement: "CAT-01"
    verification:
      - kind: e2e
        ref: "node scripts/render.mjs /games \"<name>\" for each of the 15 names"
        status: pass
    human_judgment: false
  - id: D2
    description: "Visitors read approved games only and cannot add or delete any; self-signup is refused"
    requirement: "CAT-01"
    verification:
      - kind: manual_procedural
        ref: "curl with the publishable key: select 200, insert 401/42501, delete 401/42501, signup 422 signup_disabled; no update request was sent"
        status: pass
    human_judgment: false
  - id: D3
    description: "Provider plus provider ID is unique, equal names are allowed, a name holds 1 to 200 characters"
    requirement: "CAT-01"
    verification:
      - kind: manual_procedural
        ref: "psql transaction, rolled back: duplicate 23505, same name accepted, spaces-only 23514, 200 multi-byte accepted, 201 refused"
        status: pass
    human_judgment: true
    rationale: "A name made only of tabs or newlines is accepted, see 'Open point'"
  - id: D4
    description: "render.mjs passes only when the text is there and nothing came from a foreign host"
    verification:
      - kind: integration
        ref: "probe server: clean page passes; foreign image, fetch and redirect fail; missing text and missing CHROME_BIN fail"
        status: pass
    human_judgment: false

duration: 8 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 01: Walking Skeleton, database to browser Summary

**/games now lists the 15 real games, read from a local Supabase database through row level security, and a dependency-free headless Chrome script proves it on the built app.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-27T12:42:54Z
- **Completed:** 2026-12-27T12:50:23Z
- **Tasks:** 2
- **Files:** 15 changed

## Task Commits

1. **Task 1: Packages, local backend and runtime settings** - `c5a0822` (chore)
2. **Task 2: Visitor sees the 15 real games** - `27cb52f` (feat, tracer)

## Verification results

| Check | Result |
|-------|--------|
| `npx supabase status` | exit 0, stack left running |
| `npm run test:ci` | 12 of 12 passed (the existing tests; this plan adds none, plan 01-03 covers the data path) |
| `npm run build` | exit 0, `dist/gametutor/config.json` present, initial total 284.49 kB, supabase-js in a lazy chunk |
| `npx supabase db reset` and `db lint --schema public --fail-on warning` | exit 0, no schema errors |
| `node scripts/render.mjs /games "Elden Ring"` | PASS |
| `! node scripts/render.mjs /games "No game has this name"` | exit 0, render reported FAIL for the missing text |
| `npx supabase issues` | no issues (security, performance); health checks unavailable locally |
| Rows with status `approved` | 15 |
| `npx supabase db push` (run by the orchestrator, target: local stack 127.0.0.1:54322) | up to date, `db reset` had already applied the migration. No hosted project exists yet; the hosted push is plan 01-12 |
| Dead backend (`SUPABASE_URL=http://127.0.0.1:59999`) | page shows "Games can't be loaded" |

The tracer feedback gate (automated verify only, `end-of-phase` mode) was rerun after the commit and passed.

## Note for coding agents in tool output

`npx supabase init` printed the following. Nothing was done about it; the user decides.

> Try the new faster, lighter, parallel local stack. To use it in this project, run `SUPABASE_EXPERIMENTAL_STACK_ENABLED=1 supabase init --force`.
> That replaces supabase/config.jsonc, so only run it before you edit the file. Steps, limitations, and how to switch an edited config: https://supabase.com/docs/guides/local-development/running-multiple-local-projects
> Coding agents: offer this to the user and ask before changing supabase/config.jsonc.

`config.jsonc` was edited exactly as the plan asks.

## Decisions Made

See `key-decisions`. Otherwise the plan was followed as written.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] render.mjs rejects an unreadable or empty network log**
- **Found during:** Task 2
- **Issue:** If Chrome changed the log format, no request would match the page's origin and the foreign-host check would pass silently.
- **Fix:** A log with no request started by the page is a FAIL.
- **Files modified:** scripts/render.mjs
- **Committed in:** `27cb52f`

---

**Total deviations:** 1 auto-fixed (missing critical)
**Impact on plan:** None on scope.

## Open point

The name check uses `btrim`, which removes spaces only. A name made only of tabs or newlines is accepted, although the plan says a blank name is refused. The SQL was kept exactly as the plan orders. Nothing can write through the app in Phase 1. A stricter check is cheap as long as the migration has not been pushed to a hosted project (plan 01-12).

## Known limits

- `SupabaseService` shares one pending client promise. A second caller waiting on it is bound by the first caller's abort signal for the config.json request. There is one caller today.
- The local stack publishes ports 54321 to 54324 and 54327 on all network interfaces, with the CLI's public default keys. This is the CLI default and only matters on an untrusted network.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-02 and 01-03 can start: the local stack is running and `scripts/render.mjs` serves the build on its own free port. The old `view/` folder is no longer reachable and is removed in plan 01-09.

## Self-Check: PASSED

All created files exist and both task commits are ancestors of HEAD.
