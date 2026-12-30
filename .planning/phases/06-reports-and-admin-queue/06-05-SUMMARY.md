---
phase: 06-reports-and-admin-queue
plan: "05"
subsystem: ui
tags: [angular, catalogue, visibility, admin, signals, browser-tests]

requires:
  - phase: 06-reports-and-admin-queue
    provides: admin_hidden_games, admin_hidden_game, admin_hidden_game_links, admin_set_game_hidden
provides:
  - "Visibility control of the admin in the catalogue (Public games, Hidden games), kept in the address"
  - "Hide game and Show game on the game page, with a confirmation for hiding"
  - "Admin-only tutorial read for hidden games; Game.id and GamesApi calls for hidden games"
affects: [06-07, 06-08]

actuals:
  tokens: 44000
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: 73f323e4f838d02db838cd59afd523716714ca2f
plan_head_after: 2212087b404bcfb9f5ece2212d1a5871cc6f5941
commits: 2

tech-stack:
  added: []
  patterns:
    - "A privileged resource is keyed by the admin id and the view or game, apart from the shared GameStore"
    - "Page state of a write is a linkedSignal of admin id and slug, so late answers and lost roles change nothing"

key-files:
  created:
    - tests/browser/game-visibility.test.mjs
  modified:
    - src/app/catalogue/data/games.api.ts
    - src/app/catalogue/model/game.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
    - src/app/catalogue/pages/game-page/game-page.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/data/links.api.ts

key-decisions:
  - "Game has an id, and the public read selects it, as admin_set_game_hidden takes it"
  - "The view is the query parameter view=hidden, so Back to games restores it with the filters"
  - "Hidden tiles show no link count and the hidden view has no Sort by, as the public counts and rankings leave hidden games out"
  - "On a hidden game nobody adds, votes or reports; the admin keeps Remove link and Restore link, which the database allows"
  - "While a hide is on its way, the safe button of the dialog reads Close, as in the delete dialog"

requirements-completed: []  # CAT-08 is shared with later plans

coverage:
  - id: D1
    description: "The admin switches between public and hidden games, with loading, empty and retry states"
    requirement: CAT-08
    verification:
      - kind: unit
        ref: "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts#the views of the admin"
        status: pass
      - kind: e2e
        ref: "tests/browser/game-visibility.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Hide and show on the game page: confirmation, failure and retry, status, focus and announcement"
    requirement: CAT-08
    verification:
      - kind: unit
        ref: "src/app/catalogue/pages/game-page/game-page.component.spec.ts#visibility of a game"
        status: pass
      - kind: e2e
        ref: "tests/browser/game-visibility.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Visitors and members get no hidden game or action; role loss and late answers leave nothing behind"
    requirement: CAT-08
    verification:
      - kind: unit
        ref: "game-page.component.spec.ts#visibility of a game and catalogue-page.component.spec.ts#the views of the admin"
        status: pass
      - kind: e2e
        ref: "tests/browser/game-visibility.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Layout of the Visibility control, status line and dialog at 320px and 200% zoom"
    verification: []
    human_judgment: true
    rationale: "Looks are not tested automatically"

duration: 8min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 05: Game visibility in the portal Summary

**The admin lists hidden games in the catalogue and hides or shows a game from its page, while everybody else sees the public catalogue only.**

## Performance

- **Duration:** about 8 min
- **Completed:** 2026-12-30T09:14:33Z
- **Tasks:** 2 of 2

## Accomplishments

- A Visibility control with Public games and Hidden games, reachable in every state of the list.
- Hide game (confirmed) and Show game on the game page, with the focus and an announcement after the change.
- A hidden game shows its retained tutorials to the admin through `admin_hidden_game_links`.

## Task Commits

1. **Task 1: Add the hidden games view to the catalogue** - `11b0e7c` (feat)
2. **Task 2: Expose Hide game and Show game on the detail** - `2212087` (feat)

Both were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` has counted none.

## Verification

- `npm run test:ci -- --include="src/app/catalogue/**/*.spec.ts"`: 51 of 51
- `npm run test:ci -- --include=".../game-page.component.spec.ts"`: 14 of 14
- `npm run test:ci` (all): 456 of 456
- `node scripts/check-architecture.mjs`: 216 files, 0 problems
- `npm run build`: succeeded
- `node --test tests/browser/game-visibility.test.mjs`: 1 of 1
- All browser tests, `node --test --test-concurrency=1 'tests/browser/*.test.mjs'`: 13 of 14; the one failure is described below
- `node --test tests/integration/game-visibility.test.mjs tests/integration/tutorials.test.mjs`: 6 of 6
- Not run: the rest of `npm run test:stack` and `npx supabase test db` (no database change)

No migration in this plan.

## Deviations from Plan

**1. [Rule 3 - Blocking] Files beyond the plan's list**
- `links/data/links.api.ts` got `hiddenGameLinks` and the tutorials template its conditions, as the admin-only tutorial path needs both.
- `catalogue/model/game.ts` got `id`, so `games.testing.ts` and two spec fixtures changed; the game page got styles for the status line.
- **Commits:** `11b0e7c`, `2212087`

**Impact:** No change in scope.

## Issues Encountered

- `tests/browser/invite.test.mjs` fails (also when run alone): "Copy link" does not appear. The local edge runtime is not served; a request to `/functions/v1/invite-member` without any app code answers 503 "name resolution failed". Not changed by this plan, and not re-checked with the function served.

## Known Stubs

None.

## Next Plan Readiness

- CAT-08 stays open until the later plans that declare it are done.
- "My links" and the proposal history can still link to a hidden game; a member then gets "Game not found".
- Before the phase is verified, serve the edge functions and run `tests/browser/invite.test.mjs` again.

## Self-Check: PASSED
