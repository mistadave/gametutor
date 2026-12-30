---
phase: 06-reports-and-admin-queue
verified: 2026-12-30T11:14:20Z
status: passed
score: 16/17 must-haves verified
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
  - "scripts/demo.mjs"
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
  - "src/app/core/guidelines.ts"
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
  - "supabase/migrations/20261230110000_guidelines_v3.sql"
  - "supabase/tests/database/admin_notifications.test.sql"
  - "supabase/tests/database/game_visibility.test.sql"
  - "supabase/tests/database/link_reports.test.sql"
  - "supabase/tests/database/members_access.test.sql"
  - "supabase/tests/database/members_pseudonym.test.sql"
  - "supabase/tests/database/report_moderation.test.sql"
  - "tests/browser/admin-queue.test.mjs"
  - "tests/browser/game-proposals.test.mjs"
  - "tests/browser/game-visibility.test.mjs"
  - "tests/integration/admin-notifications-worker.test.mjs"
  - "tests/integration/demo.test.mjs"
  - "tests/integration/game-visibility.test.mjs"
  - "tests/integration/helpers.mjs"
  - "tests/integration/invite.test.mjs"
  - "tests/integration/link-reports.test.mjs"
  - "tests/integration/links.test.mjs"
  - "tests/integration/proposal-fixture.mjs"
  - "tests/integration/restore.test.mjs"
  - "tsconfig.json"
covered_digest: "v5:sha256:b1508ad30a6fd58c92d54893f462c14745ddc3c9540246336042699e048be319"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 15/17
  gaps_closed: []
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "When a webhook is set up (06-USER-SETUP.md), start the worker with `docker compose --profile admin-notifications up --build --detach admin-notifications`, then report a link and propose a game."
    expected: "Each arrives in that channel within about 30 seconds, as \"New link report\" or \"New game proposal\" with a working link to /admin/queue, no member text and no mention. The worker log shows `delivered:`."
    why_human: "Roadmap criterion 4 (MOD-06). No message to a real Discord channel has been observed. It needs the operator's webhook and permission. The user deferred it on 2026-12-30 (06-UAT.md test 1, skipped, not passed)."
---

# Phase 6: Reports and Admin Queue Verification Report

**Phase Goal:** As a member, I want to report bad links to the admin, so that the portal stays useful and follows our guidelines.
**Verified:** 2026-12-30T11:14:20Z (code at commit 71e116c; HEAD e9e28dc adds planning files only since)
**Status:** human_needed
**Re-verification:** Yes, a regeneration after commit 71e116c made the previous report stale. The previous report had no gaps, so this is a full verification.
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
| Follows the guidelines | The guidelines describe reporting and hiding; new members accept that text | Version 3 in `guidelines.ts`, `join_portal` and the page; pgTAP and join browser test; UAT test 3 | VERIFIED |

## Goal Achievement

### Observable Truths

Truths 1 to 5 are the roadmap success criteria, with the restating plan truths merged in. 6 to 17 are plan truths that add detail.

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A member reports a link with one of five reasons and an optional note | VERIFIED | Enum and `report_link` (M1, redefined in M3); dialog with `REPORT_REASONS`, 500 character note; `link-reports.test.mjs` 5/5; browser test |
| 2 | Open reports and pending proposals in one place, with a count that goes down | VERIFIED | Queue page adds the exact totals of both sections; `admin-queue.test.mjs` 2/2, `game-proposals.test.mjs` 1/1 |
| 3 | The admin removes the link with a reason or dismisses the report; a removal settles all reports of the link | VERIFIED | `admin_resolve_link_report`, trigger `settle_link_reports`; HTTP and browser tests |
| 4 | The admin gets a message in the chosen chat channel | UNCERTAIN | Triggers, claim and finish RPCs, worker and Compose profile exist and are wired; worker tests 9/9. No live message observed: see Human Verification |
| 5 | The admin hides a game and shows it again with all links intact; only the admin can, and hidden games leave every public read and write | VERIFIED | M3 policy and predicates in `game_links`, `link_counts`, `link_tags`, `game_link_rankings`, `add_link`, `set_link_vote`, `report_link`; HTTP 2/2 and browser 1/1 |
| 6 | The report dialog restores focus and keeps the input after a failure | VERIFIED | Tutorials section spec (in 462/462); browser test; UAT test 2 |
| 7 | The reports section works through load, stale, failure and empty states | VERIFIED | `open-reports.component.spec.ts` (in 462/462) |
| 8 | Members and visitors cannot open the queue; the old proposal address goes through the admin gate | VERIFIED | `app.routes.ts`; SQL functions check `is_admin()`; browser test |
| 9 | Returning from a game keeps view and filters; sign-out or role loss clears privileged results | VERIFIED | Browser visibility test; catalogue and game page specs |
| 10 | One event per new report or proposal in the same transaction; none for a rollback, duplicate or old row | VERIFIED | M4 AFTER INSERT triggers, unique `(kind, source_id)`, no backfill; `admin_notifications.test.sql` |
| 11 | Claims are bounded, exclusive, recoverable leases; only the current claim can finish | VERIFIED | M5 (`skip locked`, 5 minute lease); pgTAP |
| 12 | A delivery failure changes nothing about a submission; retries and terminal failures are tested | VERIFIED | Worker test: 503 leaves report and proposal in the queue, later delivered |
| 13 | An unconfigured worker claims nothing; credentials stay server side | VERIFIED | `readConfig` runs before `connect`; worker test; secrets only in the worker environment in `compose.yaml` |
| 14 | The opt-in worker polls on its own and stops without the portal | VERIFIED | `--loop`, stop and SIGTERM tests; profile `admin-notifications`. The image build and run are recorded in 06-07-SUMMARY, not repeated here |
| 15 | An older backup restores with public defaults; a current one keeps reports, hidden games, links, votes and proposals | VERIFIED (reported) | `restore.test.mjs` read, including the version 2 to 3 handling added by 71e116c. Not run by the verifier, as it starts containers; the orchestrator reports it passing on 71e116c |
| 16 | A restore replays no notification; backups hold no outbox rows | VERIFIED (reported) | `backup.mjs` excludes `private.admin_notifications`; same restore test |
| 17 | Portal and disclosures match the approved UI on both hosting variants | VERIFIED | UAT tests 2 and 3 pass (user). Docker variant smoke 24/24 run now, serving the same bundle names as a build of HEAD. The Apache variant (24/24 in 06-08, before later UI fixes) was not re-run; the phase does not change its configuration |

**Score:** 16/17 truths verified (0 present, behavior-unverified)

### Change since the previous report: guidelines version 3

| Check | Status | Evidence |
|-------|--------|----------|
| The app, the page and the database agree on version 3 | VERIFIED | `GUIDELINES_VERSION = 3`; `AccountApi` sends the constant; migration `20261230110000_guidelines_v3.sql` accepts 3 only and is applied locally |
| The function differs from version 2 in the number only | VERIFIED | Diff of the two `join_portal` bodies: one changed line |
| 2 and 4 are refused, 3 is accepted, joined members are not asked again | VERIFIED | `members_access.test.sql` (pgTAP 415/415) |
| Demo script and integration tests follow | VERIFIED | invite 10/10, links 14/14, demo 2/2, browser join 1/1 and invite 1/1 |
| CHANGELOG | VERIFIED | Entry under 0.5.0 |

WR-05 of the review is closed by this change.

### Advisory (New Scope, Unevidenced)

None.

### Required Artifacts

`verify.artifacts` passed for all eight plans (22 of 22). The five phase migrations, the guidelines migration, the queue page, the open reports section, the report dialog, the reports API, the routes, the worker, `compose.yaml` and `Dockerfile.notifications` were also read. No stub found.

### Key Link Verification

`verify.key-links` reports most links as "Target not referenced in source", because it looks for the literal target path. Checked by hand through the imports, RPC names and tests:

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
| `compose.yaml` (through the Dockerfile entry point) | Worker script | WIRED |
| `backup.mjs`, `restore.test.mjs` | outbox exclusion, visibility state | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Status |
|----------|------|--------|--------|
| Open reports section | `page` | `admin_open_link_reports` over `private.link_reports` | FLOWING |
| Proposal section | `page` | `admin_pending_game_proposals` | FLOWING |
| Queue total | `reports + proposals` | exact counts of both calls | FLOWING |
| Hidden games view and page | `hiddenGames`, `hiddenGame` | `admin_hidden_games`, `admin_hidden_game` | FLOWING |

### Behavioral Spot-Checks

Run by the verifier. Tests that share the local database ran one after the other.

| Check | Result | Status |
|-------|--------|--------|
| `npm run test:ci` | 462/462 | PASS |
| `npx supabase test db` | 415/415 in 17 files | PASS |
| `node scripts/check-architecture.mjs` | 216 files, 0 problems | PASS |
| `npm run build` | succeeded | PASS |
| Integration: link-reports, game-visibility, admin-notifications-worker | 5/5, 2/2, 9/9 | PASS |
| Integration: invite, links, demo | 10/10, 14/14, 2/2 | PASS |
| Browser: join, invite, admin-queue, game-visibility, game-proposals | 1/1, 1/1, 2/2, 1/1, 1/1 | PASS |
| `bash scripts/smoke.sh http://localhost:8080` | 24 PASS, 0 FAIL | PASS |
| Browser: tutorials | not re-run: `baldurs-gate-3` is hidden in the local data (user's own test). Orchestrator: passes on 71e116c while the game is visible | PASS (reported) |
| Integration: restore | not re-run: it starts its own containers. Orchestrator: passes on 71e116c | PASS (reported) |

The two rows marked "reported" are the orchestrator's observation, not the verifier's. No Discord call was made. Counts and checksums of accounts, games, links, reports, notification events, pseudonym claims and proposals were the same before and after the database, integration and browser tests.

### Probe Execution

None declared for this phase.

### Requirements Coverage

| Requirement | Source Plans | Status | Evidence |
|-------------|--------------|--------|----------|
| MOD-02 | 01, 03, 04, 08 | SATISFIED | Truths 1, 6 |
| MOD-03 | 01, 02, 03, 08 | SATISFIED | Truths 2, 7, 8 |
| MOD-05 | 02, 03, 08 | SATISFIED | Truth 3 |
| MOD-06 | 06, 07, 08 | NEEDS HUMAN | Truths 10 to 14 verified; live delivery not observed. REQUIREMENTS.md already marks it Complete |
| CAT-08 | 04, 05, 08 | SATISFIED | Truths 5, 9 |

All five IDs are claimed by plans; REQUIREMENTS.md maps no other ID to Phase 6, so none is orphaned.

### Test Quality Audit

No skipped, focused or todo test in `src/app`, `tests` or `supabase/tests`. Expected values are written in the tests, not generated from the code under test. Assertions are on values and multi-step behaviour. The delivery to Discord is tested against a fake transport only, which proves the request and the handling of answers, not that Discord accepts it. No blocker.

### Decision Coverage

Skipped: the phase has no CONTEXT.md.

### Anti-Patterns Found

No `TBD`, `FIXME`, `XXX`, `TODO` or `HACK` in the lines added by the phase. No blocker. Open items:

| Item | Severity | Impact |
|------|----------|--------|
| IN-03: reports have no rate limit | Info | One member can fill the queue and the channel |
| A queue row links neither to the reported address nor to its game | Warning | The admin has to find the link on the game page before deciding |
| "Report sent." reaches screen readers only; sighted members see the form close | Warning | A member may report again (stored once) |
| WR-06, IN-02, IN-06 (retry loop, offset paging above 100, duplicated list logic) | Info | No effect on the goal |
| Without a running worker, events stay `pending`; the first start sends all of them, also for items already handled. 06-USER-SETUP.md says waiting ones are sent, the README does not say it plainly. One event waits in the local database now | Info | Possible burst of old notices at first setup |
| 06-REVIEW-DISPOSITION.md says `open: 5` but lists four open rows; the last line of 06-VALIDATION.md still names zoom, screen reader and legal wording as open | Info | Planning records lag behind the UAT |

### When no channel is configured

The portal, the report form and the admin queue work as usual. Nothing is sent. The worker is not started by a plain `docker compose up`, and if started without complete settings it logs "not configured, nothing claimed" and exits with code 1. Under Compose, `restart: unless-stopped` then starts it again until it is stopped or the settings are complete.

## Human Verification Required

1. **Live chat notice (deferred by the user).** When a webhook is set up, start the worker, report a link and propose a game. Expected: both arrive in the chosen channel with a working queue link and no member text. Why human: needs the operator's webhook and permission.

The hand checks and the legal wording of the previous report are done (06-UAT.md tests 2 and 3, pass).

## Gaps Summary

No gaps found. The code delivers reporting, the combined queue, both decisions, hiding and showing, guidelines that describe them, and the notification pipeline up to the Discord request.

The status stays `human_needed` for one reason: a message in a real channel has not been observed. The user chose to defer that check, which is recorded as skipped and not as passed. Proceeding with it open is the user's decision; no code change is called for.

---

_Verified: 2026-12-30T11:14:20Z_
_Verifier: Claude (gsd-verifier)_
