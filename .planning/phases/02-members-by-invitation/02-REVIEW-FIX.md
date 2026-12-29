---
phase: 02-members-by-invitation
fixed_at: 2026-12-28T08:47:03Z
review_path: .planning/phases/02-members-by-invitation/02-REVIEW.md
iteration: 1
findings_in_scope: 9
fixed: 9
skipped: 0
status: all_fixed
---

# Phase 2: Code Review Fix Report

**Fixed at:** 2026-12-28T08:47:03Z
**Source review:** `02-REVIEW.md`, and T-02-39 from the security audit
**Iteration:** 1

**Summary:**
- Findings in scope: 9
- Fixed: 9
- Skipped: 0
- Not in scope: IN-03, IN-04, IN-07, and the Ctrl+C part of IN-05

Each new test was run before its fix and failed, except where noted.

## Fixed Issues

### T-02-39: a session was taken from the address of the page

**Commit:** 725dbda
**Applied fix:** `detectSessionInUrl: false` in `src/app/core/supabase.service.ts`.
**Test:** `supabase.service.spec.ts`, "takes no session from the address of the page", against the real client.

### WR-01: a second pending link replaced the one in the open dialog

**Commit:** d6d117d
**Applied fix:** one link request at a time over all rows and the invite form, none while the link
dialog is open. The other link buttons are `aria-disabled` meanwhile.
**Test:** three specs in `members-page.component.spec.ts`.

### WR-02: `npm run admin` promoted any existing member

**Commit:** 98da11e
**Applied fix:** new function `public.account_role(email)` for `service_role` only, in
`supabase/migrations/20261228120000_review_fixes.sql`. The command reads the role before it makes a
link and stops for an account that is not an admin, unless `--promote` is given. The "Admin" tag now
also shows on open invites. README and `database.types.ts` updated.
**Test:** `tests/integration/admin.test.mjs` (real command), `members_access.test.sql`,
`account-row.component.spec.ts`.

### WR-03: an account that could not be loaded was reported as signed in

**Commit:** 313097f
**Applied fix:** without a link, `/join` and `/new-password` show "Your account can't be loaded" with
"Reload account" and continue at the right step after a reload.
**Test:** specs of both pages; the two specs that asserted the wrong texts are corrected.

### WR-04: one account could reserve any number of pseudonyms

**Commit:** 1f0d73b
**Applied fix:** `private.claim_pseudonym` refuses an eleventh name (`too_many_pseudonyms`); a name
the account holds can still be taken back. The account page says so at the field. The database part is
in the same new migration as WR-02.
**Test:** `members_pseudonym.test.sql`, `account.api.spec.ts`, `account-page.component.spec.ts`. The
existing pgTAP test took more than ten names with one account and now clears claims between sections.

### IN-01: a 429 on the link step read as a server outage

**Commit:** 6260a21
**Applied fix:** `acceptLink` reports `tooMany` for status 429 and the link step shows "Too many
attempts. Wait a few minutes and try again."
**Test:** `account.api.spec.ts`, `link-step.component.spec.ts`, specs of both pages.

### IN-02: a recovery sign-in in another tab was ignored

**Commit:** 960eaad
**Applied fix:** `PASSWORD_RECOVERY` is handled like `SIGNED_IN`.
**Test:** `session.service.spec.ts`. A further spec in `new-password-page.component.spec.ts` keeps the
page that used the link on its way; it guards existing behaviour and passed before the fix. A one-off
walk in headless Chrome (not committed) confirmed both, with the link used in a same-origin frame as
the second page.

### IN-05: `backup.mjs` did not check the token removal and hid its own errors

**Commit:** b3197df
**Applied fix:** the backup fails and leaves no file when the account block is not found; other
failures keep their own message.
**Test:** `tests/integration/backup.test.mjs`, with a stand-in for `npx`.

### IN-06: two tests covered less than they said

**Commit:** aab0bb2
**Applied fix:** the restore test also makes an open recovery link and checks that it is neither in
the backup nor usable after the restore. The misleading spec is renamed.
**Test:** the new assertion failed against a backup script changed for one run to empty only the first
token. The rename needs no test.

## Verification

All in the main checkout (no worktree), on commit `aab0bb2`, 08:44:57 to 08:46:52 UTC.

| Check | Result |
|-------|--------|
| `check-architecture.mjs` and its tests | 151 files, 0 problems; 37 pass |
| `logic.test.ts` of `invite-member` | 4 pass |
| `npm run build` and `check-secrets.sh` | initial total 328.81 kB, no secret key |
| `npm run test:ci` | 601 of 601 pass |
| `supabase db lint --schema public,private --fail-on warning` | no errors |
| `supabase test db` | 5 files, 160 assertions, pass |
| `npm run test:stack` | 38 pass, 0 fail |
| `docker compose up --build --detach --wait` | healthy |
| `smoke.sh` on 8080 | 23 PASS, 0 FAIL |

Test accounts and pseudonym claims left in the local database: 0.

Not run: the Apache variant on 8081, and CI (needs a push). The function code did not change, so the
edge runtime was not restarted.

## Note

While this work ran, two commits added a versioning rule to `.claude/CLAUDE.md` (82657d4, 190d672).
These fixes belong to the unfinished phase 2, so no version or `CHANGELOG.md` entry was made here. The
entry for 0.2.0 should mention `--promote`, the limit of ten pseudonyms and the new migration.

---

_Fixed: 2026-12-28T08:47:03Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
