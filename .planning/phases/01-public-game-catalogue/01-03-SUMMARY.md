---
phase: 01-public-game-catalogue
plan: 03
subsystem: ui
tags: [angular, supabase-js, resource, router, karma, typescript, generated-types]

requires:
  - phase: 01-public-game-catalogue plan 01
    provides: "local Supabase stack, public.games, SupabaseService, GamesApi, lazy /games route, scripts/render.mjs"
provides:
  - "Generated database types (Database, Constants) and the Game model"
  - "Path aliases @core/* and @shared/* in the app build and in the tests"
  - "GameStore: the games, loaded once and shared by all pages"
  - "Route /games/:slug with a minimal game page"
  - "EXAMPLE_GAMES and FakeGamesApi for catalogue specs"
affects: [01-08, 01-10, 01-11]

actuals:
  tokens: 7588
  tasks: 2
  commits: 3
plan_head_before: 9c39b240decbda8992d63ee2a5196a571274e217
plan_head_after: 291db247d6b02265b1d8122193a3d94dfa3a0795

tech-stack:
  added: []
  patterns:
    - "Pages read from a root store; only the store calls the data service"
    - "Component specs replace GamesApi with FakeGamesApi and call detectChanges after whenStable"
    - "Service specs use a real supabase-js client with a replaced fetch"

key-files:
  created:
    - src/app/core/database.types.ts
    - src/app/core/supabase.service.spec.ts
    - src/app/catalogue/model/game.ts
    - src/app/catalogue/data/games.api.spec.ts
    - src/app/catalogue/data/games.testing.ts
    - src/app/catalogue/data/game.store.ts
    - src/app/catalogue/pages/game-page/game-page.component.ts
    - src/app/catalogue/pages/game-page/game-page.component.spec.ts
  modified:
    - tsconfig.json
    - tsconfig.app.json
    - src/app/core/supabase.service.ts
    - src/app/catalogue/index.ts
    - src/app/catalogue/data/games.api.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts

key-decisions:
  - "Names that differ only in upper and lower case count as equal and are ordered by slug (localeCompare with sensitivity 'accent')"
  - "database.types.ts is committed exactly as the CLI prints it, without a formatter"

requirements-completed: []  # CAT-07 and CAT-01 are shared with unfinished plans and stay open

coverage:
  - id: D1
    description: "Games arrive complete and typed, or the load fails after one deadline of 10 seconds"
    requirement: "CAT-01"
    verification:
      - kind: unit
        ref: "src/app/catalogue/data/games.api.spec.ts#GamesApi; src/app/core/supabase.service.spec.ts#SupabaseService"
        status: pass
    human_judgment: false
  - id: D2
    description: "Games are listed by name without regard to case, equal names by slug"
    requirement: "CAT-01"
    verification:
      - kind: unit
        ref: "src/app/catalogue/data/games.api.spec.ts#sorts games with the same name by slug, whatever their case"
        status: pass
    human_judgment: false
  - id: D3
    description: "A direct address or a click in the list opens one game; an unknown or differently cased slug says 'Game not found'"
    requirement: "CAT-07"
    verification:
      - kind: e2e
        ref: "node scripts/render.mjs /games/elden-ring, /games/no-such-game, /games/Elden-Ring"
        status: pass
      - kind: unit
        ref: "src/app/catalogue/pages/game-page/game-page.component.spec.ts"
        status: pass
    human_judgment: false

duration: 4 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 03: Typed game data and game addresses Summary

**Every game opens at /games/:slug, all pages share one typed store, and specs show that the data path ends in complete games or a failure within 10 seconds.**

## Performance

- **Duration:** about 4 min from the first change
- **Started:** 2026-12-27T13:00:04Z
- **Completed:** 2026-12-27T13:03Z
- **Tasks:** 2
- **Files:** 14 changed

## Task Commits

1. **Task 1 (RED): failing tests for the data path** - `932fccb` (test)
2. **Task 1 (GREEN): complete, typed games** - `c4c9930` (feat)
3. **Task 2: open a game by its own address** - `291db24` (feat)

## TDD record (Task 1)

- **RED:** `npm run test:ci`, exit 1, 2 failed and 22 passed. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for both targets:
  - `GamesApi#asks for the columns of a game and maps each row`: only `slug,name` was asked and the rows were not mapped.
  - `GamesApi#sorts games with the same name by slug, whatever their case`: got `portal-2, portal, portal-3`.
  - Semantic assessment: both tests ran and failed on their planned assertion; no load, setup or compile fault.
- **Passed at once in RED:** the other new tests (one client, retry after failure, config without address or key, abort, one request on 503, deadline). Plan 01-01 had already built this behaviour; no change to those parts was needed.
- **GREEN:** 25 of 25 passed.
- **REFACTOR:** none.
- **Evidence:** Karma has no report format the checker reads. A small JUnit reporter in `.gsd/tdd-evidence/01-03/` (ignored by git) wrote the results of the real run; no package was added.

## Verification results

| Check | Result |
|-------|--------|
| `npm run test:ci` | 30 of 30 passed |
| `npm run build` | exit 0, initial total 285.51 kB, supabase-js in the lazy chunk |
| `node scripts/render.mjs /games/elden-ring "Elden Ring"` | PASS |
| `node scripts/render.mjs /games/no-such-game "Game not found"` | PASS |
| `node scripts/render.mjs /games/Elden-Ring "Game not found"` | PASS |
| `node scripts/render.mjs /games "Elden Ring"` | PASS |
| Dead backend (`SUPABASE_URL=http://127.0.0.1:59999`), game page | shows "This game can't be loaded" |
| Opening from the list sends no second request | spec: the fake data service was called once |
| Docker image and smoke test | not run in this plan (plan 01-11) |

No migration changed, so no database push was needed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Spec for the game page**
- **Found during:** Task 2
- **Issue:** The acceptance criterion "no second request" and the loading and failure texts had no automated check.
- **Fix:** Added `game-page.component.spec.ts` with five tests. Plan 01-11 lists the same file and can extend or replace it.
- **Committed in:** `291db24`

---

**Total deviations:** 1 auto-fixed (missing critical)
**Impact on plan:** None on scope.

## Known limits

- The store keeps a failed load until the browser page is reloaded. "Reload games" comes with plan 01-10.
- The game page sets no title of its own yet, and shows only the name. Plan 01-11 builds the full page.
- `SupabaseService` still shares one pending client promise, bound by the first caller's abort signal (noted in 01-01).
- The specs print a supabase-js warning about several GoTrue clients; it has no effect on the results.

## Note from tool output

`npx supabase gen types` suggested formatting the file with `npx oxfmt`. That would fetch a package the plan does not approve, so it was not run.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-08, 01-10 and 01-11 have the model, the store and the example games. The local Supabase stack is still running.

## Self-Check: PASSED

All listed files exist and the three task commits are ancestors of HEAD.
