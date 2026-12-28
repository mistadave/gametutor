---
phase: "02"
slug: "members-by-invitation"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-28"
---

# Phase 02 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

Audited at commit `f9d082b`, ASVS level 1, `block_on: high`. The register comes from the `<threat_model>` blocks of plans 02-01 to 02-14. T-02-39 was found open and fixed afterwards in `725dbda`; the orchestrator checked that fix, the auditor did not run again. Line numbers refer to the audited commit.

**Result:** 59 threats, 59 closed. Six of them are risks that the user accepted on 2026-12-28 (see Accepted Risks Log).

Short names: *members.sql* = `supabase/migrations/20261228100000_members.sql`; *member_admin.sql* = `supabase/migrations/20261228110000_member_admin.sql`; *links / invite / restore.test* = `tests/integration/*.test.mjs`; *access / admin / pseudonym.test.sql* = `supabase/tests/database/members_*.test.sql`.

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-02-01 | Spoofing | Account without an invite | high | mitigate | closed | `supabase/config.jsonc:206,208`; links.test:37-49. Live: sign-up disabled, anonymous off |
| T-02-02 | Elevation of privilege | Member makes themselves admin | high | mitigate | closed | members.sql:14-16,118-132; access.test.sql:101-108. Live: `set_admin` only for `service_role` |
| T-02-03 | Tampering | Link spent by a preview or replaced through public endpoints | high | mitigate | closed | Hook `config.jsonc:341-346`, members.sql:136-140 (live: on); `tests/browser/join.test.mjs:35`; links.test:51-70 |
| T-02-04 | Elevation of privilege | Suspended or unfinished account writes | high | mitigate | closed | members.sql:33-34,101-103; access.test.sql:29-41,114-117,190-198 |
| T-02-05 | Information disclosure | Secret key in output or file | high | mitigate | closed | `scripts/stack.mjs:13-16`; one-line errors `scripts/admin.mjs:15-18`; `scripts/check-secrets.sh` |
| T-02-06 | Spoofing | Look-alike or recycled pseudonym | medium | mitigate | closed | members.sql:9-12,45-51,63-75; pseudonym.test.sql:43,67,72,87,98 |
| T-02-07 | Tampering | Member changes email or phone of the login | medium | mitigate | closed | members.sql:143-152; links.test:130-141 |
| T-02-08 | Information disclosure | Token in history or server logs | low | mitigate | closed | Fragment `src/app/members/model/portal-link.ts:10`; `join-page.component.ts:119`; join.test.mjs:42 |
| T-02-09 | Information disclosure | API caller learns whether an address has an account | low | accept | closed | Rationale matches the code; accepted by the user on 2026-12-28 |
| T-02-10 | Elevation of privilege | `security definer` and search path | medium | mitigate | closed | members.sql:126-132, member_admin.sql:66-70. Live: all 15 functions have an empty `search_path`; `anon` can call none |
| T-02-11 | Information disclosure | Personal contact in the repository | medium | mitigate | closed | Empty in `public/config.json`, `compose.yaml:21`, `Dockerfile:19`; placeholder `privacy-page.component.html:17-19`; README:115,129 |
| T-02-12 | Tampering | Markup in the contact setting | low | mitigate | closed | `privacy-page.component.html:16`; its spec:64-70 |
| T-02-13 | Denial of service | Quotes or unset variable break config.json | low | mitigate | closed | `Dockerfile:19`; `compose.yaml:20-21`; README:115,129; `scripts/smoke.sh:83-92` |
| T-02-14 | Repudiation | Notice differs from what is stored | medium | mitigate | closed | Compared again with tables, login service and backup: matches. The user's text review (D-08) is still due before the first real invite |
| T-02-15 | Information disclosure | Backup file with addresses and hashes | high | mitigate | closed | `scripts/backup.mjs:37-39`; `.gitignore:51`; `.dockerignore`; no upload in CI; restore.test:147-150 |
| T-02-16 | Denial of service | Restore destroys current data | medium | mitigate | closed | `scripts/restore.mjs:50,59,73-86`; restore.test:153-182 |
| T-02-17 | Tampering | Restore test hits real accounts | high | mitigate | closed | restore.test:21-22,107-119,162-165 |
| T-02-18 | Tampering | Foreign SQL file run as database owner | medium | accept | closed | Rationale holds (typed confirmation, local container only); accepted by the user on 2026-12-28 |
| T-02-19 | Spoofing | Old sessions or links revive after a restore | medium | mitigate | closed | `backup.mjs:16-22,51`; restore.test:193,210-211 |
| T-02-20 | Elevation of privilege | Joining without accepted guidelines | medium | mitigate | closed | members.sql:85-87; access.test.sql:118-136 |
| T-02-21 | Tampering | Markup or odd characters in a pseudonym | medium | mitigate | closed | members.sql:9-12; pseudonym.test.sql:43-55; no HTML binding in `src` |
| T-02-22 | Information disclosure | Password or token in console, address or error | medium | mitigate | closed | `src/app/account/data/account-error.ts:14-20`; `account.api.ts:104-111`; join.test.mjs:42 |
| T-02-23 | Tampering | New tab controls this one | low | mitigate | closed | `join-form.component.html:22-23`; its spec:57 |
| T-02-24 | Spoofing | Account without a chosen password | low | accept | closed | Rationale plausible, not tested here; accepted by the user on 2026-12-28 |
| T-02-25 | Spoofing | Open redirect after sign-in | medium | mitigate | closed | `sign-in-page.component.ts:46,84-87`; its spec:151-158 |
| T-02-26 | Information disclosure | Sign-in reveals whether an address has an account | medium | mitigate | closed | `account.api.ts:31-33`; `sign-in-page.component.ts:71`; links.test:115-128 |
| T-02-27 | Elevation of privilege | Interface believed instead of the database | medium | mitigate | closed | `src/app/core/session.service.ts:150-164`; `app-header.component.html:19`; every admin function checks again |
| T-02-28 | Tampering | Markup in the suspension reason | medium | mitigate | closed | `src/app/app.component.html:10`; `app.component.spec.ts:91-105` |
| T-02-29 | Information disclosure | Session survives an offline sign-out | medium | mitigate | closed | `session.service.ts:114-132`; its spec:215-243 |
| T-02-30 | Information disclosure | Script injection reads the session | medium | mitigate | closed | No HTML binding, no sanitizer bypass, no foreign script; `scripts/render.mjs:47-50`; `smoke.sh:151-162`. See note 4 |
| T-02-31 | Denial of service | Guessing passwords | medium | accept | closed | Documented for hosting (README step 8); accepted by the user on 2026-12-28 |
| T-02-32 | Elevation of privilege | Suspended member renames through the API | medium | mitigate | closed | members.sql:101-103; access.test.sql:190-194; `admin.test.sql:103-105` |
| T-02-33 | Spoofing | Taking a name a member gave up | medium | mitigate | closed | members.sql:25-29,70-74; pseudonym.test.sql:87,98 |
| T-02-34 | Information disclosure | Protected content before the check ends | medium | mitigate | closed | `src/app/access-gate.component.ts:41-62`; its spec counts creations |
| T-02-35 | Spoofing | Recovery link used by somebody else | high | mitigate | closed | links.test:72-90; invite.test:168-178; warning `link-dialog.component.html:4` |
| T-02-36 | Denial of service | Stranger breaks a pending recovery link | high | mitigate | closed | Hook as in T-02-03; links.test:51-70, recovery case |
| T-02-37 | Elevation of privilege | Stolen session outlives a new password | medium | mitigate | closed | links.test:93-113 |
| T-02-38 | Tampering | Forged "password pending" mark | low | accept | closed | Rationale holds (`session.service.ts:57-62`, cosmetic, user id only); accepted by the user on 2026-12-28 |
| T-02-39 | Spoofing | Link silently switches accounts | medium | mitigate | closed | Question before a `token_hash` link is used: `join-page.component.ts`, `new-password-page.component.ts` and their specs. Session in the page's address ignored: `detectSessionInUrl: false` in `src/app/core/supabase.service.ts`, spec against the real client (725dbda) |
| T-02-40 | Elevation of privilege | Somebody else creates links | high | mitigate | closed | `supabase/functions/invite-member/index.ts:14,21-26` before `:41`; `verify_jwt` not switched off; invite.test:105-121; admin.test.sql:36-46 |
| T-02-41 | Elevation of privilege | Somebody else lists, suspends or removes | high | mitigate | closed | member_admin.sql:8,24,41,54,66-70; admin.test.sql:36-46 |
| T-02-42 | Tampering | Removing an invite deletes a new member | high | mitigate | closed | members.sql:82; member_admin.sql:58-62; invite.test:200-223 (ten rounds) |
| T-02-43 | Information disclosure | Email addresses reach others | high | mitigate | closed | Only `admin_list_accounts` returns them (member_admin.sql:3-18); access.test.sql:84-88; gate as in T-02-34 |
| T-02-44 | Information disclosure | Token in logs, storage or list | medium | mitigate | closed | `members-page.component.ts:74,170`; `link-dialog.component.ts:45-47`; page spec:104-117; log check invite.test:19-26 |
| T-02-45 | Spoofing | Link points to a foreign address | medium | mitigate | closed | `members-page.component.ts:121`; `portal-link.ts:7-12`; `tests/browser/invite.test.mjs:43-46` |
| T-02-46 | Denial of service | Many calls to the function | low | accept | closed | Rationale holds (`index.ts:21-26`); accepted by the user on 2026-12-28 |
| T-02-47 | Information disclosure | Member data survive a sign-out | medium | mitigate | closed | `members-page.component.ts:60-63`; its spec:243; gate spec "removes it when the session ends" |
| T-02-48 | Tampering | Markup in names, addresses or reasons | medium | mitigate | closed | `account-row.component.html:2,4,26`; its spec:101-109 |
| T-02-49 | Repudiation | List shows an unconfirmed state | low | mitigate | closed | `members-page.component.ts:91-96,150-151`; its spec:462 |
| T-02-50 | Denial of service | Admin locks themselves out | medium | mitigate | closed | `account-row.component.html:28,37`; member_admin.sql:32; admin.test.sql:97-99 |
| T-02-51 | Tampering | Wrong person suspended or removed | medium | mitigate | closed | `remove-invite-dialog.component.ts:15,25`; `reinstate-dialog.component.ts:15,25`; `suspend-dialog.component.ts:19,58-59` |
| T-02-52 | Information disclosure | Keys or links in CI logs | medium | mitigate | closed | `.github/workflows/ci.yml:66-67`; no artifact upload. The pipeline has not run yet |
| T-02-53 | Elevation of privilege | Hosted project with open sign-up or without the hook | high | mitigate | closed | Checklist and re-test README:149-179; `smoke.sh:138-143`. See note 3 |
| T-02-54 | Repudiation | Privacy notice differs from storage | medium | mitigate | closed | `privacy-page.component.html:37-143`, compared as in T-02-14; the backup claim is true since c01cac8 |
| T-02-55 | Denial of service | `db reset` deletes accounts | medium | mitigate | closed | README, "If something does not work" |
| T-02-56 | Information disclosure | Secret key committed or built in | high | mitigate | closed | `check-secrets.sh`; `ci.yml:32`; `smoke.sh:164`. Run today: PASS; the pattern matches the real local key. See note 5 |
| T-02-57 | Tampering | Markup in label, hint or error | low | mitigate | closed | `input-field.component.spec.ts:277-285` |
| T-02-58 | Denial of service | Silent server locks a form | low | mitigate | closed | `src/app/core/deadline.ts`; its spec:33. See note 6 |
| T-02-SC | Tampering | npm packages | high | mitigate | closed | `package-lock.json` unchanged in this phase; every entry has a checksum and comes from npm; `deno.json:3-5` pinned; running function uses `@supabase/server` 1.10.0 and `jose` 6.3.1 as approved; `npm ci` in `ci.yml` and `Dockerfile:9` |

## What the user accepts

| ID | Severity | What the user accepts |
|---|---|---|
| T-02-09 | low | Someone who calls the API directly with an exact address can learn whether it has an account |
| T-02-18 | medium | A restore runs the chosen file as database owner; the check catches mistakes, not malice |
| T-02-24 | low | Someone who uses a link but sets no password has an account with a random password nobody knows |
| T-02-31 | medium | The local server does not limit password guessing; the hosted one must |
| T-02-38 | low | The "password pending" mark can be forged; it only shows a form that any signed-in person can use anyway |
| T-02-46 | low | Anyone can call the invite function often; without admin rights each call ends after the check |

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-02-01 | T-02-09 | The exact address must be known already; the sign-in page reveals nothing | David Stäheli | 2026-12-28 |
| AR-02-02 | T-02-18 | Only the operator starts a restore, locally, with a typed confirmation and own backups. Judge again when the command reaches the hosted database (Phase 7) | David Stäheli | 2026-12-28 |
| AR-02-03 | T-02-24 | Nobody knows the random password; the admin creates a new link | David Stäheli | 2026-12-28 |
| AR-02-04 | T-02-31 | The local stack is for testing and development only. The limits must be on at the hosted project (README checklist, step 8) | David Stäheli | 2026-12-28 |
| AR-02-05 | T-02-38 | Cosmetic: it shows a form that any signed-in person can use anyway | David Stäheli | 2026-12-28 |
| AR-02-06 | T-02-46 | Without admin rights every call ends after the check and creates no link | David Stäheli | 2026-12-28 |

Accepted for the local installation. No hosted project exists yet.

## Notes

1. **Unregistered flag, worth a decision:** the local stack listens on all network interfaces (54321 and 54322) with the CLI's default publishable key. Phase 1 noted this when only games were stored. From now on that database can hold email addresses and password hashes, so on an untrusted network this matters more. Not blocking.
2. No summary has a "Threat Flags" section.
3. **T-02-53:** `07-01-PLAN.md` was written before this phase and does not mention the email hook or the README checklist. It must take over the checklist before the release.
4. **T-02-30:** the smoke test does not open `/new-password`. A search of the source found no foreign script or font there.
5. **T-02-56:** the check knows only `sb_secret_` keys, not the older `service_role` tokens. A separate search found none of those in tracked files.
6. **T-02-58:** one call has no time limit, `getSession()` after a refused link (`account.api.ts:46`). It runs right after the server has answered.
7. **T-02-39, by design:** someone who has not finished joining sees the normal first step for another person's link, not the sign-out question (`02-UI-SPEC.md:270`).
8. **Changed after the audit:** the backup now fails when the account block is not found (b3197df), and one account can hold ten pseudonyms at most (1f0d73b). `npm run demo` (6163ca6) creates an admin and members on the local stack only; its password is random with every run and is printed, not stored.

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-28 | 59 | 52 | 7 (0 blocking) | gsd-security-auditor |
| 2026-12-28 | 59 | 53 | 6 (0 blocking), T-02-39 fixed | orchestrator |
| 2026-12-28 | 59 | 59 | 0, six risks accepted by the user | orchestrator |

**Approval:** 2026-12-28
