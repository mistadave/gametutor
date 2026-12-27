---
phase: 01-public-game-catalogue
plan: 10
subsystem: ui
tags: [angular, search, filters, address-state, shared-ui, loading, error, accessibility, karma]

requires:
  - phase: 01-public-game-catalogue plan 03
    provides: "Game model, Constants, GameStore, EXAMPLE_GAMES, FakeGamesApi"
  - phase: 01-public-game-catalogue plan 07
    provides: "ButtonComponent, StatusMessageComponent"
  - phase: 01-public-game-catalogue plan 08
    provides: "game tiles, catalogue grid, GENRES and PLATFORMS"
  - phase: 01-public-game-catalogue plan 09
    provides: "scripts/check-architecture.mjs"
provides:
  - "Catalogue states: loading, failed with Reload games, empty, no match"
  - "Pure filter functions: GameFilter, normalise, filterGames, isFilterActive, offeredGenres, offeredPlatforms, readFilter, toQueryParams"
  - "Address parameters of /games: q, genre, platform"
  - "InputFieldComponent (app-input-field) and FilterButtonComponent (button[appFilterButton]) in shared/ui"
  - "FilterGroupComponent (app-filter-group) in the catalogue"
affects: [01-11, later phases with forms or filters]

actuals:
  tokens: 13360
  tasks: 3
  commits: 6
commits: 6
plan_head_before: 8ce23758f167920e452b2607bea2571a2468c205
plan_head_after: f540035243881e89d00dd98d00e441e46e2c1914

tech-stack:
  added: []
  patterns:
    - "The address is the only place of filter state: queryParamMap to signal, readFilter, computed; changes go back with replaceUrl and scroll 'manual'"
    - "Only readFilter and toQueryParams know the parameter names; values pass only if the generated Constants contain them"

key-files:
  created:
    - src/app/catalogue/model/filter-games.ts
    - src/app/catalogue/model/filter-games.spec.ts
    - src/app/shared/ui/input-field/input-field.component.ts
    - src/app/shared/ui/input-field/input-field.component.scss
    - src/app/shared/ui/input-field/input-field.component.spec.ts
    - src/app/shared/ui/filter-button/filter-button.component.ts
    - src/app/shared/ui/filter-button/filter-button.component.scss
    - src/app/shared/ui/filter-button/filter-button.component.spec.ts
    - src/app/catalogue/components/filter-group/filter-group.component.ts
    - src/app/catalogue/components/filter-group/filter-group.component.spec.ts
  modified:
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.scss
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts

key-decisions:
  - "Clear filters moves the focus to the search field, because its own button disappears"
  - "The genre filter counts a genre the app does not know as Other, as the tile labels it"

requirements-completed: [CAT-01, CAT-02, CAT-04]

coverage:
  - id: D1
    description: "Loading, failure and an empty catalogue are explained; Reload games runs the load again"
    requirement: "CAT-01"
    verification:
      - kind: unit
        ref: "catalogue-page.component.spec.ts#while there are no tiles to show"
        status: pass
      - kind: e2e
        ref: "SUPABASE_URL=http://127.0.0.1:59999 node scripts/render.mjs /games \"Games can't be loaded\""
        status: pass
      - kind: manual_procedural
        ref: "one-off headless Chrome script (not committed): silent backend showed the error after 9954 ms, Reload games showed tiles in the same document"
        status: pass
    human_judgment: false
  - id: D2
    description: "Search by part of the name, shared through the address, with result count and no-match message"
    requirement: "CAT-02"
    verification:
      - kind: unit
        ref: "filter-games.spec.ts; catalogue-page.component.spec.ts#search and address; input-field.component.spec.ts"
        status: pass
      - kind: e2e
        ref: "node scripts/render.mjs \"/games?q=zelda\" \"1 of 15 games\""
        status: pass
    human_judgment: false
  - id: D3
    description: "Genre and platform buttons combine with each other and with the search, and a shared address restores the view"
    requirement: "CAT-04"
    verification:
      - kind: unit
        ref: "catalogue-page.component.spec.ts#genre and platform filters; filter-group.component.spec.ts; filter-button.component.spec.ts"
        status: pass
      - kind: e2e
        ref: "node scripts/render.mjs \"/games?q=zelda&genre=adventure\" \"1 of 15 games\""
        status: pass
    human_judgment: false
  - id: D4
    description: "Keyboard use keeps a visible focus and the scroll position; buttons wrap at 320px; the pressed state is visible"
    requirement: "CAT-04"
    verification:
      - kind: manual_procedural
        ref: "one-off headless Chrome script on the built app (not committed): widths 1280, 640, 320, keyboard run, screenshots looked at by the executor"
        status: pass
    human_judgment: true
    rationale: "Focus feel and look in a real browser; the plan's human check on the Docker image is still open"
  - id: D5
    description: "A failed or timed-out load is never presented as an empty catalogue or an unknown game (prohibition)"
    verification:
      - kind: unit
        ref: "catalogue-page.component.spec.ts#says that the games cannot be loaded and offers to reload, without calling the catalogue empty; game-page.component.spec.ts"
        status: pass
    human_judgment: true
    rationale: "The plan marks this prohibition as verification by judgment"

duration: 5h 16min wall clock, of which about 5h was a pause between two commands
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 10: Search, filters and catalogue states Summary

**Visitors narrow the tiles by name, genre and platform, share the view as an address, and read a plain message with a way out when the catalogue is loading, unreachable, empty or has no match.**

## Performance

- **Duration:** 5h 16min wall clock. The clock jumped by about 5h between two commands in task 2; the work itself took a fraction of an hour.
- **Started:** 2026-12-27T13:50:18Z
- **Completed:** 2026-12-27T19:06Z
- **Tasks:** 3
- **Files:** 14 changed (10 created, 4 modified)

## Task Commits

1. **Task 1 (RED): loading, error and empty states** - `e66ebe7` (test)
2. **Task 1 (GREEN): explain loading, failure and emptiness, with reload** - `c3d56fd` (feat)
3. **Task 2 (RED): search and address** - `f2f542f` (test)
4. **Task 2 (GREEN): find games by part of the name** - `460a3a5` (feat)
5. **Task 3 (RED): genre and platform buttons** - `912cac5` (test)
6. **Task 3 (GREEN): filter with toggle buttons** - `f540035` (feat)

## TDD record

- **Task 1 RED:** `npm run test:ci`, exit 1, 5 of 91 failed. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for all five targets (loading, empty, error with reload, error to console, reload).
- **Task 1 GREEN:** 91 of 91.
- **Task 2 RED:** exit 1, 35 of 128 failed, against skeletons of the filter functions and the input field. `RED_EVIDENCE_OK` for six targets: normalise, filtering from the first character, readFilter, label of the input field, search field on the page, result count.
- **Passed at once in Task 2 RED:** "offers no search while there is nothing to search", which guards against adding too much.
- **Task 2 GREEN:** 128 of 128.
- **Task 3 RED:** exit 1, 17 of 148 failed. `RED_EVIDENCE_OK` for five targets: button type, group role, placement of the groups, pressed buttons of a shared address, offered values.
- **Passed at once in Task 3 RED:** the projected label and native click of the button, "ignores an unknown value in the address" and "empties search, genre and platform together" (task 2 had already built the functions and Clear filters).
- **Task 3 GREEN:** 148 of 148.
- **Semantic assessment:** every recorded target ran and failed on its planned assertion; no load, setup or compile fault.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-10/` (ignored by git).

## Verification results

All checks ran locally against the local Supabase stack.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 148 of 148 passed (Karma's 404 warnings for font files were there before) |
| `npm run build` | exit 0, no budget warning, initial total 292.06 kB, catalogue chunk 257.04 kB |
| `node scripts/check-architecture.mjs` | 55 files, 0 problems; also 0 problems before each implementation commit |
| `node --test scripts/check-architecture.test.mjs` | 36 of 36 |
| `SUPABASE_URL=http://127.0.0.1:59999 node scripts/render.mjs /games "Games can't be loaded"` | PASS |
| `node scripts/render.mjs "/games?q=zelda&genre=adventure" "1 of 15 games"` | PASS, no foreign host |
| `node scripts/render.mjs "/games?q=baldurs" "Baldur's Gate 3"` | PASS |
| `node scripts/render.mjs "/games?q=qqqq" "No games found"` | PASS |
| `filter-button.component.ts` binds `aria-pressed` | present |
| Built app at 1280, 640 and 320px | no sideways scrolling; genre symbols hidden at 320 only |
| Built app by keyboard | type "o", two genres, one platform, Clear filters: focus outline visible each time, scroll position and history length unchanged |
| Silent backend | error message after 9954 ms; Reload games shows tiles without reloading the page |
| Human check (`docker compose up`, http://localhost:8080/games) | not run: the plan places it after wave 4; 01-11 owns Docker Compose |
| Screen reader | not tried |

No migration changed, so no database push was needed. No package was installed.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Focus after Clear filters**
- **Found during:** Task 2
- **Issue:** The pressed "Clear filters" button disappears with the filters, so the focus fell back to the page. The human check expects a focus that stays visible.
- **Fix:** The page focuses the search field, without scrolling. Spec added.
- **Files modified:** catalogue-page.component.ts and its spec
- **Committed in:** `f2f542f`, `460a3a5`

**2. [Rule 1 - Bug] Unknown genres under "Other"**
- **Found during:** Task 2
- **Issue:** A genre the app does not know yet is labelled "Other" on the tile, so the "Other" button would have missed that game.
- **Fix:** The filter and the offered buttons map genres through `genreInfo`, like the tile. Spec added.
- **Committed in:** `f2f542f`, `460a3a5`

**Total deviations:** 2 auto-fixed. No scope creep.

The genre and platform parts of `filter-games.ts` and its spec were written in task 2, as the plan's task 2 asks, so task 3 did not touch them.

## To review in the end-of-phase check

- A game without platforms disappears as soon as any platform button is pressed (the plan's flagged assumption for CAT-04).
- "Clear filters" puts the cursor into the search field. On a phone this may open the keyboard; not tried on a device.

## Known limits

- A button offered only because the address selected it (no game has the value) disappears when released, and the focus then falls back to the page.
- The loading, empty and error boxes appear together with their `role`; some screen readers announce only later changes (noted in 01-07).

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plan 01-11 can use `GameStore.games.reload()` for "Reload game". The local Supabase stack is still running.

## Self-Check: PASSED

The created files exist, the six commits are ancestors of HEAD, and the changed files hold no stubs. No security surface beyond the plan's threat model.
