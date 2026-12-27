# Architecture Research

**Domain:** Community-curated link portal for game tutorials (Angular 22 SPA + Supabase + IGDB), private group
**Researched:** 2026-12-27
**Confidence:** MEDIUM. Platform behaviour comes from current vendor docs and Supabase source read directly; the schema and policies are a design that has not been run against a database. (The GSD classifier rates the fetch channel used here LOW, so verify platform claims with tests in Phase 1.)

## Headline Decisions

1. **The database is the only security boundary.** The browser talks to Postgres through Supabase with a public key. Every permission is a `GRANT` plus a row level security (RLS) policy. Angular guards and hidden buttons are convenience only.
2. **Signup is off; membership is a database row.** Turn off "Allow new users to sign up" and anonymous sign-ins. Additionally, every write policy requires `memberships.status = 'active'`, so a wrong dashboard toggle does not open the portal.
3. **Proposals are games with `status = 'proposed'`.** One table, one approval update, no copying, no duplicate proposals.
4. **Edge Functions only where a secret is needed:** IGDB search, IGDB-backed proposal, and invite-link creation. Everything else is direct table access under RLS.
5. **IGDB storage is allowed.** The IGDB FAQ says: "Yes. In fact, we prefer if you store and serve the data to your end users." This answers the open question in PROJECT.md. No Wikidata fallback is needed in the schema. (The Twitch Developer Service Agreement itself was not reviewed here.)

## Standard Architecture

### System Overview

```
┌──────────────────────────── Browser: Angular 22 SPA ────────────────────────────┐
│  view (lazy)        account (lazy, new)   edit (lazy, admin)   shared           │
│  tiles, detail,     login, accept         approve games,       pipes, buttons   │
│  add link, vote,    invite, pseudonym     reports, members                      │
│  report, propose                                                                │
│  ─────────────────────────────────────────────────────────────────────────      │
│  core: AuthService · GameService · LinkService · ModerationService · guards     │
│  core: SUPABASE client (the only place that imports createClient)               │
└──────┬───────────────────┬────────────────────────┬─────────────────────────────┘
       │ login, session    │ select/insert/delete   │ functions.invoke        img
       ▼                   ▼                        ▼                          │
┌──────────────┐   ┌────────────────┐   ┌──────────────────────────────┐       │
│ Supabase     │   │ Data API       │   │ Edge Functions (Deno)        │       │
│ Auth         │   │ (PostgREST)    │   │ igdb-search · propose-game   │       │
│              │   │                │   │ invite-member                │       │
└──────┬───────┘   └───────┬────────┘   └──────┬───────────────┬───────┘       │
       │ trigger           │ grants + RLS      │ secret key    │ HTTPS         │
       ▼                   ▼                   ▼               ▼               ▼
┌──────────────────────────────────────────────────┐   ┌────────────────────────────┐
│ Postgres                                         │   │ id.twitch.tv (token)       │
│ public: profiles, memberships, games, links,     │   │ api.igdb.com/v4 (data)     │
│         upvotes, reports, igdb_token             │   │ images.igdb.com (covers)   │
│ private: is_admin(), is_active_member(), triggers│   └────────────────────────────┘
└──────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Owns | Talks to | Must not |
|-----------|------|----------|----------|
| Feature modules (`view`, `account`, `edit`) | Templates, forms, user interaction | `core` services only | Import `@supabase/supabase-js` |
| `core` services | Queries, mapping rows to app models, session state | Supabase client | Decide permissions |
| Route guards | Redirect before a screen opens | `AuthService` | Be treated as security |
| Supabase Auth | Credentials, sessions, invite and recovery tokens | `auth.users` | Store roles in `user_metadata` (user-editable) |
| Data API + RLS | All authorization for reads and writes | Postgres | Rely on the client sending the right `user_id` |
| Edge Functions | Holding secrets, calling Twitch/IGDB, admin Auth API | Auth, Postgres, Twitch, IGDB | Trust game data or roles sent by the client |

## Data Model

```
auth.users 1──1 profiles 1──1 memberships
                   │
                   ├──< games      (proposed_by)
                   ├──< links      (created_by) >── games
                   ├──< upvotes    >── links
                   └──< reports    >── links
                        igdb_token  (single row, server only)
```

| Table | Columns that matter | Rules |
|-------|---------------------|-------|
| `profiles` | `id` (= auth user), `pseudonym` | Public. Pseudonym unique, case-insensitive. **No email here, ever** |
| `memberships` | `user_id`, `role` (`member`/`admin`), `status` (`pending`/`active`/`blocked`) | Separate from `profiles` so that nothing a user can edit contains their role |
| `games` | `igdb_id` (unique, nullable), `name`, `cover_image_id`, `genres[]`, `platforms[]`, `release_date`, `status`, `proposed_by` | Store the IGDB image id, not a URL |
| `links` | `game_id`, `created_by`, `url`, `title`, `description`, `type`, `language`, `tags[]`, `upvote_count` | `url` must be `http(s)`; unique per game |
| `upvotes` | `(link_id, user_id)` primary key | One vote per member per link |
| `reports` | `link_id`, `reporter_id`, `reason`, `note`, `resolved_at`, `resolved_by` | One open report per member per link |
| `igdb_token` | `access_token`, `expires_at` | No client grants, no policies |

**Tags as `text[]`, not `tags` + `link_tags`.** At this size an array with a count limit and a GIN index is enough: one insert, no orphan rows. Move to a tag table only if the admin needs to rename or merge tags.

### Schema sketch

```sql
create schema if not exists private;

-- Exposure is opt-in: the same behaviour locally and hosted.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, service_role;

create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  pseudonym  text check (pseudonym = btrim(pseudonym)
                         and char_length(pseudonym) between 3 and 30),
  created_at timestamptz not null default now()
);
create unique index on public.profiles (lower(pseudonym));

create table public.memberships (
  user_id uuid primary key references public.profiles on delete cascade,
  role    text not null default 'member'  check (role in ('member','admin')),
  status  text not null default 'pending' check (status in ('pending','active','blocked'))
);

create table public.games (
  id             uuid primary key default gen_random_uuid(),
  igdb_id        bigint unique,
  name           text not null check (char_length(name) between 1 and 200),
  cover_image_id text check (cover_image_id ~ '^[a-z0-9_]+$'),
  genres         text[] not null default '{}',
  platforms      text[] not null default '{}',
  release_date   date,
  status         text not null default 'proposed'
                 check (status in ('proposed','approved','rejected')),
  proposed_by    uuid default auth.uid() references public.profiles on delete set null,
  created_at     timestamptz not null default now()
);

create table public.links (
  id           uuid primary key default gen_random_uuid(),
  game_id      uuid not null references public.games on delete cascade,
  created_by   uuid default auth.uid() references public.profiles on delete set null,
  url          text not null check (url ~* '^https?://[^[:space:]]+$' and char_length(url) <= 2000),
  title        text not null check (char_length(title) between 3 and 150),
  description  text check (char_length(description) <= 500),
  type         text not null check (type in ('video','article','wiki','forum','other')),
  language     text not null check (language ~ '^[a-z]{2}$'),
  tags         text[] not null default '{}' check (cardinality(tags) <= 8),
  upvote_count integer not null default 0,
  created_at   timestamptz not null default now(),
  unique (game_id, url)
);
create index on public.links (game_id, upvote_count desc, created_at desc);

create table public.upvotes (
  link_id    uuid references public.links on delete cascade,
  user_id    uuid default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (link_id, user_id)
);
create index on public.upvotes (user_id);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  link_id     uuid not null references public.links on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  reason      text not null check (reason in ('broken','spam','inappropriate','other')),
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles on delete set null
);
create unique index on public.reports (link_id, reporter_id) where resolved_at is null;

create table public.igdb_token (
  id           boolean primary key default true check (id),
  access_token text not null,
  expires_at   timestamptz not null
);
```

### Helpers and triggers

```sql
create function private.is_active_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m join public.profiles p on p.id = m.user_id
    where m.user_id = (select auth.uid())
      and m.status = 'active' and p.pseudonym is not null)
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships
    where user_id = (select auth.uid()) and role = 'admin' and status = 'active')
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_active_member(), private.is_admin() to authenticated;

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);       -- never derive a name from the email
  insert into public.memberships (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_upvote_count() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.links set upvote_count = upvote_count + 1 where id = new.link_id;
  else
    update public.links set upvote_count = upvote_count - 1 where id = old.link_id;
  end if;
  return null;
end $$;
create trigger upvotes_count after insert or delete on public.upvotes
  for each row execute function private.sync_upvote_count();
```

## Access Rules

### Matrix

"Member" means `status = 'active'` with a pseudonym set. Pending and blocked accounts can read what visitors read and write nothing (except a pending account setting its own pseudonym).

| Object | Visitor (`anon`) | Member | Admin |
|--------|------------------|--------|-------|
| Approved games | read | read | read, add, edit, delete |
| Proposed/rejected games | none | read own | read all, approve, reject |
| Propose a game | no | via `propose-game` function only | same |
| Links | read | read, add to approved games | plus delete any |
| Upvotes | none (sees counts) | add and remove own | same |
| Reports | none | create, read own | read all, resolve |
| Pseudonyms | read | read, change own | same |
| Memberships | none | read own | read all, change role/status |
| Invite | no | no | via `invite-member` function |

Members editing or deleting their own links is **not** in the requirements. Adding "delete own" later is one extra policy; decide during requirements.

### Grants and policies

Two independent layers: the grant decides which operation and which columns, the policy decides which rows. Column grants are what stop a member from setting `upvote_count`, `created_by` or `status`.

```sql
alter table public.profiles    enable row level security;
alter table public.memberships enable row level security;
alter table public.games       enable row level security;
alter table public.links       enable row level security;
alter table public.upvotes     enable row level security;
alter table public.reports     enable row level security;
alter table public.igdb_token  enable row level security;   -- no policies on purpose

grant select on public.profiles, public.games, public.links to anon, authenticated;
grant update (pseudonym) on public.profiles to authenticated;
grant select, update (role, status) on public.memberships to authenticated;
grant insert (igdb_id, name, cover_image_id, genres, platforms, release_date, status),
      update (name, cover_image_id, genres, platforms, release_date, status),
      delete on public.games to authenticated;               -- policies restrict to admin
grant insert (game_id, url, title, description, type, language, tags),
      delete on public.links to authenticated;
grant select, insert (link_id), delete on public.upvotes to authenticated;
grant select, insert (link_id, reason, note), update (resolved_at, resolved_by)
      on public.reports to authenticated;

-- Server side (Edge Functions). Needed explicitly once default grants are off.
grant select, insert, update on public.games, public.igdb_token to service_role;
grant select, update on public.memberships to service_role;

create policy p_read on public.profiles for select to anon, authenticated using (true);
create policy p_own  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy m_read on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy m_admin on public.memberships for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

create policy g_public on public.games for select to anon using (status = 'approved');
create policy g_signed on public.games for select to authenticated
  using (status = 'approved' or proposed_by = (select auth.uid()) or (select private.is_admin()));
create policy g_add on public.games for insert to authenticated
  with check ((select private.is_admin()));
create policy g_edit on public.games for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy g_del on public.games for delete to authenticated
  using ((select private.is_admin()));

create policy l_read on public.links for select to anon, authenticated using (true);
create policy l_add on public.links for insert to authenticated with check (
  created_by = (select auth.uid()) and (select private.is_active_member())
  and exists (select 1 from public.games g where g.id = game_id and g.status = 'approved'));
create policy l_del on public.links for delete to authenticated
  using ((select private.is_admin()));

create policy u_read on public.upvotes for select to authenticated
  using (user_id = (select auth.uid()));
create policy u_add on public.upvotes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy u_del on public.upvotes for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));

create policy r_read on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_admin()));
create policy r_add on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and (select private.is_active_member()));
create policy r_resolve on public.reports for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
```

Test these with pgTAP (`supabase test db`): for each table, one allowed and one denied case per role. A `using` clause that filters a row raises no error (the statement just affects 0 rows), so assert on `returning`.

## Invitation and Accounts

### Enforcement, in three layers

1. **Auth settings:** "Allow new users to sign up" off; anonymous sign-ins off (anonymous users get the `authenticated` database role). In `supabase/config.toml` set `[auth] enable_signup = false`. Leave `[auth.email] enable_signup` alone: older CLI versions mapped it to disabling the whole email provider, including login.
2. **Membership row:** new accounts start `pending`. Policies require `active`.
3. **Admin-only activation:** only the `invite-member` function or an admin can set `active`.

This covers both options in PROJECT.md: an invitation activates immediately; an account created any other way waits for admin approval. **Recommendation: build invitation only.** Approval then costs one button in the members list and no request form.

A `before-user-created` auth hook is **not needed**. Note that the hook also runs for admin invites and generated invite links, so a naive "reject everything" hook would block invitations.

### Invite flow without an email provider

Supabase's built-in mail service delivers only to members of the project's own team and is heavily rate limited, so invitation emails to friends need custom SMTP. Avoid that dependency: generate the token server-side and let the admin send the link through whatever chat the group already uses.

```
Admin enters email ──► invite-member (checks caller is admin)
                         ├─ auth.admin.generateLink({ type: 'invite', email })
                         ├─ memberships.status = 'active'
                         └─ returns  https://<app>/account/accept#token_hash=…&type=invite
Admin pastes link into chat
Friend opens link ──► page shows "Accept invitation" button
  click ─► verifyOtp({ token_hash, type: 'invite' }) ─► updateUser({ password }) ─► set pseudonym
Later logins: signInWithPassword
```

- **Link to your own page, not to `action_link`.** The action link is single-use and consumed by opening it; chat link previews and mail scanners open links. Verifying only on button click avoids that.
- Invite links follow the "Email OTP expiration" setting (default 1 hour). Raise it, for example to 24 hours.
- Forgotten password: same function with `type: 'recovery'`.
- If someone verifies the invite but abandons before choosing a password, a second invite fails ("email exists"); send a recovery link.
- First admin: create the user in the dashboard, then set `role = 'admin', status = 'active'` with SQL. Do not put the email address in a committed migration or seed.

## Edge Functions and the IGDB Token

| Function | Caller | Does |
|----------|--------|------|
| `igdb-search` | active member | Searches IGDB, returns id, name, cover id, year, platforms, and whether the game is already listed |
| `propose-game` | active member | Takes **only `igdbId`**, fetches that game from IGDB, inserts it as `proposed` with the secret key |
| `invite-member` | admin | Creates invite or recovery link |

`propose-game` takes only an id so that members cannot inject their own names or images; this is why members have no insert policy on `games`. On a unique violation, return the existing entry.

Use `withSupabase({ auth: 'user' })` from `@supabase/server`. It verifies the user JWT, handles CORS, and provides `ctx.supabase` (caller's RLS) and `ctx.supabaseAdmin` (bypasses RLS). Keep `verify_jwt` on. This mode requires asymmetric JWT signing keys.

```ts
import { withSupabase } from 'npm:@supabase/server@1'

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    // A valid JWT is not membership: check the caller's own row (RLS-scoped).
    const { data: m } = await ctx.supabase.from('memberships')
      .select('status').eq('user_id', ctx.userClaims!.id).single()
    if (m?.status !== 'active') return new Response('forbidden', { status: 403 })
    // ... validate input, call IGDB
  }),
}
```

### Token handling (`functions/_shared/igdb.ts`)

Facts: `POST https://id.twitch.tv/oauth2/token` with `client_id`, `client_secret`, `grant_type=client_credentials`; the response has `access_token` and `expires_in` (about 60 days); at most 25 active tokens per application, older ones are invalidated beyond that. IGDB allows 4 requests per second and 8 open requests, and refuses browser calls.

```
getToken():
  1. module variable, still valid with > 1 day margin?  → use it     (warm instance)
  2. row in igdb_token, still valid?                    → use it     (cold start)
  3. request from Twitch, upsert row, set variable
IGDB answers 401 → skip 1 and 2, fetch a new token, retry once
IGDB answers 429 → pass 429 to the client, no retry loop
```

- `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET` live in Edge Function secrets (`supabase secrets set`), locally in `supabase/functions/.env` (add to `.gitignore`).
- The token is never returned to the browser and never logged.
- A database cache rather than memory only: function instances are short-lived, and requesting a token on every cold start churns through the 25-token limit. Vault or cron refresh is unnecessary at this size; refresh lazily.
- The IGDB query body is text: strip quotes, backslashes and semicolons from the search term, cap its length, require an integer `igdbId`.
- Covers are loaded by the browser from `https://images.igdb.com/igdb/image/upload/t_cover_big/{cover_image_id}.jpg` (264 x 374). No Supabase Storage needed.
- IGDB asks for attribution under commercial partnerships; a "Game data from IGDB.com" footer line is cheap and worth adding anyway.

## Integration with the Existing Angular App

### Current state and required change

| Existing | Change |
|----------|--------|
| `GameService` in `view/`, synchronous, reads `GAMES` | Move to `core/services`, return `Promise`/`Observable`, map snake_case rows to `Game` |
| `Game` has `id`, `name`, `link`, `genre`, `platform[]` | `genres[]`, `platforms[]`, `coverImageId`; drop or make optional `link` |
| `GameDetailComponent` loads synchronously and fabricates links | React to the route param (`switchMap`), load from `LinkService`, handle loading and not-found |
| `IGameLink.rating` | `upvoteCount` plus title, type, language, description, author |
| `AuthService` empty | Session, profile and membership state; `ready` promise |
| `edit` route has `data.roles` but `canActivate: []` | One functional role guard that reads `data.roles`; `edit` becomes the admin area |
| `category` route after `:id` | Delete it; declare any static route (`propose`) **before** `:id` |
| `GameService.add/remove` mutate the array | Remove (also removes the `splice` bug) |
| `LocalStorageService` with `U_JWT` | Do not use for auth; supabase-js persists and refreshes the session |
| `CoreModule` (not imported, `HttpClientModule`) | Not needed for Supabase; leave out or delete |

### Recommended Project Structure

```
src/app/
├── core/
│   ├── supabase/        # injection token + client factory, generated database.types.ts
│   ├── services/        # auth, game, link, moderation
│   └── guards/          # role.guard.ts
├── account/             # NEW lazy module: login, accept invite, pseudonym
├── view/                # tiles, detail, link list and form, propose
├── edit/                # admin: proposals, reports, members, invite
├── guidelines/          # static page (or a component in view)
└── shared/              # existing pipe and button
supabase/
├── config.toml
├── migrations/          # schema, grants, policies together per feature
├── seed.sql             # demo games, no personal data
├── tests/               # pgTAP policy tests
└── functions/
    ├── _shared/         # igdb.ts
    ├── igdb-search/
    ├── propose-game/
    └── invite-member/
```

Keep NgModules (`standalone: false`) for consistency with the code base. Converting to standalone components is a separate decision; do not mix it into feature work.

## Architectural Patterns

### Pattern 1: One injected client behind domain services

**What:** An `InjectionToken` creates the Supabase client once; only `core` services inject it.
**Trade-off:** A little mapping code, but components stay unaware of Supabase and Karma tests fake a small service instead of a query builder.

```typescript
export const SUPABASE = new InjectionToken<SupabaseClient<Database>>('supabase', {
  providedIn: 'root',
  factory: () => createClient<Database>(environment.supabaseUrl, environment.supabasePublishableKey),
});
```

The publishable key is safe to commit; the existing `environment.ts` / `environment.prod.ts` replacement carries local and hosted values. Use `sb_publishable_` / `sb_secret_` keys; the legacy `anon` and `service_role` keys are being deprecated in early 2027.

### Pattern 2: Guards wait for the session

**What:** `AuthService.ready` resolves after the initial session and membership are loaded; the guard awaits it. Without this, reloading `/edit` redirects a signed-in admin.

```typescript
export const roleGuard: CanMatchFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);          // inject before the first await
  await auth.ready;
  const roles: Role[] | undefined = route.data?.['roles'];
  return !roles || auth.hasRole(roles) || router.createUrlTree(['/account/login']);
};
```

Keep the `onAuthStateChange` callback short and defer database queries out of it.

### Pattern 3: Server sets identity and counters

**What:** `created_by`, `user_id`, `reporter_id` default to `auth.uid()`; `upvote_count` is trigger-maintained; none of them is in a client insert grant. The client sends only content.

## Data Flow

```
Browse (visitor):  HomeComponent → GameService → games (RLS: approved) → tiles → cover from images.igdb.com
Detail:            :id → LinkService → links + author pseudonym, order by upvote_count desc, created_at desc
                   signed in: second query for own upvotes → mark buttons
Add link:          form → insert(content) → grant + policy → reload list
Upvote:            insert/delete upvotes → trigger → links.upvote_count
Report → moderate: insert reports → admin list → delete link (reports cascade) or set resolved_at
Propose:           igdb-search → pick → propose-game(igdbId) → games(proposed)
Approve:           admin update games.status → visible to everyone
Type filter:       client-side on the loaded links (like the existing name filter)
```

State: signals or `BehaviorSubject` in services; no state library.

## Scaling Considerations

| Scale | Adjustments |
|-------|-------------|
| Friend group (target) | Nothing. Client-side name and type filtering is fine |
| Hundreds of games, thousands of links | Paginate tiles and links; server-side filtering |
| Public site | Out of scope; would need rate limiting, captcha, and non-commercial terms re-checked |

What breaks first here is operational, not load: a Free plan project is **paused after a week of low activity**, built-in email does not reach friends, and backups need checking before real data exists.

## Anti-Patterns

| Anti-pattern | Why it is wrong | Instead |
|--------------|-----------------|---------|
| Tables without explicit grants, or RLS without revoking default grants | New projects no longer expose new tables automatically (error `42501`); projects that still do hand out more than intended | Enable RLS, grants and policies in the same migration |
| Role in `profiles` with "update own row" | Member makes themselves admin | Separate `memberships`, admin-only update |
| `authenticated` treated as "member" | Pending, blocked or anonymous accounts can write | `is_active_member()` in every write policy |
| Role read from `user_metadata` or a JWT claim | User-editable, or stale until token refresh | Table lookup in a `security definer` function in `private` |
| Upvote count via a view over `upvotes` | Needs public read on who voted, or the view bypasses RLS | Trigger-maintained column |
| Inserting games from the browser with IGDB data | Anyone can forge name and cover | `propose-game` fetches by id |
| Edge Function using the secret key without checking the caller | RLS is bypassed | Check membership/role first |
| Fetching submitted URLs server-side for previews | Opens server-side request forgery, not required | Member types title and description |

## Integration Points

### External Services

| Service | Pattern | Gotchas |
|---------|---------|---------|
| Supabase Auth | supabase-js from the SPA; admin API only in `invite-member` | Invite does not support PKCE; set Site URL and redirect allow list |
| Twitch OAuth / IGDB | Edge Functions only | Needs a Twitch account with 2FA and a registered app (manual step with lead time) |
| images.igdb.com | Plain `<img>` | Removed or replaced images last 30 days; provide a placeholder |
| Static hosting (undecided) | Serve the built SPA | Needs a fallback to `index.html` for deep links such as `/account/accept` |

### PostgREST detail

`links` reaches `profiles` both directly and through `upvotes`/`reports`, so an embed must name the foreign key: `select('*, author:profiles!links_created_by_fkey(pseudonym)')`. Visitors have no grant on `upvotes`, so do not embed it in the public query.

## Suggested Build Order

| # | Slice | Contains | Depends on |
|---|-------|----------|------------|
| 1 | Backend foundation and public catalogue | `supabase init`, migration and grant convention, pgTAP, client token, generated types, `games` with seed data, async `GameService`, tiles, detail, route fixes | none |
| 2 | Accounts | `profiles`, `memberships`, triggers, helper functions, signup off, `invite-member`, accept/login/pseudonym, `AuthService`, guard, guidelines page | 1 |
| 3 | Links | `links` table and policies, add form, list, type filter, admin delete | 2 |
| 4 | Ranking and moderation | `upvotes` with trigger, `reports`, admin queue, block member | 3 |
| 5 | Game proposals | Twitch app, secrets, `igdb_token`, `igdb-search`, `propose-game`, approval screen | 2 (not 3 or 4) |
| 6 | Release | Hosted project, hosting, redirect URLs, keep-alive and backup decision, first invites | 1-5 |

Ordering notes:

- **Public read first:** it replaces the mock data with a real backend before any auth complexity, and settles the async service shape every later screen uses.
- **Accounts before any write feature:** every write policy depends on `is_active_member()`.
- **Slice 5 can run in parallel with 3 and 4.** Do it earlier if real covers matter soon; until then, seed cover ids and show a placeholder.
- **Admin screens ship with the feature they moderate**, not as a final "admin phase".
- Consider a minimal hosted deployment right after slice 2, because invite links and redirects only prove out on a real URL.
- Local Supabase needs Docker (installed on this machine). The production bundle has a 500 kB warning budget; measure after adding supabase-js (not measured here).

## Open Questions

- Hosting for the SPA is not decided.
- Whether members may delete or edit their own links and withdraw proposals.
- Whether links by a deleted account stay (the sketch keeps them with no author) or are removed.
- Twitch Developer Service Agreement terms beyond the IGDB FAQ.

## Sources

Official docs and source, read 2026-12-27:

- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/api/securing-your-api
- https://github.com/orgs/supabase/discussions/45329 (default grants change)
- https://supabase.com/docs/guides/auth/general-configuration
- https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/auth-email-templates (link prefetching)
- https://supabase.com/docs/guides/auth/auth-email-passwordless (OTP expiry)
- https://supabase.com/docs/guides/auth/managing-user-data
- https://supabase.com/docs/guides/functions/auth , /functions/cors , /functions/secrets , /functions/auth-headers
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/platform/free-project-pausing
- https://supabase.com/llms/js.txt (`generateLink`, `verifyOtp`, `inviteUserByEmail`)
- https://github.com/supabase/auth/blob/master/internal/api/invite.go and mail.go (hook runs on invites)
- https://github.com/supabase/cli/pull/4469 (email `enable_signup` mapping)
- https://api-docs.igdb.com/ (authentication, rate limits, images, FAQ)

---
*Architecture research for: community game tutorial link portal*
*Researched: 2026-12-27*
