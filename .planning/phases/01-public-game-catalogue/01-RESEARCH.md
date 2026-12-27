# Phase 1: Public Game Catalogue - Research

**Researched:** 2026-12-27
**Domain:** Angular 22 static SPA, Supabase (Postgres, RLS, local CLI stack), Docker/Apache static hosting, Wikidata seed data
**Confidence:** HIGH for schema, local stack, client behaviour and web server configuration (all run in throwaway probes); MEDIUM for hosted-project steps; LOW for proposed extra genres

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Hosting and operation
- **D-01:** The Angular build stays provider-independent: static files that run from a Docker image or directly at a web provider of the user's choice. No provider-specific features.
- **D-02:** Docker comes first. The whole portal must be testable locally with Docker (app image plus the local Supabase stack).
- **D-03:** Direct links such as `/games/xyz` open on reload in both variants: the Docker image carries the web server configuration, and a matching file for a web provider is included (e.g. `.htaccess` for Apache).
- **D-04:** The backend is the hosted Supabase cloud, not a self-hosted instance.
- **D-05:** The portal goes public as the last step of Phase 1, after local testing. The server or web provider and the domain are still open and are the user's to settle before that step. — **Reversibility:** costly — invite and recovery links from Phase 2 depend on the address
- **D-06:** Pausing of the free Supabase project is accepted: no keep-alive job, no paid plan. When the backend is unreachable, the portal shows an understandable message, not an empty page. The user restarts the project by hand.

#### Game data
- **D-07:** Wikidata is the data source instead of IGDB. No Twitch account or API key is needed.
- **D-08:** The source is replaceable: each game stores its provider and its ID at that provider, not a Wikidata-only field, because IGDB may be added later as a second game list provider. — **Reversibility:** costly — changing the identity of games later needs a migration and affects duplicate checks in Phase 5
- **D-09:** The genre filter uses our own short list of about 10 to 15 genres (such as Action, RPG, Shooter, Strategy). Wikidata genres are mapped to it, and the mapping can be corrected per game.
- **D-10:** The catalogue starts with these 15 games: Call of Duty: Warzone, Counter-Strike 2, Fortnite, World of Warcraft, Elden Ring, Baldur's Gate 3, Civilization VI, Age of Empires IV, League of Legends, Minecraft, Stardew Valley, Factorio, The Legend of Zelda: Breath of the Wild, Hollow Knight, Rocket League. They replace the four mock games.

#### Tiles, search and filters
- **D-11:** There are no cover images. Every game gets an automatically designed tile: large name, with colour and symbol by genre. No admin-supplied image address.
- **D-12:** A tile shows name, genre and platforms. The link count is added in Phase 3.
- **D-13:** Platform and genre filters are clickable buttons allowing several values: "or" within a group, "and" between genre and platform.
- **D-14:** Search text and filters are part of the address (e.g. `/games?genre=rpg`), so a filtered view can be shared and survives going back from a game page.

#### Modularity (binding for all phases)
The user asked for an app that is as modular as possible, with reusable UI components. D-15 to D-20 are Claude's translation of that request into rules.

- **D-15:** Three layers under `src/app/`: `core/` (app-wide services such as the Supabase client and session), `shared/` (reusable UI components, pipes, helpers) and one folder per feature (catalogue, later account, links, proposals, moderation). Dependencies point one way: features use `shared` and `core`; `shared` and `core` never import a feature.
- **D-16:** Each feature is lazy-loaded where it has its own routes and keeps its pages, components, services and models together. Another feature may use only what its `index.ts` exports, for example the game page showing the link list in Phase 3.
- **D-17:** Shared UI components only display: data comes in through inputs, actions go out through outputs or content projection. They know no services, routes or Supabase. Pages load the data and pass it on.
- **D-18:** Colours, spacing, fonts and radii are design tokens (CSS custom properties) defined in one place. Components use the tokens, never fixed values.
- **D-19:** New components are standalone, with OnPush and signal inputs and outputs. The few existing NgModule components are converted in Phase 1, when they are reworked anyway. — **Reversibility:** costly — every later component follows this pattern
- **D-20:** Basic UI parts (button, filter button, tag, tile frame, input field, loading/empty/error message) start in `shared/ui/`. Anything else stays in its feature until a second feature needs it, then moves to `shared`. No component is built for a use that is not planned.

### Claude's Discretion

- **Enforcing the import rules:** the project has no linter. The planner decides whether an automatic check of D-15 and D-16 is worth adding.
- **Platform grouping:** not discussed. Wikidata lists up to 27 platforms per game (Minecraft), too many for buttons. Suggested: map to a short list as for genres (e.g. PC, PlayStation, Xbox, Nintendo, Mobile).
- **Game page before links exist (Phase 3), and the form of its address:** the user chose not to discuss this. A readable name in the address is suggested.
- **Supabase region:** not discussed. Suggest a European region and confirm with the user when the project is created, as it is hard to change later.
- **Web server in the image and the way environment settings reach the build.**
- Colours, fonts and symbols are decided in `/gsd-ui-phase 1`.

### Deferred Ideas (OUT OF SCOPE)

- IGDB as a second game list provider, which could also supply covers (needs a Twitch account with 2FA). Raised by the user for later.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| UI-01 | Visitor sees a consistent gaming-inspired visual design on every page | UI-SPEC is the contract. Font delivery checked by build (Standard Stack), icon names checked in the package, architecture check script for literals and duplicate UI parts |
| CAT-01 | Visitor can see all approved games as designed tiles with name, genre and platforms | `games` schema, RLS `status = 'approved'`, seed values for 15 games, pgTAP |
| CAT-02 | Visitor can search games by name | Pure filter function, address state (Patterns 3 and 4) |
| CAT-04 | Visitor can filter games by platform and genre | Postgres enums, generated `Constants` as allow-list, Pattern 3 |
| CAT-07 | Visitor can open a game's page showing its name, platforms and genre | `slug` column, derive game from the catalogue store, not-found handling |
| PRP-05 | Visitor sees Wikidata credited as the data source, with a link to the game on Wikidata | `provider` + `provider_id`, verified QIDs, footer text |
| REL-01 | Visitor can use the portal at a public web address, including opening direct links to a game page | Runtime `config.json`, verified nginx and `.htaccess` fallback, user/automated step list |
</phase_requirements>

## Summary

The phase is small in data (one table, 15 rows) and mostly frontend work: replace four NgModules of mock code with standalone components, read one table through supabase-js, and ship static files that run in Docker or on a plain web host. No Edge Function, no auth and no Wikidata call at runtime is needed. All seed data can be written now, from values checked today.

Probes turned up five things that the earlier research does not say and that would otherwise surface during execution. (1) Adding `@supabase/supabase-js` breaks `ng build` with the current TypeScript config until `skipLibCheck` is set. (2) The local Supabase stack of CLI 3.8.0 still auto-grants every new table to `anon`, unlike new hosted behaviour, unless `api.auto_expose_new_tables` is `false`. (3) With supabase-js defaults a dead backend takes 7 to 39 seconds to report an error, and errors are returned, not thrown. (4) Wikidata values cannot be copied as they are: Stardew Valley carries Minecraft's platform list, League of Legends carries the mobile spin-off's platforms, Age of Empires IV lacks consoles, and Fortnite has no shooter genre. (5) The `Call of Duty: Warzone` entry that search returns first is the 2020 game that was shut down.

**Primary recommendation:** Build the walking skeleton as migration + pgTAP + runtime `config.json` + standalone app listing names + nginx image, then add tiles, filters, game page and failure states on top; have the user review the seed table before anything is pushed to the hosted project.

## Project Constraints (from CLAUDE.md)

Source: `.claude/CLAUDE.md`. Its IGDB, Twitch, cover and Edge Function parts are superseded by `01-CONTEXT.md`.

| Directive | Effect on this phase |
|-----------|----------------------|
| Angular 22, existing codebase; Supabase, no server of our own | Static SPA talks to Supabase directly |
| Permissions enforced in the database, not only the UI | RLS and grants in the migration, pgTAP negative tests |
| Grant explicitly in every migration; RLS on every table; revoke `execute` on functions not meant to be called; views need `security_invoker` | Migration below |
| Publishable key in the browser, secret keys never; no `anon`/`service_role` keys | Only `sb_publishable_...` in config |
| `enable_signup = false` under `[auth]`, never under `[auth.email]` | Set in `config.jsonc` now and in the hosted dashboard |
| Pin the CLI exactly (`supabase@3.8.0`); v3 commands with `--remote` | Standard Stack |
| Hand-written SQL migrations, not `db diff` | Yes |
| One injectable service in `core/` owns `createClient<Database>()`; components never call it | Pattern 1 |
| Async results in signals or `resource()`; keep zone.js; Karma/Jasmine, no Vitest | Yes |
| Guards are functional and cosmetic | No guard is needed in this phase |
| Edits go through a GSD workflow | Planner/executor concern |

**One deliberate departure:** CLAUDE.md says to put the publishable key in `environment*.ts`. This research recommends a runtime `config.json` instead, because D-01 needs one build for Docker and web hosts and `01-CONTEXT.md` leaves "the way environment settings reach the build" to Claude's discretion.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Which games are public | Database (RLS) | — | The publishable key is public, so the browser cannot enforce it |
| Game data and allowed values | Database (enums, checks) | Browser types generated from them | One definition of genres and platforms |
| Search and filtering | Browser | — | All games are loaded once; 15 rows, API cap 1000 |
| Filter and search state | Browser (router query params) | — | D-14 |
| Genre label, colour, symbol | Browser (catalogue feature) | — | Presentation; `shared/` must not know genres (D-17) |
| Deep links on reload | Static web server | Angular router | SPA fallback to `index.html` |
| Environment settings | Static web server (`config.json`) | Browser loader | Provider independent (D-01) |
| Wikidata | Not at runtime | — | Seed values are stored; links are plain `<a>` |

## Standard Stack

### Core
| Library | Version | Purpose | Notes |
|---------|---------|---------|-------|
| Angular (installed) | 22.3.4 | `resource()`, signals, router | `resource` types are marked `@publicApi 22.0` [VERIFIED: node_modules/@angular/core/types/_api-chunk.d.ts] |
| `@supabase/supabase-js` | `^2.121.0` (2026-12-21) | Read `games` | [CITED: supabase.com/docs/guides/getting-started/tutorials/with-angular, via STACK.md]; built and type-checked in a probe |
| `supabase` (dev) | exact `3.8.0` (2026-12-22) | Local stack, migrations, pgTAP, type generation | `latest` dist-tag [VERIFIED: npm view]; commands run in a probe |

### Supporting
| Library / asset | Version | Purpose | Notes |
|-----------------|---------|---------|-------|
| `@fontsource/jersey-10` | 6.0.0 | Pixel font | [ASSUMED] name from UI-SPEC; `400.css` present, built in a probe |
| `@fontsource/atkinson-hyperlegible` | 6.0.0 | Body font | [ASSUMED] same; `400.css` and `700.css` present |
| `pixelarticons` | 2.4.2 | SVG path data, copied, not installed | All 18 names in the UI-SPEC exist under `svg/` [VERIFIED: npm pack] |
| `nginxinc/nginx-unprivileged` | `1.30-alpine` | Web server in the image, port 8080 | 1.30 is the current `stable-alpine` [VERIFIED: Docker Hub tag list] |
| `node` (build stage) | `22-alpine` | Build | Angular needs `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0`; the cached image is 22.23.2 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| supabase-js | `@supabase/postgrest-js` only (18 kB vs 228 kB minified) | Phase 2 needs auth, so it would be replaced. Keep supabase-js |
| Runtime `config.json` | `environment.ts` per target | A separate build per target; the web-host user would have to rebuild |
| Import-rule script | ESLint with boundary rules | Adds a whole linter toolchain for five rules |

**Installation:**
```bash
npm install @supabase/supabase-js@^2.121.0 @fontsource/jersey-10@6.0.0 @fontsource/atkinson-hyperlegible@6.0.0
npm install -D -E supabase@3.8.0
```

**Fonts:** add the three CSS files to the `styles` array in `angular.json` (build and test targets), before `src/styles.scss`. A probe build emitted nine `woff2` files into `media/` (the browser fetches only the subsets it needs). [VERIFIED: probe build]

## Package Legitimacy Audit

| Package | Registry | Age | Downloads/wk | Source Repo | Verdict | Disposition |
|---------|----------|-----|--------------|-------------|---------|-------------|
| `@supabase/supabase-js` | npm | release 6 days old | 63.8M | github.com/supabase/supabase-js | SUS (too-new) | Flagged, checkpoint |
| `supabase` | npm | release 5 days old (package since 2020) | 10.4M | github.com/supabase/cli | SUS (too-new) | Flagged, checkpoint |
| `@fontsource/jersey-10` | npm | release 2 days old | 102k | github.com/fontsource/font-files | SUS (too-new) | Flagged, checkpoint |
| `@fontsource/atkinson-hyperlegible` | npm | release 2 days old | 424k | github.com/fontsource/font-files | SUS (too-new) | Flagged, checkpoint |
| `pixelarticons` | npm | 2026-10-06 | 207k | github.com/halfmage/pixelarticons | OK | Approved (copy only) |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** the four above. The only reason is the age of the latest release; none has a `postinstall` script. One `checkpoint:human-verify` before the single install task covers them.

## Architecture Patterns

### System Architecture Diagram

```
Visitor's browser
  |  GET /games/elden-ring
  v
Static web server (nginx in Docker  OR  Apache at a web host)
  |  file exists? -> file         missing .js/.css/.woff2 -> 404
  |  otherwise    -> index.html   /config.json -> {supabaseUrl, supabasePublishableKey}
  v
Angular app
  router --> catalogue feature (lazy) --> GameStore (resource)
                                             |
                                             v
                                   core/SupabaseService
                                     1. fetch config.json (once)
                                     2. createClient
                                             |  HTTPS, publishable key, 10 s deadline
                                             v
                              Supabase Data API --> Postgres: grants + RLS (approved only)
                                             |
            failure/timeout -> error message + "Reload games"
            success -> games signal -> filter(q, genre, platform from the URL) -> tiles
                                     -> find by slug -> game page | "Game not found"
  "View on Wikidata" ----------------> wikidata.org/wiki/{provider_id}  (new tab)
```

The browser calls Supabase itself. The app container never does, so no Docker networking between app and Supabase is involved.

### Recommended Project Structure
```
src/app/
  app.component.ts  app.config.ts  app.routes.ts  title.strategy.ts
  core/        supabase.service.ts  app-config.ts  database.types.ts (generated)
  shared/ui/   button/ filter-button/ tag/ tile-frame/ input-field/ status-message/ icon/
  catalogue/   index.ts  catalogue.routes.ts  data/  model/  pages/  components/
  not-found/
src/styles/tokens.scss
public/        config.json  .htaccess  favicon.svg
supabase/      config.jsonc  migrations/  tests/database/
deploy/nginx/default.conf.template
Dockerfile  compose.yaml  .dockerignore
scripts/check-architecture.mjs  scripts/smoke.sh
```
Removed: `view/`, `edit/`, `page-not-found/`, the old `shared/*` and `core/*`, `app.module.ts`, `app-routing.module.ts`, `src/environments/` with its `fileReplacements`. The local-storage and auth stubs are used by nothing except their own specs [VERIFIED: all tracked source files read].

Write the standalone app by hand; do not run the `@angular/core:standalone` schematic. Nearly every converted file is rewritten anyway. Use `bootstrapApplication` with `provideZoneChangeDetection()`, `provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))` and `{ provide: TitleStrategy, useClass: AppTitleStrategy }`.

### Database (verified: migration applied, 14 pgTAP tests passed, advisors reported no issues)

`supabase/config.jsonc` (this CLI version creates `.jsonc`, not `.toml` [VERIFIED: `supabase init`]):
- `api.auto_expose_new_tables: false` (commented out by default; unset means `true`)
- `auth.enable_signup: false`

```sql
-- supabase/migrations/<ts>_games.sql
alter default privileges for role postgres revoke execute on functions from public;

create type public.genre as enum (
  'action', 'adventure', 'mmo', 'moba', 'platformer', 'puzzle', 'racing',
  'rpg', 'sandbox', 'shooter', 'simulation', 'sports', 'strategy', 'other'
);
create type public.platform as enum ('pc', 'playstation', 'xbox', 'nintendo', 'mobile');
create type public.game_status as enum ('proposed', 'approved', 'rejected');

create table public.games (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique
               check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  name         text not null check (char_length(btrim(name)) between 1 and 200),
  main_genre   public.genre not null default 'other',
  extra_genres public.genre[] not null default '{}',
  platforms    public.platform[] not null default '{}',
  provider     text not null check (provider ~ '^[a-z][a-z0-9_]{0,31}$'),
  provider_id  text not null check (char_length(provider_id) between 1 and 100),
  status       public.game_status not null default 'proposed',
  created_at   timestamptz not null default now(),
  unique (provider, provider_id),
  constraint games_wikidata_id check (provider <> 'wikidata' or provider_id ~ '^Q[1-9][0-9]*$'),
  constraint games_main_not_extra check (not (main_genre = any (extra_genres)))
);

alter table public.games enable row level security;
revoke all on table public.games from anon, authenticated;
grant select on table public.games to anon, authenticated;

create policy "Anyone can read approved games"
  on public.games for select to anon, authenticated
  using (status = 'approved');
```

- The enum values for genre and platform are the URL values of the UI-SPEC tables (`01-UI-SPEC.md:147-162`: `action`, `adventure`, `mmo`, `moba`, `platformer`, `puzzle`, `racing`, `rpg`, `sandbox`, `shooter`, `simulation`, `sports`, `strategy`, `other`; `:168-174`: `pc`, `playstation`, `xbox`, `nintendo`, `mobile`) [VERIFIED].
- `game_status` is new. Only `approved` matters now; `proposed` and `rejected` anticipate Phase 5. Hiding (CAT-08) is left to Phase 6.
- The seed is a **second migration** (data migration), not `seed.sql`: the 15 games are production data, so `db reset` and `db push` apply them identically and only once.
- Platforms and genres are stored already grouped (our short lists). Do not store raw Wikidata values or build a QID mapping now; that is used first in Phase 5. "Corrected per game" (D-09) means editing these columns.
- Phase 5 note: this table-level `select` grant would also expose later columns such as a proposer's user id. Change to column grants when such a column is added.

pgTAP (`supabase/tests/database/games_access.test.sql`) pattern that passed:
```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(N);
-- own fixtures with slugs 'zz-...' and QIDs 'Q90000000x', one per status
select table_privs_are('public', 'games', 'anon', array['SELECT'], 'anon may only select');
set local role anon;
select results_eq($$select slug from public.games where slug like 'zz-%'$$, array['zz-approved'], 'approved only');
select throws_ok($$update public.games set name = 'x'$$, '42501', null, 'anon cannot update');
-- same for insert, delete, and again with role authenticated
reset role;
select * from finish();
rollback;
```
Also cover RLS enabled, unique `(provider, provider_id)` (`23505`), slug and QID checks (`23514`).

### Pattern 1: Lazy client with runtime config
**What:** `core/SupabaseService` fetches `config.json` and creates the single client on first use, memoising the promise and clearing it on failure.
**Why:** no app initializer, so a missing config or backend shows the normal error message instead of a blank page; "Reload games" retries everything; supabase-js stays out of the initial bundle.
```ts
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private client?: Promise<SupabaseClient<Database>>;

  getClient(): Promise<SupabaseClient<Database>> {
    this.client ??= this.create().catch((error: unknown) => {
      this.client = undefined;
      throw error;
    });
    return this.client;
  }

  private async create(): Promise<SupabaseClient<Database>> {
    const response = await fetch('config.json', { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`config.json: ${response.status}`);
    const config = (await response.json()) as AppConfig; // { supabaseUrl, supabasePublishableKey }
    return createClient<Database>(config.supabaseUrl, config.supabasePublishableKey);
  }
}
```

### Pattern 2: One load with a deadline, in a root store
```ts
// query part type-checked with TypeScript 6.0.3 against generated types
const { data } = await client
  .from('games')
  .select('slug, name, main_genre, extra_genres, platforms, provider, provider_id')
  .order('name')
  .abortSignal(AbortSignal.any([abortSignal, AbortSignal.timeout(timeoutMs)]))
  .retry(false)
  .throwOnError();

// catalogue/data/game.store.ts, providedIn: 'root'
readonly games = resource({ loader: ({ abortSignal }) => this.api.listGames(abortSignal) });
```
- The root store caches the list. Returning from a game page renders tiles at once, which scroll restoration needs.
- The game page finds its game in the same list by slug: one query, one error path. No hit in a loaded list means "Game not found".
- Template order: `isLoading()` first, then `error()`, then the value. `resource.value()` throws in the error state.
- Make `timeoutMs` an `InjectionToken` so tests can shorten it.

### Pattern 3: The address is the single source of filter state
```ts
private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
readonly filter = computed(() => ({
  q: this.params().get('q') ?? '',
  genres: Constants.public.Enums.genre.filter((g) => this.params().getAll('genre').includes(g)),
  platforms: Constants.public.Enums.platform.filter((p) => this.params().getAll('platform').includes(p)),
}));

// on change; key order gives the order q, genre, platform
this.router.navigate([], {
  relativeTo: this.route,
  queryParams: { q: q || null, genre: genres.length ? genres : null, platform: platforms.length ? platforms : null },
  replaceUrl: true,
  scroll: 'manual',
});
```
`Constants` comes from the generated types file and holds the enum values in declaration order, which gives both the allow-list and the display order.

### Pattern 4: Pure filter functions
```ts
export const normalise = (text: string): string =>
  text.normalize('NFD').replace(/[\p{M}'’‘ʼ`´]/gu, '').toLowerCase().trim();
```
`filterGames(games, filter)`: `normalise(name).includes(normalise(q))`; genre matches `mainGenre` or any of `extraGenres` (or within group); platform any of; and between groups. Unit-test this without TestBed. The existing `NameFilterPipe` (starts at two characters) is deleted.

### Pattern 5: Navigation details
- **Back to games:** give tile links `[state]="{ fromCatalogue: true }"`. On the game page, if `history.state?.fromCatalogue`, call `location.back()` (restores filters and scroll); otherwise navigate to `/games`. A plain `routerLink` scrolls to the top.
- **Focus to main:** react to `NavigationEnd` only when the path without query changed, skip the first navigation, and call `focus({ preventScroll: true })`.
- **Titles:** custom `TitleStrategy` appending " · Gametutor"; the game page sets its title itself once the game is known.
- **Icons:** bind path data with `[attr.d]`; never `innerHTML` or `bypassSecurityTrustHtml`. Several icons have two paths, so store `string[]` per icon.

### Hosting (verified with `nginx-unprivileged` and `httpd:2.4` containers)

`deploy/nginx/default.conf.template` (the official image substitutes environment variables at start):
```nginx
server {
    listen 8080;
    root /usr/share/nginx/html;
    index index.html;

    location = /config.json {
        default_type application/json;
        add_header Cache-Control "no-store";
        return 200 '{"supabaseUrl":"${SUPABASE_URL}","supabasePublishableKey":"${SUPABASE_PUBLISHABLE_KEY}"}';
    }
    location ~* \.(?:js|css|map|woff2?|svg|ico|txt)$ { try_files $uri =404; }
    location = /.htaccess { return 404; }
    location / {
        add_header Cache-Control "no-cache";
        try_files $uri $uri/ /index.html;
    }
}
```
Without the two variables nginx refuses to start (`unknown "supabase_url" variable`), which is a useful fail-fast.

`public/.htaccess` (copied into the build by an asset entry `{ "glob": "**/*", "input": "public" }`, dot file included):
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]
  RewriteRule \.(?:js|css|map|json|woff2?|svg|ico|txt)$ - [R=404,L]
  RewriteRule ^ index.html [L]
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "^(index\.html|config\.json)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
```

Dockerfile [ASSUMED as a whole; only the nginx stage behaviour was run]: stage 1 `node:22-alpine`, `npm ci`, `npx ng build`; stage 2 `nginxinc/nginx-unprivileged:1.30-alpine`, copy the template to `/etc/nginx/templates/` and `dist/gametutor/` to `/usr/share/nginx/html/`. `.dockerignore`: `node_modules`, `dist`, `.git`, `.angular`, `coverage`, `.planning`, `supabase/.temp`, `.env*`.

**Local run (D-02):** `npx supabase start`, then `docker compose up --build` with `SUPABASE_URL=http://127.0.0.1:54321`. Use the address the *browser* can reach; `host.docker.internal` or a container name would be wrong. From another device (a phone), use the machine's LAN address. The local publishable key read from a fresh stack was `sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH`; it is a local default, not a secret, and can sit in `public/config.json` for `ng serve`. The local API answered CORS preflights with `Access-Control-Allow-Origin: *`. [VERIFIED: probe] Access from a Windows browser through Docker Desktop/WSL2 was not tested. [ASSUMED]

**Web host:** build, overwrite `dist/gametutor/config.json` with the hosted values, upload everything including `.htaccess`. Assumes the domain root; a subfolder needs `--base-href` and `RewriteBase`. [ASSUMED]

### CLI commands (checked with `--help`, most run)
| Purpose | Command |
|---------|---------|
| Set up / start / stop | `npx supabase init` · `start` · `stop` |
| Rebuild local database | `npx supabase db reset` |
| Tests | `npx supabase test db` |
| Lint | `npx supabase db lint --schema public --fail-on warning` (without `--schema` it reports an error inside Supabase's own `extensions` schema) |
| Advisors | `npx supabase issues` |
| Types | `npx supabase gen types --lang=typescript > src/app/core/database.types.ts` |
| Hosted | `npx supabase login` · `link --project-ref <ref>` · `db push --remote --dry-run` · `db push --remote` |

A bare `db push` targets the local database. `config push` uploads the whole local config, including the local `site_url`; do not use it in this phase.

### Manual versus automated (D-05)

| Step | Who |
|------|-----|
| Create Supabase account and project, set database password, choose region | User. Suggest `eu-central-2` (Zurich) or `eu-central-1` (Frankfurt) [CITED: supabase.com/docs/guides/platform/regions] |
| `supabase login` (browser) | User |
| Give project ref, project URL, publishable key | User (dashboard) |
| Turn off "Allow new users to sign up" in the hosted project | User |
| `link`, `db push --remote` | Automatable, after the user confirms (changes the hosted project) |
| Choose web provider or server, domain, DNS, HTTPS certificate | User |
| Build, write `config.json`, smoke test against the public address | Automated |
| Upload files / run the container on the server | Depends on the chosen host |

The image serves plain HTTP; a public server needs TLS in front of it (reverse proxy or provider). Phase 2 auth depends on HTTPS.

### Anti-Patterns to Avoid
- `select('*')`: name the columns, so later columns are not shipped by accident.
- Treating a returned `{ data: null, error }` as an empty catalogue: use `throwOnError()`.
- Trimming `q` before writing it to the address: typing "age of" would lose the space. Trim only when matching.
- A guard or `.eq('status','approved')` as the visibility rule: RLS is the rule.
- Editing the seed migration after it was pushed: add a new migration.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| REST calls and row types | `HttpClient` wrappers, hand-written row interfaces | supabase-js + `gen types` | Types follow the schema |
| Async state | Own loading/error booleans and subscriptions | `resource()` | Cancellation, reload, pending-task tracking |
| Deadline | `Promise.race` timers | `AbortSignal.timeout` / `AbortSignal.any` with `.abortSignal()` | Actually cancels the request |
| Scroll restoration | Own scroll listeners | `withInMemoryScrolling` + history back | Handles browser Back |
| Query string handling | `URLSearchParams` and `history` calls | Router `queryParamMap` / `navigate` | Repeated params, encoding |
| Env substitution in the image | Entrypoint script rewriting files | nginx `templates/` | Built in, works as non-root |
| Font hosting | Manual `@font-face` | `@fontsource` CSS | Subsets and `font-display` done |

## Seed Data (CAT-01, D-10, PRP-05)

QIDs, genres and platforms read from the Wikidata API on 2026-12-27. [VERIFIED: wikidata.org/w/api.php `wbgetentities`] "Proposed" columns are what to insert; main genres are the approved ones from the UI-SPEC.

| Name / slug | QID | Wikidata genres (P136) | Grouped Wikidata platforms (P400) | Proposed main + extra | Proposed platforms |
|-------------|-----|------------------------|-----------------------------------|-----------------------|--------------------|
| Call of Duty: Warzone / `call-of-duty-warzone` | Q87416343 **(check)** | battle royale, FPS | PC, PS, Xbox | shooter | pc, playstation, xbox |
| Counter-Strike 2 / `counter-strike-2` | Q111165107 | FPS | PC | shooter | pc |
| Fortnite / `fortnite` | Q349375 | survival, battle royale, sandbox (**no shooter**) | PC, PS, Xbox, Nintendo, Mobile | shooter + sandbox | all five |
| World of Warcraft / `world-of-warcraft` | Q131007 | MMORPG, high fantasy, fantasy | PC | mmo + rpg | pc |
| Elden Ring / `elden-ring` | Q64826862 | action RPG, soulslike, dark fantasy | PC, PS, Xbox, Nintendo | rpg + action | pc, playstation, xbox, nintendo |
| Baldur's Gate 3 / `baldurs-gate-3` | Q64441774 | role-playing | PC, PS, Xbox | rpg + strategy (approved) | pc, playstation, xbox |
| Civilization VI / `civilization-vi` | Q24050047 | turn-based strategy, 4X | all five | strategy | all five |
| Age of Empires IV / `age-of-empires-iv` | Q55154676 | real-time strategy | PC only (**incomplete**) | strategy | pc, playstation, xbox |
| League of Legends / `league-of-legends` | Q223341 | MOBA | PC, Mobile (**implausible**) | moba | pc |
| Minecraft / `minecraft` | Q49740 | survival, action-adventure, sandbox, retro, management sim | all five (27 entries) | sandbox + adventure | all five |
| Stardew Valley / `stardew-valley` | Q23013817 | simulation, RPG, life sim, farming sim, farm life sim | all five (**list is wrong**) | simulation + rpg | all five |
| Factorio / `factorio` | Q16972008 | survival, RTS, action, SF, management sim, sandbox, factory sim | PC, Nintendo | simulation + strategy | pc, nintendo |
| The Legend of Zelda: Breath of the Wild / `the-legend-of-zelda-breath-of-the-wild` | Q17185964 | action-adventure, RPG, post-apocalyptic | Nintendo | adventure + action, rpg | nintendo |
| Hollow Knight / `hollow-knight` | Q29300592 | Metroidvania, "video game with LGBT character" (**not a genre**), 2D platform, soulsvania | PC, PS, Xbox, Nintendo | platformer + action, adventure | pc, playstation, xbox, nintendo |
| Rocket League / `rocket-league` | Q20031743 | association football game | PC, PS, Xbox, Nintendo | sports + racing | pc, playstation, xbox, nintendo |

Extra genres other than Baldur's Gate 3 are **[ASSUMED]** proposals and need the user's review.

**Flags to show the user**
- **Warzone:** Q87416343 is the 2020 game. It became "Warzone Caldera" and was shut down in September 2023 [CITED: callofduty.com/uk/en/blog/2023/06/call-of-duty-warzone-caldera-update]. The running game has its own entry, Q113991290, still labelled "Call of Duty: Warzone 2.0" (the "2.0" was dropped from the game's name [CITED: gamerant.com/call-of-duty-warzone-2-name-change/]), and that entry lists iOS and Android. Recommendation: keep Q87416343 (name matches, search returns it first, so Phase 5 duplicate checks catch the obvious pick), unless the user prefers Q113991290.
- **Age of Empires IV:** Xbox since August 2023, PlayStation 5 since November 2025 [CITED: ageofempires.com/news/age-of-empires-iv-on-playstation-5-and-dynasties-of-the-east-available-now/].
- **League of Legends:** the Android and iOS statements have no references; the mobile game, Wild Rift, is a separate entry (Q75230763). That the main game is PC only is [ASSUMED].
- **Stardew Valley:** its 27 platforms are exactly Minecraft's set and include Java virtual machine and Ouya, unreferenced. The grouped result (all five) happens to be plausible. [ASSUMED]
- **Elden Ring:** Nintendo rests on the Switch 2 edition dated 28 August 2026 [CITED: engadget.com/2187485/eldin-ring-finally-launches-for-switch-2-on-august-28].

**For Phase 5 (record, do not build):** five of the 15 games have no `en` label, only `mul` (Counter-Strike 2, World of Warcraft, Elden Ring, Baldur's Gate 3, Hollow Knight), as do many platform labels, so read `en|mul`. P400 includes ended platforms (qualifier P582) and non-platforms. The API answered `429 Too Many Requests` after about a dozen quick searches.

## Runtime State Inventory

(Included because the phase replaces the NgModule code.)

| Category | Items Found | Action Required |
|----------|-------------|-----------------|
| Stored data | None. No database exists yet; `LocalStorageService` is never called, so no keys were written | None |
| Live service config | None; no hosted project or host yet | None |
| OS-registered state | None; nothing in the repo registers services | None |
| Secrets/env vars | None exist | Add `.env*` and `supabase/.temp/` to `.gitignore` |
| Build artifacts | `dist/`, `.angular/cache` (both ignored) | Rebuilt automatically |

## Common Pitfalls

### Pitfall 1: supabase-js breaks the Angular build
**What goes wrong:** `TS2503: Cannot find namespace 'NodeJS'`, `TS2591: Cannot find name 'Buffer'`, `TS2430` in `auth-js` `webauthn.dom.d.ts`.
**Why:** library declaration files are type-checked; `tsconfig.app.json` has `"types": []` and `tsconfig.json` has no `skipLibCheck`.
**How to avoid:** add `"skipLibCheck": true` to `tsconfig.json` in the install task. With it, build and the 12 existing tests passed. [VERIFIED: probe]

### Pitfall 2: Local grants differ from hosted
**What goes wrong:** locally, a new table in `public` gets `SELECT, INSERT, UPDATE, DELETE, ...` for `anon` automatically, so a missing `grant` or `revoke` goes unnoticed. [VERIFIED: probe]
**How to avoid:** `auto_expose_new_tables: false`, explicit `revoke` + `grant`, `table_privs_are` tests.

### Pitfall 3: Errors are slow and silent
Measured with supabase-js 2.121.0 [VERIFIED: probe]:

| Failure | Default | `retry(false)` |
|---------|---------|----------------|
| Nothing listening | 7.0 s | 1 ms |
| Database stopped (503) | 11.7 s | 2.3 s |
| REST service stopped | 38.8 s | 5.0 s |

Every case returned `error` without throwing. A paused hosted project answers HTTP 540 [CITED: supabase.com/docs/guides/troubleshooting/http-status-codes].
**How to avoid:** `retry(false)`, `throwOnError()`, and one abort deadline of 10 s.

### Pitfall 4: Filtering scrolls to the top or steals focus
With scroll restoration on, every `navigate` scrolls to `[0,0]` unless it passes `scroll: 'manual'` [VERIFIED: router `RouterScroller` source]. A focus-on-`NavigationEnd` handler without a path check moves focus out of the search field on each keystroke.

### Pitfall 5: Skip link with `<base href="/">`
`href="#main"` resolves against the base and navigates to `/`. Handle the click and focus `<main>` instead. [ASSUMED: standard URL resolution, not run]

### Pitfall 6: Initial bundle budget
Baseline is 293.52 kB. supabase-js is about 228 kB minified (60 kB gzip); imported from `main.ts` the probe reached 534.98 kB, over the 500 kB warning. Import it only from code reached through the lazy catalogue route. Phase 2 will need it at start-up and should then raise the budget deliberately. [VERIFIED: probe]

### Pitfall 7: Component style budget
2 kB warning, 4 kB error per component. Keep base styles, focus and the hard-edge shadow mixin global, as the UI-SPEC says.

### Pitfall 8: Path aliases missing in tests
`@shared/*` and `@core/*` are defined only in `tsconfig.app.json` (lines 6-10); `tsconfig.spec.json` extends `tsconfig.json`. Move `paths` to `tsconfig.json`.

### Pitfall 9: Old specs
`app.component.spec.ts` asserts `title === 'gametutor'` and an `h1` containing "Game". Specs are rewritten together with their components; `RouterTestingModule` gives way to `provideRouter([])` / `RouterTestingHarness`.

### Pitfall 10: Local gateway is more lenient
A request without any `apikey` header returned data locally. Do not infer hosted key behaviour from local tests. [VERIFIED: probe]

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `config.toml` | CLI 3.8.0 `init` writes `config.jsonc` | Edit the `.jsonc` |
| Automatic Data API grants | Explicit grants on hosted projects | Migration carries them |
| `anon` key | `sb_publishable_...` | Use from the start |
| NgModules, `RouterTestingModule` | Standalone, `provideRouter` | D-19 |

`supabase init` and two Supabase docs pages contain notes addressed to AI agents (switch to an experimental stack; file a documentation feedback report). Neither is part of this project; the experimental stack was not used.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Proposed extra genres | Seed Data | Games missing from a genre filter |
| A2 | League of Legends main game is PC only; grouped Stardew result is correct | Seed Data | Wrong platform tags |
| A3 | The two font packages are the intended ones (named by the UI-SPEC, not by official font docs) | Standard Stack | Low; repo is fontsource |
| A4 | The Dockerfile as a whole builds | Hosting | Fix during the skeleton task |
| A5 | A Windows browser reaches the stack and app through Docker Desktop/WSL2 | Hosting | Local testing needs another address |
| A6 | The portal sits at the domain root | Hosting | `base href` and `.htaccess` change |
| A7 | Skip-link behaviour with `<base>` | Pitfalls | Broken skip link |
| A8 | `AbortSignal.any` is available in all target browsers | Pattern 2 | Old browsers show the error state |
| A9 | The local publishable key is the same on other machines | Hosting | Update local `config.json` from `supabase status` |

## Open Questions (RESOLVED)

1. **Warzone entry (Q87416343 or Q113991290)?** Recommendation above; ask at the seed review.
2. **Seed review.** Put a user checkpoint before the first `db push --remote`; after that, corrections need a new migration.
3. **Host, domain, region.** The user's to settle (D-05). Plan the public release as the last, separately blocked step; everything before it runs locally.
4. **Enforce the import rules?** Recommendation: yes, `scripts/check-architecture.mjs` with no dependencies: (a) `shared/` imports nothing from `core/`, features, `@angular/router` or `@supabase`; (b) `core/` imports no feature; (c) features are imported from outside only via `index.ts`; (d) no hex/`rgb(`/font names in component SCSS; (e) no `<button>` or `<input>` outside `shared/ui` without the shared directive. (d) and (e) also check success criterion 6 and D-18.

**Resolutions (2026-12-27):**
1. RESOLVED by the user: Q87416343 (D-21).
2. RESOLVED by the user: the proposed extra genres and platform corrections are approved (D-22, D-23). No separate seed review is needed. Changing the hosted project still needs the user's confirmation.
3. RESOLVED for planning: host, domain and region stay the user's choice (D-05). The public release is the last step and starts with a user checkpoint.
4. RESOLVED: add `scripts/check-architecture.mjs` (Claude's discretion).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node / npm | Build, tests | yes | 22.23.2 / 10.9.8 | — |
| Docker / Compose | Local stack, image | yes | 29.10.2 / 5.8.1 (Docker Desktop, WSL2) | — |
| Supabase CLI | Database | not installed | — | dev dependency; probe images are now cached |
| Chrome for Karma | Tests | yes | via `CHROME_BIN` (Chromium 153) | — |
| `psql` | Manual SQL | no | — | `docker exec <db container> psql` |
| Deno | — | no | — | Not needed in this phase |
| Hosted Supabase project | REL-01 | not created (STATE.md) | — | none; user action |
| Web host and domain | REL-01 | not chosen | — | none; user action |

**Missing with no fallback:** hosted project, host, domain. They block only the final step.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Karma 6.4 + Jasmine 5.1 via `@angular/build:karma`; pgTAP via `supabase test db` |
| Config file | `karma.conf.js`, `src/test.ts`; `supabase/tests/database/` (new) |
| Quick run command | `npm run test:ci` (12 tests pass today, a few seconds) |
| Full suite command | `node scripts/check-architecture.mjs && npm run test:ci && npm run build && npx supabase test db` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| CAT-01 | Only approved games readable; no writes | pgTAP | `npx supabase test db` | no, Wave 0 |
| CAT-01 | 15 starting games present; tile shows name, genres, platforms, "Other" fallback | pgTAP, component | `npx supabase test db`; `npm run test:ci` | no |
| CAT-02 | Case, diacritics, apostrophes, first character | unit | `npm run test:ci` | no |
| CAT-04 | Or within, and between; only offered values; unknown params ignored | unit + `RouterTestingHarness` | `npm run test:ci` | no |
| CAT-07 | By slug; loading, error, not found | component with fake data service | `npm run test:ci` | no |
| PRP-05 | Link URL, `rel`, hidden for other providers; footer text | component | `npm run test:ci` | no |
| D-06 | Failure and timeout show error, reload works | component with short timeout token | `npm run test:ci` | no |
| D-14 | Address updates with `replaceUrl`, no scroll | component | `npm run test:ci` | no |
| UI-01 | Tokens only, shared parts only, budgets | script + build | `node scripts/check-architecture.mjs && npm run build` | no |
| REL-01 | Direct link 200, `config.json` valid, missing asset 404 | smoke | `scripts/smoke.sh <base-url>` (local nginx, later the public address) | no |
| UI-01 | Look; long name at 320 px; 200% zoom; focus; Back restores scroll | manual | end-of-phase check | — |
| REL-01 | Public address opens without account from another network | manual | end-of-phase check | — |

Test notes: replace the data service with a fake, never a real backend in Karma. Wait with `await fixture.whenStable()`. `AbortSignal.timeout` is not controlled by `fakeAsync`; inject a short timeout.

### Sampling Rate
- **Per task commit:** `npm run test:ci` (plus `npx supabase test db` when SQL changed)
- **Per wave merge:** full suite
- **Phase gate:** full suite and smoke test against the Docker image and the public address

### Wave 0 Gaps
- [ ] `supabase/tests/database/games_access.test.sql` (needs `supabase init` and the CLI dependency)
- [ ] `scripts/check-architecture.mjs`, `scripts/smoke.sh`
- [ ] A shared fake games service and fixtures in the catalogue feature
- [ ] `skipLibCheck` and `paths` in `tsconfig.json`

## Security Domain

ASVS level 1, block on high.

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | no accounts yet | Disable hosted and local sign-up now |
| V3 Session Management | no | — |
| V4 Access Control | yes | Grants + RLS, pgTAP negatives |
| V5 Input Validation | yes | DB checks and enums; query params against allow-lists; Angular interpolation |
| V6 Cryptography | TLS only | HTTPS at the host |
| V14 Configuration | yes | No secrets in repo or bundle; `X-Content-Type-Options`, `Referrer-Policy` in nginx/`.htaccess` if added (repeat per nginx `location`, `add_header` does not inherit once a location sets its own) |

| Threat | STRIDE | Mitigation |
|--------|--------|------------|
| Writing through the Data API with the public key | Tampering | `revoke all`, `select` only, tests |
| Reading unapproved games | Information disclosure | RLS `status = 'approved'` |
| Secret key or DB password committed or shipped | Elevation of privilege | Only the publishable key in `config.json`; `.env*` ignored; grep `dist/` for `sb_secret_` and `service_role` |
| Accounts created against the public project | Spoofing | `enable_signup` off; anonymous sign-ins stay off |
| Reverse tabnabbing on the Wikidata link | Tampering | `rel="noopener noreferrer"` |
| Hosted change made outside migrations (dashboard or MCP SQL) | Tampering | Migrations in git, `db push` only |

## Sources

### Primary (HIGH confidence)
- Throwaway probes in the session scratchpad, 2026-12-27: `supabase@3.8.0` init/start/reset/test/lint/issues/gen types/stop; supabase-js 2.121.0 failure timing; Angular build and tests of a copy of the app; nginx and Apache containers
- Repository source and config files; `node_modules/@angular` 22.3.4 types and router source
- Wikidata API (`wbsearchentities`, `wbgetentities`)
- npm registry, Docker Hub tag lists

### Secondary (MEDIUM confidence)
- https://supabase.com/docs/guides/api/securing-your-api, /platform/regions, /troubleshooting/http-status-codes
- https://www.wikidata.org/wiki/Wikidata:Data_access (data is CC0)
- Publisher and news pages cited under Seed Data

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH for behaviour; new releases flagged by the legitimacy check
- Architecture: HIGH where run; component-level patterns (2, 3, 5) are MEDIUM until compiled in the app
- Pitfalls: HIGH except 5
- Seed data: HIGH for what Wikidata says, LOW for proposed extra genres

**Research date:** 2026-12-27
**Valid until:** 2027-01-26 (re-check the Supabase CLI version before installing)
