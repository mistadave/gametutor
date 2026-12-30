---
phase: 06-reports-and-admin-queue
plan: "04"
subsystem: database
tags: [supabase, postgres, rls, rpc, pgtap, visibility, locking]

requires:
  - phase: 06-reports-and-admin-queue
    provides: report_link, admin_open_link_reports, admin_resolve_link_report and the lock order account, game, link, report
  - phase: 05-game-proposals
    provides: approved status, proposal history and lookup
provides:
  - games.is_hidden, apart from the proposal status, left out by the public policy and every public function
  - admin_hidden_games, admin_hidden_game, admin_hidden_game_links and admin_set_game_hidden
  - add_link, set_link_vote and report_link refuse a hidden game and wait for a hiding under way
affects: [06-05, 06-07, 06-08]

actuals:
  tokens: 28700
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: 119a0c85579088a0a678a83ca16d8cd4563c9068
plan_head_after: f310ccce5b605c2e2693be8e50a58651a6fc1c91
commits: 2

tech-stack:
  added: []
  patterns:
    - "A public read or contribution names status = 'approved' and not is_hidden"
    - "Contributions lock the game FOR SHARE before the link; hiding updates the game row and so waits"

key-files:
  created:
    - supabase/migrations/20261230100200_game_visibility.sql
    - supabase/tests/database/game_visibility.test.sql
    - tests/integration/game-visibility.test.mjs
  modified:
    - src/app/core/database.types.ts
    - supabase/tests/database/members_access.test.sql

key-decisions:
  - "admin_hidden_games and admin_hidden_game return the id and the catalogue columns; admin_hidden_game gives no row for a visible slug"
  - "admin_set_game_hidden returns nothing, is repeatable and answers no_such_game for a game that is not approved"
  - "admin_hidden_game_links has the shape of game_links, includes removed links and has can_vote false"
  - "A hidden game refuses contributions with the existing messages: no_such_game for add_link, no_such_link for votes and reports"
  - "update_link, delete_link, admin_remove_link, admin_restore_link and the reports queue still work for a hidden game"

requirements-completed: []  # CAT-08 and MOD-02 are shared with later plans and stay open

coverage:
  - id: D1
    description: "Only the live admin hides an approved game and lists or reads a hidden game"
    requirement: CAT-08
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/game_visibility.test.sql"
        status: pass
      - kind: integration
        ref: "tests/integration/game-visibility.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A hidden game is absent from the public table, tutorial, count, tag and ranking reads and refuses contributions"
    requirement: CAT-08
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/game_visibility.test.sql"
        status: pass
      - kind: integration
        ref: "tests/integration/game-visibility.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Showing the game brings back the same links and votes; own links, proposals and reports stay as they were"
    requirement: CAT-08
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/game_visibility.test.sql"
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 04: Game visibility in the database Summary

**The admin can hide an approved game from every public read and contribution and show it again with the same links and votes.**

## Performance

- **Duration:** about 4 min
- **Started:** 2026-12-30T08:59:09Z
- **Completed:** 2026-12-30T09:02:25Z
- **Tasks:** 2 of 2
- **Files changed:** 5

## Accomplishments

- A flag apart from the proposal status; the table policy and the public functions leave hidden games out, also for the admin.
- Four admin functions list, read, and set the visibility of hidden games.
- Adding, voting and reporting lock the game first, so they wait for a hiding under way and are then refused.

## Task Commits

1. **Task 1: Add the admin visibility contract and consistent public guards** - `87b4ad8` (feat)
2. **Task 2: Prove hidden-game transitions and compatible private history** - `f310ccc` (test)

Both were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` has counted none.

## Migration

`npx supabase db push` applied `20261230100200_game_visibility.sql` to the local stack. `npx supabase db push --dry-run` afterwards, and again after the last commit, reported "Local database is up to date". No reset, no hosted database.

## Verification

- `npx supabase test db supabase/tests/database/game_visibility.test.sql`: 31 of 31
- `node --test tests/integration/game-visibility.test.mjs`: 2 of 2
- `npx supabase test db`: 16 files, 391 tests passed
- `node --test` on the link-reports, links, tutorials and game-proposals integration files: 24 of 24
- `npm run test:ci`: 447 of 447
- `node scripts/check-architecture.mjs`: 216 files, 0 problems
- `npm run build`: succeeded
- Not run: the browser suites and the rest of `npm run test:stack`, the restore suite included

## Decisions Made

See `key-decisions`.

## Deviations from Plan

None in scope. The plan's integration test also covers contributions that wait for a hiding under way (T-06-08).

## Known Stubs

None.

## Next Plan Readiness

For plan 06-05:
- `admin_set_game_hidden(p_id, p_hidden)` takes the game id. The public `GamesApi.listGames` does not select `id` yet.
- The hidden reads raise `42501` for everybody but the live admin.
- A link in "My links" or in the proposal history can point to a hidden game, which the public detail does not find.

For plan 06-07:
- `public.games` has the new column `is_hidden`; the restore of an older backup with it was not tried here.

CAT-08 and MOD-02 stay open until the later plans that declare them are done.

## Self-Check: PASSED

The three created files and the commits `87b4ad8` and `f310ccc` exist; the coverage block was classified without errors.
