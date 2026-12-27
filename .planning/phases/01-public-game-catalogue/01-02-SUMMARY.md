---
phase: 01-public-game-catalogue
plan: 02
subsystem: infra
tags: [docker, nginx, compose, smoke-test, pgtap, supabase, rls, wsl2]

requires:
  - phase: 01-public-game-catalogue plan 01
    provides: "local Supabase stack, public.games with its access rule and seed, /games page, scripts/render.mjs"
provides:
  - "Image gametutor: the built app behind nginx, backend address and publishable key given at container start"
  - "compose.yaml (project gametutor, service portal, port 8080)"
  - "scripts/smoke.sh <base address>: ten PASS/FAIL checks as a visitor"
  - "pgTAP tests games_access and games_seed"
  - "Stricter name check: a name of only whitespace is refused"
affects: [01-03, 01-11, 01-12]

actuals:
  tokens: 4914
  tasks: 2
  commits: 3
plan_head_before: def079005468c3380e85d394a101c52aa1849f28
plan_head_after: fdc151061133eaa9ff67285cf2a5ae6b7d77fa4d

tech-stack:
  added:
    - "nginxinc/nginx-unprivileged:1.30-alpine (runtime image)"
    - "node:22-alpine (build stage)"
    - "pgTAP through supabase test db"
  patterns:
    - "Runtime settings: nginx answers /config.json from environment variables; only compose has defaults"
    - "Database tests run in their own transaction with zz- fixtures and roll back"

key-files:
  created:
    - Dockerfile
    - compose.yaml
    - .dockerignore
    - deploy/nginx/default.conf.template
    - scripts/smoke.sh
    - supabase/tests/database/games_access.test.sql
    - supabase/tests/database/games_seed.test.sql
  modified:
    - README.md
    - supabase/migrations/20261227120000_games.sql

key-decisions:
  - "The name check also requires name ~ '\\S'; the migration was edited in place because no hosted project has it yet"
  - "games_access also checks column privileges, which table_privs_are does not see"

requirements-completed: []  # REL-01 and CAT-01 are shared with unfinished plans and stay open

coverage:
  - id: D1
    description: "The whole portal runs from its Docker image next to the local stack and opens direct links"
    requirement: "REL-01"
    verification:
      - kind: e2e
        ref: "docker compose up --build --detach --wait && bash scripts/smoke.sh http://localhost:8080"
        status: pass
    human_judgment: false
  - id: D2
    description: "One image serves any backend; without the two variables it refuses to start"
    verification:
      - kind: integration
        ref: "docker run with other values shows them in /config.json; docker run without them exits 1"
        status: pass
    human_judgment: false
  - id: D3
    description: "Windows reaches the portal and the local backend through WSL2"
    verification:
      - kind: integration
        ref: "/mnt/c/Windows/System32/curl.exe against localhost:8080/games/elden-ring and 127.0.0.1:54321"
        status: pass
    human_judgment: true
    rationale: "Only HTTP requests with Windows curl.exe; no Windows browser was opened"
  - id: D4
    description: "Visitors and signed-in users read approved games only and change nothing"
    requirement: "CAT-01"
    verification:
      - kind: integration
        ref: "npx supabase test db (games_access.test.sql)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The 15 starting games have the approved sources, genres and platforms"
    requirement: "CAT-01"
    verification:
      - kind: integration
        ref: "npx supabase test db (games_seed.test.sql)"
        status: pass
    human_judgment: false
  - id: D6
    description: "README sections 'Run the whole portal locally' and 'Database'"
    verification: []
    human_judgment: true
    rationale: "The steps were not followed from a fresh clone (no host npm ci or supabase start in this plan)"

duration: 6 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 02: Docker image and access tests Summary

**The portal runs from an nginx image that takes its backend settings at start, a smoke test checks any address, and 24 pgTAP tests show that visitors read approved games only and change nothing.**

## Performance

- **Duration:** about 6 min
- **Started:** 2026-12-27T12:52:29Z
- **Completed:** 2026-12-27T12:58Z
- **Tasks:** 2 (plus one fix ordered by the orchestrator)
- **Files:** 9 changed

## Task Commits

1. **Task 1: The portal runs from its Docker image and opens direct links** - `c389079` (feat)
2. **Task 2: Tests prove that strangers read approved games only and change nothing** - `04da4ad` (test)
3. **Orchestrator addition: refuse a name made only of whitespace** - `fdc1510` (fix)

## Assumptions settled

- **A4 (the Dockerfile builds):** holds. The image built and served the app without changes to the planned layout.
- **A5 (Windows reaches app and stack through WSL2):** holds for HTTP. Windows `curl.exe` got both addresses. A Windows browser was not opened.

## Verification results

| Check | Result |
|-------|--------|
| `docker compose up --build --detach --wait` | exit 0, container healthy |
| `bash scripts/smoke.sh http://localhost:8080` | 10 PASS, exit 0 (rerun after the fix and database reset) |
| Smoke test against a dead address | 10 FAIL, exit 1 |
| Smoke test against the machine's network address | only the loopback check FAILs, as it should with the local defaults |
| Windows `curl.exe`, portal and backend | exit 0 |
| `docker run --rm gametutor` without variables | exit 1, `unknown "supabase_url" variable` |
| Image started with other values | `/config.json` shows them |
| `npx supabase db reset` | exit 0, edited migration applied |
| `npx supabase db push --yes` (blocking schema gate) | `Target: local stack (127.0.0.1:54322)`, up to date; no hosted project touched |
| `npx supabase test db` | 24 of 24 passed, both files listed |
| Tests against weakened rules (insert grant, column grant, open policy, row level security off, changed platform), rolled back | each turns a named test red |
| Rows with a `zz-` slug afterwards | 0 (15 approved games) |
| `npx supabase db lint --schema public --fail-on warning` | no schema errors |
| `npx supabase issues` | no issues; health checks unavailable locally |
| `npm run test:ci` | 12 of 12 passed |

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A game name of only tabs or newlines was accepted (ordered by the orchestrator)**
- **Found during:** plan 01-01, listed there as "Open point"
- **Issue:** `btrim` strips spaces only, although plan 01-01 requires that a blank name is refused.
- **Fix:** The name check keeps the 1 to 200 character rule and adds `name ~ '\S'`. In this database `\S` also rejects Unicode spaces such as the non-breaking space. The migration was edited in place, with no second migration.
- **Files modified:** supabase/migrations/20261227120000_games.sql, supabase/tests/database/games_access.test.sql
- **Verification:** the tab-only and newline-only tests failed before the change and pass after it. The 200 and 201 character multibyte cases were already part of Task 2.
- **Committed in:** `fdc1510`

**2. [Rule 2 - Missing Critical] Column grants were not covered**
- **Found during:** Task 2
- **Issue:** `table_privs_are` checks table privileges only, so a later `grant update (name)` would pass it.
- **Fix:** One more test reads `information_schema.column_privileges`.
- **Committed in:** `04da4ad`

---

**Total deviations:** 2 (1 bug, 1 missing critical)
**Impact on plan:** None on scope. 01-RESEARCH.md still shows the old name check.

## Issues Encountered

None.

## Known limits

- Compose publishes port 8080 on all network interfaces, so that other devices can reach the portal.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

The portal container was stopped with `docker compose down` after verification; the Supabase stack is still running. Plan 01-11 can repeat the smoke test on the merged state.

## Self-Check: PASSED

All created files exist and the three commits are ancestors of HEAD (checked after writing).
