# Pitfalls Research

**Domain:** Community-curated tutorial link portal (existing Angular 22 app + Supabase auth/RLS + IGDB proxy), public reading, invite-only accounts, small group
**Researched:** 2026-12-27
**Confidence:** MEDIUM overall (see labels below)

**How to read the labels.** The GSD confidence classifier rates anything fetched from the web as LOW, whatever the source. To keep that honest but useful, claims are labelled by provenance:

- **[DOC]** read on the vendor's own page or source file during this research (URLs under Sources)
- **[INF]** design reasoning or inference from the documented behaviour
- **[UNVERIFIED]** from background knowledge; confirm before relying on it

## Critical Pitfalls

### Pitfall 1: Tables, views and functions are open because the UI looked safe

**What goes wrong:**
Anyone with the publishable key (which ships in the Angular bundle) can read or write directly against the Data API, bypassing every Angular guard. Typical holes:

- A table without RLS, or with a policy that has no `TO` clause (applies to `anon` too) or `using (true)` for writes [DOC]
- A view (for example `links_with_vote_count`) without `security_invoker = true`. Views are owned by `postgres` and skip RLS [DOC]
- A `security definer` function in `public`. It is callable over the API, and Postgres grants `EXECUTE` to `PUBLIC` by default, so `anon` can call `approve_game()` unless revoked [DOC]
- `UPDATE` policy with `using` but no thought about `with check`, or an `UPDATE` policy with no matching `SELECT` policy (updates silently do nothing) [DOC]

**Why it happens:**
The existing app has `data: { roles: ['admin'] }` and `canActivate: []`. It is natural to "finish" that guard and consider admin done. A guard only hides screens. Also, most Supabase tutorials predate a 2026 change: new `public` tables are no longer exposed to the Data API without explicit `GRANT`s (new projects from May 2026, all projects from 30 October 2026) [DOC]. Following an old tutorial produces `42501 permission denied`, and the tempting fix is `grant all ... to anon`.

**How to avoid:**

- Every migration that creates a table does four things together: `enable row level security`, `revoke all ... from anon, authenticated`, narrow `grant`, then policies. Policies do not remove grants [DOC]
- `service_role` needs explicit grants too under the new default, or Edge Functions fail [DOC]
- Name the role in every policy (`to anon, authenticated` or `to authenticated`) [DOC]
- Revoke the `PUBLIC` execute default once (`alter default privileges for role postgres revoke execute on functions from public;`), keep helper functions in an unexposed schema, set `search_path = ''`, and re-grant execute to the roles that need it [DOC]
- Keep all schema changes as migrations in git, not dashboard clicks
- Write a permission matrix (anon / pending / member / admin x each table x select, insert, update, delete) and automate it as tests that call the API as each role

**Warning signs:**
Supabase Security Advisor findings (0007, 0008, 0010, 0011, 0013, 0024, 0028, 0029) [DOC]; a fix that consists of adding a grant to `anon`; tests only ever run as the admin.

**Phase to address:**
Supabase foundation (conventions and test harness), then verified in every phase that adds a table.

---

### Pitfall 2: "Signed in" is treated as "member", so invitation-only is bypassed

**What goes wrong:**
Policies say `to authenticated with check (author_id = auth.uid())`. Anyone who obtains a session can then post. Sessions can be obtained without the UI: the publishable key allows calling the Auth signup endpoint directly, so removing the "Register" button does nothing. Anonymous sign-ins also receive the `authenticated` role [DOC]. With an "admin approval" flow, a pending user is already `authenticated`.

**Why it happens:**
Invitation is implemented as a UI property or a single dashboard toggle, not as a database rule.

**How to avoid:**
Two independent layers:

1. Auth settings: turn **Allow new users to sign up** off (existing users can still sign in) [DOC]; keep anonymous sign-ins off; enable no OAuth or phone provider that is not needed. Mirror this in `supabase/config.toml` so local and production match.
2. Database: a private `memberships` table (`user_id`, `role`, `status`) that no client can write, and every write policy requires active membership:

```sql
create schema if not exists private;

create function private.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.status = 'active'
  )
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_member() to authenticated;
```

The second layer survives someone re-enabling signup while debugging. It also makes banning immediate: a deleted or banned user's access token stays valid until it expires [DOC], but a status check in RLS takes effect at once [INF].

Decide the account flow first (open question in PROJECT.md). Recommendation: **invitation only**. "Request access, admin approves" needs open signup, which reopens spam and email-sending problems [INF].

**Warning signs:**
A `curl` signup with the publishable key succeeds; policies mention `authenticated` but not membership; a freshly created user without a membership row can upvote.

**Phase to address:**
Accounts, invitation and roles. Must precede link submission and upvotes.

---

### Pitfall 3: A member can make themselves admin

**What goes wrong:**
`role` sits in `profiles`, and the policy "users can update their own profile" lets a member send `{ role: 'admin' }`. RLS restricts rows, not columns. Variants: authorising on `user_metadata`, which the user can edit via `updateUser()` [DOC]; a `handle_new_user` trigger that copies `role` from signup metadata [INF]; an owner updating `status`, `author_id` or `vote_count` on their own link or game proposal [INF].

**Why it happens:**
One profiles table for both public display data and permissions is the most common starter pattern.

**How to avoid:**

- Separate `profiles` (public: id, pseudonym) from `memberships` (role, status; no insert/update/delete grant to clients) [DOC pattern: `user_roles` table with no client policies]
- Column grants for owner edits: `grant update (title, description, tags, language, type) on public.links to authenticated;` after revoking table-level update
- For a group with one or two admins, check the role in a `security definer` helper (as above). A custom-claim access token hook is optional and makes role changes stale until token refresh [DOC]
- Bootstrap the first admin by SQL, never by a client-reachable path
- Admin state changes (approve, remove) go through policies or functions that check the admin role inside the database

**Warning signs:**
`role` or `is_admin` in a table users can update; the string `user_metadata` in any policy (lint 0015) [DOC]; recursion error `42P17` when a policy on `memberships` queries `memberships` [DOC].

**Phase to address:**
Accounts, invitation and roles.

---

### Pitfall 4: A privileged secret reaches the browser or the repository

**What goes wrong:**
The Supabase secret key (bypasses all RLS) or the Twitch client secret ends up in `environment.ts`, the built bundle, a committed `.env`, or a CI log. The usual trigger is an "Invite member" button in the admin UI: `auth.admin.*` needs the secret key, so someone puts it in Angular "for the admin page only".

**Why it happens:**
Angular environment files look like server configuration but are compiled into public JavaScript. `.gitignore` in this repo does not currently list `.env` files.

**How to avoid:**

- Browser gets only the project URL and `sb_publishable_...` key. Use the new key types from the start: legacy `anon`/`service_role` keys are scheduled for deprecation in early 2027, and they stay active until disabled by hand [DOC]
- Twitch credentials live only in Edge Function secrets
- Invitations: start with the Supabase dashboard (no code). If an in-app button is wanted, it calls an Edge Function that verifies the caller is admin and only then uses the secret key
- Add `.env*` and `supabase/functions/.env` to `.gitignore` before the first secret exists
- CI check: grep `dist/` for `sb_secret_`, `service_role` and `client_secret`

**Warning signs:**
`auth.admin` imported anywhere under `src/`; a secret pasted into a chat or plan document (`.planning/` is committed).

**Phase to address:**
Supabase foundation (keys, gitignore), IGDB proxy, admin tooling.

---

### Pitfall 5: Invited friends never get in

**What goes wrong:**
Works for the developer, fails for everyone else:

- The built-in email service sends **only to addresses of the project's organisation team** (others: "Email address not authorized") and is limited to **2 messages per hour** on every plan. Supabase says it is not for production [DOC]
- Mail scanners open the one-time link first, and the friend sees "Token has expired or is invalid" [DOC]
- Site URL still points to `http://localhost:3000` (the default), or `redirectTo` is not allow-listed and silently falls back [DOC]
- `inviteUserByEmail` does not support PKCE [DOC]; an app that assumes a `?code=` exchange never picks up the session
- The invite signs the user in but there is no screen to set a password or pseudonym, so they cannot return
- The link expires before a friend reads the mail [UNVERIFIED: check the configured OTP/link expiry]
- The app's `'' -> games` redirect or the router handles the URL before the auth client has read the tokens from it [UNVERIFIED: test with the real link]

**Why it happens:**
The first invite is always sent to the developer's own address, which is exactly the case that works.

**How to avoid:**

- Configure custom SMTP before inviting anyone (limit then starts at 30/hour) [DOC]
- Alternative without SMTP: `auth.admin.generateLink({ type: 'invite' })` creates the user and returns the link and hashed token for you to deliver [DOC]. Password reset still needs email
- Point the email or shared link at your own `/auth/accept` route and verify only on a button click, so scanners and chat link previews do not consume the token (documented workaround) [DOC]
- Onboarding route: accept invite, set password, choose pseudonym, accept guidelines
- Hosting must serve `index.html` for deep links such as `/auth/accept`
- Acceptance test: invite a mailbox that is not in the Supabase organisation

**Warning signs:**
"Email address not authorized" or `429` in Auth logs; invites only ever tested locally (local email capture hides all of this).

**Phase to address:**
Accounts, invitation and roles; SMTP, domain and redirect URLs must be decided there, not at launch.

---

### Pitfall 6: A submitted link is hostile, and Angular lets it through

**What goes wrong:**
Angular's URL sanitizer blocks essentially only `javascript:`. Its pattern accepts any other scheme, so `data:`, `vbscript:`, `file:` and app-launching schemes pass through `[href]` [DOC]. Form validators do not help: a member can insert through the API directly. Beyond schemes: phishing or malware pages behind a friendly title, look-alike domains, shorteners, and links whose target changes later.

**Why it happens:**
"Angular sanitizes URLs" is taken to mean "URLs are safe". The detail template already binds `[href]="link.url"`.

**How to avoid:**

- Database constraint, the only one that cannot be bypassed: `check (url ~* '^https?://[^[:space:]]+$' and char_length(url) <= 2048)`
- Length limits and allowed values as constraints for title, description, language, type, tags (count and length)
- Validate with `new URL()` in the client for friendly errors; reject embedded credentials (`user:pass@host`)
- Show the hostname next to every title; `rel="noopener noreferrer nofollow ugc"` and `target="_blank"`
- Never use `bypassSecurityTrustUrl`/`ResourceUrl`/`Html` on user data; render descriptions as plain text interpolation
- If YouTube embeds are added: extract the video ID with a strict pattern and build the embed URL yourself
- Do **not** add server-side link previews or "is it alive" checks in v1. A function that fetches arbitrary user URLs is a request-forgery surface for little value [INF]

**Warning signs:**
Any `bypassSecurityTrust*` in the diff; no `check` constraint in the links migration; `unsafe:` appearing in rendered hrefs.

**Phase to address:**
Link submission.

---

### Pitfall 7: Vote counts can be faked, or are simply wrong

**What goes wrong:**

- `rating` stays a writable column on the link (as `IGameLink.rating` suggests) and clients update it
- Votes table without a uniqueness rule, or insert policy not checking `user_id = auth.uid()`
- Count computed by a `security_invoker` view while votes are only readable by their owner: every visitor sees 0 or 1 [INF]
- Count computed client-side from fetched rows: the API returns at most 1,000 rows per request by default, so totals and "best first" become wrong without an error [DOC]
- Ordering done in the browser after pagination, so the best link is not on page 1

**Why it happens:**
The obvious fix for each problem causes the next: restrict vote visibility, then counts break; switch to a definer view, then RLS is skipped.

**How to avoid:**

```sql
create table public.link_votes (
  link_id uuid not null references public.links on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  primary key (link_id, user_id)
);
```

- Policies: active members insert and delete only their own rows; select only their own rows (for the "already upvoted" state). No update grant at all
- `links.vote_count` maintained by a trigger (`security definer`, unexposed schema); clients have no insert or update grant on that column
- Order by `vote_count desc, created_at desc` in the database
- Client treats unique violation `23505` as "already voted"; no `upsert` (it needs update rights)
- Decide whether self-upvotes are allowed (recommendation: allow, it is a small group; or block in the insert policy)

One vote per account is only as strong as invitation control (Pitfall 2).

**Warning signs:**
`update({ rating })` or `update({ vote_count })` in Angular code; counts differ between logged-out and logged-in views.

**Phase to address:**
Upvotes. Design `links` with `vote_count` already in the link-submission phase.

---

### Pitfall 8: Moderation appears to work but does not

**What goes wrong:**

- A delete or update blocked by RLS affects zero rows and returns **no error**; the Angular admin removes the card from the list and the link reappears on reload [INF from PostgREST/RLS behaviour]
- "Removed" is a flag filtered only in Angular, so the content is still publicly readable through the API
- The author edits the URL after the link has collected upvotes or passed review (bait and switch)
- The author re-adds a removed link immediately
- The reports table is readable by members, exposing who reported whom; one member can file 50 reports
- Pending or rejected game proposals are publicly visible, turning proposals into an unmoderated publishing channel

**Why it happens:**
Moderation is built last, on top of policies designed only for the happy path.

**How to avoid:**

- Put `status` or `removed_at` in the schema when `links` and `games` are first created, and filter it **in the SELECT policy** (public sees visible/approved; author sees own; admin sees all)
- Every admin mutation chains `.select()` and treats an empty result as failure
- Make `url` and `game_id` immutable after insert (no update grant); to change a URL, delete and re-add, which resets votes
- Reports: insert by active members, select by admin only, `unique (link_id, reporter_id)`
- Prefer soft delete for admin removals (audit and undo, and no backups on the free plan); record who and why
- Note: `UPDATE` and `.insert().select()` also depend on a matching `SELECT` policy, so test author and admin paths separately [DOC for UPDATE]
- Give the admin a visible report count; an unread reports table is not moderation
- Publish guidelines before the first invite and have members accept them

**Warning signs:**
Admin buttons with no error handling; visibility filters written as `.eq('status', ...)` with no matching policy; admin has to open the Supabase dashboard to see reports.

**Phase to address:**
Schema columns and policies from link submission onward; reporting and admin moderation phase for the UI.

---

### Pitfall 9: The IGDB proxy is an open relay, or trusts the browser

**What goes wrong:**

- The function relies on `verify_jwt`. The publishable key passes that platform check without authenticating anyone [DOC], so the world can spend your IGDB quota
- The function forwards a client-supplied endpoint or query body to IGDB
- The search term is interpolated into the APICalypse body (`search "${q}";`) and a quote changes the query [INF]
- The browser sends name, cover URL and genre of the proposed game, and the database stores them: a member can post any image or text as a "game"
- A new Twitch token is requested on every invocation. Tokens last about 60 days and at most **25 can be active**; older ones are invalidated [DOC]

**Why it happens:**
"Proxy" suggests passing things through, and Edge Functions are stateless.

**How to avoid:**

- Inside the function require a real user (`withSupabase({ auth: 'user' })` from `@supabase/server`) **and** active membership [DOC]. Note that `auth: 'user'` returns 401 on projects still signing JWTs with the legacy HS256 secret [DOC]
- Two narrow operations only: `search(term)` with length limits and `"`, `\`, `;` stripped; `propose(igdbId)` with an integer check
- On propose, the function re-fetches the game from IGDB by ID and writes the row itself, with `proposed_by` taken from the verified token
- `unique (igdb_id)` to stop duplicates; show "already in catalogue / already proposed" in search results
- Cache the token with its expiry in a table with no client grants; refresh only near expiry or on 401
- Restrict CORS to your app's origins (CORS is not access control)

**Warning signs:**
Calling the function with only the publishable key returns results; request body contains `fields`; token endpoint called once per search.

**Phase to address:**
IGDB search and game proposals.

---

### Pitfall 10: IGDB terms are settled by assumption

**What goes wrong:**
Either the integration is delayed or redesigned because of fear that storing is forbidden, or it ships without attribution and breaks the agreement.

**What the sources say (this updates the open question in PROJECT.md):**

- IGDB FAQ, "Am I allowed to store/cache the data locally?": "Yes. In fact, we prefer if you store and serve the data to your end users." [DOC]
- The Twitch Developer Services Agreement says not to store copies of Program Materials beyond 24 hours **unless** you have prior written authorisation "through these terms or otherwise" [DOC]. Reading the IGDB FAQ as that authorisation is reasonable but is an interpretation [INF]
- The same agreement requires a clear path to the source and appropriate attribution, keeping data up to date, and a public privacy notice [DOC]. The IGDB FAQ discusses attribution as a condition of commercial partnerships only [DOC]
- API access is free for non-commercial use; commercial use needs a partnership [DOC]. (The FAQ also says the API is free for commercial projects, so the wording is not fully consistent; stay non-commercial)

**How to avoid:**

- Store only what the app shows: `igdb_id`, name, genres, platforms, cover `image_id`
- Show "Game data from IGDB.com" with a link, on the catalogue and game pages
- No ads, donations-for-access or affiliate links while on free access
- Build cover URLs from `image_id` (`https://images.igdb.com/igdb/image/upload/t_cover_big/{image_id}.jpg`, `_2x` for retina); the API's default URL is a tiny thumbnail [DOC]
- Removed or replaced images disappear after 30 days [DOC]: provide a placeholder tile and an admin "refresh from IGDB" action
- Use `game_type`, not the deprecated `category` [DOC]; decide which types (DLC, editions, remasters) may be proposed
- If certainty matters, ask IGDB in writing (partner@igdb.com)

**Warning signs:**
No attribution in the UI mock-ups; full IGDB responses dumped into a `jsonb` column; broken covers months later.

**Phase to address:**
IGDB search and game proposals (confirm terms at its start); tile UI for placeholder and attribution.

---

### Pitfall 11: The free project goes to sleep, or loses data

**What goes wrong:**

- Free projects are **paused after 7 days of low database activity**. A hobby portal with a quiet week is exactly that case. The site then shows errors until the owner resumes it; restore is possible for **up to 1 year** [DOC]
- **No automatic backups** on the free plan [DOC]. One bad migration or admin delete is permanent
- Limit of **2 active free projects** [DOC]; development and production use both
- API and database logs are kept for only **1 day** [DOC], so weekend problems cannot be investigated on Monday

Other limits (500 MB database, 50,000 monthly active users, 5 GB egress, 1 GB storage, 500,000 function invocations) are far above this group's needs [DOC].

**How to avoid:**

- Decide explicitly: accept pausing, keep it warm with a scheduled read-only query, or pay for Pro. A keep-alive is best effort; the docs define activity only as "sufficient" requests [DOC]. Scheduled CI jobs can themselves be disabled after long repository inactivity [UNVERIFIED]
- Make sure the owner reads the pause warning email (sent about a week ahead) [DOC]
- Show a friendly "backend unavailable" state, not an empty catalogue
- Scheduled `supabase db dump` (schema and data) to private storage, and one tested restore. The dump contains personal data: never commit it or upload it as an artifact of a possibly public repository
- Develop against the local stack (`supabase start`) so only production needs to be hosted

**Warning signs:**
Pause warning email; nobody can say when the last backup was; schema exists only in the hosted project.

**Phase to address:**
Deployment and operations; migrations-in-git from the foundation phase.

---

### Pitfall 12: A public site leaks what a small group thought was private

**What goes wrong:**

- Email addresses copied into `profiles`, which `anon` can read; or a view over `auth.users` (lint 0002) [DOC]
- Pseudonym defaulted from the email local part or real name, then indexed publicly
- Vote rows publicly readable, revealing who liked what
- Account deletion fails on foreign keys, or cascades away every link the person contributed
- No privacy notice, although the site stores accounts and the Twitch agreement requires one [DOC]
- Visitors' IPs go to third parties (IGDB images, YouTube thumbnails or embeds, web fonts) without mention

**Why it happens:**
"Only friends use it" hides that the pages are readable by anyone.

**How to avoid:**

- `profiles` holds only id and pseudonym; email stays in `auth.users`
- Member chooses the pseudonym at onboarding; unique case-insensitively (`unique index on lower(pseudonym)`), length and character limits
- Delete plan: profile and votes `on delete cascade`; `links.author_id` nullable with `on delete set null` shown as "former member" (inserts still require `author_id = auth.uid()`, so posting is never anonymous)
- Choose a Supabase region in Europe when creating the project; moving later means migrating [UNVERIFIED]
- Short privacy notice: what is stored, who runs it, processors (Supabase, host, SMTP provider), how to delete an account. Swiss revFADP and/or EU GDPR may apply; do not assume a private-use exemption covers a publicly readable site. This is not legal advice [UNVERIFIED]
- Privacy-friendly embeds: link out, or load YouTube only on click; self-host fonts
- Remove the `U_NAME`, `U_LASTNAME` and `U_JWT` keys in `LocalStorageService`: supabase-js manages the session, and real names should not be collected

**Warning signs:**
`select * from profiles` as `anon` returns anything but id and pseudonym.

**Phase to address:**
Accounts (data model, deletion behaviour); privacy notice before the first invitation.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Create tables in the dashboard, no migrations | Fast first screen | Policies and grants unreviewable; no dev/prod parity; no rebuild after loss | Never |
| RLS "later", after features work | Fewer 42501 errors while building | Every query rewritten; holes stay | Never |
| Admin tasks in the Supabase dashboard instead of an in-app admin UI | Saves a phase of UI work | Admin needs full database access | Acceptable for invitations in v1; not ideal for daily report handling |
| Count votes with a query instead of a trigger column | No trigger | Ordering and visibility problems (Pitfall 7) | Only if vote rows are deliberately public |
| Keep `mock-games.ts` as a silent fallback | App always shows something | Hides backend failures, including a paused project | Only in unit tests |
| Karma tests hit the real Supabase project | No mocking work | Flaky CI, polluted data, keys in CI | Never; hide the client behind an injectable service |
| Built-in Supabase email | No SMTP setup | Invites fail for everyone outside the team | Local development only |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Supabase Data API | Following pre-2026 tutorials that assume automatic grants | Explicit `GRANT` per table and role in migrations [DOC] |
| Supabase keys | Starting with legacy `anon`/`service_role` | `sb_publishable_` / `sb_secret_` from day one [DOC] |
| supabase-js in Angular | Creating a client per service, or lazily inside a lazy module | One injectable singleton, created at app start |
| supabase-js errors | Assuming a rejected promise on failure | Check `error` on every call, and empty `data` on mutations |
| Supabase auth state | Route guard reads the session before it has been restored; reload logs the admin out of `/edit` | Guard awaits `getSession()`; role comes from the database |
| Edge Functions | Treating `verify_jwt` as authentication | Verify user and membership in code [DOC] |
| IGDB | Browser calls, token per request, default thumbnail URL | Edge Function, cached token, URL built from `image_id` [DOC] |
| Game detail component | Reading `params` once, then loading synchronously as today | Load reactively from `paramMap` with loading, error and not-found states |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Search-as-you-type straight to IGDB | `429 Too Many Requests` | Debounce about 400 ms, minimum 3 characters, `switchMap`, back off on 429 | 4 requests/second and 8 open requests, app-wide [DOC]; a few people typing at once |
| Default 1,000-row cap ignored | Missing games or wrong totals, no error | Database-side ordering, `range()` pagination | Beyond 1,000 rows [DOC]; unlikely for games, possible for votes |
| RLS calls `auth.uid()` per row, policy columns unindexed | Slow lists | `(select auth.uid())`; index `links(game_id)`, `link_votes(user_id)` [DOC] | Thousands of rows; cheap to do right from the start |
| One request per tile or link for counts or authors | Sluggish game page | Join with embedded selects; use `vote_count` | Tens of links per page |
| supabase-js pushes the initial bundle over budget | Build warning at 500 kB, failure at 1 MB (current `angular.json`) | Check size in the foundation phase | At first integration |

Do not spend effort on scaling beyond this; the audience is a small group.

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Guard-only admin protection | Full takeover via API | RLS; guard is cosmetic |
| Authorising on `authenticated` alone | Outsiders post and vote | Active-membership check (Pitfall 2) |
| Role column in a user-updatable table | Self-promotion to admin | Separate `memberships`, no client writes |
| `security definer` RPC left executable by `PUBLIC` | Anonymous admin actions | Revoke, unexposed schema, role check inside |
| Scheme validation only in the form | Stored hostile URLs | Database `check` constraint |
| Admin account without a strong unique password or MFA | Whole portal compromised | Strong password; consider MFA; 2FA on Supabase, GitHub and Twitch accounts |
| Production redirect allow-list with `**` wildcards | Tokens redirected to unintended URLs | Exact URLs in production [DOC] |
| Secrets written into committed planning documents | Leak through git history | Names only, never values |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Login wall before browsing | Loses the "easy to share" goal | All reading works logged out; prompt only on upvote, add, report |
| Vote or add buttons that fail silently when logged out or pending | Seems broken | Explain "members only" and how to get an invite |
| Raw errors for duplicate link or game | Confusion | Map `23505` to "already listed" and show the existing entry |
| Duplicate links as `youtu.be`, `watch?v=`, tracking parameters | Votes split | Normalise URL; `unique (game_id, url)` among visible links |
| Empty game pages after approval | Portal feels dead | Invite the proposer to add the first link; seed content before inviting the group |
| No "forgot password" path | Member locked out, admin does support | Include reset flow with SMTP |

## "Looks Done But Isn't" Checklist

- [ ] **RLS:** every exposed table, view and function tested as anon, pending, member, admin by direct API calls
- [ ] **Invitation only:** direct signup request with the publishable key is rejected; anonymous sign-in rejected
- [ ] **Invitations:** delivered to and accepted from a mailbox outside the Supabase organisation, on the production URL
- [ ] **Onboarding:** invited user can log out and log in again (password set, pseudonym set)
- [ ] **Roles:** member cannot update role, status, `vote_count` or `author_id` via API
- [ ] **Links:** API insert of `data:` and `javascript:` URLs is rejected by the database
- [ ] **Votes:** second vote rejected; count identical logged in and logged out
- [ ] **Removal:** removed link invisible to `anon` through the API, not only in the UI
- [ ] **Admin delete:** a non-admin attempt shows a failure
- [ ] **IGDB proxy:** publishable-key-only call gets 401; no secret in `dist/`
- [ ] **Attribution and privacy notice:** visible on the deployed site
- [ ] **Operations:** a dump has been restored once; pause behaviour decided
- [ ] **Deep links:** reload on `/games/:id` and `/auth/accept` works on the host

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Secret key or Twitch secret leaked | MEDIUM | Rotate at once (Supabase: new secret key, disable legacy keys; Twitch: new client secret); audit data. Removing from git history is not enough |
| Open RLS discovered after launch | MEDIUM to HIGH | Fix policies, review rows and memberships, delete intruder accounts, inform members if emails were readable |
| Outsider accounts created | LOW | Disable signup, delete users, remove their content, confirm membership check |
| Vote counts corrupted | LOW | Recompute `vote_count` from `link_votes` (only possible if vote rows exist) |
| Hostile link posted | LOW | Remove, ban member, tighten constraint |
| Project paused | LOW | Resume within 1 year |
| Data deleted with no backup | HIGH | Re-enter by hand; prevention is the only real option |
| IGDB access revoked | MEDIUM | Stored games keep working; fall back to manual game entry or Wikidata |

## Pitfall-to-Phase Mapping

Phases are described by topic; the roadmap does not exist yet. Suggested order follows the list.

| Phase topic | Pitfalls | Verification |
|-------------|----------|--------------|
| A. Supabase foundation and public catalogue reads | 1, 4, 11 (migrations, keys, gitignore, permission-test harness, region) | Advisor clean; anon can read only; no secrets in `dist/` |
| B. Accounts, invitation, roles, pseudonyms | 2, 3, 5, 12 | Signup bypass and self-promotion tests fail; outside mailbox completes onboarding |
| C. Link submission and listing | 6, 8 (status columns, immutable URL, SELECT visibility) | Hostile URLs rejected via API |
| D. Upvotes and ranking | 7 | One vote per member; consistent counts |
| E. IGDB search, proposals, approval | 9, 10 | Unauthenticated proxy call rejected; duplicates blocked; attribution shown |
| F. Reporting, moderation, guidelines | 8 | Removal enforced in the database; reports visible to admin only |
| G. Deployment, privacy notice, operations | 5, 11, 12 | Production invite works; restore tested |

**Ordering notes:** B must precede C, D and E, because their policies depend on membership. Guidelines and privacy notice (from F and G) must exist before the first real invitation, so pull them into B or make the invitation the last release step. Deploying early (a thin slice of G with A or B) surfaces redirect, deep-link and email problems while they are cheap.

**Phases needing deeper research:** B (invite delivery, token handling with the Angular router, choice of SMTP provider and host) and E (current `@supabase/server` usage, IGDB query fields). The rest follows documented patterns.

## Open Items

- Whether the IGDB FAQ counts as written authorisation under the Twitch agreement is an interpretation, not confirmed
- Invite link expiry, supabase-js and Angular router interaction on the accept route, and region migration are unverified
- Which signup paths trigger the Before User Created hook is not stated in the docs; the membership check makes the hook unnecessary here

## Sources

All read on 2026-12-27. No community post-mortem is relied on for any prevention rule.

- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Securing the API (function privileges, default grants): https://supabase.com/docs/guides/api/securing-your-api
- Database functions: https://supabase.com/docs/guides/database/functions
- Tables no longer auto-exposed: https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically
- Security and performance advisors: https://supabase.com/docs/guides/database/database-advisors
- RBAC: https://supabase.com/docs/guides/database/postgres/custom-claims-and-role-based-access-control-rbac
- Auth general configuration: https://supabase.com/docs/guides/auth/general-configuration
- Custom SMTP: https://supabase.com/docs/guides/auth/auth-smtp
- Auth rate limits: https://supabase.com/docs/guides/auth/rate-limits
- Email templates (link prefetching): https://supabase.com/docs/guides/auth/auth-email-templates
- Redirect URLs: https://supabase.com/docs/guides/auth/redirect-urls
- Managing user data: https://supabase.com/docs/guides/auth/managing-user-data
- Admin auth source (invite, PKCE, generateLink): https://github.com/supabase/supabase-js/blob/master/packages/core/auth-js/src/GoTrueAdminApi.ts
- API keys: https://supabase.com/docs/guides/getting-started/api-keys
- Edge Function auth: https://supabase.com/docs/guides/functions/auth
- Free project pausing: https://supabase.com/docs/guides/platform/free-project-pausing
- Pricing: https://supabase.com/pricing
- Backups: https://supabase.com/docs/guides/platform/backups
- API row limit (search result summary of the client references and CLI config): https://supabase.com/docs/guides/local-development/cli/config
- Angular URL sanitizer: https://github.com/angular/angular/blob/main/packages/core/src/sanitization/url_sanitizer.ts
- IGDB API docs and FAQ: https://api-docs.igdb.com/
- Twitch Developer Services Agreement: https://legal.twitch.com/legal/developer-agreement/

---
*Pitfalls research for: community-curated game tutorial link portal*
*Researched: 2026-12-27*
