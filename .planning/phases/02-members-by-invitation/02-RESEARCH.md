# Phase 2: Members by Invitation - Research

**Researched:** 2026-12-27
**Domain:** Supabase Auth without email (invite and recovery links), Postgres access rules, one Edge Function, Angular 22 session handling, backup and restore
**Confidence:** HIGH for behaviour on the local stack (proven by experiment), MEDIUM for the hosted equivalents (documentation only, nothing hosted was touched)

> **Read first: what does not hold exactly as written.**
> No locked decision (D-01 to D-12) fails. Three points need attention before planning:
> 1. **UI-SPEC password maximum "72 characters" is wrong.** The backend limit is **72 bytes**. 37 times `ü` (37 characters) is refused with "Password cannot be longer than 72 characters" [VERIFIED: experiment E8]. Check bytes in the client and adjust the error text (Open Question 1).
> 2. **Without an extra measure the admin's links can be broken by anyone who knows the email address.** With only the publishable key, `/auth/v1/recover`, `/magiclink`, `/otp` and `resend` replace the pending token [VERIFIED: E5]. The plan must include the "refuse all email" auth hook (Pattern 3). D-01, D-02 and ACC-05 rest on it.
> 3. **The database cannot tell whether an invitee chose a password.** Accepting an invite already stores a random password hash [VERIFIED: E13]. The order "password first, then join" must be enforced by the client; do not write a database check for it.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Invites and joining
- **D-01:** The admin creates an invite link for an email address in the app and copies it to send by chat. No email is sent. (Settled in the requirements.)
- **D-02:** An invite link is valid for 24 hours. After that the admin creates a new one with one click, also for someone who opened the link but did not finish joining.
- **D-03:** The invitee sets password and pseudonym on one page and accepts the guidelines there with a checkbox that links to them. There is no later question before the first contribution. This meets ACC-03.

#### Members
- **D-04:** Members can change their own pseudonym at any time. This needs a small account page. Contributions always show the current name.
- **D-05:** When suspending a member, the admin enters a short reason. The member sees that they are suspended and why, can still sign in and browse, but cannot contribute. Reinstating removes the notice.
- **D-06:** There is one admin, the user, set once by a command. There is no screen for granting the admin role. The database still stores the role so that more admins can be added the same way later.

- **D-10:** Pseudonyms may contain German and French letters such as ä, ö, ü and é, besides A–Z, digits, `_` and `-`. Names that differ only in accents or case count as the same.
- **D-11:** A suspended member cannot change their pseudonym. This limits D-04.
- **D-12:** The admin can remove an open invite, for example after a typing mistake. Its link then stops working. Finished members cannot be removed this way.

#### Backup
- **D-07:** Backup is one command run by hand that saves games and accounts to a file; a second command restores it. The restore is tested locally, including that members can sign in afterwards. No schedule.

#### Texts
- **D-08:** Claude drafts the user guidelines and the privacy notice in plain, short English. The user reviews them before the first real invite. They are not legal advice.
- **D-09:** The contact in the privacy notice is a setting with a visible placeholder. The user fills it in before the release (Phase 7). No personal data of the user goes into the code or the repository.

#### Carried forward from Phase 1
- Module rules D-15 to D-20, design tokens and shared components, and the approved look
- Test only locally with the local Supabase instance; no hosted project and no `--remote`
- Permissions are enforced in the database, not only in the interface

### Claude's Discretion
- Rules for pseudonyms (length, allowed characters, whether upper and lower case count as different). Suggested: 3 to 24 characters, unique regardless of case, and safe against names that look alike
- Whether a released pseudonym can be taken by someone else at once; consider impersonation
- Password minimum length and the wording of errors, which must not reveal whether an email address has an account
- Where sign-in, account and admin area appear in the header, on wide and narrow screens (settle in `/gsd-ui-phase 2`)
- Layout of the member list, and whether open invites appear in it
- Whether suspending the admin's own account is blocked (suggested: yes)
- How a changed version of the guidelines is handled; storing the accepted version and date is suggested

*(The approved `02-UI-SPEC.md` has since settled all of these; follow it.)*

### Deferred Ideas (OUT OF SCOPE)
- Granting the admin role to others in the app: not wanted now
- Automatic scheduled backups: revisit at the release (Phase 7)
- Password reset by email: ACC-08, v2
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| ACC-01 | Admin creates a personal invite link and copies it | `invite-member` function with `auth.admin.generateLink` (E1, E15); link built in the client; send-email hook keeps it alive (E7) |
| ACC-02 | Invitee accepts with password and unique pseudonym; no other way to get an account | `verifyOtp` on click, `updateUser`, RPC `join_portal`; sign-up stays closed (E1); pseudonym key and claims (E12) |
| ACC-03 | Invitee must accept guidelines before contributing | `join_portal` refuses without the current version; "member" means `joined_at` set; version and time stored (E12) |
| ACC-04 | Sign in, stay signed in, sign out | supabase-js persisted session with fixed `storageKey`; `signOut({ scope: 'local' })` (E11) |
| ACC-05 | Recovery link for a member | `generateLink({ type: 'recovery' })`, replaces the older one, works once (E3) |
| ACC-06 | Member list, suspend, reinstate; suspended can read but not contribute | `admin_*` RPCs; suspension read from the table on every write, effective with a running session (E12) |
| MOD-01 | Visitor can read the guidelines | Static lazy `legal/` feature, no backend |
| REL-02 | Visitor can read a privacy notice | Same feature; `privacyContact` in `config.json` (E21); facts to state are listed under Security Domain |
| REL-03 | Admin can restore from a backup | `supabase db dump` data-only plus a one-transaction restore, sign-in proven afterwards (E17) |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

Binding directives that touch this phase:

- Angular 22 frontend, Supabase backend, no own server. Member and admin permissions are enforced in the database.
- Every migration that creates a table does `grant`, `enable row level security` and policies; new tables are not exposed automatically.
- Functions are executable by every role by default: `revoke execute` on anything not meant to be called; `security definer` helpers in a non-exposed schema with `set search_path = ''`.
- Views need `security_invoker = true`. (No view is proposed.)
- Never authorize on `user_metadata`. The admin role lives in a table members cannot write, checked by a `security definer` `is_admin()`.
- `public.profiles` is filled by a trigger on `auth.users`; a failing trigger blocks account creation, so cover it with a pgTAP test.
- Sign-up off under `[auth] enable_signup = false`, never `[auth.email] enable_signup`.
- Invites do not support PKCE: keep the supabase-js default flow. Put invite handling on our own page with `token_hash` and call `verifyOtp` on a button click.
- Publishable key in the browser; secret keys only in functions. No `anon`/`service_role` legacy keys.
- Edge Function: `@supabase/server` with `withSupabase({ auth: 'user' })`, `verify_jwt` on.
- One injectable service in `core/` owns the single `createClient<Database>()`; components never call it.
- Async results go into signals or `resource()`; OnPush; keep zone.js; guards are cosmetic.
- New forms use Signal Forms. Karma/Jasmine stays; mock the Supabase service. pgTAP (`supabase test db`) is the key new test layer, with negative cases.
- Supabase CLI pinned at `3.8.0`; hand-written migrations; no `--remote` in this phase.
- GSD workflow enforcement: file changes go through a GSD command.

**Stale parts of CLAUDE.md (superseded by CONTEXT.md and `research/SUMMARY.md`):** "Invite from the Supabase dashboard in v1", "Custom SMTP is a hard prerequisite" and everything about IGDB. v1 sends no email.

## Summary

The invite flow works on a closed instance with Supabase's admin API. `auth.admin.generateLink` creates the account and returns a `hashed_token` without sending email. The invitee's page spends that token with `verifyOtp` on a click. Expiry is one setting (`auth.email.otp_expiry`, 86400) that covers invite and recovery alike. A second invite replaces the first for someone who never clicked. For someone who clicked but did not finish, a second invite fails with `email_exists`, and a **recovery** link does the job; the function handles that fallback so the admin still has one button.

Everything else belongs in the database: joining, renaming, listing, suspending and removing invites are `security definer` RPCs with their own checks, so no table is writable by a browser. Only link creation needs the secret key, hence exactly one Edge Function. The only other supported route is a command line script, which would not satisfy D-01.

Two things are not obvious and must be planned: (1) public auth endpoints can silently replace the admin's links, which a small Postgres "send email" hook that always refuses fixes completely; (2) a member can change their own email or set a phone number through `updateUser`, which a trigger on `auth.users` stops. Backup is a data-only dump of the `auth`, `public` and `private` schemas without session tables; restore clears and loads in one transaction and keeps passwords, roles, suspensions and reserved names.

The UI-SPEC's "Open Technical Points" resolve as follows: expired, used, replaced and invalid links **cannot** be told apart (one message is right); a new link **does** invalidate the earlier one; recovery **shares** the 24 h setting; a second invite after a used one is **not** possible (the function falls back to a recovery token); the expiry time is computed from the send timestamps plus 24 h [VERIFIED: E3].

**Primary recommendation:** RPC-only database writes, one Edge Function `invite-member`, the refuse-email hook, and a client that builds `/join#token_hash=…&type=…` links itself.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Create invite or recovery token | Edge Function | Auth server | Needs the secret key |
| Decide who is admin | Database | — | RPC checks `auth.uid()`; the function asks with the caller's token |
| Build the link address | Browser | — | Only the browser knows the portal address in use |
| Spend token, set password, sign in and out | Auth server | Browser | GoTrue owns credentials and sessions |
| Join, rename, pseudonym rules | Database | Browser (hints) | Must be atomic and unbypassable |
| Suspension | Database | Browser (notice) | Effective at once for every write |
| Remove open invite | Database | — | Must be atomic against joining (race, E14) |
| Block public email paths, freeze email and phone | Database (auth hook, trigger) | Auth server | No auth setting does this |
| Session state, header, route access messages | Browser | — | Cosmetic; the database enforces |
| Guidelines, privacy, contact setting | Static | Web server (`config.json`) | Readable without backend |
| Backup, restore, first admin | Command line scripts | Database, Auth admin API | Operator tasks, not portal features |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@supabase/supabase-js` | `^2.121.0` (installed 2.121.0) | Auth, RPC, `functions.invoke` | Already approved in Phase 1 [VERIFIED: node_modules] |
| `supabase` CLI | `3.8.0` | Local stack, migrations, pgTAP, function runtime, dump | Pinned already [VERIFIED: `npx supabase --version`] |
| `@supabase/server` | `1.10.0` (inside the function only) | `withSupabase({ auth: 'user' })`: JWT check, CORS, scoped and admin client | Documented way to secure functions [CITED: supabase.com/docs/guides/functions/auth], ran locally (E15). [WARNING: flagged as suspicious (release too new) — verify before using.] |
| Angular `@angular/forms/signals` | 22.3.4 | Forms; `FormValueControl` and `FormCheckboxControl` exist | `@publicApi 22.0` [VERIFIED: node_modules/@angular/forms/types/signals.d.ts:531-700] |

### Supporting

| Tool | Purpose | When |
|------|---------|------|
| Node built-ins (`node:test`, `node:child_process`) | Integration tests, admin, backup and restore scripts, function logic tests | No new dependency. Node 22.23 and 26 run `.ts` without flags (E22) |
| `psql` inside the database container | Restore, test cleanup | `psql` and `pg_dump` are not installed on the host |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Edge Function | Command line script only | Safe, but breaks D-01 ("creates … in the app") |
| Edge Function | SQL functions writing `auth.users` and `auth.one_time_tokens` | Re-implements GoTrue internals; breaks on upgrades. Not tested [ASSUMED] |
| Edge Function | `pg_net`/`http` call from Postgres to the admin API | Secret key stored in the database, more moving parts. Not tested [ASSUMED] |
| Edge Function | Open sign-up plus "Before User Created" hook | Reopens sign-up, which must stay closed, and still gives no recovery link |
| `@supabase/server` | `supabase-js` + `auth.getUser()` + hand-written CORS | Fallback if the user rejects the SUS package |
| Refuse-email hook | `auth.email.max_frequency = "24h"` | Also protects member links (E6), but an invitee's `recover` still sends mail, the protection is a timing side effect, and hosted availability is unclear |
| `deno` npm devDependency | none | Only gives `deno check`; not needed for tests |

**Installation:** no `npm install`. The function imports `npm:@supabase/server@1.10.0`; the edge runtime downloads it at the first call (about 23 MB cache, needs internet once) [VERIFIED: E15, E16].

## Package Legitimacy Audit

| Package | Registry | Age | Downloads/week | Source Repo | Verdict | Disposition |
|---------|----------|-----|----------------|-------------|---------|-------------|
| `@supabase/server` 1.10.0 | npm | 9 months (created 2026-03-24) | 1.4 M | github.com/supabase/server | SUS (`too-new` release) | Flagged: planner adds `checkpoint:human-verify` |
| `@supabase/middleware` 1.0.0 (transitive) | npm | 4 months | 1.4 M | github.com/supabase/middleware | OK | Comes with `server` |
| `jose` 6.3.1 (transitive) | npm | 12 years | 250 M | github.com/panva/jose | SUS (`too-new` release) | Same checkpoint |

None has a `postinstall` script [VERIFIED: `package-legitimacy check`, `npm view`].
**Removed (SLOP):** none. **Flagged [SUS]:** `@supabase/server`, `jose`.
These are not added to `package.json`; Deno resolves them. Transitive versions float unless pinned. Put a `deno.json` next to the function with exact `imports` for `@supabase/server` and `@supabase/supabase-js`; the runtime resolved `supabase-js` 2.121.0 without it. The `deno.json` pinning itself was not tested [ASSUMED].

## Architecture Patterns

### System Architecture Diagram

```
ADMIN                                                              INVITEE / MEMBER
 /admin/members ── functions.invoke('invite-member') ──┐            link from chat
      │                                                ▼            /join#token_hash=…&type=…
      │                                   Edge Function             (opening does nothing)
      │                                     │ 1. rpc admin_list_accounts  (caller's token: admin?)   │ click
      │                                     │ 2. auth.admin.generateLink  (secret key)               ▼
      │                                     ▼                                                  verifyOtp ──► Auth ──► session
      │<── { tokenHash, type, joined } ─────┘                                                      │
      │  builds <portal>/join#… or /new-password#…                                             updateUser(password)
      │                                                                                            │
      └── rpc admin_suspend / admin_reinstate / admin_remove_invite ─┐                        rpc join_portal
                                                                     ▼                             ▼
                        Postgres:  auth.users ─trigger─► public.profiles     private.accounts, private.pseudonym_claims
                                   auth.users ─trigger─ freeze email/phone
Anyone with publishable key ─► /auth/v1/recover|otp|magiclink ─► send-email hook ─► 403, token change rolled back
Operator ─► scripts: admin (Auth admin API + rpc set_admin) · backup (db dump) · restore (psql, one transaction)
```

### Recommended Project Structure

```
supabase/
├── config.jsonc                      # otp_expiry, password length, send_email hook
├── migrations/<ts>_members.sql       # schema, grants, RPCs, hook, triggers
├── functions/invite-member/
│   ├── index.ts                      # wiring only
│   ├── logic.ts                      # pure, no imports
│   ├── logic.test.ts                 # node --test
│   └── deno.json                     # exact pins
└── tests/database/members_*.test.sql
src/app/
├── core/   app-config.ts · supabase.service.ts · session.service.ts · database.types.ts
├── account/  members/  legal/        # features, each with index.ts
├── app-header.component.ts           # shell
└── shared/ui/ checkbox/ notice/ dialog/
scripts/  admin.mjs · backup.mjs · restore.mjs
tests/integration/*.test.mjs          # against a running stack
backups/                              # git-ignored and docker-ignored
```

Component files go under `src/app/`; `scripts/check-architecture.mjs` rule R5 forbids form fields outside `shared/ui/`.

### Pattern 1: Schema and access rules

"Joined" = `profiles.pseudonym` set and `accounts.joined_at` set. "Member" = joined and not suspended. "Admin" = member with role `admin`.

| Object | Visitor | Signed in, joining | Member | Suspended | Admin | Secret key |
|--------|---------|--------------------|--------|-----------|-------|------------|
| `public.profiles` | none | own row | own row | own row | own row (others through RPC) | — |
| `private.accounts`, `private.pseudonym_claims` | none (schema not exposed) | none | none | none | none | — |
| `my_account()` | refused (401) | yes | yes | yes | yes | — |
| `join_portal()` | refused | yes | no-op | no-op | no-op | — |
| `change_pseudonym()` | refused | refused | yes | **refused** | yes | — |
| `admin_list_accounts`, `admin_suspend`, `admin_reinstate`, `admin_remove_invite` | refused | refused | `not_admin` | `not_admin` | yes | — |
| `set_admin()` | refused | refused | refused | refused | refused | yes |

Rules:
- No insert, update or delete grant on any table. All writes are RPCs.
- Phase 3 widens the `profiles` select policy to show other members (`where pseudonym is not null`).
- Every later write policy uses `private.is_member()`; grant `usage` on `private` and `execute` on it then, not now.
- `revoke all` on every new table: on this database new tables in `public` still give `anon` and `authenticated` TRUNCATE, REFERENCES, TRIGGER and MAINTAIN by default [VERIFIED: E12 probe].
- Explicitly `revoke all … from public, anon, authenticated, service_role` on every function, then grant. Locally new functions get no such grants, but a hosted project may differ (Phase 1 security note 1).
- A suspended or removed user's access token stays valid for up to `jwt_expiry` (3600 s); therefore always read state from the tables, never from JWT claims.

### Pattern 2: Link creation, renewal and removal

**Function contract** `invite-member` (prototype ran as `member-link`):

| | |
|---|---|
| Request | `POST`, user JWT. `{ "action": "invite", "email": "…" }` or `{ "action": "recovery", "userId": "<uuid>" }` |
| 200 | `{ userId, tokenHash, type: "invite"\|"recovery", joined }` |
| Errors | 400 `invalid_request` · 401 (library or gateway) · 403 `not_admin` · 404 `no_such_account` · 405 · 409 `already_member` · 500 |

Algorithm:
1. `rpc('admin_list_accounts')` with the caller's client. `42501` means 403. This is both the authorization and the state lookup, so no `service_role` table grant is needed.
2. `invite` for a joined address: 409.
3. `generateLink(type)`. On `email_exists` (account already confirmed by a click) repeat with `type: 'recovery'`.
4. Return the token. Never log it.

The client builds the link: path `join` if `joined` is false, `new-password` if true; fragment `token_hash` and `type`; base `document.baseURI`. The page passes `type` to `verifyOtp` and accepts only `invite` or `recovery`. For the "an earlier link may exist" line, the client knows whether a row already existed (or return an `earlier` flag).

Behaviour proven (E3, E12, E14, E15):

| Situation | Result |
|-----------|--------|
| Second invite, never clicked | Same user id, new token, old link fails |
| Second invite after a click | `422 email_exists`; recovery link works and allows setting the password |
| Second recovery link | Replaces the first |
| Used, expired, replaced, deleted or garbage token | Always `403 otp_expired` "Email link is invalid or has expired" (empty token: `400 validation_failed`) |
| Removing an open invite | User, identities, sessions gone; link fails; their token gets `account_removed` / `user_not_found` |
| Removal and joining at the same moment | Both orders safe: either `already_joined`, or `account_removed` |
| Recovery link for an unconfirmed invitee | Also works and confirms the account. Do not use it, or the old invite link stays alive beside it |

`admin_remove_invite` deletes from `auth.users` inside the database after `for update` on that row, and `join_portal` takes the same lock. Do **not** implement removal as "check, then `auth.admin.deleteUser`": that can delete a member who just joined.

"Link valid until" = latest of `confirmation_sent_at`, `recovery_sent_at`, `invited_at` plus 24 hours. These timestamps are what expiry is computed from [VERIFIED: E3]. The 24 h is a second copy of `otp_expiry`; keep them together.

### Pattern 3: Refuse every email, freeze the sign-in identity

Any visitor can call the public endpoints. Measured with an admin recovery link pending (E5):

| Public call | Without protection |
|-------------|--------------------|
| `/recover`, `/magiclink`, `/otp` (`create_user: false`), `signInWithOtp` | admin link **broken**, one mail sent |
| `resend` `type: signup` against an open invite | invite link **broken** |

With `[auth.hook.send_email]` pointing at a Postgres function that returns an error, the whole request is rolled back: no token changes, no mail, and `generateLink` is unaffected [VERIFIED: E7]. Postgres functions as hooks, and Send Email on the Free plan: [CITED: supabase.com/docs/guides/auth/auth-hooks]. Hosted behaviour of the rollback was not observed [ASSUMED]; add it to the Phase 7 checklist.

The same hook makes `updateUser({ email })` fail. A `before update` trigger on `auth.users` adds a second layer and also blocks phone numbers, which `updateUser` otherwise accepts and marks confirmed even with the phone provider off [VERIFIED: E9, E10]. The client sees HTTP 500 for these; the portal never calls them. `updateUser({ data })` still writes `user_metadata` (harmless: trust nothing in it); `app_metadata` is refused (403) and `role` is ignored [VERIFIED: E9].

### Pattern 4: Settings

```jsonc
// supabase/config.jsonc, under "auth"
"enable_signup": false,                      // unchanged (line 206)
"minimum_password_length": 10,               // was 6 (line 212)
"hook": { "send_email": { "enabled": true, "uri": "pg-functions://postgres/private/refuse_email" } },  // new
// under "auth" → "email"
"secure_password_change": false,             // unchanged (line 263), must stay false
"otp_expiry": 86400,                         // was 3600 (line 272)
```

Current values, read from `supabase/config.jsonc` lines 206, 212, 263, 272: `"enable_signup": false,` · `"minimum_password_length": 6,` · `"secure_password_change": false,` · `"otp_expiry": 3600,`.

- Config changes need `npx supabase stop` then `start`; the settings are container environment variables (`GOTRUE_MAILER_OTP_EXP`, `GOTRUE_PASSWORD_MIN_LENGTH`, `GOTRUE_HOOK_SEND_EMAIL_URI`). `db reset` is not enough [ASSUMED for reset; stop/start VERIFIED].
- `secure_password_change: true` breaks a session older than 24 h (`reauthentication_needed`, which needs an email) [VERIFIED: E10].
- Expiry upper limit: locally none (30 days accepted and honoured, E4). Hosted: "Avoid an expiry longer than 86,400 seconds (one day)"; longer only through the Management API [CITED: supabase.com/docs/guides/auth/auth-email-passwordless]. 24 h is the edge of the recommended range and applies to invite, recovery and magic link alike.
- **Hosted equivalents (Phase 7, not tried):** Email OTP expiration, minimum password length, "Secure password change" off, sign-up off, Authentication → Hooks → Send Email (SQL function), asymmetric signing keys (needed by `auth: 'user'`), function deployment [ASSUMED for the exact menu names].

### Pattern 5: Join and new-password flows

Fragment and client: `detectSessionInUrl` reacts only to `access_token`, `error`, `error_description`, `error_code` (or a PKCE `code`), so `#token_hash=…` is left alone [VERIFIED: `GoTrueClient.ts` `_isImplicitGrantCallback`, and E11: session, storage and fragment unchanged].

1. Click: `verifyOtp({ token_hash, type })`. Success returns a session; then remove the fragment (`replaceUrl`).
2. `rpc('my_account')`. Joined: go to `/games` (or `/new-password` step 2). Not joined: join step 2.
3. `updateUser({ password })`. Treat `same_password` as success (retry after a partial failure, E8).
4. `rpc('join_portal', { p_pseudonym, p_guidelines_version })`. One transaction; a taken name leaves nothing behind (E12).

"Recovery link used, password not yet saved (reload)": the JWT cannot tell (`amr` is `otp` for invite and recovery, and stays so after saving) [VERIFIED: E3]. Keep a small flag in `localStorage` (user id), set after `verifyOtp`, cleared after saving or signing out. It is cosmetic only.

Changing the password through a recovery link ends the member's other sessions (`refresh_token_not_found`) [VERIFIED: E10].

**Error mapping** (match on `error.code`, never on message text, except where noted):

| Source | Code | UI-SPEC copy |
|--------|------|--------------|
| `signInWithPassword` | `invalid_credentials` (same for unknown address, wrong password, unfinished invite) | "Email or password is wrong." |
| any auth call | status 429 / `over_request_rate_limit` | "Too many attempts…" |
| `verifyOtp` | `otp_expired`, `validation_failed` | link no longer works |
| `updateUser` | `weak_password` (reasons `length`) | "Use at least 10 characters." |
| `updateUser` | `validation_failed` (longer than 72 bytes) | maximum message |
| `updateUser` | `same_password` | success |
| `updateUser` | `user_not_found`, `session_not_found`, `refresh_token_not_found` | link no longer works |
| `join_portal`, `change_pseudonym` | `23505` (HTTP 409) | "That pseudonym is taken or too close…" |
| same | `23514` + message contains `profiles_pseudonym_check` | character or length message |
| `join_portal` | `P0001` `account_removed` (400) | link no longer works |
| `change_pseudonym` | `42501` `not_allowed` (403) | suspended text, reload account |
| `admin_remove_invite` | `23514` `already_joined` / `is_admin` | "This person has already joined…" |

Do not use SQLSTATE `P0002` in RPCs: PostgREST answers it with HTTP 500 [VERIFIED: E12].

Password length in the client: minimum counts code points (`[...pw].length >= 10`), maximum counts bytes (`new TextEncoder().encode(pw).length <= 72`) [VERIFIED: E8]. Do not import auth-js error classes (`isAuthApiError`, `FunctionsHttpError`) statically; read `error.code` and `error.context.status`, otherwise supabase-js lands in the initial bundle.

### Pattern 6: Session in the header without loading supabase-js

Current bundle (E18): initial total **295.65 kB**; supabase-js sits with the catalogue in a lazy chunk of **261.78 kB**. The budget warns at 500 kB. A static import from the header would pull it into the initial bundle (roughly 525 kB, estimate).

- `core/supabase.service.ts` line 2 is `import { createClient, SupabaseClient } from '@supabase/supabase-js';`. Change to `import type` plus `const { createClient } = await import('@supabase/supabase-js')` inside `create()`.
- Set `auth: { storageKey: 'gametutor-auth' }` and export that constant. The default key is `sb-<first label of the backend host>-auth-token`, which the header could not know without `config.json`. No sessions exist yet, so changing it costs nothing.
- `SessionService`: if `localStorage.getItem(KEY)` is null, state is `signedOut` at once, no request. Otherwise `unknown`, load the client, `getSession`, `my_account`.
- While no client is loaded, listen to the window `storage` event for that key (sign-in in another tab). Once loaded, use `onAuthStateChange`; keep the callback short and defer queries.
- `signOut({ scope: 'local' })`. The default scope is `global`, which signs out every device and, offline, **leaves the session stored** [VERIFIED: E11].
- `my_account` returning no row (account deleted): sign out locally.
- Retryable fetch error with a stored session: state "details unavailable", not "signed out".
- Split the `config.json` loader out of `SupabaseService`: the privacy page needs `privacyContact` without loading supabase-js.
- Sessions last indefinitely by default [CITED: supabase.com/docs/guides/auth/sessions], so ACC-04 needs no setting.

### Pattern 7: First admin (D-06)

One command, no password anywhere: `npm run admin -- <email> [--portal http://localhost:8080]`.

1. Take `SUPABASE_URL` and `SUPABASE_SECRET_KEY` from the environment, else parse `npx supabase status -o env` (`API_URL`, `SECRET_KEY`) in the script. Never print them.
2. `generateLink({ type: 'invite', email })`; on `email_exists`, `type: 'recovery'`.
3. `rpc('set_admin', { p_user })` (granted to `service_role` only; a member calling it gets 403, E12). Let it return whether the account has joined, for the link path.
4. Print the `/join#…` or `/new-password#…` link. The user sets the password in the browser.

Forgotten admin password: run the same command again. Say in the output that a mistyped address creates a new admin invite. The pieces were verified (E12, E15); the script itself is not written yet.

### Pattern 8: Backup and restore (D-07)

**Backup** (proven, E17):

```bash
umask 077   # the CLI creates the file with mode 644 otherwise
npx supabase db dump --data-only --schema auth,public,private \
  -x auth.sessions,auth.refresh_tokens,auth.mfa_amr_claims,auth.one_time_tokens,auth.audit_log_entries,auth.flow_state \
  -f backups/<name>.sql.partial
# rename to .sql only after exit 0 and a last line "RESET ALL;"
```

`--data-only` without `--schema` would also take every other schema. The dump uses column inserts and starts with `SET session_replication_role = replica;` (triggers and foreign key checks off). Contents: `auth.users`, `auth.identities`, `public.profiles`, `public.games`, `private.accounts`, `private.pseudonym_claims`. A separate role dump is not needed: there are no custom roles. Schema, grants and policies come from the migrations.

**Restore** (into a running stack of the same or a newer migration state):

```bash
cat clear.sql backups/<name>.sql | docker exec -i supabase_db_gametutor \
  psql -U postgres -d postgres -v ON_ERROR_STOP=1 --single-transaction
```

```sql
-- clear.sql: the migrations seed 15 games, so loading without clearing fails on games_slug_key
set session_replication_role = replica;
do $$
declare t text;
begin
  select string_agg(format('%I.%I', schemaname, tablename), ', ') into t
  from pg_tables where schemaname in ('public', 'private');
  execute 'truncate table ' || t || ', auth.users cascade';
end $$;
```

One transaction: a broken or cut-off file leaves the data as it was [VERIFIED: E17]. `supabase db reset` is not needed. Read the container name from `project_id` in `config.jsonc`. Ask for confirmation before restoring.

**Sessions and tokens:** leave them out. Members sign in again with their old password, ended sessions do not come back, and links open at backup time no longer work (`otp_expired`) [VERIFIED: E17]. The file holds email addresses, password hashes and suspension reasons: add `backups/` to `.gitignore` and `.dockerignore`, mode 600, never upload as a CI artifact. A backup taken under a newer schema than the target will not load; keep the CLI version fixed.

### Anti-Patterns to Avoid
- **Using `action_link`:** opening it spends the token. Only `token_hash` in our own fragment.
- **A server-side "link URL" with a client-supplied origin:** unnecessary; the client builds it.
- **Banning (`ban_duration`) for suspension:** it blocks sign-in, which D-05 forbids [ASSUMED].
- **Role or suspension in JWT claims or `user_metadata`.**
- **A database check "has password":** always true after the invite is accepted.
- **Checking admin only in the function with the secret key client:** ask with the caller's token.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Invite and recovery tokens | Own token table | `auth.admin.generateLink` + `verifyOtp` | Hashing, single use, expiry |
| JWT verification and CORS in the function | Own `jose` code and OPTIONS handler | `withSupabase({ auth: 'user' })` | Also adds CORS headers to errors (E15) |
| Password storage and rules | Own hashing | GoTrue | — |
| Session persistence and refresh | Own token storage | supabase-js | Multi-tab, refresh rotation |
| Dialog focus trap | Own overlay | Native `<dialog>.showModal()` | UI-SPEC |
| Accent folding | `unaccent` wrapper | `translate`/`replace` over the closed letter set | `unaccent` is `STABLE`, not immutable (E12 probe); the allowed letters are a closed list anyway |
| Database dump | Own SQL export | `supabase db dump` | Ordering, quoting |

## Common Pitfalls

1. **Public endpoints replace admin links.** See Pattern 3. Test: after `recover` with the publishable key, the admin link still works.
2. **`generateLink` invite fails for a half-joined person.** `email_exists`; fall back to recovery.
3. **`signOut()` default is global** and keeps the session when offline. Use `scope: 'local'`.
4. **Static supabase-js import in core** breaks the bundle budget.
5. **Password maximum is bytes.**
6. **`updateUser` is open to every session:** email, phone, `user_metadata`.
7. **Invite verification sets a password hash.**
8. **A new function folder is not served until the stack is restarted** (404 before). `supabase start` does **not** hot reload. `supabase functions serve` does, but when it exits it removes the edge runtime container and every function call answers 500 until `stop`/`start` [VERIFIED: E16].
9. **`PRIVACY_CONTACT` in the nginx template** (E21): an unset variable stops nginx (`unknown "privacy_contact" variable`); an apostrophe stops nginx; a double quote produces invalid JSON. Define it as empty in the Dockerfile (`ENV PRIVACY_CONTACT=""`) and in `compose.yaml` (`${PRIVACY_CONTACT:-}`), document "no quotes, backslashes or `$`", and check it in `scripts/smoke.sh`. Add `"privacyContact": ""` to `public/config.json`. The Apache variant edits `config.json` by hand.
10. **Test users leave reserved pseudonyms behind** (`user_id` becomes null, the key stays). Integration tests use random names and delete their claims, or run against a throwaway stack.
11. **Restore tests against the developer's stack destroy data.** Run them in CI or a copy of `supabase/` with its own `project_id` and ports (this research did that).
12. **Default table rights include TRUNCATE** for browser roles. `revoke all` first.
13. **Rate limits are not enforced locally** (45 wrong sign-ins and 45 bad verifications, no 429, E19). Test "Too many attempts" with fakes. Hosted: `/verify` 30 per 5 minutes per IP, `/token` 150 [CITED: supabase.com/docs/guides/auth/rate-limits].
14. **Removing a pending admin** is refused (`is_admin`). The list must carry the role so the row can hide "Remove invite".
15. **`maxlength` and NFD:** normalise to NFC before validating and sending; macOS paste may deliver decomposed umlauts.
16. **Existing shell tests** expect one header link and the old footer text (`app.component.spec.ts`); `supabase.service.spec.ts` counts `fetch` calls and changes with the config split.

## Code Examples

### Migration core (ran on a throwaway stack: E12, E14, E17, E20)

Still to add: `admin_reinstate` (set `suspended_at` and `suspension_reason` to null, admin check first), a boolean return for `set_admin`, regenerated `database.types.ts`. The tested file also had `grant usage on schema private to authenticated;`, left out here because no policy needs it yet (the excerpt without that line was not re-run).

```sql
create schema private;

create table public.profiles (
  id        uuid primary key references auth.users on delete cascade,
  pseudonym text check (
    pseudonym = normalize(pseudonym, NFC)
    and pseudonym ~ '^[A-Za-z0-9ÄÖÜẞÀÂÆÇÉÈÊËÎÏÔŒÙÛŸäöüßàâæçéèêëîïôœùûÿ][A-Za-z0-9ÄÖÜẞÀÂÆÇÉÈÊËÎÏÔŒÙÛŸäöüßàâæçéèêëîïôœùûÿ_-]{2,23}$'
  )
);
create table private.accounts (
  user_id                uuid primary key references auth.users on delete cascade,
  role                   text not null default 'member' check (role in ('member', 'admin')),
  guidelines_version     integer,
  guidelines_accepted_at timestamptz,
  joined_at              timestamptz,
  suspended_at           timestamptz,
  suspension_reason      text,
  check ((suspended_at is null) = (suspension_reason is null)),
  check (suspension_reason is null or (char_length(btrim(suspension_reason)) between 1 and 200))
);
create table private.pseudonym_claims (
  key        text primary key,
  user_id    uuid references auth.users on delete set null,   -- stays reserved after deletion
  claimed_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table private.accounts enable row level security;
alter table private.pseudonym_claims enable row level security;
revoke all on public.profiles, private.accounts, private.pseudonym_claims from public, anon, authenticated;
grant select on public.profiles to authenticated;
create policy "Read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin insert into public.profiles (id) values (new.id); return new; end $$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ignores case, accents, umlauts, _ and -; 0 = o; 1, i, l are equal
create function private.pseudonym_key(p text) returns text
language sql immutable strict parallel safe set search_path = '' as $$
  select translate(
    replace(replace(replace(lower(normalize(p, NFC)), 'ß', 'ss'), 'æ', 'ae'), 'œ', 'oe'),
    'äàâçéèêëîïôöùûüÿ01l_-',
    'aaaceeeeiioouuuyoii')
$$;

create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.accounts
    where user_id = (select auth.uid()) and role = 'admin' and joined_at is not null and suspended_at is null)
$$;

create function private.is_member() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.accounts
    where user_id = (select auth.uid()) and joined_at is not null and suspended_at is null)
$$;

create function private.claim_pseudonym(p_user uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
declare k text := private.pseudonym_key(p_name); owner uuid;
begin
  if k in (select private.pseudonym_key(r) from unnest(array['admin','administrator','moderator','gametutor']) r) then
    raise exception using errcode = '23505', message = 'pseudonym_taken';
  end if;
  insert into private.pseudonym_claims (key, user_id) values (k, p_user) on conflict (key) do nothing;
  select c.user_id into owner from private.pseudonym_claims c where c.key = k;
  if owner is distinct from p_user then
    raise exception using errcode = '23505', message = 'pseudonym_taken';
  end if;
end $$;

create function public.join_portal(p_pseudonym text, p_guidelines_version integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); name text := btrim(normalize(p_pseudonym, NFC));
begin
  if uid is null then raise exception using errcode = '42501', message = 'not_signed_in'; end if;
  perform 1 from auth.users where id = uid for update;          -- serialises against removal
  if not found then raise exception using errcode = 'P0001', message = 'account_removed'; end if;
  if exists (select 1 from public.profiles where id = uid and pseudonym is not null) then return; end if;
  if p_guidelines_version is distinct from 1 then
    raise exception using errcode = '23514', message = 'guidelines_not_accepted';
  end if;
  update public.profiles set pseudonym = name where id = uid;
  perform private.claim_pseudonym(uid, name);
  insert into private.accounts (user_id, guidelines_version, guidelines_accepted_at, joined_at)
  values (uid, p_guidelines_version, now(), now())
  on conflict (user_id) do update
    set guidelines_version = excluded.guidelines_version,
        guidelines_accepted_at = excluded.guidelines_accepted_at, joined_at = excluded.joined_at;
end $$;

create function public.change_pseudonym(p_pseudonym text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); name text := btrim(normalize(p_pseudonym, NFC));
begin
  perform 1 from private.accounts
    where user_id = uid and joined_at is not null and suspended_at is null for update;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  update public.profiles set pseudonym = name where id = uid;
  perform private.claim_pseudonym(uid, name);
end $$;

create function public.my_account() returns table (joined boolean, pseudonym text, is_admin boolean, suspension_reason text)
language sql stable security definer set search_path = '' as $$
  select a.joined_at is not null, p.pseudonym, private.is_admin(), a.suspension_reason
  from auth.users u
  left join private.accounts a on a.user_id = u.id
  left join public.profiles p on p.id = u.id
  where u.id = (select auth.uid())
$$;

create function public.admin_list_accounts()
returns table (user_id uuid, email text, pseudonym text, role text, joined_at timestamptz,
               link_sent_at timestamptz, suspended_at timestamptz, suspension_reason text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception using errcode = '42501', message = 'not_admin'; end if;
  return query
    select u.id, u.email::text, p.pseudonym, coalesce(a.role, 'member'), a.joined_at,
           greatest(u.confirmation_sent_at, u.recovery_sent_at, u.invited_at), a.suspended_at, a.suspension_reason
    from auth.users u
    left join private.accounts a on a.user_id = u.id
    left join public.profiles p on p.id = u.id;
end $$;

create function public.admin_suspend(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception using errcode = '42501', message = 'not_admin'; end if;
  update private.accounts
     set suspended_at = now(), suspension_reason = btrim(regexp_replace(p_reason, '\s+', ' ', 'g'))
   where user_id = p_user and joined_at is not null and role <> 'admin';   -- no self-suspension
  if not found then raise exception using errcode = 'P0001', message = 'no_such_member'; end if;
end $$;

create function public.admin_remove_invite(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception using errcode = '42501', message = 'not_admin'; end if;
  perform 1 from auth.users where id = p_user for update;       -- waits for a join in progress
  if not found then return; end if;
  if exists (select 1 from public.profiles where id = p_user and pseudonym is not null) then
    raise exception using errcode = '23514', message = 'already_joined';
  end if;
  if exists (select 1 from private.accounts where user_id = p_user and role = 'admin') then
    raise exception using errcode = '23514', message = 'is_admin';
  end if;
  delete from auth.users where id = p_user;
end $$;

create function public.set_admin(p_user uuid) returns void
language sql security definer set search_path = '' as $$
  insert into private.accounts (user_id, role) values (p_user, 'admin')
  on conflict (user_id) do update set role = 'admin', suspended_at = null, suspension_reason = null
$$;

revoke all on function public.join_portal(text, integer), public.change_pseudonym(text), public.my_account(),
  public.admin_list_accounts(), public.admin_suspend(uuid, text), public.admin_remove_invite(uuid),
  public.set_admin(uuid) from public, anon, authenticated, service_role;
grant execute on function public.join_portal(text, integer), public.change_pseudonym(text), public.my_account(),
  public.admin_list_accounts(), public.admin_suspend(uuid, text), public.admin_remove_invite(uuid) to authenticated;
grant execute on function public.set_admin(uuid) to service_role;

create function private.refuse_email(event jsonb) returns jsonb language sql stable set search_path = '' as
$$ select jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'This portal sends no email')) $$;
revoke all on function private.refuse_email(jsonb) from public, anon, authenticated;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.refuse_email(jsonb) to supabase_auth_admin;

create function private.freeze_login() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'email and phone cannot be changed' using errcode = '42501'; end $$;
revoke all on function private.freeze_login() from public, anon, authenticated;
grant execute on function private.freeze_login() to supabase_auth_admin;
create trigger freeze_login before update on auth.users for each row
  when (old.email is distinct from new.email
     or coalesce(old.email_change, '') is distinct from coalesce(new.email_change, '')
     or old.phone is distinct from new.phone
     or coalesce(old.phone_change, '') is distinct from coalesce(new.phone_change, ''))
  execute function private.freeze_login();
```

### Function (ran locally: E15)

```typescript
import { withSupabase } from 'npm:@supabase/server@1.10.0';
import { parseLinkRequest } from './logic.ts';   // trims and lower-cases the email, checks the uuid

const fail = (status: number, code: string) => Response.json({ code }, { status });

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return fail(405, 'method_not_allowed');
    const input = parseLinkRequest(await req.json().catch(() => null));
    if (!input) return fail(400, 'invalid_request');

    const list = await ctx.supabase.rpc('admin_list_accounts');   // caller's own token
    if (list.error) return list.error.code === '42501' ? fail(403, 'not_admin') : fail(500, 'failed');
    const rows = list.data as { user_id: string; email: string; joined_at: string | null }[];
    const row = rows.find((r) => (input.action === 'invite' ? r.email === input.email : r.user_id === input.userId));
    if (input.action === 'invite' && row?.joined_at) return fail(409, 'already_member');
    if (input.action === 'recovery' && !row) return fail(404, 'no_such_account');

    const email = input.action === 'invite' ? input.email : row!.email;
    let type: 'invite' | 'recovery' = input.action;
    let link = await ctx.supabaseAdmin.auth.admin.generateLink({ type, email });
    if (link.error?.code === 'email_exists') {
      type = 'recovery';
      link = await ctx.supabaseAdmin.auth.admin.generateLink({ type, email });
    }
    if (link.error) return fail(500, link.error.code ?? 'failed');
    return Response.json({
      userId: link.data.user.id, tokenHash: link.data.properties.hashed_token,
      type, joined: Boolean(row?.joined_at),
    });
  }),
};
```

CORS: preflight and error answers (also the gateway's 401) carry `Access-Control-Allow-Origin: *`, checked by sending requests with the `Origin` of `localhost:8080`, `8081`, `4200` and `127.0.0.1:8080`, not from a real browser page [VERIFIED: E15]. Neither web server restricts `connect-src`. Open CORS is acceptable: access rests on a bearer token, not on cookies. All three front ends should therefore reach `http://127.0.0.1:54321/functions/v1/…` as they reach the Data API today; confirm in the running app.

## State of the Art

| Old | Current | Impact |
|-----|---------|--------|
| `inviteUserByEmail` + SMTP | `generateLink`, link handed over by chat | No email provider |
| `serve()` + hand-written CORS and `getUser` | `withSupabase` | Less code |
| HS256 JWT secret | ES256 with JWKS (local stack already, E15) | `auth: 'user'` requires it |

## Experiment Log

All on a throwaway project `gt-research02` (copy of `supabase/config.jsonc` with its own ports, 553xx), CLI 3.8.0, GoTrue v2.200.0, edge runtime v1.83.0, Postgres 17. It was stopped with `--no-backup` afterwards. The project's own database was only read (15 games, 0 users). Scripts: `/tmp/claude-1000/s/231510878029/scratchpad/research02/js/` (session scratchpad, may be cleared).

| ID | What was run | Result |
|----|--------------|--------|
| E1 | `signUp`, `signInWithOtp`, `auth.admin.generateLink` invite and recovery with sign-up closed | Public sign-up `signup_disabled`. `generateLink` works; properties `action_link, email_otp, hashed_token, redirect_to, verification_type`; 56 hex characters; no mail. Recovery for unknown address `user_not_found`; with publishable key `not_admin` |
| E3 | Renewals, reuse, wrong types; `update auth.users set confirmation_sent_at/recovery_sent_at = now() - interval …` | Table in Pattern 2. 23 h 59 min works, 24 h 1 min `otp_expired`, for both types. An invite token also verifies as type `email` |
| E4 | `otp_expiry` 2592000, restart, backdate 29 and 31 days | 29 works, 31 expired |
| E5 | Public endpoints against pending links | Pattern 3 table |
| E6 | `max_frequency` "24h" | Member links survive; admin `generateLink` not limited; invitee `recover` still mails |
| E7 | `send_email` hook returning an error | Everything refused, tokens unchanged, admin calls work. Known address: error "This portal sends no email"; unknown: ok |
| E8 | `updateUser({ password })` with 9, 10, same, 72, 73 ASCII, 36 and 37 `ü`, 5 emoji | `weak_password` below 10 code points; `same_password`; over 72 bytes `validation_failed` |
| E9 | `updateUser` email, phone, data, app_metadata, role | Phone accepted and confirmed without the trigger; `data` accepted; `app_metadata` 403; role ignored |
| E10 | Trigger; `secure_password_change = true` with session aged 25 h | Email and phone 500, rows unchanged; `reauthentication_needed`; recovery still works and ends other sessions |
| E11 | supabase-js in Node with stand-in browser globals | Fragment untouched; offline `signOut` global keeps the session, local removes it; local keeps other devices |
| E12 | RPCs as visitor, invitee, member, suspended, admin; default rights probe | Rules as in the matrix; `zoe-lowe`, `Z0eL0we`, `Adm1n` refused; concurrent look-alike names: one 204, one 409; suspension effective with the same token, sign-in and refresh still work |
| E13 | `select encrypted_password` before and after `verifyOtp` | empty, then a `$2a$` hash before any password was set |
| E14 | `admin_remove_invite` and `join_portal` in two `psql` sessions, both orders | `already_joined` or `account_removed`; never a deleted member |
| E15 | Function called without token, forged, member, admin; OPTIONS; `functions.invoke` | 401, 401, 403, 200; ES256 JWKS; first call about 1.8 s |
| E16 | Edit function under `start`, then `serve`, then stop `serve` | No reload; reload; 500 until restart |
| E17 | Dump, `db reset`, restore; restore over data; broken and cut files | Same hashes, pseudonyms, claims, games; sessions 0; all three test members sign in with old passwords, admin and suspension intact; old open link `otp_expired`; failures roll back |
| E18 | `npx ng build --output-path <scratch> --stats-json` | 295.65 kB initial |
| E19 | 45 wrong sign-ins, 45 bad verifications | No 429; no `GOTRUE_RATE_LIMIT_HEADER` |
| E20 | `supabase db start` alone + `test db`; `start -x studio,mailpit,realtime,storage-api,imgproxy,logflare,vector,postgres-meta,supavisor` | Auth schema complete, pgTAP can insert into `auth.users` and run under that user's claims (db start about 17 s); reduced stack starts in about 20 s and serves the function |
| E21 | `nginxinc/nginx-unprivileged:1.30-alpine` with `privacyContact` in the template (image was pulled for this) | Pitfall 9 |
| E22 | `node --test` importing `logic.ts`, Node 22.23.2 | 2 passed, no flags |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Hosted Supabase rolls back the token change when the send-email hook errors | Pattern 3 | Links breakable after release; re-test in Phase 7 |
| A2 | Hosted dashboard menu names and availability of the settings | Pattern 4 | Phase 7 steps need adjusting |
| A3 | `db reset` does not apply changed auth settings | Pattern 4 | None if the plan restarts the stack |
| A4 | SQL-only or `pg_net` alternatives to the function are fragile | Alternatives | Only affects the trade-off, not the choice |
| A5 | `deno.json` import map pins the function's dependencies | Package audit | Versions float |
| A6 | CI runners can pull the images and npm packages within the 15 minute limit | Validation | Job needs a longer timeout |
| A7 | `weak_password` reason `pwned` appears only with leaked password protection (hosted, paid) | UI copy "too easy to guess" | Message unused or missed |
| A8 | Initial bundle would be about 525 kB with a static import | Pattern 6 | Estimate only |
| A9 | The CI stack accepts `-x` flags together with the send-email hook on a fresh runner | Validation | Adjust service list |

## Open Questions (RESOLVED)

Resolved on 2026-12-27: the recommendations below are adopted. Question 1 is applied in the UI-SPEC. Question 6 was approved by the user (D-13). Question 2 is an accepted risk to record in the threat model and show to the user in the security review.

1. **Password maximum for umlauts.** "Use at most 72 characters." is inaccurate. *Recommendation:* check bytes, show "Use at most 72 characters. Letters like ä or é count twice." (small UI-SPEC change, tell the user).
2. **The refusing hook reveals to a direct API caller whether an address has an account** (error for known, ok for unknown). The portal's own screens never call these endpoints and show identical sign-in errors. *Recommendation:* accept and record as a risk; the caller must already know the exact address.
3. **A clicked but unfinished invite still shows "Invite open / Link valid until"**, although that link is spent. *Recommendation:* keep the UI-SPEC; "New invite link" fixes it.
4. **Renaming reserves names forever**, so one member could collect many. *Recommendation:* accept for a small group; revisit with moderation.
5. **No type check of the function without Deno.** *Recommendation:* no Deno; keep logic pure and cover the handler with integration tests.
6. **`@supabase/server` is flagged SUS (recent release).** *Recommendation:* approve at the checkpoint and pin 1.10.0; fallback is plain `supabase-js`.
7. **Where the restore test runs.** *Recommendation:* CI (fresh stack) plus a script that creates a throwaway project copy locally; never the developer's data by default.
8. **Privacy notice and deletion:** old pseudonym keys remain after an account is deleted (Phase 4). *Recommendation:* say so in the notice now.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Docker | Local stack, restore via `psql` | yes | 29.10.2 | — |
| Supabase CLI | Everything local | yes | 3.8.0 | — |
| Node | Scripts, tests | yes | 22.23.2 (CI 26) | — |
| Local stack, including edge runtime | Function | yes, running | edge-runtime 1.83.0 | Restart needed to serve a new function |
| Deno | — | no | — | Not needed |
| `psql`, `pg_dump` on the host | Restore | no | — | `docker exec` into `supabase_db_gametutor`; `supabase db dump` |

**Missing with no fallback:** none.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Unit | Karma/Jasmine (existing, `karma.conf.js`); mock `SupabaseService`/`SessionService` |
| Database | pgTAP, `supabase/tests/database/*.test.sql` |
| Integration | new: `node --test` against a running stack (`tests/integration/`) |
| Function logic | new: `node --test supabase/functions/**/logic.test.ts` |
| Quick run | `npm run test:ci` or `npx supabase test db` (whichever matches the change) |
| Full suite | `node scripts/check-architecture.mjs && npm run build && npm run test:ci && npx supabase test db && node --test <function and integration tests> && bash scripts/smoke.sh http://localhost:8080` |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| ACC-01 | Admin gets a link; member, visitor, forged token refused; renew and clicked-renew | integration | `node --test tests/integration/invite.test.mjs` | Wave 0 |
| ACC-02 | Join end to end; sign-up refused; pseudonym rules and look-alikes; removal race | pgTAP + integration + unit | `npx supabase test db` | Wave 0 |
| ACC-03 | No join without guidelines version; non-member cannot use member functions; checkbox not pre-ticked | pgTAP + unit | `npx supabase test db`, `npm run test:ci` | Wave 0 |
| ACC-04 | Stored session gives header state without flicker; no client load without session; local sign-out | unit; manual for browser restart | `npm run test:ci` | Wave 0 |
| ACC-05 | Recovery link sets a new password once; public `recover` does not break it | integration | `node --test tests/integration/recovery.test.mjs` | Wave 0 |
| ACC-06 | Access matrix; suspended with a running session; admin not suspendable | pgTAP + unit | `npx supabase test db` | Wave 0 |
| MOD-01 | `/guidelines` renders without backend | unit + smoke | `bash scripts/smoke.sh <base>` | smoke: extend |
| REL-02 | `/privacy` renders; placeholder when contact empty; `config.json` valid | unit + smoke | same | Wave 0 |
| REL-03 | Backup, change, restore, sign in with old password; broken file changes nothing | integration (destructive, throwaway stack) | `node --test tests/integration/restore.test.mjs` | Wave 0 |

Test techniques proven here:
- Expiry: backdate `auth.users.confirmation_sent_at` or `recovery_sent_at`.
- pgTAP users: `insert into auth.users (instance_id, id, aud, role, email) values (…)`, then `set local role authenticated; set local request.jwt.claims = '{"sub":"…","role":"authenticated"}'`. Works with `db start` alone.
- Races: two `psql` processes.
- Cleanup: delete users by `@example.com` **and** their pseudonym claims.

### CI

- `database-tests` stays as is (`ci.yml` lines 47-49: `# Only the database: it applies the migrations, and the tests need no other service.`, `- run: npx supabase db start`, `- run: npx supabase test db`); its comment remains true for pgTAP.
- Add a job (or a second step set) for integration tests: `npx supabase start -x studio,mailpit,realtime,storage-api,imgproxy,logflare,vector,postgres-meta,supavisor` (leaves db, auth, kong, rest, edge runtime), then the `node --test` files. The scripts read keys from `supabase status -o env`; do not echo them.

### Sampling Rate
- **Per task commit:** the quick run for the touched layer.
- **Per wave merge:** architecture check, build, unit, pgTAP, integration.
- **Phase gate:** full suite green, smoke on 8080 and 8081, then the manual checks (browser restart, header at 320 px, text review D-08).

### Wave 0 Gaps
- [ ] `supabase/tests/database/members_access.test.sql`, `members_pseudonym.test.sql`
- [ ] `tests/integration/helpers.mjs` (keys, users, cleanup) and the test files above
- [ ] `supabase/functions/invite-member/logic.test.ts`
- [ ] Karma fakes for session and auth calls
- [ ] CI job for the stack with auth and edge runtime
- [ ] `.gitignore`/`.dockerignore`: `backups/`, `supabase/functions/.env`

No framework install is needed.

## Security Domain

ASVS level 1, blocking severity `high`.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | yes | GoTrue; 10 characters minimum; identical sign-in errors; hosted rate limits; single-use 24 h links |
| V3 Session Management | yes | supabase-js rotation; local sign-out; password change ends other sessions |
| V4 Access Control | yes | RLS, no table writes, RPC checks, `set_admin` for the secret key only |
| V5 Input Validation | yes | Check constraints and RPC checks; parse in the function; client validators for hints only |
| V6 Cryptography | yes (use only) | No own crypto |
| V7 Errors and Logging | yes | Never log tokens or keys; fixed UI copy |
| V8 Data Protection | yes | Backup file mode 600, ignored; email visible to self and admin only |
| V14 Configuration | yes | Sign-up closed, hook on, secrets outside the repository |

### Threat Patterns

| Pattern | STRIDE | Severity | Mitigation | Check |
|---------|--------|----------|------------|-------|
| Account without invite | Spoofing | high | `enable_signup = false`, anonymous off | smoke + integration |
| Member becomes admin | Elevation | high | Role in `private`; `set_admin` for `service_role` only | pgTAP |
| Non-admin creates links | Elevation | high | DB check with the caller's token | integration |
| Secret key reaches browser or repository | Disclosure | high | Only function and scripts; smoke prefix check | smoke |
| Link spent or replaced by others | Tampering/DoS | high | Token in fragment, spent on click; refuse-email hook | integration |
| Backup file leaks | Disclosure | high | Mode 600, git- and docker-ignored, no CI artifact | test of file mode and ignore |
| Suspended member still writes | Elevation | high | Table read on every write | pgTAP |
| Invite removal deletes a member | Tampering | high | Row lock in the database | race test |
| Impersonation by look-alike name | Spoofing | medium | Closed letter set, key, permanent claims, reserved names | pgTAP |
| Email or phone changed by member | Tampering | medium | Hook and trigger | integration |
| Markup in pseudonym or reason | Tampering | medium | Angular interpolation only | unit |
| Open redirect after sign-in | Spoofing | medium | Return only to internal router paths (starts with one `/`, not `//`) | unit |
| Token in history or logs | Disclosure | low | Fragment is never sent to the server; `replaceUrl` after use | unit |
| Account existence via raw API | Disclosure | low | Accept (Open Question 2) | — |
| Restore destroys data | DoS | medium | Confirmation, single transaction | integration |

Session tokens live in `localStorage`, so script injection would expose them: keep no third-party scripts and no HTML binding.

### Facts the privacy notice must match
Stored: email address; password hash; pseudonym and all former ones (kept permanently); guidelines version and time; suspension with reason and time; invited but unfinished addresses until removed; per sign-in session the IP address and browser identification (`auth.sessions` has `ip`, `user_agent`) and an auth audit log [VERIFIED: column and table names on the local stack]; the session in browser `localStorage`. Backups contain the accounts but no sessions or audit log.

## Sources

### Primary (HIGH confidence)
- Experiments E1 to E22 above
- Installed source: `@supabase/auth-js` 2.121.0 (`GoTrueClient.ts`, `lib/helpers.ts`), `@supabase/supabase-js` `SupabaseClient.ts`, `@angular/forms` signal types
- `@supabase/server` 1.10.0 package docs (`auth-modes.md`, `api-reference.md`, `environment-variables.md`)
- Repository files under `supabase/`, `src/app/`, `deploy/`, `.github/`

### Secondary (MEDIUM confidence)
- https://supabase.com/docs/guides/auth/auth-email-passwordless (expiry setting covers invite and recovery; 86400)
- https://supabase.com/docs/guides/auth/auth-hooks and /auth-hooks/send-email-hook
- https://supabase.com/docs/guides/functions/auth
- https://supabase.com/docs/guides/auth/rate-limits
- https://supabase.com/docs/guides/auth/sessions

(The classifier rates the web fetch channel LOW; where it matters locally, the claim was also proven by experiment.)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. No new app dependency; function package run locally.
- Architecture: HIGH locally. Core SQL, function, renewal and restore ran; the Angular side, the scripts and `deno.json` are design.
- Pitfalls: HIGH. Nearly all observed.
- Hosted behaviour: MEDIUM to LOW. Nothing hosted was touched.

**Research date:** 2026-12-27
**Valid until:** 2027-01-26 (re-check when the CLI version changes; it moves GoTrue and the edge runtime)
