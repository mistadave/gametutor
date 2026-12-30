---
phase: 06-reports-and-admin-queue
plan: "03"
subsystem: ui
tags: [angular, admin-queue, pagination, routing, browser-tests, reports, game-proposals]

requires:
  - phase: 06-reports-and-admin-queue
    provides: OpenReportsComponent with totalChange and decided, ReportsApi, report dialog
  - phase: 05-game-proposals
    provides: ReviewProposalsPageComponent, admin_pending_game_proposals, admin_review_game_proposal
provides:
  - /admin/queue with Open reports, Pending game proposals, one total and one announcement
  - Redirect of /admin/game-proposals to the queue behind the admin gate
  - ProposalsApi.pending(from, size, cancel) returning proposals and the exact total
affects: [06-04, 06-08]

actuals:
  tokens: 44800
  basis: touched
  tasks: 3
  commits: 3
plan_head_before: 860667dd77c7c929e41d4190c6e43977ea73c83a
plan_head_after: 9ba7499f23dd49a855cf85904b6956ca4c027be1
commits: 3

tech-stack:
  added: []
  patterns:
    - "A queue section emits totalChange (null while unknown) before decided; the page sums and announces"

key-files:
  created:
    - src/app/reports/pages/admin-queue-page/admin-queue-page.component.spec.ts
  modified:
    - src/app/reports/pages/admin-queue-page/admin-queue-page.component.ts
    - src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts
    - src/app/proposals/data/proposals.api.ts
    - src/app/app.routes.ts
    - tests/browser/admin-queue.test.mjs

key-decisions:
  - "The proposal component keeps its name and file, and is now the queue section; its decided output carries the sentence to announce"
  - "After a decision the section reads its list again, so the total always comes from the server"
  - "Proposal stale and save-failure messages use the queue copy of the UI contract"
  - "After a decision the focus goes to the first action of the next row (the Wikidata link for proposals), not to Approve"

requirements-completed: []  # MOD-02, MOD-03, MOD-05 are shared with later plans and stay open

coverage:
  - id: D1
    description: "Pending proposals are a paged queue section with an exact total and the existing decisions"
    requirement: MOD-03
    verification:
      - kind: unit
        ref: "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The queue adds both totals, announces each confirmed decision once and keeps one section usable when the other fails"
    requirement: MOD-03
    verification:
      - kind: unit
        ref: "src/app/reports/pages/admin-queue-page/admin-queue-page.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Only the admin opens the queue, also through the old proposal address"
    requirement: MOD-03
    verification:
      - kind: e2e
        ref: "tests/browser/admin-queue.test.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "Report, dismissal, removal, approval and rejection work through the portal"
    requirement: MOD-05
    verification:
      - kind: e2e
        ref: "tests/browser/admin-queue.test.mjs"
        status: pass
      - kind: e2e
        ref: "tests/browser/game-proposals.test.mjs"
        status: pass
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "The queue is readable and reachable at 320px and 200% zoom"
    verification: []
    human_judgment: true
    rationale: "Layout with long titles and notes was not looked at; it uses the existing wrapping styles"

duration: 4min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 03: Combined admin queue Summary

**Reports and game proposals are decided on one admin page with a server-counted total, proven in two real browser journeys.**

## Performance

- **Duration:** about 4 min from the first edit
- **Tasks:** 3
- **Files:** 14

## Accomplishments

- Pending proposals are a queue section that reads pages of 100 with an exact total.
- `/admin/queue` shows both sections, one total and one announcement per decision; `/admin/game-proposals` redirects there.
- Browser tests cover report, dismissal, removal, approval, rejection and the refusal of both addresses to members.

## Task Commits

1. **Task 1: Proposal review as a queue section** - `5fb7dd0` (feat)
2. **Task 2: Route and announce the queue** - `50f64ed` (feat)
3. **Task 3: Browser journeys and report dialog checks** - `9ba7499` (test)

## Verification

| Check | Result |
|---|---|
| `npm run test:ci -- --include="src/app/proposals/**/*.spec.ts"` | 15 passed |
| queue page and header specs | 12 passed |
| tutorials section spec | 32 passed |
| `npm run test:ci` (all) | 447 passed |
| `node scripts/check-architecture.mjs` | 216 files, 0 problems |
| `npm run build` | succeeded |
| `node --test tests/browser/admin-queue.test.mjs tests/browser/game-proposals.test.mjs` | 3 passed, 0 failed, 0 skipped |

No migration in this plan. `npm run test:stack` and `npx supabase test db` were not run.

Local model harness: `harness.sh check` exit 3 (no route to host), so all code was written directly.

## Deviations from Plan

- `src/app/proposals/index.ts` also exports `ProposalsApi` and `PendingProposal`, because the architecture check (R3) lets the queue spec import them only through the index.
- Two expected texts in the proposal spec changed to the queue copy of the UI contract: the save failure and the stale item. The success message moved from the section to the page.

## Known Stubs

None.

## Next Phase Readiness

- MOD-02, MOD-03 and MOD-05 stay open until the later plans that declare them are done.
- A section added to the queue must emit its total before its decision.

## Self-Check: PASSED

- Created spec file present; commits `5fb7dd0`, `50f64ed`, `9ba7499` are ancestors of HEAD.
