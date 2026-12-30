---
phase: 06-reports-and-admin-queue
plan: "06"
subsystem: database
tags: [supabase, postgres, outbox, triggers, rpc, pgtap, skip-locked, notifications]

requires:
  - phase: 06-reports-and-admin-queue
    provides: private.link_reports and report_link
  - phase: 05-game-proposals
    provides: private.game_proposals and submit_game_proposal
provides:
  - private.admin_notifications, one event per new report or proposal
  - claim_admin_notifications and finish_admin_notification for the service role
affects: [06-07, 06-08]

actuals:
  tokens: 16500
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: be9edfb2250e1d611a2adc012390d4add15b0990
plan_head_after: 9f713f23a0a334748e75a97afdf83460f26bf18e
commits: 2

tech-stack:
  added: []
  patterns:
    - "An AFTER INSERT trigger writes the event in the transaction of the creation"
    - "A worker holds an event by claim id and lease; finish works for the current, unexpired claim only"

key-files:
  created:
    - supabase/migrations/20261230100300_admin_notifications.sql
    - supabase/migrations/20261230100400_admin_notification_delivery.sql
    - supabase/tests/database/admin_notifications.test.sql
  modified:
    - src/app/core/database.types.ts

key-decisions:
  - "Event kinds are 'link_report' (source_id is the report) and 'game_proposal' (source_id is the game)"
  - "claim_admin_notifications takes p_limit clamped to 1..20 and leases for 5 minutes"
  - "finish_admin_notification returns false for a stale claim; p_result is 'delivered', 'retry' or 'failed'"
  - "The database sets no attempt limit; the worker decides when to answer 'failed'"
  - "source_id has no foreign key: an event stays when its item is deleted"

requirements-completed: []  # MOD-06 is shared with plan 06-07 and stays open

coverage:
  - id: D1
    description: "A new report or proposal leaves exactly one private event; a duplicate, a rollback or an older item leaves none"
    requirement: MOD-06
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/admin_notifications.test.sql"
        status: pass
    human_judgment: false
  - id: D2
    description: "Only the service role claims and finishes; leases are exclusive and recoverable, stale claims are refused, delivered and failed are final"
    requirement: MOD-06
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/admin_notifications.test.sql"
        status: pass
      - kind: manual_procedural
        ref: "two psql sessions: the second claim skipped the row the first held, with lock_timeout 1s"
        status: pass
    human_judgment: false

duration: 4min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 06: Admin notification outbox Summary

**Each new report and game proposal leaves one private event in its own transaction, which only the service role can claim and finish under a recoverable lease.**

## Performance

- **Duration:** about 4 min
- **Started:** 2026-12-30T09:16:29Z
- **Completed:** 2026-12-30T09:19:57Z
- **Tasks:** 2 of 2
- **Files changed:** 4

## Accomplishments

- The outbox holds kind, item id and delivery bookkeeping only; no note, title, reporter or other user text, and no client role can read it.
- Claims are bounded, skip rows another call is taking, expire, and count attempts; only the current claim can finish.

## Task Commits

1. **Task 1: Enqueue only committed report and proposal creations** - `afd2706` (feat)
2. **Task 2: Implement service-only claim and completion RPCs** - `9f713f2` (feat)

Both were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` has counted none.

## Migration

`npx supabase db push` applied `20261230100300_admin_notifications.sql` and later `20261230100400_admin_notification_delivery.sql` to the local stack. `npx supabase db push --dry-run` after each reported "Local database is up to date". No reset, no hosted database. The local database held no report and no proposal when the first one was applied.

## Verification

- `npx supabase test db supabase/tests/database/admin_notifications.test.sql`: 24 of 24 (the first run failed only on a planned count of 23)
- `npx supabase test db supabase/tests/database/members_access.test.sql`: 51 of 51
- `npx supabase test db`: 17 files, 415 tests passed
- `node --test` on the link-reports, game-proposals and game-visibility integration files: 8 of 8
- `node --test` on the backup and restore integration files: 11 of 11
- `npm run test:ci`: 456 of 456
- `node scripts/check-architecture.mjs`: 216 files, 0 problems
- `npm run build`: succeeded
- Not run: the browser suites and the rest of `npm run test:stack`

## Decisions Made

See `key-decisions`.

## Deviations from Plan

**1. [Plan file list]** `supabase/tests/database/members_access.test.sql` is unchanged. Its exact lists of functions for anon and authenticated already fail if either could call the new ones; the positive service-role grant is checked in the new suite.

Competing claims: one pgTAP transaction shows the lease, not the row lock, so `skip locked` was checked once by hand with two sessions.

**Impact:** No change in scope.

## Issues Encountered

None.

## Known Stubs

None.

## Next Plan Readiness

For plan 06-07:
- `claim_admin_notifications(p_limit)` returns `id, claim_id, kind, attempt`; a null or too small limit claims 1, a large one 20.
- `finish_admin_notification(p_id, p_claim_id, p_result, p_retry_after_seconds)`: retry delay 1 to 86400 seconds, 60 without a value; any other result raises `22023 invalid_result`.
- A batch must be sent and finished within the 5-minute lease, or its events are offered again.
- `failed` is final and there is no requeue function; putting one back needs SQL.
- Test runs on the local stack leave events behind whose items are deleted, and a claim returns no item id. A local-stack case should empty the outbox first. The outbox is empty now.

For plan 06-08:
- The dump still includes the rows of `private.admin_notifications`. Restore writes with triggers off, so it creates no events, but it brings pending ones back until the data is excluded.

MOD-06 stays open until plan 06-07 is done.

## Self-Check: PASSED

The three created files and the commits `afd2706` and `9f713f2` exist; the coverage block was classified without errors.
