---
phase: 02-members-by-invitation
reviewed: 2026-12-28T08:30:56Z
depth: standard
files_reviewed: 144
files_reviewed_list:
  - .dockerignore
  - .github/workflows/ci.yml
  - .gitignore
  - Dockerfile
  - README.md
  - compose.yaml
  - deploy/nginx/default.conf.template
  - package.json
  - public/config.json
  - scripts/admin.mjs
  - scripts/backup.mjs
  - scripts/browser.mjs
  - scripts/check-secrets.sh
  - scripts/render.mjs
  - scripts/restore.mjs
  - scripts/serve-build.mjs
  - scripts/smoke.sh
  - scripts/stack.mjs
  - src/app/access-gate.component.spec.ts
  - src/app/access-gate.component.ts
  - src/app/account/components/join-form/join-form.component.html
  - src/app/account/components/join-form/join-form.component.spec.ts
  - src/app/account/components/join-form/join-form.component.ts
  - src/app/account/components/link-problem/link-problem.component.spec.ts
  - src/app/account/components/link-problem/link-problem.component.ts
  - src/app/account/components/link-step/link-step.component.scss
  - src/app/account/components/link-step/link-step.component.spec.ts
  - src/app/account/components/link-step/link-step.component.ts
  - src/app/account/data/account-error.ts
  - src/app/account/data/account.api.spec.ts
  - src/app/account/data/account.api.ts
  - src/app/account/data/account.testing.ts
  - src/app/account/index.ts
  - src/app/account/model/credentials.spec.ts
  - src/app/account/model/credentials.ts
  - src/app/account/model/one-time-link.ts
  - src/app/account/pages/account-page/account-page.component.html
  - src/app/account/pages/account-page/account-page.component.scss
  - src/app/account/pages/account-page/account-page.component.spec.ts
  - src/app/account/pages/account-page/account-page.component.ts
  - src/app/account/pages/join-page/join-page.component.html
  - src/app/account/pages/join-page/join-page.component.scss
  - src/app/account/pages/join-page/join-page.component.spec.ts
  - src/app/account/pages/join-page/join-page.component.ts
  - src/app/account/pages/new-password-page/new-password-page.component.html
  - src/app/account/pages/new-password-page/new-password-page.component.scss
  - src/app/account/pages/new-password-page/new-password-page.component.spec.ts
  - src/app/account/pages/new-password-page/new-password-page.component.ts
  - src/app/account/pages/sign-in-page/sign-in-page.component.html
  - src/app/account/pages/sign-in-page/sign-in-page.component.spec.ts
  - src/app/account/pages/sign-in-page/sign-in-page.component.ts
  - src/app/app-header.component.html
  - src/app/app-header.component.scss
  - src/app/app-header.component.spec.ts
  - src/app/app-header.component.ts
  - src/app/app.component.html
  - src/app/app.component.scss
  - src/app/app.component.spec.ts
  - src/app/app.component.ts
  - src/app/app.routes.ts
  - src/app/catalogue/data/games.api.spec.ts
  - src/app/catalogue/data/games.api.ts
  - src/app/core/app-config.spec.ts
  - src/app/core/app-config.ts
  - src/app/core/deadline.spec.ts
  - src/app/core/deadline.ts
  - src/app/core/guidelines.ts
  - src/app/core/session.service.spec.ts
  - src/app/core/session.service.ts
  - src/app/core/session.testing.ts
  - src/app/core/shell-messages.service.spec.ts
  - src/app/core/shell-messages.service.ts
  - src/app/core/supabase.service.ts
  - src/app/legal/index.ts
  - src/app/legal/pages/guidelines-page/guidelines-page.component.html
  - src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts
  - src/app/legal/pages/guidelines-page/guidelines-page.component.ts
  - src/app/legal/pages/privacy-page/privacy-page.component.html
  - src/app/legal/pages/privacy-page/privacy-page.component.spec.ts
  - src/app/legal/pages/privacy-page/privacy-page.component.ts
  - src/app/members/components/account-row/account-row.component.html
  - src/app/members/components/account-row/account-row.component.scss
  - src/app/members/components/account-row/account-row.component.spec.ts
  - src/app/members/components/account-row/account-row.component.ts
  - src/app/members/components/invite-form/invite-form.component.spec.ts
  - src/app/members/components/invite-form/invite-form.component.ts
  - src/app/members/components/link-dialog/link-dialog.component.html
  - src/app/members/components/link-dialog/link-dialog.component.spec.ts
  - src/app/members/components/link-dialog/link-dialog.component.ts
  - src/app/members/components/reinstate-dialog/reinstate-dialog.component.spec.ts
  - src/app/members/components/reinstate-dialog/reinstate-dialog.component.ts
  - src/app/members/components/remove-invite-dialog/remove-invite-dialog.component.spec.ts
  - src/app/members/components/remove-invite-dialog/remove-invite-dialog.component.ts
  - src/app/members/components/suspend-dialog/suspend-dialog.component.spec.ts
  - src/app/members/components/suspend-dialog/suspend-dialog.component.ts
  - src/app/members/data/members.api.spec.ts
  - src/app/members/data/members.api.ts
  - src/app/members/data/members.testing.ts
  - src/app/members/index.ts
  - src/app/members/model/account.spec.ts
  - src/app/members/model/account.ts
  - src/app/members/model/portal-link.spec.ts
  - src/app/members/model/portal-link.ts
  - src/app/members/pages/members-page/members-page.component.html
  - src/app/members/pages/members-page/members-page.component.scss
  - src/app/members/pages/members-page/members-page.component.spec.ts
  - src/app/members/pages/members-page/members-page.component.ts
  - src/app/shared/ui/button/button.component.scss
  - src/app/shared/ui/button/button.component.spec.ts
  - src/app/shared/ui/button/button.component.ts
  - src/app/shared/ui/checkbox/checkbox.component.scss
  - src/app/shared/ui/checkbox/checkbox.component.spec.ts
  - src/app/shared/ui/checkbox/checkbox.component.ts
  - src/app/shared/ui/dialog/dialog.component.scss
  - src/app/shared/ui/dialog/dialog.component.spec.ts
  - src/app/shared/ui/dialog/dialog.component.ts
  - src/app/shared/ui/input-field/input-field.component.scss
  - src/app/shared/ui/input-field/input-field.component.spec.ts
  - src/app/shared/ui/input-field/input-field.component.ts
  - src/app/shared/ui/notice/notice.component.scss
  - src/app/shared/ui/notice/notice.component.spec.ts
  - src/app/shared/ui/notice/notice.component.ts
  - src/app/shared/ui/status-message/status-message.component.html
  - src/app/shared/ui/status-message/status-message.component.spec.ts
  - src/app/shared/ui/status-message/status-message.component.ts
  - src/styles.scss
  - src/styles/tokens.scss
  - supabase/config.jsonc
  - supabase/functions/invite-member/deno.json
  - supabase/functions/invite-member/index.ts
  - supabase/functions/invite-member/logic.test.ts
  - supabase/functions/invite-member/logic.ts
  - supabase/migrations/20261228100000_members.sql
  - supabase/migrations/20261228110000_member_admin.sql
  - supabase/tests/database/members_access.test.sql
  - supabase/tests/database/members_admin.test.sql
  - supabase/tests/database/members_pseudonym.test.sql
  - tests/browser/invite.test.mjs
  - tests/browser/join.test.mjs
  - tests/browser/session.test.mjs
  - tests/integration/helpers.mjs
  - tests/integration/invite.test.mjs
  - tests/integration/links.test.mjs
  - tests/integration/restore.test.mjs
findings:
  critical: 0
  warning: 4
  info: 7
  total: 11
  necessity: 0
status: issues_found
---

# Phase 2: Code Review Report

**Reviewed:** 2026-12-28T08:30:56Z
**Depth:** standard
**Files Reviewed:** 144 (of 145 listed; the generated `database.types.ts` was skipped)
**Status:** issues_found

## Summary

No way was found for a visitor or a member to gain rights they should not have. Grants, row level
security, the admin check inside every admin function and the order of checks in `invite-member` hold
up. A read-only query confirmed that `anon` can execute no function in `public` or `private`.

Four defects should be fixed. Two concern the admin's own actions (a link swapped under the open
dialog, silent promotion to admin), one a wrong message when the account cannot be loaded, and one
unbounded pseudonym reservation.

The findings come from reading the source and from read-only checks. No test suite was run, and the
local database holds no accounts, so no scenario below was reproduced live.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: A second pending link silently replaces the one in the open dialog

**File:** `src/app/members/pages/members-page/members-page.component.ts:130-149`

**Issue:** `createLink` blocks a second request only for the same user id (line 132), and the invite
form is independent of the rows. `show()` sets `shown` without looking at what is already there.

Sequence: press "Create recovery link" for A, then for B before A has answered (calls may take up to
10 seconds). The dialog opens for A. B's answer then replaces heading and link inside the same
dialog, and `copied` resets.

- A's link is never seen again. It was still created, so it has already replaced any link sent to A
  earlier.
- If the admin presses "Copy link" just as the content changes, B's link goes to A, who can then set
  B's password.

**Fix:** Allow one link request at a time, for rows and the invite form together. For the rows:

```ts
if (this.working().size > 0 || this.shown()) return;
```

and pass the same "busy" state to `app-invite-form`. Alternatively queue the answers and show the
next link only after the dialog has closed.

### WR-02: `npm run admin` promotes any existing member to admin, and nothing undoes it

**File:** `scripts/admin.mjs:28-35`, `src/app/members/components/account-row/account-row.component.html:8-12`

**Issue:** On `email_exists` the script makes a recovery link and then calls `set_admin` without
asking. `set_admin` sets `role = 'admin'` on any account. Running the command with a member's address,
by a typo or to help a friend who forgot their password, makes that friend an admin. The link it
prints also lets whoever receives it use the portal as an admin. D-06 says there is one admin, and no
screen or command removes the role; only SQL does.

Related: the "Admin" tag is rendered only for joined rows (line 11 is inside the `@else` of
`!joined()`). The mistyped admin invite that the README describes therefore looks like an ordinary
open invite. "New invite link" keeps its admin role, so sending that address a link later creates a
second admin, which shows only once that person has joined.

**Fix:**
- Call `set_admin` only for a newly invited address. For an existing account that is not an admin,
  stop unless the command is given an explicit `--promote`. This needs a `service_role` function that
  returns role and joined state without changing them.
- Show the "Admin" tag for unjoined rows too.

### WR-03: A failed account load is reported as "already signed in" or "You need a recovery link"

**File:** `src/app/account/pages/new-password-page/new-password-page.component.ts:87-90`,
`src/app/account/pages/join-page/join-page.component.ts:68-69`,
`src/app/core/session.service.ts:61,108,144,152`

**Issue:** Neither view handles `detailsUnavailable`. That state carries no `userId`, so
`passwordPending()` is false even though the mark is in storage.

- A person has used their recovery link, reloads `/new-password` while the server is slow, and reads
  "You need a recovery link. Ask the admin for one." Their link is used up, the form is gone and no
  retry is offered.
- A person who has not finished joining reloads `/join` in the same situation and reads "You are
  already signed in". There is no retry either.

For the header, the UI contract says this state claims nothing about role or status. The specs ("tells a
signed-in account (detailsUnavailable) ...") currently assert the wrong text.

**Fix:** Give both pages their own step and show the existing error box with a reload button:

```ts
if (status === 'detailsUnavailable' && !link) return { step: 'unavailable' };
```

The button calls `session.refresh()`, after which the computed view picks the right step.

### WR-04: One member can reserve any number of pseudonyms for good

**File:** `supabase/migrations/20261228100000_members.sql:63-75,97-106`

**Issue:** `change_pseudonym` can be called in a loop through the Data API. Every new key is inserted
into `private.pseudonym_claims` and nothing ever releases it. Suspension only stops further claims,
and deleting the account leaves them (`on delete set null`). A member can therefore take the names of
friends who have not joined yet, or grow the table without limit. Undoing it needs SQL.

That former names stay reserved was decided (D-14). An unlimited number of them was not.

**Fix:** Cap the claims per account in `claim_pseudonym` (the migration can still be edited in place
before the first hosted push):

```sql
if not exists (select 1 from private.pseudonym_claims where key = k and user_id = p_user)
   and (select count(*) from private.pseudonym_claims where user_id = p_user) >= 10 then
  raise exception using errcode = '23514', message = 'too_many_pseudonyms';
end if;
```

Map `too_many_pseudonyms` in `pseudonymRefusal`, otherwise the page says the server does not respond.

## Info

### IN-01: "Too many attempts" on the link step reads as a server outage (known open point)

**File:** `src/app/account/data/account.api.ts:42-43`,
`src/app/account/components/link-step/link-step.component.ts:14`

**Issue:** A 429 from `verifyOtp` is not a dead-link code, so it becomes `unreachable` and the step
says "The server is not responding".

**Fix:** Throw `tooMany` for status 429 and let `app-link-step` show the matching sentence.

### IN-02: A recovery sign-in in another tab is ignored

**File:** `src/app/core/session.service.ts:176,190`

**Issue:** For `type: 'recovery'`, auth-js 2.121.0 emits `PASSWORD_RECOVERY`, not `SIGNED_IN`. The
storage handler also does nothing once the client is observed. A tab that was signed in, then signed
out, keeps showing "Sign in" after a recovery link is used in a second tab, although the browser holds
a session again.

**Fix:** Treat `PASSWORD_RECOVERY` like `SIGNED_IN` in `onAuthChange`.

### IN-03: A dead link falls back to whatever session is stored

**File:** `src/app/account/data/account.api.ts:46`

**Issue:** The fallback is meant for a second try with the same link, but it does not check that. On a
shared browser where B has not finished joining, opening A's expired invite link leads to step 2 for
B's account. The only hint is the read-only email address.

**Fix:** Use the fallback only for a token that this page load has already tried, or say on step 2
that the link was not used and the earlier sign-in continues.

### IN-04: An invite row still says "Link valid until" after the link was used

**File:** `supabase/migrations/20261228110000_member_admin.sql:13`,
`src/app/members/model/account.ts:34-42`

**Issue:** `link_sent_at` is the latest send date and does not look at whether a token is still there.
The auth server keeps that date after use (not verified live). Someone who opened the link but did not
finish joining shows as "Invite open", so the admin cannot tell that a new link is needed (D-02).

**Fix:** Also return whether `email_confirmed_at` is set, and label such rows "Link used, not joined".

### IN-05: `backup.mjs` hides the cause of a failure and strips tokens without checking

**File:** `scripts/backup.mjs:21,50-55`

**Issue:**
- The bare `catch` replaces every error, including "the dump is incomplete" from line 50 and a failed
  write, with `"npx supabase db dump" failed`.
- If `ACCOUNT_ROWS` stops matching (changed CLI output), the replace does nothing and the backup is
  written with live link tokens and reported as success.
- Ctrl+C during the dump leaves `*.sql.partial` with the tokens still in it.

**Fix:** Keep the original message, throw if `ACCOUNT_ROWS` does not match, and remove the partial
file on `SIGINT`.

### IN-06: Two tests cover less than they say

**File:** `tests/integration/restore.test.mjs:139,150`,
`src/app/account/pages/join-page/join-page.component.spec.ts:194`

**Issue:**
- The backup test checks only an open invite token (`confirmation_token`). A leaked recovery token
  would pass.
- "also over a link that turns out dead" uses a fake that simply succeeds, so no dead link takes part.
  The real fallback is covered in `account.api.spec.ts`.

**Fix:** Also create an open recovery link and assert that its hash is absent. Rename the spec.

### IN-07: A crashed Chrome makes the browser tests hang

**File:** `scripts/browser.mjs:45-49,69,83`

**Issue:** Pending CDP calls are settled only by a reply. If Chrome exits or the socket closes,
`until()` waits inside `await js(...)` and its 15 second limit is never checked. The run then ends
only at the CI job timeout.

**Fix:** Reject all entries of `waiting` on the socket's `close` event.

---

_Reviewed: 2026-12-28T08:30:56Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
