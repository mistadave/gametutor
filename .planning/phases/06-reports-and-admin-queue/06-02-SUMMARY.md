---
phase: 06-reports-and-admin-queue
plan: "02"
subsystem: moderation
tags: [supabase, rpc, trigger, pgtap, angular, signal-forms, pagination, reports]

requires:
  - phase: 06-reports-and-admin-queue
    provides: private.link_reports, report_link, admin_open_link_reports, ReportsApi and the Open reports section
  - phase: 03-tutorial-links
    provides: admin_remove_link, admin_restore_link and the moderation audit
provides:
  - admin_resolve_link_report (dismiss or remove one reported link)
  - Trigger settle_link_reports, so any removal settles the open reports of the link
  - Paged Open reports section with decision dialogs, outputs totalChange and decided
affects: [06-03, 06-06]

actuals:
  tokens: 31000
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: 164b0a72a9837a7df5fc454480374ee89c3d7670
plan_head_after: e6e960db9e4a00d482a245c6b3bd39d17b4adfb1
commits: 2

tech-stack:
  added: []
  patterns:
    - "A removal settles reports in a trigger on private.links.removed_at, not in the removal functions"
    - "Lock order account, game, link, report"
    - "A queue section reads pages of 100 with count=exact and reports its total, or null while unknown"

key-files:
  created:
    - supabase/migrations/20261230100100_report_moderation.sql
    - supabase/tests/database/report_moderation.test.sql
    - src/app/reports/components/open-reports/open-reports.component.html
    - src/app/reports/components/open-reports/open-reports.component.spec.ts
  modified:
    - src/app/reports/components/open-reports/open-reports.component.ts
    - src/app/reports/components/open-reports/open-reports.component.scss
    - src/app/reports/data/reports.api.ts
    - src/app/core/database.types.ts
    - supabase/tests/database/members_access.test.sql
    - tests/integration/link-reports.test.mjs

key-decisions:
  - "admin_resolve_link_report takes p_action 'dismiss' or 'remove' and answers dismissed, removed or already_handled"
  - "admin_remove_link is unchanged; the trigger covers the queue and the game page alike, and the audit is written once"
  - "The migration also settles open reports of links that were removed before the trigger existed"
  - "The section announces stale items only; the page announces confirmed decisions from the decided output"
  - "The written removal reason stays with its report after Keep link"

requirements-completed: []  # MOD-03 and MOD-05 are shared with later plans and stay open

coverage:
  - id: D1
    description: "Dismissal closes one report and leaves the tutorial listed; only the live admin can decide"
    requirement: MOD-05
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/report_moderation.test.sql"
        status: pass
      - kind: integration
        ref: "tests/integration/link-reports.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "Removal from the queue or the game page settles all open reports, keeps the author's reason and one audit entry"
    requirement: MOD-05
    verification:
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/report_moderation.test.sql"
        status: pass
      - kind: integration
        ref: "tests/integration/link-reports.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "Open reports section: paging past 1000 with the exact total, decision dialogs, stale and failure states, focus"
    requirement: MOD-03
    verification:
      - kind: unit
        ref: "src/app/reports/components/open-reports/open-reports.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Layout of rows and dialogs at 320px and 200% zoom, and keyboard use in a real browser"
    verification: []
    human_judgment: true
    rationale: "Looks are not tested automatically; the browser journey of the decisions comes with plan 06-03"

duration: 7min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 02: Report decisions Summary

**The admin dismisses a report or removes the reported link from the Open reports section; any removal settles all open reports of that link, and the list is paged with an exact total.**

## Performance

- **Duration:** about 7 min
- **Started:** 2026-12-30T08:43:01Z
- **Completed:** 2026-12-30T08:50:00Z
- **Tasks:** 2 of 2
- **Files changed:** 10

## Accomplishments

- One guarded function decides about a report; a second or late decision answers `already_handled`.
- A trigger settles every open report of a removed link, so dead entries no longer stay in the queue.
- The section reaches report 1,001 in pages of 100, with a dialog per decision.

## Task Commits

1. **Task 1: Make dismissal and removal atomic** - `86c610c`
2. **Task 2: Build the open-reports section and decision forms** - `e6e960d`

Both were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` reports no tokens.

## Migration

`npx supabase db push` applied `20261230100100_report_moderation.sql` to the local stack. `npx supabase db push --dry-run` afterwards, and again after the last change, reported "Local database is up to date". No reset, no hosted database.

## Verification

- `npx supabase test db`: 15 files, 360 tests passed (`report_moderation` 20)
- `node --test tests/integration/link-reports.test.mjs`: 5 of 5
- `node --test tests/browser/admin-queue.test.mjs tests/integration/link-reports.test.mjs` on the final code: 6 of 6
- `npm run test:ci`: 440 of 440; scoped open-reports spec: 5 of 5, also in four repeated runs
- `node scripts/check-architecture.mjs`: 215 files, 0 problems
- `npm run build`: succeeded
- Not run: the whole `npm run test:stack`

## Deviations from Plan

**1. [Rule 1 - Bug] Settlement of reports of already removed links**
- **Found during:** Task 1
- **Issue:** Reports of links removed before the trigger existed would stay open.
- **Fix:** One update in the new migration settles them.
- **Commit:** `86c610c`

**2. [Plan file list]** `src/app/reports/index.ts` is unchanged: the only user of the section is the queue page in the same feature. `open-reports.component.scss` was changed although not listed.

**Total deviations:** 1 auto-fixed. **Impact:** No change in scope.

## Issues Encountered

- Two spec cases failed depending on the test order: Chrome sends the dialog's `close` event with the next frame, and the spec waited by timer. The spec now waits for frames.
- The first pgTAP run failed because the temporary helper functions had no execute grant; the test file grants it.

## Next Plan Readiness

For plan 06-03:
- `app-open-reports` has the outputs `totalChange` (`number | null`, null while unknown; treat "not yet emitted" as null) and `decided` (`'dismissed' | 'removed'`).
- After a confirmed decision the new total is emitted before `decided`.
- The queue page does not bind them yet, so a confirmed decision is not announced until 06-03 adds "Report dismissed." and "Link removed." with the combined total.
- "Load more reports" is the paging control; it is not in the UI-SPEC copy table.

## Self-Check: PASSED

The four created files and the commits `86c610c` and `e6e960d` exist; the coverage block was classified without errors.
