---
phase: 06-reports-and-admin-queue
plan: "08"
subsystem: infra
tags: [backup, restore, outbox, privacy, guidelines, acceptance, reports]

requires:
  - phase: 06-reports-and-admin-queue
    provides: link reports, hidden games, the admin queue, the notification outbox and its worker
provides:
  - Backups without the rows of private.admin_notifications
  - Restore evidence for a real database from before reports and for one of this version
  - Privacy notice version 3 and guidelines that cover reports, hidden games and the chat notice
  - Hand checks in the README for keyboard, 320px and 200% zoom
affects: [07-public-release]

actuals:
  tokens: 84100
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: 73931dd415f978bd312063da33c754dafbb41ff4
plan_head_after: a0d56d35c282f440a45f16a7fd45ee8a4e0124f0
commits: 2

tech-stack:
  added: []
  patterns:
    - "The restore test starts without the newest migrations, backs up, then applies them, so older backups are real ones"

key-files:
  created: []
  modified:
    - scripts/backup.mjs
    - scripts/restore.mjs
    - tests/integration/restore.test.mjs
    - README.md
    - src/app/legal/pages/guidelines-page/guidelines-page.component.html
    - src/app/legal/pages/privacy-page/privacy-page.component.html

key-decisions:
  - "Only the outbox rows are left out of the dump; restore already empties the live outbox and runs without triggers, so restore.mjs got a comment only"
  - "The guidelines keep version 2 (only the date changed): the plan keeps the acceptance behaviour, and version 3 would need a migration for join_portal"
  - "The privacy notice is version 3"

requirements-completed: [MOD-02, MOD-03, MOD-05, MOD-06, CAT-08]

coverage:
  - id: D1
    description: "A backup of this version restores reports, a hidden game with its links and votes, and proposals; no notification is saved or sent again"
    requirement: CAT-08
    verification:
      - kind: integration
        ref: "node --test tests/integration/restore.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A backup from before reports and hidden games restores every game as public and no reports"
    requirement: CAT-08
    verification:
      - kind: integration
        ref: "node --test tests/integration/restore.test.mjs#a backup from before proposals, reports and hidden games"
        status: pass
    human_judgment: false
  - id: D3
    description: "Guidelines and privacy notice say what a report stores, who sees it, how long it stays and what the chat notice holds"
    requirement: MOD-02
    verification:
      - kind: unit
        ref: "src/app/legal/pages/privacy-page/privacy-page.component.spec.ts and guidelines-page.component.spec.ts"
        status: pass
    human_judgment: true
    rationale: "The tests check that the sentences are there; the operator has to approve the wording"
  - id: D4
    description: "Both hosting variants serve the portal"
    verification:
      - kind: e2e
        ref: "bash scripts/smoke.sh http://localhost:8080 and http://localhost:8081"
        status: pass
    human_judgment: false
  - id: D5
    description: "Keyboard use, focus and layout of report dialog, queue and hidden games at 320px and 200% zoom"
    verification: []
    human_judgment: true
    rationale: "Open for the operator, see the README list; looks are not tested automatically"
  - id: D6
    description: "A message arrives in the operator's Discord channel"
    requirement: MOD-06
    verification: []
    human_judgment: true
    rationale: "Open for the operator; it needs their webhook and permission to send"

duration: 8min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 08: Backup, disclosures and acceptance Summary

**A backup keeps reports, hidden games and proposals but no waiting chat notification, the legal pages describe reporting, and the full local suites and both hosting smoke runs pass.**

## Performance

- **Duration:** about 8 min from the first edit
- **Completed:** 2026-12-30T09:38:58Z
- **Tasks:** 2 of 2
- **Files changed:** 8

## Accomplishments

- `private.admin_notifications` is left out of the dump; a restore leaves the outbox empty.
- The restore test makes a real backup of the database before the Phase 6 migrations and one after them, with open, dismissed and removed reports, a hidden game with links and a vote, and a rejected and a pending proposal.
- Guidelines and privacy notice cover reports, hidden games and the Discord notice.
- The README has a list of hand checks and matches the feature set again.

## Task Commits

1. **Task 1: Round-trip report and visibility data without chat replay** - `361a07c` (feat)
2. **Task 2: Record user-facing disclosures and run full-stack acceptance** - `a0d56d3` (docs)

Both were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` has counted none.

## Verification

| Check | Result |
|---|---|
| `node --test --test-concurrency=1 tests/integration/backup.test.mjs tests/integration/restore.test.mjs` | 11 passed, 0 failed, 0 skipped |
| Same restore test with the exclusion removed, once | 2 failed, as they should; script restored |
| `npm run test:ci` | 458 of 458 |
| `node scripts/check-architecture.mjs` | 216 files, 0 problems |
| `npm run build` | succeeded |
| `npx supabase test db` | 17 files, 415 tests passed |
| `docker compose up --build --detach --wait` | exit 0, portal healthy |
| `npm run test:stack` | 75 passed, 0 failed, 0 skipped (with the invite test) |
| `bash scripts/smoke.sh http://localhost:8080` | 24 PASS, 0 FAIL |
| `docker compose --profile webhost up --detach --wait webhost` | exit 0 |
| `bash scripts/smoke.sh http://localhost:8081` | 24 PASS, 0 FAIL |

No migration in this plan. The restore runs went to the temporary stack `gametutor-restore-test` only. No Discord call was made and the worker was not started. The webhost container was stopped again.

## Pending manual checks

All open, none was done:

- [ ] The hand checks in the README, "By hand: reports, the admin queue and hidden games" (keyboard, focus, loading, retry, success, 320px, 200% zoom, hide and show navigation).
- [ ] A live Discord message with the operator's webhook ([06-USER-SETUP.md](./06-USER-SETUP.md)).
- [ ] The operator reads the new wording of the guidelines and the privacy notice.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

**1. [Rule 1 - Bug] Wrong statements in the README**
- **Found during:** Tasks 1 and 2
- **Issue:** It said there is no upvoting, named ports 55320 to 55329 for the restore test (it uses 56320 to 56329), listed two functions for visitors (there are three, as `members_access.test.sql` checks) and one edge function to deploy (there are two).
- **Fix:** Corrected, with the feature and folder lists.
- **Committed in:** `361a07c`, `a0d56d3`

**2. [Plan file list]** `tests/integration/backup.test.mjs` is unchanged: the restore test proves the exclusion with the real CLI.

**Total deviations:** 1 auto-fixed. **Impact:** no change in scope.

## Issues Encountered

- The local outbox still holds the 7 pending notifications of 06-07, whose items are deleted. Starting the worker against the local stack would send them. The 15 that the test runs of this plan left were deleted.
- The guidelines say that a change gets a new version number and date. Their text changed, the number stayed 2. Decide before the public release whether to raise it, which needs a migration.

## Known Stubs

None.

## Next Phase Readiness

- The phase needs verification, the version bump and the CHANGELOG entry (by the orchestrator).
- For Phase 7: the privacy notice does not name the hosting and database providers yet.

## Self-Check: PASSED

The commits `361a07c` and `a0d56d3` and the named files exist; the coverage block was classified without errors.
