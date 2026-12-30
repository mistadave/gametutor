---
phase: 06-reports-and-admin-queue
fixed_at: 2026-12-30T09:56:14Z
review_path: /home/dstaehel/Documents/dev/gametutor/.planning/phases/06-reports-and-admin-queue/06-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 6: Code Review Fix Report

**Fixed at:** 2026-12-30T09:56:14Z
**Source review:** /home/dstaehel/Documents/dev/gametutor/.planning/phases/06-reports-and-admin-queue/06-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 7 (WR-01, WR-02, WR-03, WR-04, IN-01, IN-04, IN-05)
- Fixed: 7
- Skipped: 0

Not in scope and unchanged: WR-05 (the user's decision), WR-06, IN-02, IN-03, IN-06 (open).

All findings matched the code. The local model server was unreachable (`harness.sh check` exit 3, no
route to host), so Claude wrote all changes. No migration was needed or changed.

## Fixed Issues

### WR-01: The report form closes silently and loses its input on any session refresh

**Status:** fixed: requires human verification
**Files modified:** `src/app/links/components/tutorials-section/tutorials-section.component.ts`, `src/app/links/components/tutorials-section/tutorials-section.component.html`, `src/app/links/components/tutorials-section/tutorials-section.component.spec.ts`, `src/app/links/components/report-link-dialog/report-link-dialog.component.ts`
**Commit:** 3c82d6d
**Applied fix:** The reset condition of the report form is now a computed value, so an unchanged session keeps the form and its note. When the right to report is lost, the section announces "Your report was not sent." and focuses the Tutorials heading. Unlike the review's sketch, "not sent" is not claimed while a report is still under way, because it may arrive; the `closed` output carries `sending` for that. Both new tests failed before the fix.

### WR-02: "Try again" for a link that can no longer be reported

**Files modified:** `src/app/links/components/report-link-dialog/report-link-dialog.component.ts`, `src/app/links/components/tutorials-section/tutorials-section.component.spec.ts`
**Commit:** d8a9a0f
**Applied fix:** For a removed or missing link the form says "This link is no longer listed, so it can't be reported."

### WR-03: The worker leases a whole batch but abandons it at the first rate limit or refusal

**Status:** fixed: requires human verification
**Files modified:** `scripts/admin-notifications.mjs`, `tests/integration/admin-notifications-worker.test.mjs`
**Commit:** 502a5ae
**Applied fix:** One event is claimed right before it is sent, at most 10 per run. A stop signal ends the run before the next claim. The fake database of the worker test now hands out one event per claim and checks that unsent events stay unclaimed; four tests failed before the fix.

### WR-04: Test runs leave waiting notifications that the worker later posts to the real channel

**Files modified:** `tests/integration/helpers.mjs`, `tests/integration/proposal-fixture.mjs`
**Commit:** ebfe58d
**Applied fix:** `cleanUp()` deletes the report notifications before the links, and `proposalFixture().close()` deletes the proposal notifications before the games. The outbox held 0 rows before and after `npm run test:stack`.

### IN-01: The outcome is dropped when the report form is closed while sending

**Status:** fixed: requires human verification
**Files modified:** `src/app/links/components/report-link-dialog/report-link-dialog.component.ts`, `src/app/links/components/tutorials-section/tutorials-section.component.ts`, `src/app/links/components/tutorials-section/tutorials-section.component.html`, `src/app/links/components/tutorials-section/tutorials-section.component.spec.ts`
**Commit:** 5aa44d6
**Applied fix:** A late answer is announced in the status region: "Report sent.", "Your report couldn't be sent." or the sentence of WR-02. It is still ignored when another person, or nobody, is signed in by then.

### IN-04: The worker sends the service key over plain HTTP to any host

**Files modified:** `scripts/admin-notifications.mjs`, `tests/integration/admin-notifications-worker.test.mjs`, `README.md`
**Commit:** 8e81325
**Applied fix:** `http:` is accepted for `localhost`, `127.0.0.1` and `host.docker.internal` only. A backend reached over plain HTTP under any other name, also in a local network, is now refused.

### IN-05: The guidelines say reports are kept, but deleting a link deletes them

**Files modified:** `src/app/legal/pages/guidelines-page/guidelines-page.component.html`, `src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts`
**Commit:** 6181e36
**Applied fix:** The sentence now ends "unless the link itself is deleted". This changes the guidelines text again under version 2, which belongs to the open decision on WR-05.

## Notes

- The announcements of WR-01 and IN-01 are new copy, not in the copywriting contract of `06-UI-SPEC.md`. They use the visually hidden status region, so sighted users see only the form closing and the page's account text.

## Verification

All run in the main checkout (worktrees are switched off), after the last commit:

| Check | Result |
|-------|--------|
| `npm run test:ci` | 462 of 462 passed |
| `node scripts/check-architecture.mjs` | 216 files, 0 problems |
| `npm run build` | succeeded |
| `npm run test:stack` | 75 of 75 passed, 0 skipped |
| Rows in `private.admin_notifications` | 0 before, 0 after |

---

_Fixed: 2026-12-30T09:56:14Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
