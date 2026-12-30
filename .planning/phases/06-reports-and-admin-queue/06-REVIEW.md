---
phase: 06-reports-and-admin-queue
reviewed: 2026-12-30T09:46:41Z
depth: standard
files_reviewed: 65
files_reviewed_list:
  - Dockerfile.notifications
  - README.md
  - compose.yaml
  - package.json
  - scripts/admin-notifications.mjs
  - scripts/backup.mjs
  - scripts/restore.mjs
  - src/app/app-header.component.html
  - src/app/app-header.component.spec.ts
  - src/app/app.routes.ts
  - src/app/catalogue/data/games.api.spec.ts
  - src/app/catalogue/data/games.api.ts
  - src/app/catalogue/data/games.testing.ts
  - src/app/catalogue/model/filter-games.spec.ts
  - src/app/catalogue/model/game.ts
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
  - src/app/catalogue/pages/game-page/game-page.component.html
  - src/app/catalogue/pages/game-page/game-page.component.scss
  - src/app/catalogue/pages/game-page/game-page.component.spec.ts
  - src/app/catalogue/pages/game-page/game-page.component.ts
  - src/app/legal/pages/guidelines-page/guidelines-page.component.html
  - src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts
  - src/app/legal/pages/privacy-page/privacy-page.component.html
  - src/app/legal/pages/privacy-page/privacy-page.component.spec.ts
  - src/app/links/components/report-link-dialog/report-link-dialog.component.ts
  - src/app/links/components/tutorials-section/tutorials-section.component.html
  - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
  - src/app/links/components/tutorials-section/tutorials-section.component.ts
  - src/app/links/data/links.api.ts
  - src/app/links/data/links.testing.ts
  - src/app/links/index.ts
  - src/app/links/model/link.ts
  - src/app/proposals/data/proposals.api.ts
  - src/app/proposals/index.ts
  - src/app/proposals/pages/review-proposals-page/review-proposals-page.component.html
  - src/app/proposals/pages/review-proposals-page/review-proposals-page.component.scss
  - src/app/proposals/pages/review-proposals-page/review-proposals-page.component.spec.ts
  - src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts
  - src/app/reports/components/open-reports/open-reports.component.html
  - src/app/reports/components/open-reports/open-reports.component.scss
  - src/app/reports/components/open-reports/open-reports.component.spec.ts
  - src/app/reports/components/open-reports/open-reports.component.ts
  - src/app/reports/data/reports.api.ts
  - src/app/reports/index.ts
  - src/app/reports/pages/admin-queue-page/admin-queue-page.component.spec.ts
  - src/app/reports/pages/admin-queue-page/admin-queue-page.component.ts
  - supabase/migrations/20261230100000_link_reports.sql
  - supabase/migrations/20261230100100_report_moderation.sql
  - supabase/migrations/20261230100200_game_visibility.sql
  - supabase/migrations/20261230100300_admin_notifications.sql
  - supabase/migrations/20261230100400_admin_notification_delivery.sql
  - supabase/tests/database/admin_notifications.test.sql
  - supabase/tests/database/game_visibility.test.sql
  - supabase/tests/database/link_reports.test.sql
  - supabase/tests/database/members_access.test.sql
  - supabase/tests/database/report_moderation.test.sql
  - tests/browser/admin-queue.test.mjs
  - tests/browser/game-proposals.test.mjs
  - tests/browser/game-visibility.test.mjs
  - tests/integration/admin-notifications-worker.test.mjs
  - tests/integration/game-visibility.test.mjs
  - tests/integration/link-reports.test.mjs
  - tests/integration/restore.test.mjs
findings:
  critical: 0
  warning: 6
  info: 6
  total: 12
  necessity: 1
status: issues_found
---

# Phase 6: Code Review Report

**Reviewed:** 2026-12-30T09:46:41Z
**Depth:** standard
**Files Reviewed:** 65 (`src/app/core/database.types.ts` skipped as generated)
**Status:** issues_found

## Summary

Reviewed the report, moderation, visibility and notification migrations, the worker, backup and restore, the Angular queue, game page, catalogue and report form, and the legal texts. No test suite was run. Spec and test files were checked for reliability problems only, mostly by pattern scan and partial reading.

I found no access-rule, grant or lock-order defect. The new tables have no client grants, every new function revokes and grants by role and checks the caller in the database, and contributions and hiding lock account, game and link in a consistent order. The privacy notice matches the stored data in substance. Backup and restore leave the notification outbox out as described.

The defects are in the report form, the worker's batch handling, leftover test data and the guidelines version.

`package.json` is still at 0.4.0. The version bump and `CHANGELOG.md` entry that the project rules require must land in the phase completion commit.

## Warnings

### WR-01: The report form closes silently and loses its input on any session refresh

**File:** `src/app/links/components/tutorials-section/tutorials-section.component.ts:126-129` (also `:256-258`, `src/app/links/components/report-link-dialog/report-link-dialog.component.ts:103`)

**Issue:** `reporting` is a `linkedSignal` whose `source` is an inline function reading `this.session.state()` directly. The source is not memoized, so it resets to `null` whenever the session signal gets a new object, even if the string it builds is unchanged. `SessionService.refresh()` always sets a new object. I confirmed this with Angular 22.3.4 in Node: after setting the state to equal values, `reporting()` went from the link to `null`.

Failure scenario: a member is suspended while the form is open and presses "Report link". The server answers 42501, the dialog calls `session.refresh()`, and the dialog disappears. `reportClosed()` returns at `if (!link) return`, so there is no message and no focus handling. The reported-from button is gone too, so focus falls to `body`. The member may well think the report was sent. If the refresh returns the same state, the typed note is still lost, although the UI contract says to keep form values after a failed request.

**Fix:** Memoize the source, and handle the case where the right to report is really gone.
```ts
private readonly reportContext = computed(
  () => `${this.slug()} ${this.session.state().userId} ${this.canAdd()}`,
);
protected readonly reporting = linkedSignal({
  source: this.reportContext,
  computation: (): TutorialLink | null => null,
});

protected reportClosed(): void {
  const link = this.reporting();
  if (!link) {
    // The right to report went away under the open form.
    if (document.activeElement === document.body) this.focusHeading();
    return;
  }
  ...
}
```
For the refused case, also announce that the report was not sent (for example a `refused` output like the one of `RemoveLinkDialogComponent`).

### WR-02: "Try again" for a link that can no longer be reported

**File:** `src/app/links/components/report-link-dialog/report-link-dialog.component.ts:104-106`

**Issue:** For `linkRemoved` and `noSuchLink` the dialog emits `gone` and then shows the generic "Your report couldn't be sent. Try again." A retry cannot succeed: the link was removed or deleted, or its game was hidden. The list behind the dialog reloads and drops the row, while the form still invites the member to resend. `RemoveLinkDialogComponent` already handles this case with its own sentence.

**Fix:**
```ts
const gone = problem === 'linkRemoved' || problem === 'noSuchLink';
if (gone) this.gone.emit();
this.problem.set(gone ? "This link is no longer listed, so it can't be reported." : NOT_SENT);
```

### WR-03: The worker leases a whole batch but abandons it at the first rate limit or refusal

**File:** `scripts/admin-notifications.mjs:93-121`

**Issue:** `deliverBatch` claims 10 events, which raises `attempts` and sets a 5-minute lease on all of them. It returns at the first `hold` or `refused` answer. The events that were not sent keep the lease and the extra attempt.

Failure scenario: the worker starts with a backlog and Discord answers 429 with a wait of a few seconds after five messages. The other four wait 5 minutes instead of those seconds. During a longer rate limit, events collect attempts without ever being sent, so they reach `MAX_ATTEMPTS` and are marked `failed` after far fewer real tries than the 50 the README states. A stop signal during a batch has the same effect.

**Fix:** Claim one event immediately before sending it, up to `BATCH` per run, so nothing is leased that is not being sent.
```js
for (let n = 0; n < limit && !signal?.aborted; n++) {
  const claimed = await client.rpc('claim_admin_notifications', { p_limit: 1 });
  if (claimed.error) { log(...); return { failed: true }; }
  const [event] = claimed.data;
  if (!event) break;
  // send and finish as now
}
```
The fake database in the worker test must then answer one event per claim.

### WR-04: Test runs leave waiting notifications that the worker later posts to the real channel

**File:** `tests/integration/helpers.mjs:92-99`, `tests/integration/proposal-fixture.mjs:71-75`

**Issue:** Each report and proposal created by `link-reports.test.mjs`, the browser tests `admin-queue` and `game-proposals`, and others writes a row in `private.admin_notifications`. That table has no foreign key, and `cleanUp()` and `proposalFixture().close()` do not delete from it. Only the worker test removes its own events. After `npm run test:stack`, starting the worker against the local stack sends one "New link report" or "New game proposal" message per leftover row to the moderator channel. This already happened during the phase: `06-08-SUMMARY.md` records that 15 such events were deleted by hand and that 7 older ones were left. The local outbox was empty when this review checked it (read-only query).

**Fix:** Delete the events before deleting their items.
```js
// in cleanUp(), before the links are deleted
sql(`delete from private.admin_notifications where kind = 'link_report' and source_id in (
       select r.id from private.link_reports r
       join private.links l on l.id = r.link_id
       join auth.users u on u.id in (l.author_id, r.reporter_id)
       where u.email = '${email}')`);
```
In `proposalFixture().close()`, delete the `game_proposal` events whose `source_id` is one of the fixture game ids, before deleting the games.

### WR-05: The guidelines text changed, but the version stayed 2

**File:** `src/app/legal/pages/guidelines-page/guidelines-page.component.html:2` (rule at `:88-89`), `src/app/core/guidelines.ts:2`

**Issue:** Sections 4 and 6 gained new rules (reports, hidden games, no reporting while suspended, the chat notice). The page's own section 8 says a change gets a new version number and date, and the component comment says the same. Only the date changed. The stored `guidelines_version = 2` now stands for two different texts, so it cannot be told which one a member accepted. `06-08-SUMMARY.md` records this as a deliberate deferral until before the public release.

**Fix:** Raise `GUIDELINES_VERSION` to 3 and add a migration that makes `join_portal` require 3, as `20261228180000_guidelines_v2.sql` did. Existing members are not asked again. The test helpers that send `p_guidelines_version: 2` need the new number. If the deferral stands, track it as a release blocker for Phase 7.

### WR-06: Impossible-state guard: the retry loop in `report_link`

**File:** `supabase/migrations/20261230100200_game_visibility.sql:185-197` (first written in `20261230100000_link_reports.sql:51-64`)

**Category:** necessity

**Issue:** The loop retries when the conflicting open report "was resolved between the two statements". That cannot happen. `report_link` holds `for share` on the link row (`20261230100200_game_visibility.sql:181`). Every runtime path that resolves a report needs a conflicting lock on that row first: `admin_resolve_link_report` takes `for no key update` (`20261230100100_report_moderation.sql:47`), the `settle_link_reports` trigger runs only from an update of the link, and deleting the link locks it too. The pattern comes from `add_link`, where no such lock exists on the duplicate row.

**Fix:** Replace the loop with the insert followed by the select, and state the lock invariant in a comment. A new forward migration is only worth it if the function is changed for another reason.

## Info

### IN-01: The outcome is dropped when the report form is closed while sending

**File:** `src/app/links/components/report-link-dialog/report-link-dialog.component.ts:89-101`
**Issue:** Escape and "Close report form" stay usable during "Sending report…". A later failure is then never shown, and a success is never announced. The queue dialogs and the visibility dialog do report late outcomes.
**Fix:** Pass the late result to the tutorials section, which can announce "Report sent." or the failure in its status region.

### IN-02: Offset paging skips entries when the queue shrinks between pages

**File:** `src/app/reports/components/open-reports/open-reports.component.ts:92`, `src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts:82`
**Issue:** With more than 100 entries, "Load more" uses the number of shown rows as the offset. If a reported link is removed from its game page in another tab meanwhile, the next page skips as many open reports as were settled and keeps the settled rows. If the offset ends up past the new total, the request fails and repeats the same offset.
**Fix:** Re-read from 0 with `size = shown + PAGE`, or page by `(created_at, id)`.

### IN-03: Reports have no rate limit

**File:** `supabase/migrations/20261230100000_link_reports.sql:19`
**Issue:** One open report per member and link is the only bound. A member can report every listed link in a loop, which fills the queue (no bulk dismiss) and sends one chat message each. Adding links is limited to 10 per hour.
**Fix:** Cap reports per member per hour in `report_link`, or accept the risk for an invite-only group and note it.

### IN-04: The worker sends the service key over plain HTTP to any host

**File:** `scripts/admin-notifications.mjs:28-35`
**Issue:** `SUPABASE_URL` may be `http:` for any host. A mistyped hosted address sends the key that opens all data unencrypted.
**Fix:** Allow `http:` only for `localhost`, `127.0.0.1` and `host.docker.internal`.

### IN-05: The guidelines say reports are kept, but deleting a link deletes them

**File:** `src/app/legal/pages/guidelines-page/guidelines-page.component.html:49`
**Issue:** "Reports are kept with the portal's moderation records, also after the decision." Reports cascade with the link (`20261230100000_link_reports.sql:9`), so an author who deletes a reported link erases its open and decided reports. The privacy notice says this correctly.
**Fix:** Add "unless the link itself is deleted" to the guidelines sentence.

### IN-06: The two queue sections duplicate their list logic

**File:** `src/app/reports/components/open-reports/open-reports.component.ts`, `src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts`
**Issue:** `loadMore`, `read`, `finish`, `focusRow`, `checkRight` and the style sheet are near copies, so a paging or focus fix has to be made twice.
**Fix:** Move the paged-section state into one shared helper when either section next changes.

---

_Reviewed: 2026-12-30T09:46:41Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
