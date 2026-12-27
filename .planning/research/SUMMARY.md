# Project Research Summary

**Project:** Gametutor
**Domain:** Community-curated game tutorial link portal (Angular 22 SPA + Supabase + IGDB), private small group, brownfield
**Researched:** 2026-12-27
**Confidence:** MEDIUM overall (STACK HIGH for versions and IGDB storage; ARCHITECTURE, FEATURES and PITFALLS MEDIUM. Schema and policies are designed but not yet run against a database)

## Executive Summary

Gametutor is a small, invitation-only link directory. Games appear as tiles, each game page lists community-posted tutorial links (videos, articles, wikis), sorted by upvotes. Members post under a pseudonym, upvote, and report bad links; one admin moderates. Experts build this kind of product as a thin Angular client over a Postgres backend where the database enforces every permission. Here that means Supabase: Auth with sign-up disabled, row level security (RLS) with explicit grants, and a small number of Edge Functions for the only operations that need secrets (IGDB lookups and admin-only invite creation).

The recommended approach is a vertical build order: a database-backed public catalogue first, then accounts and invitations, then links, upvotes, moderation, and last IGDB-backed game proposals. Each write feature depends on a single "active member" check in the database, so accounts come before any write. IGDB is the only external data source. The IGDB FAQ explicitly allows storing its data locally, so the Wikidata fallback in PROJECT.md is not needed. Attribution is required in practice and is cheap to add.

The main risks are all security or operations, not features. The most likely failures are: tables or functions left open because the UI looked safe; "signed in" treated as "member", which bypasses invitation-only; a member able to set their own role; the IGDB secret or Supabase secret key leaking into the Angular bundle; invitation emails that never arrive (Supabase's built-in mailer only reaches team members, 2 per hour); and a free-tier project that pauses after 7 days of inactivity with no automatic backups. Each has a concrete prevention in the phases below, and the permission matrix tests (pgTAP plus API calls as each role) are the main safety net.

## Key Findings

### Recommended Stack

Supabase is the backend: Postgres, Auth, Data API, and Edge Functions. The Angular app (existing, NgModules, Karma/Jasmine, `@angular/build`) talks to it through a single `supabase-js` client. Write access is controlled by grants and RLS, not by Angular guards. IGDB is called only from Edge Functions because it blocks browser requests and its credentials must stay secret. The Supabase CLI is pinned as a dev dependency, and schema changes are hand-written SQL migrations committed to git.

**Core technologies:**
- `@supabase/supabase-js` `^2.121.0`: data, auth, and function calls from Angular. The only place that imports it is one injectable in `core/`.
- Supabase CLI `3.8.0` (dev dependency, exact pin): local stack, migrations, type generation, pgTAP tests, function serve and deploy. v3 is current; v2 tutorial commands (`--local`, `[inbucket]`) no longer apply.
- Postgres with hand-written migrations: schema, grants, RLS, and triggers live in reviewable SQL.
- Supabase Auth with sign-up disabled: accounts exist only by invitation. Anonymous sign-ins stay off.
- Supabase Edge Functions (Deno 2) with `@supabase/server` `1.10.0`: `withSupabase({ auth: 'user' })` verifies the caller and provides an RLS-scoped client. `verify_jwt` alone does not authorise.
- IGDB API v4 via plain `fetch`: two HTTP calls (token and query); no wrapper library.
- Angular `resource()` and Signal Forms (already installed in 22.3.4): async reads and new forms. Zone.js stays. `NgOptimizedImage` for cover tiles.

**Critical version and key requirements:**
- Use the new `sb_publishable_` and `sb_secret_` keys from day one. Legacy `anon` and `service_role` keys are deprecated in early 2027.
- Since 2026-10-30, new `public` tables are not exposed to the Data API automatically. Every migration must grant explicitly and enable RLS. Tutorials that omit grants will fail with `42501`.
- Supabase CLI v3: put `enable_signup = false` under `[auth]`, not `[auth.email]`. The email version switches off the whole email provider, including login.
- The Edge Function `auth: 'user'` mode needs asymmetric JWT signing keys on the project.

### Expected Features

**Must have (table stakes, v1):**
- Public browsing of games (tiles with cover, name, fallback image) and link lists, with no account needed (CAT-01..04, LNK-01, ACC-01)
- Admin-generated invitation links and password recovery links, with pseudonym set at first sign-in (ACC-02..05)
- Pseudonyms, unique case-insensitively; suspension and reinstatement by admin (ACC-03, ACC-06)
- Add, edit, and delete own links with a fixed type list (video, article, wiki, forum, tool, other) and a language field, plus optional tags and short description (LNK-02..07, LNK-03)
- URL validation in the database (`http`/`https` only); duplicate detection per game after normalising the URL; YouTube title auto-fill (LNK-04, LNK-05, LNK-D1)
- One upvote per member per link; removing it is allowed; self-upvote blocked; sorted by votes (VOT-01..03)
- Report a link with a reason; admin queue with a count badge; admin removes, restores, or edits any link (MOD-03..05)
- Admin approves or rejects game proposals sourced from IGDB search; "my proposals" with status (CAT-05..07)
- Published user guidelines and a short privacy notice; the admin role enforced in the database (MOD-01, MOD-02, ACC-08)

**Should have (differentiators, v1.x, after the group is using it):**
- Admin notification on new reports or proposals (MOD-D1, the first thing to add after v1)
- Recently added links, link counts on tiles, language and tag filters, "My links" page (CAT-D1, CAT-D2, LNK-D2, LNK-D4, LNK-D5)
- Self-service password reset and request-access form, both needing custom SMTP (ACC-D3)
- Report outcome visible to the reporter, show who upvoted (MOD-D2, VOT-D2)
- Several admins (MOD-D3, free if the role is a per-user value from the start)

**Defer (v2+):**
- Comments (explicitly deferred by the user and PROJECT.md)
- Dead-link checker (LNK-D6), only if broken links accumulate
- Alternative login providers such as Discord (ACC-D2)
- Attaching a first link while proposing a game (CAT-D4)

**Anti-features (decided against):**
- Downvotes, karma, badges, decay-based ranking, auto-hide after N reports, pre-approval of every link
- Server-side URL preview or dead-link fetching (request-forgery surface), embedded video players
- Member-generated game entries without IGDB, bulk catalogue import, reusable public invite links, a request-access form in v1

### Architecture Approach

The browser is a thin client. Every permission is a `GRANT` plus an RLS policy in the database. Angular guards and hidden buttons are cosmetic. Membership is a database row (`memberships` with `role` and `status`), which members cannot write, and every write policy requires `status = 'active'`. Proposals are rows in `games` with `status = 'proposed'`, so approval is one update. Counts (`upvote_count`) are maintained by a trigger; members have no grant to write them. Links are soft-deleted by the admin, and the URL is immutable after insert, so votes cannot be transferred to a different page.

**Major components:**
1. **Angular feature modules** (`view`, `account`, `edit`, `guidelines`): templates and forms. Import only `core` services, never `supabase-js`.
2. **`core` services** (`AuthService`, `GameService`, `LinkService`, `ModerationService`) plus the role guard: queries, mapping rows to app models, session state. `AuthService.ready` lets guards wait for the restored session.
3. **Postgres with RLS and private helpers** (`private.is_active_member()`, `private.is_admin()`, `handle_new_user`, `sync_upvote_count`): all authorisation and counters.
4. **Edge Functions** (only where a secret is needed):
   - `igdb-search`: searches IGDB for an active member; returns candidates and whether each is already listed.
   - `propose-game`: takes only an `igdbId`, fetches that game from IGDB, and inserts it as proposed using the caller's verified identity.
   - `invite-member`: admin-only; calls `auth.admin.generateLink` (type `invite` or `recovery`) and returns the link for the admin to paste into the group's chat.
5. **IGDB token cache**: a single-row `igdb_token` table with no client grants, refreshed lazily and on 401. It is never sent to the browser.

**Schema shape:** `profiles` (id, pseudonym; no email), `memberships` (role, status), `games` (`igdb_id` unique nullable, name, cover image id, genres, platforms, status), `links` (game, creator, url, title, description, type, language, tags, `upvote_count`, status), `upvotes` (primary key on link and user), `reports` (link, reporter, reason, note, resolved fields), `igdb_token`. Tags are `text[]`, not a separate table.

**Build order (the ARCHITECTURE sequence):** public catalogue, then accounts, then links, then ranking and moderation, then game proposals, then release. Admin screens ship with the feature they moderate, not as a final admin phase.

### Critical Pitfalls

1. **Tables, views, and functions left open because the UI looked safe.** Prevention: every migration enables RLS, revokes default access, grants narrowly, and names roles explicitly in each policy. Use `security_invoker` on views, keep helper functions in an unexposed schema with `search_path = ''`, and revoke `PUBLIC` execute on functions. Test the permission matrix (anon, pending, member, admin) with direct API calls, not only through the UI.
2. **"Signed in" treated as "member", so invitation-only is bypassed.** Prevention: sign-up disabled in Auth, plus `memberships.status = 'active'` required in every write policy. A curl sign-up with the publishable key must fail; a freshly created user without an active membership must not be able to upvote.
3. **A member makes themselves admin.** Prevention: no role or status in `profiles`; no client grant on `memberships` writes; no authorisation on `user_metadata`. Column-level grants stop owners changing `upvote_count`, `created_by`, or `status`. The first admin is set by SQL, never by a client path.
4. **Secret leaks into the bundle or repository.** Prevention: browser gets only the URL and publishable key; Twitch and the secret key live only in function secrets; `.env` files are git-ignored before the first secret exists. Grep `dist/` for `sb_secret_` and `client_secret` before release. Never paste secrets into `.planning/`, which is committed.
5. **Invited friends never get in.** Prevention: invitation through `generateLink` plus the admin's chat avoids the built-in mailer, which only reaches team members at 2 per hour. Point the link at an app page; verify the one-time token on a button click, so chat and mail scanners cannot consume it. Test with a mailbox outside the Supabase organisation, on the production URL, with a deep link reload working.
6. **Hostile links.** Prevention: a database `check` constraint allowing only `http(s)`, with a length limit; plain-text descriptions; `rel="noopener noreferrer nofollow ugc"`; no `bypassSecurityTrust*` on user data; no server-side fetching of submitted URLs.
7. **Vote counts faked or wrong.** Prevention: vote rows with a primary key on link and user; `upvote_count` maintained by a trigger; ordering in the database; no member update grant; treat unique violations as "already voted".
8. **Moderation that appears to work but does not.** RLS-blocked updates return zero rows with no error, so every admin mutation must check the returned data. Removed links must be filtered in the SELECT policy, not only in Angular. Reports are admin-readable only.
9. **IGDB proxy as an open relay.** Prevention: require a real user and active membership inside the function (`verify_jwt` is not enough); narrow operations only (search with sanitised term and length cap; propose by integer id); re-fetch the game on propose rather than trusting the client; cache the token.
10. **IGDB terms settled by assumption.** See the IGDB section below for the reconciled position.
11. **Free project pauses, no backups.** Prevention: decide explicitly between accepting pauses, a scheduled keep-alive, or Pro. Schedule `supabase db dump` to private storage and test one restore. Develop against the local stack.
12. **Public site leaks what a small group thought was private.** Prevention: `profiles` holds only id and pseudonym; email stays in `auth.users`; votes are not publicly readable; deleting a member keeps their links as "former member" and removes their votes; privacy notice before the first invitation.

## Reconciliation of Conflicting Research

The four research files disagree on several points. The resolutions below are the ones the roadmap should use.

**Invitations and password recovery (STACK vs. FEATURES and ARCHITECTURE).** STACK treats custom SMTP as a hard prerequisite for invitations and recommends dashboard invites. FEATURES and ARCHITECTURE use an admin-generated link (`generateLink`) that sends no email and needs no SMTP. **Resolution:** v1 uses admin-generated invitation and recovery links, delivered through the group's existing chat. This needs no SMTP. Custom SMTP is required only for self-service password reset or any feature that emails members, and is deferred to v1.x (ACC-D3). Password recovery is covered in v1 as an admin-generated recovery link. The built-in mailer is for local development only.

**Number of Edge Functions (STACK: one; ARCHITECTURE: three).** STACK lists only `igdb-search`, and suggests that an in-app invite screen can wait with dashboard invites. ARCHITECTURE lists `igdb-search`, `propose-game`, and `invite-member`. **Resolution:** the target is three functions. `igdb-search` and `propose-game` are needed for IGDB proposals. `invite-member` is needed because ACC-02 requires an admin-created invitation, and the admin should not hold the secret key. The only acceptable shortcut is inviting from the Supabase dashboard during early testing, which must not reach the group. The roadmapper should treat `invite-member` as part of the accounts phase.

**IGDB storage and the Twitch clause.** The IGDB FAQ says storing and serving the data locally is allowed and preferred. The Twitch Developer Services Agreement (Schedule 1, section C) says not to store copies of Twitch content beyond 24 hours unless authorised in writing "through these terms or otherwise". No official text connects the two. **Resolution:** store IGDB data (`igdb_id`, name, genres, platforms, cover `image_id`, release date) as the FAQ allows, and keep this caveat visible. Attribution is required (agreement section VII.C) and is cheap to add: a permanent footer "Game data and covers from IGDB.com" with a link, plus a link to the game's IGDB URL. Do not re-host cover files; build URLs from `image_id` (`t_cover_big`). Refresh IGDB fields at least every 30 days (clause VII.B), and keep them separate from member content so the IGDB columns can be purged without losing links and votes (clause IX). If certainty matters, ask IGDB in writing (partner@igdb.com); this does not block the roadmap.

**Position of IGDB proposals and of moderation in the phase order.** ARCHITECTURE places IGDB proposals after links and moderation (phase 5 of 6) but notes that it depends only on accounts, so it can run in parallel with links and voting. FEATURES places proposals last in v1. PITFALLS places moderation (phase F) after IGDB (phase E), but also says that status columns and soft delete must exist from the link phase onward. **Resolution:** the default sequence is catalogue, accounts, links (including admin delete and status columns), voting, reports and admin queue, then IGDB proposals. Admin removal tools must exist before the group is invited, so basic admin delete goes into the links phase, and the full report queue follows voting. IGDB proposals may start earlier, once accounts exist, if real covers are needed sooner; until then, seed games by hand with a placeholder cover.

**Other smaller differences, resolved in favour of the more restrictive source:**
- Link types: FEATURES lists `tool`; ARCHITECTURE does not. Use the FEATURES list.
- Report reasons: FEATURES (broken, wrong game, spam, breaks guidelines, other) vs. ARCHITECTURE (broken, spam, inappropriate, other). Use the FEATURES list in the UI; the schema check constraint must match it.
- Self-upvote: FEATURES blocks it; PITFALLS suggests either way. Block it in the database.
- Invite link expiry: FEATURES recommends about 24 hours; ARCHITECTURE notes that the default is 1 hour and that sources disagree. Set it explicitly in the first accounts phase.
- URL length limit: 2000 (ARCHITECTURE) vs. 2048 (PITFALLS). Pick one value in the migration.
- IGDB token storage: STACK suggests an in-memory cache with re-fetch on 401; ARCHITECTURE adds a database row for cold starts. Use the database row (the 25-active-token limit makes per-cold-start fetches costly).
- Vote table name: `upvotes` (ARCHITECTURE, FEATURES) vs. `link_votes` (PITFALLS). Use `upvotes`.

## Implications for Roadmap

Based on combined research, the suggested phase structure is below. The order is a dependency order, not a time estimate.

### Phase 1: Supabase foundation and public catalogue
**Rationale:** Replaces the mock data with a real backend and fixes the async service shape every later screen uses. Conventions (grants, RLS, permission-test harness, key types, gitignore) must exist before any table does.
**Delivers:** Supabase project and local stack (`supabase init`, Docker); migration and grant convention; pgTAP harness; publishable-key client via one injectable; generated types; `games` table with seed data (admin seeds a few games by hand, no IGDB yet); async `GameService`; tiles with placeholder covers; detail page with reactive route params; route fixes (remove the `category` route after `:id`, delete the `splice` bug, remove the `link` field).
**Addresses:** CAT-01..04, LNK-01 (public read), ACC-01 (anonymous read), LNK-03 (type filter, client-side)
**Avoids:** Pitfalls 1 (default-open tables), 4 (secrets and keys), 11 (region, local-first development)
**Uses:** supabase-js, Supabase CLI 3.8.0, `resource()`, NgOptimizedImage

### Phase 2: Accounts, invitations, and roles
**Rationale:** Every write policy depends on `is_active_member()`, so accounts come before any write feature. The guidelines and privacy notice must exist before the first real invitation, so they go in this phase.
**Delivers:** `profiles` and `memberships` with triggers; `is_admin()` and `is_active_member()` helpers; sign-up disabled in `config.toml` under `[auth]`; `invite-member` function (admin only, `generateLink` for invite and recovery, returns the link); accept page with a "Accept invitation" button that calls `verifyOtp`, then sets password and pseudonym; `AuthService` with `ready`; role guard for `edit`; admin member list with suspend and reinstate; guidelines page with acceptance checkbox; privacy notice; first admin set by SQL.
**Addresses:** ACC-02..06, ACC-08, ACC-D1, MOD-01, MOD-02, MOD-06
**Avoids:** Pitfalls 2 (sign-up bypass), 3 (self-promotion), 5 (invitations), 12 (leaking profile data)
**Uses:** Edge Function with `withSupabase({ auth: 'user' })`, asymmetric JWT keys, Auth configuration
**Research flag: needs research during planning.** Verify with the real Angular router: the accept route must not be consumed by the auth client's URL handling; whether `generateLink` can re-issue a link for a pending user while sign-up is disabled; the current OTP expiry default and the value to set; deep-link reload on the production host.

### Phase 3: Links (add, edit, delete, validation)
**Rationale:** The core content loop. Schema decisions made here (status columns for soft delete, immutable URL, foreign keys that keep links when a member is removed) are expensive to change later, so they belong here.
**Delivers:** `links` table with status and creator foreign key `on delete set null`; add form (URL, title, type, language required; tags and short description optional); edit of own link except the URL; delete own link (soft delete); URL normalisation (drop `www`, scheme, trailing slash, `utm_*`, `si`, `fbclid`; map YouTube URL forms to one video ID); duplicate detection per game with an "already listed" message and offer to upvote; YouTube oEmbed title auto-fill (verified to work from the browser, no key); admin removes or restores any link with a reason; author sees the removal reason.
**Addresses:** LNK-02, LNK-04..07, LNK-D1, MOD-05 (basic admin removal)
**Avoids:** Pitfalls 6 (hostile URLs), 8 (moderation that does not work: status in SELECT policies, checked returns)
**Research flag: light research.** Confirm the URL normalisation rules and the YouTube oEmbed behaviour in the planning step. Not a blocker.

### Phase 4: Upvotes and ranking
**Rationale:** Depends on links and accounts. Small, well-understood, and needed for the core value ("best-voted first").
**Delivers:** `upvotes` table with primary key on link and user; trigger-maintained `upvote_count`; self-upvote blocked in the policy; upvote and remove-upvote buttons with signed-out prompts; sorting by votes then newest; count identical for signed-in and signed-out visitors; second vote treated as "already voted".
**Addresses:** VOT-01..03
**Avoids:** Pitfall 7 (faked or wrong counts)
**Research flag:** standard patterns, skip research.

### Phase 5: Reports and admin moderation
**Rationale:** Makes the admin's removal tool usable at scale: members report, the admin works a queue. Needed before the group is invited in earnest.
**Delivers:** `reports` table (one open report per member per link; reporters visible only to the admin); report button with reasons (broken, wrong game, spam, breaks guidelines, other) and optional note; admin queue grouping reports per link with a count badge; admin decisions (remove, edit, dismiss); moderation actions with reasons; guidelines linked from the report flow.
**Addresses:** MOD-03, MOD-04, MOD-05 (full), MOD-02 (admin area in use)
**Avoids:** Pitfall 8 (unread reports, admin-only visibility, visible badge)
**Research flag:** standard patterns, skip research.

### Phase 6: IGDB game proposals
**Rationale:** The highest-risk integration, and the only external dependency. It depends only on accounts, so it may be started earlier if real covers are needed; the default sequence places it last so the moderation tools are in place first.
**Delivers:** Twitch application (2FA, confidential client) and function secrets; `igdb_token` cache table with no client grants; `igdb-search` function (active member only, sanitised term, length cap, stripped quotes; returns candidates and an "already listed or proposed" flag); `propose-game` function (integer id only, re-fetches from IGDB, sets `proposed_by` from the verified token, unique `igdb_id`); "propose a game" page with debounced search (about 400 ms, minimum 3 characters); admin approval and rejection with a required reason; "my proposals" with status; `game_type` filter (no DLC or bundles, `version_parent` for editions) per the planned game types; footer and game-page attribution "Game data and covers from IGDB.com"; cover URLs built from `image_id`; placeholder tile; admin "refresh from IGDB" action.
**Addresses:** CAT-05..08, attribution, IGDB refresh
**Avoids:** Pitfalls 9 (open proxy), 10 (IGDB terms, attribution, 30-day refresh, no re-hosting)
**Uses:** `@supabase/server`, Deno, IGDB API v4 with `fetch`, `game_type` (not `category`)
**Research flag: needs research during planning.** Check the current `@supabase/server` usage pattern, the exact IGDB query fields and `game_type` values for proposals, the token lifetime and limits, and the Twitch agreement caveat. Keep the caveat open unless IGDB confirms in writing.

### Phase 7: Release and operations
**Rationale:** Release must not start later than the first invitation. A minimal hosted deployment is recommended right after Phase 2, because invitation links and redirects only prove out on a real URL. Phase 7 completes the operational side.
**Delivers:** Hosted Supabase project (Europe region); production migrations via `db push --remote`; hosting for the SPA with fallback to `index.html` for deep links; exact redirect URLs; the SMTP decision (deferred, or set up if self-service reset is wanted); keep-alive or Pro decision; scheduled `supabase db dump` to private storage and a tested restore; `.gitignore` rules; a grep check of the build output for secrets; the production checks from the checklist (outside mailbox invite, signup bypass test, self-promotion test, unauthenticated IGDB call rejected, deep links on reload).
**Addresses:** Operational requirements; ACC-07 (member deletion done by the admin in the dashboard, with the right foreign keys)
**Avoids:** Pitfalls 4 (leaks), 5 (invitations in production), 11 (pauses, backups)
**Research flag: needs research during planning.** Hosting provider for the SPA is undecided; the SMTP provider choice depends on whether self-service reset is wanted.

### Phase Ordering Rationale

- **Catalogue before accounts:** public read replaces the mock data and fixes the async service pattern without auth complexity.
- **Accounts before any write:** every write policy depends on the membership check. Pitfall 2 must be tested here.
- **Links before upvotes:** voting needs links; counts need the link schema.
- **Moderation after links and voting:** it needs status columns (created in Phase 3) and report targets (links). Basic admin removal is in Phase 3 so that the admin can act from the start.
- **IGDB last in the default order but independent:** it depends only on accounts. Earlier start is allowed if covers matter sooner.
- **Release slice after Phase 2:** invitation delivery, redirects, and deep links are the riskiest unknowns and are cheapest to fix early.

### Research Flags

Phases needing deeper research during planning (`/gsd-plan-phase --research-phase`):
- **Phase 2 (Accounts):** invite and recovery link behaviour with `generateLink`, OTP expiry, the Angular router and the accept route, and the redirect allow-list.
- **Phase 6 (IGDB proposals):** current `@supabase/server` usage, exact IGDB query fields, `game_type` values allowed in proposals, and the Twitch agreement caveat.
- **Phase 7 (Release):** SPA hosting choice, SMTP provider (only if self-service reset is wanted), and the operational decisions on pausing and backups.

Phases with well-documented patterns (skip research):
- **Phase 1 (Foundation and catalogue):** standard Supabase CLI workflow, RLS and grants, and Angular `resource()`. Pitfall 1 has a documented fix.
- **Phase 4 (Upvotes):** trigger-maintained counts and a primary key on link and user.
- **Phase 5 (Moderation):** admin queue and soft delete, standard patterns.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH (versions, Supabase practice, IGDB storage and attribution) / LOW (re-hosting or hot-linking covers) | Versions read from the npm registry and installed code; Supabase practice from official docs. The Twitch 24-hour clause is unreconciled (see above). Covers should be hot-linked, not re-hosted, until IGDB confirms in writing. |
| Features | MEDIUM | Platform facts (Supabase, YouTube, IGDB) come from official pages. Behaviour rules are design recommendations informed by Lobsters, Hacker News and Discourse, not user research. |
| Architecture | MEDIUM | Platform behaviour comes from vendor docs and Supabase source. The schema and policies are a design that has not been run against a database. Verify with pgTAP in Phase 1. |
| Pitfalls | MEDIUM | Items are labelled [DOC], [INF], or [UNVERIFIED] in the source. Invite-link expiry, the router and auth interaction on the accept route, and region migration are unverified. |

**Overall confidence:** MEDIUM. The stack and platform facts are well sourced; the security design is sound but untested; several operational details (email delivery in practice, token handling in the router, pause behaviour) need verification with a real deployment.

### Gaps to Address

- **Invite expiry and `generateLink` re-issue behaviour:** test in Phase 2 with the real project; the default is either 1 or 24 hours depending on the source.
- **Router and auth-client interaction on the accept route:** test with the real link, including reload and mail-scanner prefetch.
- **IGDB terms on storage and the Twitch 24-hour clause:** keep the caveat open. Attribution and 30-day refresh are designed in. Ask IGDB in writing if certainty is needed; this does not block the roadmap.
- **Which IGDB `game_type` values to allow in proposals:** decide in Phase 6 with the group.
- **SPA hosting provider:** undecided; it sets the redirect allow-list and SPA rewrites. Decide before Phase 7 and ideally before the first invitation.
- **Supabase free-tier pause and backups:** the group's tolerance for pauses must be decided; a scheduled dump and one tested restore are required before real data exists.
- **Bundle size:** supabase-js may push the initial bundle past the 500 kB warning budget. Measure in Phase 1.
- **Region:** choose a European Supabase region when the project is created; moving later means migrating.
- **Privacy notice:** the Swiss revFADP and EU GDPR may apply; not legal advice. Draft the notice in Phase 2 and review before the first invitation.

## Sources

### Primary (HIGH confidence)
- https://api-docs.igdb.com/ (FAQ on storage and caching, Images, Authentication, Rate limits, `game_type` and `version_parent`)
- https://legal.twitch.com/legal/developer-agreement/ (sections II.B, IV, VII.A-C, IX, XIII.B and Schedule 1 section C; last modified 2024-12-04)
- https://supabase.com/docs/guides/api/securing-your-api and https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically (default grants)
- https://supabase.com/docs/guides/database/postgres/row-level-security and database advisors
- https://supabase.com/docs/guides/auth/general-configuration, auth-smtp, auth-email-templates, managing-user-data, redirect-urls, rate-limits
- https://supabase.com/docs/guides/getting-started/api-keys (publishable and secret keys; legacy deprecation early 2027)
- https://supabase.com/docs/guides/functions/auth and the `@supabase/server` documentation
- https://supabase.com/docs/guides/platform/free-project-pausing and backups
- https://supabase.com/docs/guides/local-development/cli/migrating-to-v3 (CLI v3 changes)
- npm registry: `@supabase/supabase-js`, `supabase`, `@supabase/server`, `@angular/*`, `zone.js`, `deno` (versions, engines, peer ranges)
- Angular URL sanitizer source (https://github.com/angular/angular/blob/main/packages/core/src/sanitization/url_sanitizer.ts)
- Installed existing code (`GameService`, `Game`, `IGameLink`, route declarations, `AuthService` stub)

### Secondary (MEDIUM confidence)
- https://github.com/supabase/auth (`mail.go`, `invite.go`: generated invite and recovery links send no email; hook runs on invites)
- https://github.com/supabase/supabase-js auth-js admin API (invite does not support PKCE; `generateLink`, `verifyOtp`)
- https://lobste.rs/about and the Lobsters story and user models (invitations, flags, duplicate matching, soft delete, deactivation)
- https://news.ycombinator.com/newsfaq.html (reposts, deletion, histories)
- https://meta.discourse.org/t/deleting-a-user-on-discourse/123214 and https://meta.discourse.org/t/creating-and-using-invites/263314 (anonymise rather than delete; invite flow)
- YouTube oEmbed: one direct request on 2026-12-27 with an `Origin` header; no official YouTube documentation read
- Supabase OTP expiry troubleshooting (search summary)

### Tertiary (LOW confidence, needs validation)
- LinkAce (https://github.com/Kovah/LinkAce) and third-party comparisons: dead-link checking as a later feature
- Community background on scheduled CI being disabled after repository inactivity (unverified)
- Google-hosted YouTube thumbnail and privacy implications (noted, not verified)

---
*Research completed: 2026-12-27*
*Ready for roadmap: yes*
