# Stack Research

**Domain:** Community-driven game tutorial link portal (Angular 22 + Supabase + IGDB), brownfield
**Researched:** 2026-12-27
**Confidence:** HIGH for versions, Supabase practice and IGDB storage/attribution; LOW/unconfirmed for re-hosting or hot-linking covers

Confidence labels: **HIGH** = read directly from the official source, the npm registry or the installed code. **MEDIUM** = official source plus my inference. **LOW** = inference or secondary source only.

## IGDB terms: what is and is not permitted (settles the open question)

| Question | Answer | Confidence |
|----------|--------|------------|
| Store IGDB data in our own database? | **Yes**, IGDB says so explicitly | HIGH (one unreconciled clause, below) |
| Store cover *references* (`image_id`) ? | **Yes**, covered by the same answer | HIGH |
| Hot-link covers from `images.igdb.com`? | **Not explicitly stated.** The docs tell you to build these URLs yourself, so it is the evident intended use | MEDIUM |
| Re-host cover files ourselves? | **Unconfirmed.** No text found that grants or forbids it. Do not do it | LOW |
| Attribution required? | **Yes**, by the Twitch Developer Services Agreement | HIGH |

**Storage, IGDB FAQ** ([api-docs.igdb.com](https://api-docs.igdb.com/#faq), "Business related FAQ" 3):

> "Am I allowed to store/cache the data locally? Yes. In fact, we prefer if you store and serve the data to your end users. You remain in control over your user experience, while alleviating pressure on the API itself."

**Unreconciled clause.** The [Twitch Developer Services Agreement](https://legal.twitch.com/legal/developer-agreement/) (last modified 2024-12-04), Schedule 1 section C, says:

> "Do not store copies of Twitch Content or Program Materials, unless you: (a) obtain prior written authorization from Twitch (through these terms or otherwise); (b) control the rights associated with such content; or (c) cache such information for only a twenty-four hour time period without further sharing it with third parties."

My reading (MEDIUM, not legal advice): Schedule 1 covers "Twitch APIs" found on dev.twitch.tv, and it is not stated whether the IGDB API is one of them. If it is, the IGDB FAQ answer is the authorization "through these terms or otherwise". No official text connects the two. If the group wants certainty, ask in the IGDB Discord or write to partner@igdb.com. This does not need to block the roadmap.

**Attribution.** Agreement section VII.C, in the body that applies to all Program Materials:

> "You must ensure that there is a clear path to the source from displays of Program Materials in Your Services. Appropriately attribute uses of Program Materials or Twitch Content."

The IGDB FAQ asks for "user facing attribution to IGDB.com" only in the context of commercial partnerships ("attribution that is visible to your users and located in a static location"). Meet that bar anyway: a permanent footer line "Game data and covers from IGDB.com" with a link, plus a link to the game's IGDB `url` on its detail page.

**Covers.** The [Images section](https://api-docs.igdb.com/#images) gives the URL form `https://images.igdb.com/igdb/image/upload/t_{size}/{image_id}.jpg` and notes: "Images that are removed or replaced from IGDB.com exist for 30 days before they are removed. Keep that in mind when designing cache logic."

**Other obligations that shape the design** (same agreement, HIGH):

| Clause | Text (quoted) | Design consequence |
|--------|---------------|--------------------|
| VII.B | "You must update Program Materials used in Your Services frequently to return complete and accurate information" | Store `igdb_synced_at`; provide a refresh (admin button or scheduled) at intervals under 30 days |
| VII.A | "You must not commingle Program Materials, make modifications, or delete portions of Program Materials that reveal incomplete data sets" | Do not hand-edit IGDB fields; keep them separate from member content |
| IX | "Upon termination of this Agreement, all licenses granted herein immediately expire and you must cease use of all Program Materials and delete all Twitch Data" | IGDB-derived columns must be purgeable without losing games' links and upvotes. (The FAQ's "you can keep the data" applies to partnership termination only) |
| XIII.B | Privacy notices are required if you hold personal data from "any use of or interaction with Your Service" | Publish a short privacy notice next to the user guidelines |

The API is free for non-commercial use under this agreement ([Getting Started](https://api-docs.igdb.com/#getting-started)). The Wikidata fallback in PROJECT.md is not needed.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| `@supabase/supabase-js` | `^2.121.0` (2026-12-21) | Data, auth and function calls from Angular | Official isomorphic client; typed from the schema; no wrapper needed | HIGH |
| Supabase CLI (`supabase`, devDependency) | exact `3.8.0` (2026-12-22) | Local stack, migrations, type generation, pgTAP, function serve/deploy | v3 is the current major (since 2026-11-02). Pin exactly: releases are frequent and this one is days old | HIGH |
| Postgres via Supabase, hand-written SQL migrations | match hosted major (`db.major_version`) | Schema, grants, RLS, triggers | RLS and grants are the security boundary and must be reviewable text | HIGH |
| Supabase Auth, invite-only | hosted | Accounts | Sign-up off plus invitations meets "no open registration" with almost no code | HIGH |
| Supabase Edge Function (Deno, TypeScript) | Deno 2 runtime | IGDB search proxy | Keeps the Twitch secret server-side; IGDB rejects browser calls | HIGH |
| `@supabase/server` (inside the function) | `1.10.0` | `withSupabase({ auth: 'user' })`: verifies the caller, handles CORS, gives an RLS-scoped client | The documented way to secure functions with the new API keys; `verify_jwt` alone does not authorize | HIGH |
| IGDB API v4, plain `fetch` | v4 | Game lookup | Two HTTP calls (token, query); a wrapper library adds nothing | HIGH |

### Supporting Libraries

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| `@angular/core` `resource()` | 22.3.4 (installed) | Async reads with loading and error state | All Supabase reads; stable since 22.0 | HIGH |
| `@angular/forms/signals` | 22.3.4 (installed) | Signal Forms | New forms (add link, login, propose game); stable since 22.0 | HIGH |
| `NgOptimizedImage` (`@angular/common`) | 22.3.4 (installed) | Cover tiles with lazy loading and fixed size | Tile grid; `t_cover_big` is 264x374 | MEDIUM |

No other runtime dependency is needed. No state library, no UI-kit decision is forced by the backend.

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Docker | Required by `supabase start` | Server 29.10.2 is running on this machine |
| `supabase test db` (pgTAP) | RLS, grant and trigger tests | The most important new test layer. Test negatives: anonymous cannot write, member cannot act as another or as admin |
| `deno test` | Edge Function logic | Deno is not installed here. Install it, or add the official `deno` npm package (2.9.10) as devDependency. Keep IGDB response mapping pure and test it without network |
| Karma/Jasmine (existing) | Angular unit tests | Still supported by Angular 22 ([Karma guide](https://angular.dev/guide/testing/karma)). Mock the Supabase service; do not migrate to Vitest in this milestone |
| Mailpit (part of the local stack, port 54324) | Test invite and reset emails | No real SMTP needed locally |
| `supabase gen types typescript` | `Database` type for client and function | v3 targets the local stack by default; regenerate after every migration |

## Installation

```bash
# Runtime
npm install @supabase/supabase-js@^2.121.0

# Dev: CLI pinned exactly
npm install -D -E supabase@3.8.0

# Set up (creates supabase/config.jsonc in this CLI version)
npx supabase init
npx supabase start

# Database workflow
npx supabase migration new init_schema
npx supabase db reset                      # rebuild from migrations + seed.sql
npx supabase test db
npx supabase gen types typescript > src/app/core/database.types.ts

# Function
npx supabase functions new igdb-search     # pin imports in its own deno.json
npx supabase functions serve

# Hosted (v3: --remote, and asks for confirmation)
npx supabase link --project-ref <ref>
npx supabase db push --remote
npx supabase functions deploy
npx supabase secrets set --env-file supabase/functions/.env
```

`supabase/functions/igdb-search/deno.json`:

```json
{
  "imports": {
    "@supabase/server": "npm:@supabase/server@1.10.0",
    "@supabase/supabase-js": "npm:@supabase/supabase-js@2.121.0"
  }
}
```

## Prescriptive practices

### Database and access (HIGH)

- **Grant explicitly in every migration.** New `public` tables are no longer exposed to the Data API automatically; this applies to all projects since 2026-10-30 ([changelog](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)). Each table needs `grant`, `enable row level security` and policies. Older tutorials omit the grants.
- **Functions are executable by every role by default** ([Securing your API](https://supabase.com/docs/guides/api/securing-your-api)). `revoke execute` on anything not meant to be called; keep `security definer` helpers in a non-exposed schema with `set search_path = ''`.
- **Views need `with (security_invoker = true)`** or they bypass the caller's RLS (for example a link view with upvote counts).
- **Never authorize on `user_metadata`**; members can change it. Keep the admin role in a table members cannot write, checked by a `security definer` `is_admin()` function.
- **Pseudonym:** `public.profiles` filled by a trigger on `auth.users`. A failing trigger blocks account creation, so cover it with a pgTAP test.

### Auth (HIGH unless noted)

- Set `enable_signup = false` under **`[auth]`**. Do **not** use `[auth.email] enable_signup = false`: it is deprecated in CLI v3 and switches the email provider off, so existing users cannot log in either ([v3 migration](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3)). Check the same switch in the hosted dashboard.
- **Invite from the Supabase dashboard in v1.** An in-app invite screen needs another Edge Function calling `auth.admin.inviteUserByEmail` with the secret key; defer it unless wanted.
- **Custom SMTP is a hard prerequisite.** The built-in sender delivers only to project team members and 2 emails per hour ([SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)). Invites to friends fail without it. Resend and Brevo are listed providers; their free-tier and sender-domain conditions were not checked.
- **Invites do not support PKCE** (stated in the `auth-js` 2.121.0 source). The supabase-js default is the implicit flow; keep it and create the client at app start so it reads the tokens from the redirect URL.
- Mail scanners can consume one-time links. Use an invite template that links to your own page with `token_hash`, and call `verifyOtp` on a button click ([email templates](https://supabase.com/docs/guides/auth/auth-email-templates)).
- After accepting, let the member set a password and pseudonym. Daily login by password avoids depending on email delivery (MEDIUM, a judgement call).

### Keys and Edge Function (HIGH)

- Use the **publishable** key in `environment*.ts` and **secret** keys only in functions. `anon`/`service_role` are being deprecated in early 2027 ([API keys](https://supabase.com/docs/guides/getting-started/api-keys)); do not start on them.
- `auth: 'user'` requires asymmetric JWT signing keys on the platform; keep `verify_jwt` on for `igdb-search`.
- Secrets: `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET` in `supabase/functions/.env` (git-ignored) locally, `supabase secrets set` hosted. The Twitch account needs 2FA and a "Confidential" app.
- Token: `POST https://id.twitch.tv/oauth2/token` with `grant_type=client_credentials`. Cache it in memory and re-fetch on 401. It lasts about 60 days; at most 25 are active at once.
- Query: `POST https://api.igdb.com/v4/games` with `search "..."; fields name,url,cover.image_id,genres.name,platforms.name,first_release_date; where version_parent = null; limit 10;`. Escape or strip quotes in the search term. Limit is 4 requests per second, so debounce in the UI.
- Do not use the deprecated `category` field; its replacement is `game_type`.

### Angular integration (HIGH)

- One injectable service in `core/` owns the single `createClient<Database>()` instance. Feature services call it; components never do.
- **Put async results into signals or `resource()`.** Angular 22 makes OnPush the default for components without an explicit `changeDetection`. The existing components are marked `Eager`; newly generated ones will not be, so `this.x = await ...` into a plain field will not re-render.
- **Keep zone.js** (`main.ts` and `test.ts` already call `provideZoneChangeDetection()`). Going zoneless is unrelated work; signal-based new code makes it cheap later.
- Guards are functional (`CanActivateFn`/`CanMatchFn`) and only cosmetic; RLS enforces.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| supabase-js directly | Angular wrapper libraries for Supabase | None; they lag the SDK |
| `resource()` + services | NgRx, TanStack Query | Only with complex shared cache or optimistic state across many views |
| Sign-up disabled + invite | Sign-up enabled + admin approval flag (or Before User Created hook) | If people should be able to request access themselves; needs an approval check in every write policy |
| Admin role table | Custom access token hook (JWT claims) | Many roles or heavy policy load |
| CLI as devDependency | Global Homebrew or Linux package | Working on many Supabase projects; loses the per-repo pin |
| Hot-link covers | Copy into Supabase Storage | Only with written permission from IGDB |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `@supabase/ssr` | For server-rendered cookie sessions; this is a client-only SPA | `supabase-js` |
| `anon` / `service_role` keys | Deprecation early 2027 | Publishable / secret keys |
| CLI v2 commands from tutorials (`--local`, `--linked`, `[inbucket]`) | Changed or removed in v3; bare `db push` now hits the **local** stack | v3 with `--remote` |
| `supabase db diff` as the way to author policies | Generated SQL needs review for grants and RLS | Hand-written migrations |
| A custom `lock` option on the auth client | Old navigator-lock workaround; `auth-js` is now lockless and the option is deprecated | Default client |
| IGDB calls from the browser, CORS Anywhere, or the AWS proxy in the IGDB docs | Exposes credentials or adds a second backend | Edge Function |
| IGDB data dumps or full catalogue import | Dumps are partner-only; import is out of scope | Search on demand |
| `inviteUserByEmail` from Angular | Needs the secret key | Dashboard, or an admin-checked function |

## Stack Patterns by Variant

**If the group is very small (first release):**
- Invite from the dashboard, promote the admin with one SQL statement, refresh IGDB data manually.
- Because it removes two screens and a scheduler.

**If inviting from the app is wanted later:**
- Add an `invite-user` function with `auth: 'user'` that checks `is_admin()` before using `ctx.supabaseAdmin`.

**If IGDB access is ever lost:**
- Purge IGDB columns; let the admin maintain name and cover by hand. Keep the game's primary key independent of the IGDB id (unique nullable `igdb_id`).

## Operational limits of the free plan (HIGH)

- Projects **pause after 7 days of low database activity** ([pausing](https://supabase.com/docs/guides/platform/free-project-pausing)). Likely for a small group; restore from the dashboard, or pay for Pro.
- **No automatic backups** ([backups](https://supabase.com/docs/guides/platform/backups)). Schedule `supabase db dump --remote`.
- 500 MB database and 5 GB egress are ample here.

## Version Compatibility

| Package A | Compatible With | Notes | Confidence |
|-----------|-----------------|-------|------------|
| `@supabase/supabase-js@2.121.0` | TypeScript 6.0.3 | A TypeScript minimum of 5.0 arrives from 2027-01-31; 6.0 satisfies it. Not compiled here (no install) | MEDIUM |
| `@supabase/supabase-js@2.121.0` | Node 22.23.2 | Requires `>=22.0.0`; `@opentelemetry/api` peer is optional | HIGH |
| `@supabase/supabase-js@2.121.0` | zone.js 0.15.1 | No known conflict found; not runtime-tested | MEDIUM |
| `supabase@3.8.0` | Node 22 | CLI docs require Node 20+ via npm | HIGH |
| `@angular/core@22.3.4` | zone.js 0.15.1 | Peer range `~0.15.0 \|\| ~0.16.0` | HIGH |
| `@angular/build@22.3.2` | TypeScript `>=6.0 <6.1`, karma `^6.4.0` | Installed versions fit | HIGH |

**Bundle budget:** the supabase-js UMD build is about 223 kB minified (57 kB gzip). With the current build this may cross the 500 kB initial *warning* budget in `angular.json` (estimate, not built). Measure in the first backend phase.

## Open items for phase research

- SMTP provider choice and whether it needs an owned sending domain.
- Static hosting for the Angular app (not researched); it determines the auth redirect allow-list and SPA rewrites.
- Written IGDB confirmation on cover re-hosting, only if hot-linking proves unreliable.

## Sources

- npm registry: versions, dates, engines, peer ranges for `@supabase/supabase-js`, `supabase`, `@supabase/server`, `@angular/*`, `zone.js`, `deno` (HIGH)
- [IGDB API docs](https://api-docs.igdb.com/): FAQ, Getting Started, Authentication, Images, Proxy, Data Dumps, License (HIGH)
- [Twitch Developer Services Agreement](https://legal.twitch.com/legal/developer-agreement/): II.B, IV, VII, IX, XIII.B, Schedule 1 (HIGH)
- Supabase docs: [CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), [v3 migration](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3), [API keys](https://supabase.com/docs/guides/getting-started/api-keys), [Securing your API](https://supabase.com/docs/guides/api/securing-your-api), [Functions auth](https://supabase.com/docs/guides/functions/auth), [database testing](https://supabase.com/docs/guides/database/testing), [function testing](https://supabase.com/docs/guides/functions/unit-test), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Angular tutorial](https://supabase.com/docs/guides/getting-started/tutorials/with-angular) (HIGH)
- [TypeScript minimum notice](https://supabase.com/changelog/47812-deprecation-notice-supabase-supabase-js-will-require-typescript-5-0) (HIGH)
- [Angular v22 announcement](https://blog.angular.dev/announcing-angular-v22-c52bb83a4664) (via search summary) and installed type definitions for `@publicApi 22.0` (HIGH)
- Context7 was not available; official pages were read directly instead.

---
*Stack research for: game tutorial link portal*
*Researched: 2026-12-27*
