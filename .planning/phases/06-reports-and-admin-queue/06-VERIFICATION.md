---
phase: 06-reports-and-admin-queue
verified: 2026-12-30T10:09:27Z
status: human_needed
score: 15/17 must-haves verified
covered_files:
  - ".planning/phases/06-reports-and-admin-queue/06-01-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-01-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-02-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-02-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-03-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-03-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-04-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-04-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-05-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-05-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-06-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-06-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-07-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-07-SUMMARY.md"
  - ".planning/phases/06-reports-and-admin-queue/06-08-PLAN.md"
  - ".planning/phases/06-reports-and-admin-queue/06-08-SUMMARY.md"
  - "CHANGELOG.md"
  - "Dockerfile.notifications"
  - "README.md"
  - "compose.yaml"
  - "package-lock.json"
  - "package.json"
  - "scripts/admin-notifications.mjs"
  - "scripts/backup.mjs"
  - "scripts/restore.mjs"
  - "src/app/app-header.component.html"
  - "src/app/app-header.component.spec.ts"
  - "src/app/app.routes.ts"
  - "src/app/catalogue/data/games.api.spec.ts"
  - "src/app/catalogue/data/games.api.ts"
  - "src/app/catalogue/data/games.testing.ts"
  - "src/app/catalogue/model/filter-games.spec.ts"
  - "src/app/catalogue/model/game.ts"
  - "src/app/catalogue/pages/catalogue-page/catalogue-page.component.html"
  - "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts"
  - "src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts"
  - "src/app/catalogue/pages/game-page/game-page.component.html"
  - "src/app/catalogue/pages/game-page/game-page.component.scss"
  - "src/app/catalogue/pages/game-page/game-page.component.spec.ts"
  - "src/app/catalogue/pages/game-page/game-page.component.ts"
  - "src/app/core/database.types.ts"
  - "src/app/legal/pages/guidelines-page/guidelines-page.component.html"
  - "src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts"
  - "src/app/legal/pages/privacy-page/privacy-page.component.html"
  - "src/app/legal/pages/privacy-page/privacy-page.component.spec.ts"
  - "src/app/links/components/report-link-dialog/report-link-dialog.component.ts"
  - "src/app/links/components/tutorials-section/tutorials-section.component.html"
  - "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts"
  - "src/app/links/components/tutorials-section/tutorials-section.component.ts"
  - "src/app/links/data/links.api.ts"
  - "src/app/links/data/links.testing.ts"
  - "src/app/links/index.ts"
  - "src/app/links/model/link.ts"
  - "src/app/proposals/data/proposals.api.ts"
  - "src/app/proposals/index.ts"
  - "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.html"
  - "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.scss"
  - "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.spec.ts"
  - "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts"
  - "src/app/reports/components/open-reports/open-reports.component.html"
  - "src/app/reports/components/open-reports/open-reports.component.scss"
  - "src/app/reports/components/open-reports/open-reports.component.spec.ts"
  - "src/app/reports/components/open-reports/open-reports.component.ts"
  - "src/app/reports/data/reports.api.ts"
  - "src/app/reports/index.ts"
  - "src/app/reports/pages/admin-queue-page/admin-queue-page.component.spec.ts"
  - "src/app/reports/pages/admin-queue-page/admin-queue-page.component.ts"
  - "supabase/migrations/20261230100000_link_reports.sql"
  - "supabase/migrations/20261230100100_report_moderation.sql"
  - "supabase/migrations/20261230100200_game_visibility.sql"
  - "supabase/migrations/20261230100300_admin_notifications.sql"
  - "supabase/migrations/20261230100400_admin_notification_delivery.sql"
  - "supabase/tests/database/admin_notifications.test.sql"
  - "supabase/tests/database/game_visibility.test.sql"
  - "supabase/tests/database/link_reports.test.sql"
  - "supabase/tests/database/members_access.test.sql"
  - "supabase/tests/database/report_moderation.test.sql"
  - "tests/browser/admin-queue.test.mjs"
  - "tests/browser/game-proposals.test.mjs"
  - "tests/browser/game-visibility.test.mjs"
  - "tests/integration/admin-notifications-worker.test.mjs"
  - "tests/integration/game-visibility.test.mjs"
  - "tests/integration/helpers.mjs"
  - "tests/integration/link-reports.test.mjs"
  - "tests/integration/proposal-fixture.mjs"
  - "tests/integration/restore.test.mjs"
covered_digest: "v5:sha256:40e17460555846821bdad2909781481b9c131b43a880449aa9fb7b04c82fd9c8"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Configure a webhook of a private moderator channel (06-USER-SETUP.md), start the worker with `docker compose --profile admin-notifications up --build --detach admin-notifications`, then report a link and propose a game."
    expected: "Each arrives in that channel within about 30 seconds, as \"New link report\" or \"New game proposal\" with a working link to /admin/queue, no member text and no mention. The worker log shows `delivered:`."
    why_human: "Roadmap criterion 4 (MOD-06). No message has ever been sent to a real Discord channel; all automated checks use a fake transport, and a live send needs the operator's webhook and permission."
  - test: "Go through README, \"By hand: reports, the admin queue and hidden games\", with the keyboard only, at 320px and at real 200% browser zoom, with a long title and note; also listen with a screen reader."
    expected: "Focus, loading, retry, success and error states behave as listed; long text wraps; decisions and hide or show are announced."
    why_human: "Looks, real zoom and screen reader output are not tested automatically (06-08 human-check; still open in 06-VALIDATION.md)."
  - test: "Read the changed guidelines and privacy notice."
    expected: "The wording on reports, hidden games and the chat notice is right. Decide whether the guidelines become version 3 (WR-05)."
    why_human: "Only the operator can accept legal wording; the version decision is the user's."
---

# Phase 6: Reports and Admin Queue Verification Report

**Phase Goal:** As a member, I want to report bad links to the admin, so that the portal stays useful and follows our guidelines.
**Verified:** 2026-12-30T10:09:27Z
**Status:** human_needed
**Re-verification:** No, initial verification
**Mode:** mvp

## User Flow Coverage

User story: "As a member, I want to report bad links to the admin, so that the portal stays useful and follows our guidelines."

| Step | Expected | Evidence | Status |
|------|----------|----------|--------|
| Open a game page | A member sees "Report link" on each tutorial row | `tutorials-section.component.html` (button under `canAdd()`); browser test | VERIFIED |
| Report | A reason out of five, an optional note, "Report sent." | `report-link-dialog.component.ts`, `LinksApi.reportLink`, `report_link`; browser test | VERIFIED |
| Admin is told | A message in the chat channel | Outbox trigger and worker verified with a fake transport | UNCERTAIN (live send) |
| Admin opens the queue | Reports and proposals on one page with a total | `admin-queue-page.component.ts` at `/admin/queue`; browser test | VERIFIED |
| Admin decides | Dismiss, or remove with a reason; the total goes down | `admin_resolve_link_report`, `open-reports.component.ts`; browser test | VERIFIED |
| Outcome | The bad link is gone for the public, or kept after a dismissal; a whole game can be hidden | Browser and HTTP tests of removal and visibility | VERIFIED |

## Goal Achievement

### Observable Truths

Truths 1 to 5 are the roadmap success criteria, with the restating plan truths merged in. 6 to 17 are plan truths that add detail.

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A member reports a link with one of five reasons and an optional note | VERIFIED | Enum and `report_link` (M1, redefined in M3); dialog with `REPORT_REASONS`, 500 character note; `link-reports.test.mjs` 5/5; browser test |
| 2 | Open reports and pending proposals in one place, with a count that goes down | VERIFIED | Queue page adds the exact totals of both sections; browser test asserts total = rows after a dismissal and a removal; `game-proposals.test.mjs` passes for proposal decisions |
| 3 | The admin removes the link with a reason or dismisses the report; a removal settles all reports of the link and keeps the author's reason | VERIFIED | `admin_resolve_link_report`, trigger `settle_link_reports`; HTTP tests (also concurrent decisions); browser test |
| 4 | The admin gets a message in the chosen chat channel | UNCERTAIN | Triggers, claim and finish RPCs, worker and Compose profile exist and are wired; worker tests 9/9 including the real local database. No live message: human item 1 |
| 5 | The admin hides a game and shows it again with all links intact; only the admin can, and hidden games leave every public read and write | VERIFIED | M3 policy and predicates in `game_links`, `link_counts`, `link_tags`, `game_link_rankings`, `add_link`, `set_link_vote`, `report_link`; `game-visibility.test.mjs` HTTP 2/2 and browser 1/1; same link id and vote after showing |
| 6 | The report dialog restores focus and keeps the input after a failure | VERIFIED | Tutorials section spec (462/462); browser test asserts focus return |
| 7 | The reports section works through load, stale, failure and empty states | VERIFIED | `open-reports.component.spec.ts` (1,001 rows, stale decision, failed read and retry) |
| 8 | Members and visitors cannot open the queue; the old proposal address goes through the admin gate | VERIFIED | `app.routes.ts`; browser test checks both addresses as a member; SQL functions check `is_admin()` |
| 9 | Returning from a game keeps view and filters; sign-out or role loss clears privileged results | VERIFIED | Browser visibility test (return to `q=...&view=hidden`); catalogue and game page specs for role loss and late answers |
| 10 | One event per new report or proposal in the same transaction; none for a rollback, duplicate or old row | VERIFIED | M4 AFTER INSERT triggers, unique `(kind, source_id)`, no backfill; `admin_notifications.test.sql` |
| 11 | Claims are bounded, exclusive, recoverable leases; only the current claim can finish | VERIFIED | M5 (`skip locked`, 5 minute lease); pgTAP for wrong, expired and earlier claims |
| 12 | A delivery failure changes nothing about a submission; retries and terminal failures are tested | VERIFIED | Worker test: 503 leaves report and proposal in the queue, later delivered |
| 13 | An unconfigured worker claims nothing; credentials stay server side | VERIFIED | `readConfig` runs before `connect`; worker test; secrets only in the worker environment in `compose.yaml` |
| 14 | The opt-in worker polls on its own and stops without the portal | VERIFIED | `--loop`, stop and SIGTERM tests; profile `admin-notifications`. The image build and run are recorded in 06-07-SUMMARY, not repeated here |
| 15 | An older backup restores with public defaults; a current one keeps reports, hidden games, links, votes and proposals | VERIFIED (recorded) | `restore.test.mjs` assertions read; recorded `test:stack` 75/75; not re-run here, and no later commit touched backup, restore or their tests |
| 16 | A restore replays no notification; backups hold no outbox rows | VERIFIED (recorded) | `backup.mjs` excludes `private.admin_notifications`; same restore test |
| 17 | Portal and disclosures match the approved UI on both hosting variants | UNCERTAIN | Smoke 24/24 per variant recorded in 06-08 (before the later review and UI fixes); looks and wording need a person: human items 2 and 3 |

**Score:** 15/17 truths verified (0 present, behavior-unverified)

### Required Artifacts

`gsd-tools verify.artifacts` passed for all eight plans (22 of 22). Read in full or in the relevant part: the five migrations, the queue page, both queue sections, the report dialog, the tutorials section, the game and catalogue pages, the APIs, the worker, `compose.yaml` and `Dockerfile.notifications`. No stub found.

### Key Link Verification

`verify.key-links` reported 16 of 17 links as "Target not referenced in source": it looks for the literal target path. Checked by hand:

| From | To | Status |
|------|----|--------|
| `link-reports.test.mjs` | report RPCs of M1 | WIRED |
| Tutorials section | Report dialog (`[link]="reporting()"`) | WIRED |
| `app.routes.ts` | Queue page through `reports/index.ts`, admin gate | WIRED |
| Open reports section | `ReportsApi` | WIRED |
| `ReportsApi` | `admin_resolve_link_report` | WIRED |
| Queue page | Proposal review section (`totalChange`, `decided`) | WIRED |
| Visibility pgTAP | M3 functions | WIRED |
| Catalogue and game pages | `GamesApi` hidden reads and `setGameHidden` | WIRED |
| M4 triggers | `link_reports`, `game_proposals` | WIRED |
| Worker | claim and finish RPCs | WIRED |
| `package.json`, `compose.yaml` (through the Dockerfile entry point) | Worker script | WIRED |
| `backup.mjs`, `restore.test.mjs` | outbox exclusion, visibility state | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Status |
|----------|------|--------|--------|
| Open reports section | `page` | `admin_open_link_reports` over `private.link_reports` | FLOWING |
| Proposal section | `page` | `admin_pending_game_proposals` | FLOWING |
| Queue total | `reports + proposals` | exact counts of both calls | FLOWING |
| Hidden games view and page | `hiddenGames`, `hiddenGame` | `admin_hidden_games`, `admin_hidden_game` | FLOWING |

### Behavioral Spot-Checks

Run by the verifier on the local stack, one after the other.

| Check | Result | Status |
|-------|--------|--------|
| `npx supabase test db` | 415/415 in 17 files | PASS |
| `tests/integration/link-reports.test.mjs` | 5/5 | PASS |
| `tests/integration/game-visibility.test.mjs` | 2/2 | PASS |
| `tests/integration/admin-notifications-worker.test.mjs` | 9/9 | PASS |
| `tests/browser/admin-queue.test.mjs` | 2/2 | PASS |
| `tests/browser/game-visibility.test.mjs` | 1/1 | PASS |
| `tests/browser/game-proposals.test.mjs` | 1/1 | PASS |
| `npm run test:ci` | 462/462 | PASS |
| `node scripts/check-architecture.mjs` | 216 files, 0 problems | PASS |

The notification outbox held 0 rows before and after. No Discord call was made.

### Probe Execution

None declared for this phase.

### Requirements Coverage

| Requirement | Source Plans | Status | Evidence |
|-------------|--------------|--------|----------|
| MOD-02 | 01, 03, 04, 08 | SATISFIED | Truths 1, 6 |
| MOD-03 | 01, 02, 03, 08 | SATISFIED | Truths 2, 7, 8 |
| MOD-05 | 02, 03, 08 | SATISFIED | Truth 3 |
| MOD-06 | 06, 07, 08 | NEEDS HUMAN | Truths 10 to 14 verified; live delivery open. REQUIREMENTS.md already marks it Complete |
| CAT-08 | 04, 05, 08 | SATISFIED | Truths 5, 9 |

All five IDs are claimed by plans; REQUIREMENTS.md maps no other ID to Phase 6, so none is orphaned.

### Test Quality Audit

No skipped, focused or todo test in `src/app`, `tests` or `supabase/tests`. Expected values are written in the tests, not generated from the code under test. Assertions are on values and multi-step behaviour. No blocker. Deciding a report of a hidden game is covered by `game_visibility.test.sql` (dismissal).

### Decision Coverage

Skipped: the phase has no CONTEXT.md.

### Anti-Patterns Found

No `TBD`, `FIXME` or `XXX` in the files changed by the phase. No blocker. Open items, all known and left to the user:

| Item | Severity | Impact |
|------|----------|--------|
| WR-05: guidelines text changed, version still 2 (the page says a change gets a new number) | Warning | Cannot tell which text a member accepted; decide before release |
| IN-03: reports have no rate limit | Info | One member can fill the queue and the channel |
| A queue row links neither to the reported address nor to its game | Warning | The admin has to find the link on the game page before deciding |
| "Report sent." reaches screen readers only; sighted members see the form close | Warning | A member may report again (stored once) |
| WR-06, IN-02, IN-06 (retry loop, offset paging above 100, duplicated list logic) | Info | No effect on the goal |

Version 0.5.0 is set in `package.json` and `package-lock.json`, with a CHANGELOG entry and README updates.

## Human Verification Required

1. **Live chat notice.** Configure the webhook, start the worker, report a link and propose a game. Expected: both arrive in the chosen channel with a working queue link and no member text. Why human: needs the operator's webhook and permission.
2. **Hand checks.** README, "By hand: reports, the admin queue and hidden games": keyboard, 320px, real 200% zoom, screen reader. Expected: focus, states and wrapping as listed. Why human: not judged by tests.
3. **Legal wording.** Read the changed guidelines and privacy notice and decide on version 3. Why human: the operator's acceptance.

## Gaps Summary

No gaps found. The code delivers reporting, the combined queue, both decisions, hiding and showing, and the notification pipeline up to the Discord request. The status is `human_needed` because a live message, the hand checks and the legal wording need a person.

---

_Verified: 2026-12-30T10:09:27Z_
_Verifier: Claude (gsd-verifier)_
