---
phase: 06-reports-and-admin-queue
plan: "01"
subsystem: moderation
tags: [supabase, rpc, pgtap, angular, signal-forms, reports]

requires:
  - phase: 03-tutorial-links
    provides: private.links, LinksApi, the tutorial rows and the removal dialog pattern
  - phase: 05-game-proposals
    provides: admin RPC and access gate conventions
provides:
  - private.link_reports with report_link and admin_open_link_reports
  - Report link dialog on the game page
  - /admin/queue with the Open reports section (read only)
affects: [06-02, 06-03, 06-04, 06-06]

actuals:
  tokens: 65578
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 0058dc162e7f2dfbe5d6baae840f09b4fddf6635
plan_head_after: 2a8a8de341999692517389a1f2cca6c3ca465488
commits: 3

tech-stack:
  added: []
  patterns:
    - "report_link locks in the order account, game, link"
    - "A report without resolved_at is open; one open report per member and link"

key-files:
  created:
    - supabase/migrations/20261230100000_link_reports.sql
    - supabase/tests/database/link_reports.test.sql
    - tests/integration/link-reports.test.mjs
    - tests/browser/admin-queue.test.mjs
    - src/app/links/components/report-link-dialog/report-link-dialog.component.ts
    - src/app/reports/data/reports.api.ts
    - src/app/reports/components/open-reports/open-reports.component.ts
    - src/app/reports/pages/admin-queue-page/admin-queue-page.component.ts
  modified:
    - src/app/core/database.types.ts
    - src/app/links/data/links.api.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/app.routes.ts
    - supabase/tests/database/members_access.test.sql

key-decisions:
  - "report_link returns outcome and report_id; a duplicate answers already_reported with the existing id"
  - "Resolution columns resolved_at, resolver_id and resolution ('dismissed' or 'removed') exist already, for plan 06-02"
  - "Eligibility is joined, not suspended and guidelines accepted in any version; reporting one's own link is allowed"
  - "No per-account report limit: the plan asks for none"

requirements-completed: []  # MOD-02 and MOD-03 are shared with later plans and stay open

coverage:
  - id: D1
    description: "An eligible member's report is stored once and the admin reads it; the link stays public"
    requirement: MOD-02
    verification:
      - kind: integration
        ref: "tests/integration/link-reports.test.mjs"
        status: pass
      - kind: integration
        ref: "npx supabase test db supabase/tests/database/link_reports.test.sql"
        status: pass
    human_judgment: false
  - id: D2
    description: "Report link dialog: required reason, optional note, kept input after failure, receipt and focus return"
    requirement: MOD-02
    verification:
      - kind: unit
        ref: "tutorials-section.component.spec.ts#reporting a link"
        status: pass
      - kind: e2e
        ref: "tests/browser/admin-queue.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A separate admin reads title, game, reason and note on /admin/queue; a member cannot open it"
    requirement: MOD-03
    verification:
      - kind: e2e
        ref: "tests/browser/admin-queue.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Loading, empty and retry states of the Open reports section"
    requirement: MOD-03
    verification: []
    human_judgment: true
    rationale: "Built but not tested here; the unit spec of plan 06-02 covers this component"
  - id: D5
    description: "Layout of the dialog, row actions and queue at 320px and 200% zoom"
    verification: []
    human_judgment: true
    rationale: "Looks are not tested automatically"

duration: 5min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 01: Report tracer Summary

**A member reports a tutorial link from the game page, and a separate admin reads it on `/admin/queue`, through two new guarded database functions.**

## Performance

- **Duration:** about 5 min
- **Started:** 2026-12-30T08:35:36Z
- **Completed:** 2026-12-30T08:39:31Z
- **Tasks:** 3 of 3
- **Files changed:** 20

## Accomplishments

- Reports are stored in `private.link_reports` with no direct grant; `report_link` and `admin_open_link_reports` are for signed-in people only, the second for the admin only.
- Each public tutorial row has "Report link" for members and admins.
- `/admin/queue` shows the open reports, oldest first, without the reporter.

## Task Commits

1. **Task 1: Trace a real member report into the admin projection** - `42beacc`
2. **Task 2: Wire Report link into the game page** - `8be917c`
3. **Task 3: Observe the member report in the admin queue** - `2a8a8de`

All three were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` reports no tokens.

## Verification

- `npx supabase test db`: 14 files, 340 tests passed (`link_reports` 23, `members_access` 51)
- `node --test tests/integration/link-reports.test.mjs`: 2 of 2, re-run on the last commit
- `npm run test:ci`: 435 of 435 (scoped tutorials-section run: 31 of 31)
- `node scripts/check-architecture.mjs`: 213 files, 0 problems
- `npm run build`: succeeded
- `node --test tests/browser/admin-queue.test.mjs`: 1 of 1
- Regression, `tests/browser/tutorials.test.mjs` and `tests/integration/tutorials.test.mjs`: 10 of 10
- Not run: the whole `npm run test:stack` (restore, proposals and account suites)

## Deviations from Plan

**1. [Rule 2 - CLAUDE.md] ReportsApi created in this plan**
- **Found during:** Task 3
- **Issue:** The plan lists no data service, but components must not call Supabase.
- **Fix:** `src/app/reports/data/reports.api.ts`. Plan 06-02 extends it instead of creating it.
- **Commit:** `2a8a8de`

**2. [Rule 3 - Blocking] Files beyond the plan's list**
- `links/model/link.ts` and `links/index.ts` hold `REPORT_REASONS` and `ReportReason` for both features; `links/data/links.testing.ts` got `reportLink`; the tutorials-section spec got two tests.
- **Commits:** `8be917c`, `2a8a8de`

**Impact:** No change in scope.

## Issues Encountered

None.

## Next Plan Readiness

- Removing a link does not settle its reports yet: a report of a removed link stays in the queue until plan 06-02.
- There is no header entry for the queue; `/admin/game-proposals` is unchanged.
- The queue read is not paged yet (1000-row cap), which plan 06-02 adds.
- At the phase end, the README list of features should name `reports` (it also lacks `proposals`).

## Self-Check: PASSED

All created files and the commits `42beacc`, `8be917c` and `2a8a8de` exist; the coverage block was classified without errors.

## Migration state (checked by the orchestrator)

The migration `20261230100000` is applied to the local stack: `npx supabase migration list` shows it on both sides, and `npx supabase db push --dry-run` reports "Local database is up to date". No hosted database was touched.
