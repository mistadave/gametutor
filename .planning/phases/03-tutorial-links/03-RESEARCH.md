# Phase 3: Tutorial Links - Research

**Researched:** 2026-12-28
**Domain:** Supabase (Postgres functions, access rules), Angular 22 feature on an existing codebase, YouTube oEmbed
**Confidence:** HIGH

## User Constraints

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Types and languages
- **D-01:** Six link types, exactly one per link: Video, Article, Wiki, Forum, Tool (such as build planners and maps) and Other.
- **D-02:** Languages of the material: German, English, French, Italian and Other. The interface stays English.

#### Tags and description
- **D-03:** Tags are optional free text, at most 5 per link. They are stored in lower case, and the form suggests tags that are already in use.
- **D-04:** The description is optional plain text of at most 500 characters. No HTML or Markdown.

#### Link list on the game's page
- **D-05:** A list with one entry per row over the full width, not tiles. A long description shows about three lines and opens with "Show more".
- **D-06:** No preview images. A symbol shows the type. Nothing is loaded from other sites when the page is shown.
- **D-07:** Until upvotes exist, the newest link comes first.
- **D-08:** The type and language filters are part of the address, as in the catalogue.
- **D-09:** Links open in a new tab.
- **D-10:** The YouTube title is fetched by the member's own browser directly from YouTube while adding a link, never when somebody only views the page. The privacy notice says so. If it fails, the member types the title.

#### Deleting and removing
- **D-11:** A member who deletes their own link deletes it for good, after a question. Anybody may add the same URL again. — **Reversibility:** one-way — a deleted link cannot be brought back, except from a backup
- **D-12:** A URL that the admin removed cannot be added to the same game again. The form says that the admin removed it. Only the admin can restore it.
- **D-13:** The author of a removed link sees it with the reason on "My links", but can neither edit nor delete it. Otherwise deleting would get around D-12.
- **D-14:** The admin finds removed links on the game's page, in a section "Removed links" below the list that only the admin sees, with the reason and a button to restore. No separate admin page.
- **D-15:** A suspended member sees their own links on "My links" but can neither edit nor delete them. The links stay public.

#### Carried forward
- Module rules D-15 to D-20 of Phase 1: links are their own feature, and the game page uses only what its `index.ts` exports
- KISS (D-14 of Phase 2): the simplest solution; browser tests cover the main paths only
- Contributions always show the member's current pseudonym (D-04 of Phase 2)
- Permissions are enforced in the database; writes by members go through checked functions
- Local only: no hosted project, no `--remote`

### Claude's Discretion
- What counts as the same URL. Suggested by the research: ignore http/https, `www.`, a trailing slash and tracking parameters, and treat the YouTube address forms of one video as equal; keep other parameters
- Length limits of URL, title, tag and removal reason
- Where "My links" and "Add link" appear, what visitors see in their place, and whether adding happens in a dialog or on a page (settle in `/gsd-ui-phase 3`)
- Whether filter buttons appear for values that no link has
- Whether `npm run demo` also creates a few example links (suggested: yes)

### Deferred Ideas (OUT OF SCOPE)
- Filtering by tag: not part of this phase
- One page with all removed links: see the admin queue in Phase 6
- YouTube preview images: not wanted, for privacy
</user_constraints>

**The discretion items are already settled in the approved `03-UI-SPEC.md`.** Plan against it: lengths (address 2000, title 150, tag 30, reason 200, description 500), the "same address" rule, dialog instead of page, header button "My links", filter values only when used, demo links with one removed, guidelines and privacy version 2. [VERIFIED: .planning/phases/03-tutorial-links/03-UI-SPEC.md:22-38, 404-408]

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| LNK-01 | Visitor sees links with title, domain, type, language, tags, description, pseudonym, upvote count | `game_links(slug)` function (Pattern 2); domain computed in the client; upvotes shown as constant 0, no column yet |
| LNK-02 | Member adds a link | `add_link` function (Code Example 3), `app-select-field`, `app-text-area` |
| LNK-03 | YouTube title filled in, changeable | oEmbed probe results and fetch example (Pattern 5) |
| LNK-04 | Only http or https | Table check `links_url` (Code Example 1), verified against 24 addresses |
| LNK-05 | Duplicate URL shows the existing link | Generated `url_key` + unique constraint + `on conflict` loop, verified with two sessions |
| LNK-06 | Edit own link except URL | `update_link` has no URL parameter |
| LNK-07 | Delete own link | `delete_link`, hard delete, refuses removed links |
| LNK-08 | Filter by type | Address-held filter, pattern of `filter-games.ts`; history state pitfall |
| LNK-09 | Filter by language | Same |
| LNK-10 | "My links" with removal reason | `my_links()` function, route `/my-links` behind the existing access gate |
| CAT-03 | Link count on tiles | `link_counts()` function, separate resource from the games |
| MOD-04 | Admin removes with reason, restores | `admin_remove_link`, `admin_restore_link`; removed rows only for the admin from `game_links` |
</phase_requirements>

## Summary

The phase needs no new package. It is one new table (`private.links`, no grants, like `private.accounts`), a set of `security definer` functions in `public`, a new Angular feature `links/`, three shared-component changes, and updates to the scripts and tests that enumerate tables, functions and the guidelines version. Visitors read through functions, so `public.profiles` stays closed and no user id leaves the database: the function returns the pseudonym only.

The two open technical points are settled with evidence. YouTube's oEmbed endpoint answers browser requests with CORS headers (confirmed from headless Chrome), accepts `watch`, `youtu.be`, `shorts`, `live`, `m.` and `music.` forms, but answers 404 for `/embed/`, `/v/` and `youtube-nocookie.com`; the client must therefore always send the canonical `watch?v=<id>` address, as the UI spec already says. The project's CSP is only `frame-ancestors 'none'` and blocks nothing. The concurrent duplicate is solved by a unique constraint on `(game_id, url_key)` with `on conflict do nothing` and a follow-up select; the second session waits for the first and then reports "listed". Because removed links stay in the table and deleted ones do not, the same plain constraint gives D-12 and D-11 without extra logic.

The traps are around the edges: a raw normalized URL does not fit a btree index (hash it), test cleanup and the restore test break or leave rubbish once links reference accounts and games, filter navigation drops the history state that "Back to games" depends on, anonymous visitors can now call functions (two existing assertions and a README checklist say they cannot), and the guidelines version bump touches many tests.

**Primary recommendation:** Put all rules into the migration (table checks, generated `url_key`, checked functions), keep the client a thin reader of those functions, and follow the patterns of `MembersApi`, the members page and `filter-games.ts`.

## Project Constraints (from CLAUDE.md)

CONTEXT files win where they conflict; IGDB parts do not apply.

- Angular 22 frontend, Supabase backend, no own server.
- Member and admin permissions are enforced in the database, not only in the UI.
- Every finished phase updates the version with `npm version minor --no-git-tag-version` (here 0.3.0), adds a `CHANGELOG.md` entry in the same commit, and checks that the README still fits.
- Grant explicitly in every migration; enable RLS; `revoke execute` on functions not meant to be called; `security definer` helpers in a non-exposed schema with `set search_path = ''`; views need `security_invoker` (no view is recommended here).
- Never authorize on `user_metadata`.
- One injectable service in `core/` owns the Supabase client; components never create one. Async results go into signals or `resource()`; new components are OnPush; keep zone.js.
- Guards are cosmetic; the database enforces.
- Karma/Jasmine for unit tests (do not migrate to Vitest), pgTAP for access rules.
- CLI v3: `db push` hits the local stack by default. Never `--remote` in this phase.
- No direct repo edits outside a GSD workflow. Commit meaningful steps without asking; never push unasked (user memory).

No `.claude/skills/` or `.agents/skills/` directory with skills exists in the project. [VERIFIED: CLAUDE.md "No project skills found"]

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Who may add, edit, delete, remove, restore | Database (functions) | Client (hides buttons) | Browser talks to the Data API directly |
| Input rules and URL validation | Database (table checks, functions) | Client (messages before sending) | Direct API calls bypass the form |
| URL normalization and duplicate check | Database (generated column, unique constraint) | none | Must be race-free and authoritative; the client never needs the key |
| Which links and removal reasons a caller sees | Database (`game_links`, `my_links`) | Client (drops removed rows when no longer admin) | Reasons must never reach other people |
| Pseudonym of an author | Database (join inside the function) | none | `profiles` stays readable only for its owner |
| Link counts | Database (`link_counts`) | Client (separate resource) | Counts change without the games changing |
| YouTube title | Browser | none | D-10: the member's own browser asks YouTube |
| Filtering, domain display, tag suggestions filtering | Client | none | Small lists; filter state lives in the address |

## Standard Stack

### Core (all installed, nothing new)

| Library | Version | Purpose |
|---------|---------|---------|
| `@angular/core`, `common`, `forms`, `router` | `^22.3.4` | `resource()`, Signal Forms, router [VERIFIED: package.json] |
| `@supabase/supabase-js` | `^2.121.0` | `rpc()` calls [VERIFIED: package.json] |
| `supabase` CLI (dev) | `3.8.0` | `db push`, `test db`, `gen types` [VERIFIED: `npx supabase --version`] |
| Postgres (local) | 17.12 | UTF8, `en_US.UTF-8`, read committed [VERIFIED: query on the running stack] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `private.links` + read functions | `public.links` with grants and RLS policies, PostgREST embed of `profiles` | Needs `anon` select on `profiles` and exposes author user ids. Not recommended |
| Generated `url_key` column (md5) | Expression unique index on `md5(private.url_key(url))` | Works too; the column is easier to read and to query |
| `link_counts()` | PostgREST embedded count | Needs a table grant to `anon` |
| Native `fetch` for oEmbed | Angular `HttpClient` | Not used anywhere in the app; `fetch` gives `credentials`, `referrerPolicy` and `signal` directly |

**Installation:** none.

## Package Legitimacy Audit

This phase installs no package. The six type symbols are path data copied by hand into `src/app/shared/ui/icon/icons.ts` from `pixelarticons@2.4.2` (MIT), which the file already credits. All files exist in that version: `svg/video.svg`, `article.svg`, `book-open.svg`, `message.svg`, `tool-case.svg`, `link.svg`. [VERIFIED: `npm pack pixelarticons@2.4.2` this session]. To read them, unpack the tarball into an empty scratch folder; do not add it to `package.json`.

**Packages removed:** none. **Flagged:** none.

## Architecture Patterns

### System Architecture Diagram

```
Visitor / member / admin browser
  |
  |-- /games ------------> GameStore.games ----------> Data API: table public.games (unchanged)
  |                        LinkCounts.counts --------> rpc link_counts()            anon, member
  |
  |-- /games/:slug ------> Tutorials section --------> rpc game_links(slug)         anon, member
  |       ?type&language     |  filter in the client       removed rows only if is_admin()
  |                          |
  |                          |-- "Add link" dialog
  |                          |      address is a YouTube video? --> youtube.com/oembed (browser only)
  |                          |      tags in use --------------> rpc link_tags()     signed in
  |                          |      submit -------------------> rpc add_link(...)   member check
  |                          |                                     insert .. on conflict do nothing
  |                          |                                     -> added | listed | removed
  |                          |-- admin: rpc admin_remove_link / admin_restore_link  is_admin check
  |
  |-- /my-links ---------> access gate (signedIn) ---> rpc my_links()               own rows, also removed
                                                       rpc update_link / delete_link  member + owner + not removed

All functions: security definer, search_path '' --> private.links --> public.games (approved), public.profiles
```

### Recommended Project Structure

```
src/app/links/
  index.ts                 # TutorialsSectionComponent, MyLinksPageComponent, LinkCounts, LinksApi
  data/links.api.ts        # all rpc calls, 10 s deadline, problem mapping (as members.api.ts)
  data/link-counts.ts      # root resource with refresh()
  data/youtube.api.ts      # oEmbed fetch, fakeable in specs
  data/links.testing.ts    # fakes for specs inside the feature
  model/link.ts            # types from Database enums, labels, order, domain()
  model/filter-links.ts    # read/write address, offered values (as filter-games.ts)
  model/youtube.ts         # video id from an address
  model/tags.ts            # comma input, suggestions
  components/...           # tutorials-section, link-row, link-form-dialog, delete/remove dialogs
  pages/my-links-page/
src/app/shared/ui/         # + select-field/, text-area/, filter-group/ (moved), input-field type 'url'
supabase/migrations/       # new files only
supabase/tests/database/links_access.test.sql
tests/integration/tutorials.test.mjs     # NOT links.test.mjs: that file exists and tests invite links
tests/browser/tutorials.test.mjs
```

### Pattern 1: Table without grants, like `private.accounts`

**What:** `private.links`, RLS enabled, `revoke all`, no policy. The `private` schema is not exposed to the Data API. The existing members migration does exactly this: `alter table private.accounts enable row level security;` and `revoke all on public.profiles, private.accounts, private.pseudonym_claims from public, anon, authenticated;` [VERIFIED: supabase/migrations/20261228100000_members.sql:27-31].

Columns: `id`, `game_id`, `author_id` (`references auth.users on delete set null`, so links survive a deleted account), `url`, generated `url_key`, `title`, `type`, `language`, `tags text[]`, `description`, `created_at`, `removed_at`, `removal_reason`. Add nothing else (no `updated_at`, no `removed_by`): the UI spec requires the privacy notice to name whatever is stored.

New enums in `public`: `link_type` (`video, article, wiki, forum, tool, other`) and `link_language` (`de, en, fr, it, other`), values and order from the UI spec, lines 150-163. They reach `Constants.public.Enums` through `gen types`, as `genre` and `platform` do.

### Pattern 2: Read and write functions

| Function | Caller grant | Check inside | Returns |
|----------|--------------|--------------|---------|
| `game_links(p_slug)` | anon, authenticated | approved game; removed rows only if `private.is_admin()` | rows with pseudonym, no ids of people |
| `link_counts()` | anon, authenticated | approved games, not removed | `slug`, `links`; a game without links has no row |
| `link_tags()` | authenticated | approved games, not removed | `tag`, `uses`, most used first |
| `my_links()` | authenticated | `author_id = auth.uid()`; works while suspended (D-15) | rows with game slug and name, removal fields |
| `add_link(...)` | authenticated | member | `outcome` (`added`, `listed`, `removed`), `link_id`, `link_title` |
| `update_link(...)` | authenticated | member, author, not removed; no URL parameter | void |
| `delete_link(p_id)` | authenticated | member, author, not removed | void |
| `admin_remove_link(p_id, p_reason)` | authenticated | admin; not yet removed; reason as in `admin_suspend` | void |
| `admin_restore_link(p_id)` | authenticated | admin; removed | void |

"Member" means the existing rule `joined_at is not null and suspended_at is null` [VERIFIED: supabase/migrations/20261228100000_members.sql:58-61], which includes the admin. Accepted guidelines are implied: only `join_portal` sets `joined_at`.

Lock the account row in every write (`for share`), as `change_pseudonym` does with `for update` [VERIFIED: same file:101-103], so a suspension and a write cannot interleave.

Error codes follow the existing scheme: `42501` with `not_allowed` / `not_admin`; `P0001` with `no_such_game`, `no_such_link`, `link_removed`; `23514` for invalid input. Give the table checks names (`links_url`, `links_title`, ...) and let the client map `links_url` to the address message.

Every function ends with `revoke all ... from public, anon, authenticated, service_role;` and an explicit `grant execute`, as the members migration does (lines 125-132).

### Pattern 3: Guidelines version 2

A new migration with `create or replace function public.join_portal` whose only change is `if p_guidelines_version is distinct from 1` to `from 2` [VERIFIED: supabase/migrations/20261228100000_members.sql:85]. `create or replace` keeps the grants. People who joined already return early on line 84, so they are not asked again. Change together with `src/app/core/guidelines.ts:2` `export const GUIDELINES_VERSION = 1;`.

### Pattern 4: Angular data flow

- `LinksApi`: copy the private `call()` shape of `MembersApi` (`src/app/members/data/members.api.ts`): `AbortSignal.timeout(10_000)`, `withDeadline`, `.abortSignal(signal).retry(false)`, a `LinksError` that carries a problem name only.
- Visitor reads need the refused-session retry of `GamesApi` (`src/app/catalogue/data/games.api.ts`): on `status === 401` with a stored session, `forgetStoredSession()` and query once more. Without it, a visitor with a stale session sees "Links can't be loaded" and no counts. A small helper in `core/` used by both is justified.
- Links resource in the section component, `params` = slug only. Reload (value stays) when the admin state changes; do not put the session into `params`, or the list flashes "Loading links…" when the session resolves. Filter `removedAt` rows out in a `computed` when `status !== 'admin'`.
- After a mutation use the members page's `stale` signal plus effect: a `reload()` during a running load is dropped [VERIFIED: src/app/members/pages/members-page/members-page.component.ts, constructor comment "a reload during one would be dropped"].
- Focus after success waits for two things: the dialog to close (`afterClose` pattern, same file) and the new row to exist. Hold a `pendingFocus` id and focus it from `afterRenderEffect` when the row appears.
- Show state in the order `hasValue()`, then `isLoading()`, then error, so that "reading again after a change" keeps the rows. Never read `value()` without `hasValue()`.
- `LinkCounts`: a separate root resource, not part of `GameStore.games` (the catalogue shows "Loading games…" whenever `games.isLoading()`, also during a reload). Tile input `linkCount: number | undefined`; `undefined` leaves the text out but keeps the line's height, so no layout shift and no need to block the catalogue on the counts.

### Pattern 5: YouTube title

Probe results for `https://www.youtube.com/oembed?format=json&url=...` on 2026-12-28 (public Blender video) [VERIFIED: curl and headless Chrome this session]:

| Address form sent | Status |
|-------------------|--------|
| `watch?v=` (also `http:`, no `www.`, `m.`, `music.`, extra parameters) | 200 |
| `youtu.be/<id>` (also with `?si=&t=`) | 200 |
| `/shorts/<id>`, `/live/<id>` | 200 |
| `/playlist?list=` | 200, the playlist title |
| `/embed/<id>`, `/v/<id>`, `youtube-nocookie.com/embed/<id>` | 404 |
| unknown video id | 400 |

With an `Origin` header the answers (200 and 400) carry `access-control-allow-origin: <that origin>`; the preflight answers 200. From headless Chrome, `fetch` with `credentials: 'omit'`, `referrerPolicy: 'no-referrer'` read the title (`type: "cors"`, no redirect). A second probe against a local cross-origin server showed that such a request sends `Origin` but no `Referer` and no cookie, so the privacy text "YouTube then sees ... the address of this portal" is correct.

Rules: always send `https://www.youtube.com/watch?v=<id>` built from the extracted id; 5 s deadline; 500 ms debounce; ignore late answers; treat every failure the same. The endpoint is not under a contract, so the manual fallback must keep working.

CSP: nginx and Apache send only `Content-Security-Policy "frame-ancestors 'none'"` [VERIFIED: deploy/nginx/default.conf.template:9,16,25; public/.htaccess:18], which does not restrict `connect-src`. No server change. Whoever later adds `default-src` or `connect-src` must allow `https://www.youtube.com` and the Supabase address.

### Suggested slice order (MVP mode)

1. Migration (table, `url_key`, `game_links`, `add_link`), add and list on the game page, pgTAP.
2. Filters in the address, tags in use, YouTube title, duplicate and removed messages.
3. "My links": edit, delete, header, route, sign-out redirect.
4. Admin remove and restore.
5. Tile counts.
6. Guidelines and privacy version 2, backup/restore/demo, browser test, README, CHANGELOG, 0.3.0.

Never edit a migration that `db push` has applied: add a new file per slice.

### Anti-Patterns to Avoid
- Granting `anon` select on `profiles` or on the links table to get pseudonyms or counts.
- A partial unique index on `removed_at is null`: it would let members re-add removed addresses (breaks D-12).
- "Select, then insert" for the duplicate check: two members can pass the select together.
- Normalizing URLs in TypeScript and sending the key to the database.
- `[innerHTML]` for title, description, reason or tags.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Race-free duplicates | Locks or check-then-insert | Unique constraint + `on conflict do nothing` | Verified with two sessions |
| Parsing URLs in the browser | Own regex for host and query | `new URL()` in a `try` | Handles IDN, ports, encoding |
| Dialog focus and Escape | Own overlay | `app-dialog` (native `<dialog>`) | Already tested |
| Select and text area behaviour | Custom combobox | Native `<select>`, `<textarea>` in `shared/ui/` | UI spec; rule R5 forbids them outside `shared/ui/` |
| Request deadlines | Own timers | `AbortSignal.timeout`, `withDeadline` | Existing pattern |
| Filter-in-address logic | A store | The `filter-games.ts` pattern | Address is the only state |

## Common Pitfalls

### Pitfall 1: Raw normalized URL in the unique index
A 2000-character address with multi-byte characters is several kilobytes. A unique index on the raw text failed with `index row size 5552 exceeds btree version 4 maximum 2704` [VERIFIED: probe in a throwaway Postgres 17]. Store `md5(private.url_key(url))`. `md5(text)` is immutable; `sha256(convert_to(...))` is not usable because `convert_to` is not immutable [ASSUMED].

### Pitfall 2: Addresses the database accepts but `new URL()` rejects
`http://999.999.999.999` or an out-of-range port passes a naive pattern and makes `new URL()` throw while rendering, which would break the whole list. Limit the port in the check (Code Example 1) and wrap the domain computation in `try` with the raw address as fallback. The reverse also happens: Chrome accepts `http:example.com`, `user:pw@host` and a space in the host; the database refuses them, so map that refusal to the address message, not to "server is not responding". [VERIFIED: headless Chrome parse probe]

### Pitfall 3: Filter navigation drops the history state
"Back to games" reads `location.getState().fromCatalogue` [VERIFIED: game-page.component.ts `back()`]. The router replaces the state with `{...extras.state, navigationId}` [VERIFIED: @angular/router 22.3.4 `setBrowserUrl`]. The filter navigation must pass the state along:
```ts
void this.router.navigate([], {
  relativeTo: this.route, queryParams, replaceUrl: true, scroll: 'manual',
  state: { fromCatalogue: !!(this.location.getState() as { fromCatalogue?: boolean })?.fromCatalogue },
});
```

### Pitfall 4: Existing assertions that visitors can call nothing
pgTAP: `'anon can call no function in public or private'` and `'authenticated can call exactly seven functions'` [VERIFIED: supabase/tests/database/members_access.test.sql:45-58]. Replace the first by the exact list `public.game_links`, `public.link_counts`, and extend the second to the 16 functions (let the query order them; do not guess collation order by hand). The README hosted checklist says "Visitors can call no function. This query ... must return no row" [VERIFIED: README.md:240-245] and must name the two exceptions.

### Pitfall 5: Cleanup and restore tests
- `tests/integration/helpers.mjs:70-71` and `demo.test.mjs:12-13` delete claims and users only. With `on delete set null`, their links would stay in the developer database as "former member". Delete the people's links first.
- `tests/integration/restore.test.mjs:161` runs `delete from public.games where id = (select id from public.games order by id limit 1)`. If that game has a link, the foreign key fails. Pick a game without links, and keep the key restrictive (games are never deleted by the app).
- The pgTAP tests run against the developer database, which will hold demo links: assert only on `zz-` fixtures.

### Pitfall 6: Guidelines version 2 touches many places
`p_guidelines_version: 1` or `join_portal(..., 1)` appears in `scripts/demo.mjs`, `tests/integration/helpers.mjs`, `tests/integration/{invite,links,restore,demo}.test.mjs`, `supabase/tests/database/members_access.test.sql` and `members_pseudonym.test.sql`; `guidelines-page.component.spec.ts` asserts `toBe(1)` and "Adding links is not possible yet."; `privacy-page.component.spec.ts` asserts `'Version 1 · Last updated '`. Change them in one plan with the migration. [VERIFIED: grep this session]

### Pitfall 7: Specs outside the feature and rule R3
The architecture check also reads spec files for imports, so catalogue specs cannot import `links/data/links.testing`. The game page and catalogue page specs will need the links API: export `LinksApi`, `LinkCounts` from `links/index.ts` and provide inline fakes there. `game-page.component.spec.ts:86-95` asserts the placeholder headings and text. [VERIFIED: scripts/check-architecture.mjs `checkImports` has no spec exemption]

### Pitfall 8: plpgsql output names collide with columns
`returns table (... title text)` makes `title` a variable and an unqualified `title` "ambiguous" at run time. Use `link_id`, `link_title` in `add_link`, and qualify every column.

### Pitfall 9: Generated types hide nulls
Function result columns are typed non-null (`pseudonym`, `description`, `removed_at`, `removal_reason` can be null). Map rows by hand, as `MembersApi.listAccounts` does with its comment about this.

### Pitfall 10: Lengths differ between browser and database
`maxlength` and Signal Forms count UTF-16 units, `char_length` counts code points [ASSUMED]. The database is the more lenient one, which is fine. Cut a fetched YouTube title to 150 without splitting a surrogate pair.

### Pitfall 11: Running containers and local data
- The portal container on 8080 is an older build; after the guidelines migration its join fails until it is rebuilt (`docker compose up --build --detach --wait`).
- Apply migrations with `npx supabase db push --dry-run`, then `db push`. No `db reset` while accounts exist. `team-mysql-1` is not ours.

### Pitfall 12: Demo links and the demo test
`demo.test.mjs` runs `createDemo` with a random prefix against the same database. Example addresses must include the prefix (`https://example.com/<prefix>/boss-guide`), or the second set is reported "listed". A YouTube example cannot carry a prefix (the id is the key): use `example.com` only. Add the suspended member's link while that account is active (reinstate, add, suspend).

## Code Examples

The SQL below was applied on top of the four existing migrations in a throwaway `postgres:17-alpine` container with a stub `auth` schema, and behaved as described (added, listed, removed with and without id, delete refusals, anon denied, former member). It was not run on the Supabase image; pgTAP must do that. [VERIFIED: probe]

### 1. URL check, key and table

```sql
create function private.url_key(p_url text) returns text
language plpgsql immutable strict parallel safe set search_path = '' as $$
declare
  m text[] := regexp_match(p_url, '^(https?)://([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$', 'i');
  host text; path text; query text; video text;
begin
  if m is null then return p_url; end if;
  host := regexp_replace(lower(m[2]), case when lower(m[1]) = 'http' then ':(80)?$' else ':(443)?$' end, '');
  host := regexp_replace(host, '^www\.', '');
  path := m[3];
  query := coalesce(substr(m[4], 2), '');
  if host = 'youtu.be' then
    video := substring(path from '^/([A-Za-z0-9_-]{11})/?$');
  elsif host in ('youtube.com', 'm.youtube.com') then
    video := case when path ~ '^/watch/?$'
      then substring(query from '(?:^|&)v=([A-Za-z0-9_-]{11})(?:&|$)')
      else substring(path from '^/(?:shorts|live|embed)/([A-Za-z0-9_-]{11})/?$') end;
  end if;
  if video is not null then return 'youtube:' || video; end if;
  select string_agg(part, '&' order by n) into query
    from unnest(string_to_array(query, '&')) with ordinality t(part, n)
    where part <> '' and lower(split_part(part, '=', 1)) !~ '^(utm_.*|si|fbclid|gclid)$';
  return host || regexp_replace(path, '/+$', '') || coalesce('?' || query, '') || coalesce(nullif(m[5], '#'), '');
end $$;

create table private.links (
  id             uuid primary key default gen_random_uuid(),
  game_id        uuid not null references public.games,
  author_id      uuid references auth.users on delete set null,
  url            text not null constraint links_url check (char_length(url) <= 2000 and url !~ '[[:cntrl:]]'
    and url ~* '^https?://([^/?#@:\s\\%<>^|\[\]]+|\[[0-9a-f:.]+\])(:([0-9]{1,4}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5]))?([/?#][^\s\\]*)?$'),
  url_key        text not null generated always as (md5(private.url_key(url))) stored,
  title          text not null constraint links_title check (char_length(title) between 1 and 150),
  type           public.link_type not null,
  language       public.link_language not null,
  tags           text[] not null default '{}' constraint links_tags check (private.tags_ok(tags)),
  description    text constraint links_description check (char_length(description) between 1 and 500),
  created_at     timestamptz not null default now(),
  removed_at     timestamptz,
  removal_reason text,
  constraint links_one_per_game unique (game_id, url_key),
  constraint links_removal check ((removed_at is null) = (removal_reason is null)
    and (removal_reason is null or char_length(removal_reason) between 1 and 200))
);
create index on private.links (author_id);
alter table private.links enable row level security;
revoke all on table private.links from public, anon, authenticated;
```

The key drops the scheme, so `http://x:443` and `https://x` stay different. The port pattern was checked in a read-only query: `65535` passes, `65536` and `99999` are refused; `http://999.999.999.999` still passes although `new URL()` throws on it (Pitfall 2). Keep pgTAP cases for these. `music.youtube.com` and `youtube-nocookie.com` are deliberately separate addresses (UI spec lists `watch`, `youtu.be`, `shorts`, `live`, `embed`, `m.`). Percent-encoded versus Unicode paths, and Unicode versus `xn--` hosts, count as different.

If the normalization rules change later, the stored column must be recomputed by a migration.

### 2. Tags

```sql
create function private.clean_tags(p_tags text[]) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(tag order by first), '{}')
  from (select tag, min(n) as first
        from (select lower(btrim(regexp_replace(normalize(t, NFC), '\s+', ' ', 'g'))) as tag, n
              from unnest(p_tags) with ordinality u(t, n)) s
        where tag <> '' group by tag) d
$$;

create function private.tags_ok(p_tags text[]) returns boolean
language sql immutable strict set search_path = '' as $$
  select cardinality(p_tags) <= 5 and array_position(p_tags, null) is null
    and not exists (select 1 from unnest(p_tags) t where char_length(t) not between 1 and 30 or t ~ ',')
$$;
```
Commas are refused because the edit form joins tags with `, `. Create both before the table.

### 3. Add, with the duplicate race

```sql
create function public.add_link(p_slug text, p_url text, p_title text, p_type public.link_type,
  p_language public.link_language, p_tags text[] default '{}', p_description text default '')
returns table (outcome text, link_id uuid, link_title text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  v_game uuid;
  v_removed timestamptz;
  v_url text := regexp_replace(p_url, '^\s+|\s+$', '', 'g');
  v_title text := btrim(regexp_replace(p_title, '\s+', ' ', 'g'));
  v_description text := nullif(regexp_replace(replace(p_description, E'\r\n', E'\n'), '^\s+|\s+$', '', 'g'), '');
begin
  -- The lock makes a suspension wait for this call, and this call see a finished suspension.
  perform 1 from private.accounts a
    where a.user_id = uid and a.joined_at is not null and a.suspended_at is null for share;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
  select g.id into v_game from public.games g where g.slug = p_slug and g.status = 'approved';
  if not found then raise exception using errcode = 'P0001', message = 'no_such_game'; end if;
  loop
    insert into private.links (game_id, author_id, url, title, type, language, tags, description)
    values (v_game, uid, v_url, v_title, p_type, p_language, private.clean_tags(p_tags), v_description)
    on conflict (game_id, url_key) do nothing
    returning id into link_id;
    if found then outcome := 'added'; link_title := v_title; return next; return; end if;
    select l.id, l.title, l.removed_at into link_id, link_title, v_removed
      from private.links l where l.game_id = v_game and l.url_key = md5(private.url_key(v_url));
    -- Not found: its author deleted it between the two statements, so try again.
    continue when not found;
    outcome := case when v_removed is null then 'listed' else 'removed' end;
    if outcome = 'removed' and not private.is_admin() then link_id := null; link_title := null; end if;
    return next;
    return;
  end loop;
end $$;
```

Observed with two sessions: B's call waits while A's insert is uncommitted, then returns `listed` with A's id; if A rolls back, B returns `added`. No `23505` reaches the client.

### 4. Read and delete

```sql
create function public.game_links(p_slug text)
returns table (id uuid, url text, title text, type public.link_type, language public.link_language,
  tags text[], description text, pseudonym text, created_at timestamptz, removed_at timestamptz, removal_reason text)
language sql stable security definer set search_path = '' as $$
  select l.id, l.url, l.title, l.type, l.language, l.tags, l.description, p.pseudonym,
         l.created_at, l.removed_at, l.removal_reason
  from private.links l
  join public.games g on g.id = l.game_id and g.status = 'approved'
  left join public.profiles p on p.id = l.author_id
  where g.slug = p_slug and (l.removed_at is null or private.is_admin())
  order by l.created_at desc, l.id
$$;

-- inside delete_link, after the member check: one statement decides, so a removal cannot slip in between
delete from private.links l where l.id = p_id and l.author_id = uid and l.removed_at is null;
if not found then
  if exists (select 1 from private.links l where l.id = p_id and l.author_id = uid) then
    raise exception using errcode = 'P0001', message = 'link_removed';
  end if;
  raise exception using errcode = 'P0001', message = 'no_such_link';
end if;
```
`update_link` uses the same `where` and the same two errors. Somebody else's link answers `no_such_link`. Changing a function's result columns later (Phase 4 upvotes) needs `drop function` and new grants.

### 5. Video id and title in the client

```ts
const ID = /^[A-Za-z0-9_-]{11}$/;

export function youtubeVideoId(address: string): string | null {
  let url: URL;
  try { url = new URL(address.trim()); } catch { return null; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./, '');
  const [, first, second] = url.pathname.split('/');
  let id: string | null | undefined = null;
  if (host === 'youtu.be') id = first;
  else if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (first === 'watch') id = url.searchParams.get('v');
    else if (['shorts', 'live', 'embed'].includes(first)) id = second;
  }
  return id && ID.test(id) ? id : null;
}

const watch = `https://www.youtube.com/watch?v=${id}`;
const answer = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watch)}`, {
  credentials: 'omit',
  referrerPolicy: 'no-referrer',
  signal: AbortSignal.any([superseded, AbortSignal.timeout(5_000)]),
});
```

## Changes to existing scripts and checks

| File | Change |
|------|--------|
| `scripts/backup.mjs` | Dump already covers `auth,public,private` (line 47), so links are included. Update comments and wording only |
| `scripts/restore.mjs` | `CLEAR` already truncates every table in `public` and `private`. Add links to the closing count and the warning text. **Do not** add `links` to `EXPECTED` (lines 27-29): backups made before this phase would be refused; the `RESET ALL;` end check already catches cut-off files |
| `tests/integration/restore.test.mjs` | Add a link and a removed link before the backup, add `links` to `rows()`, fix the game deletion (Pitfall 5). `pg_dump` leaves generated columns out and a restore recomputes them (verified with plain `pg_dump`; this test proves it for the CLI dump) |
| `tests/integration/backup.test.mjs` | No change needed (fake dump) |
| `scripts/demo.mjs` | Example links through `add_link` and one `admin_remove_link`; version 2; idempotent (`listed` is fine); prefix in addresses |
| `scripts/stack.mjs`, `scripts/admin.mjs` | No change |
| `scripts/smoke.sh` | Add `render /my-links 'You need to be signed in to see this page.'`; optionally a visitor `rpc/link_counts` check. `render.mjs` already fails if a page loads from a foreign host, which covers D-06 for `/games/elden-ring` |
| `scripts/check-architecture.mjs` | No change: `links/` is picked up as a feature |
| `.github/workflows/ci.yml` | No change: jobs run `supabase test db` and `tests/**/*.test.mjs`. New browser tests must stub YouTube |
| `scripts/browser.mjs` | No helper for `<select>`: set `value` and dispatch `input` and `change` from `browser.js()`. Stub YouTube by wrapping `window.fetch` for URLs starting with `https://www.youtube.com/oembed` |
| `src/app/app.component.ts:54` | Sign-out redirect: add `/my-links` to `path === '/account' \|\| path.startsWith('/admin/')` |
| `src/app/app.routes.ts` | `/my-links` behind `AccessGateComponent` with `data: { access: 'signedIn' }`, lazy from `./links`, title `My links` |
| `src/app/core/database.types.ts` | Regenerate: `npx supabase gen types --lang=typescript > src/app/core/database.types.ts` (README) |
| `README.md`, `CHANGELOG.md`, `package.json` | Demo, backup wording, feature list in the code map, hosted checklist item 7, 0.3.0 |

## State of the Art

Nothing changed against the stack research of Phases 1 and 2. `resource()` and Signal Forms are used as the codebase already uses them.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | YouTube video ids are exactly 11 characters of `[A-Za-z0-9_-]` | Code Examples 1, 5 | Such a video is treated as an ordinary address and gets no title |
| A2 | `supabase db dump --data-only` omits generated columns like plain `pg_dump` | Changes to scripts | Restore fails; caught by the restore test |
| A3 | A native `<select>` filled by `@for` needs `[selected]` on the options, or the edit form shows the first option | Don't Hand-Roll / select field | Edit dialog shows wrong type; cover by a spec |
| A4 | "Show more" can be detected by `scrollHeight > clientHeight` with a `ResizeObserver` (plus `document.fonts.ready`) | UI | Button missing or superfluous; visual check |
| A5 | `maxlength` counts UTF-16 units | Pitfall 10 | Cosmetic difference for emoji |
| A6 | `convert_to` is not immutable, so `sha256` cannot be used in the generated column | Pitfall 1 | None; md5 is used and verified |

## Open Questions (RESOLVED)

1. **`music.youtube.com`** works with oEmbed but the UI spec's list of equal forms does not name it. Recommendation: follow the spec (separate address, no title). Changing it later needs one line in `url_key`, one in the client and a recompute. **RESOLVED:** recommendation adopted in 03-01.
2. **D-12 can be evaded** by adding a meaningless parameter or using an unlisted form. This follows from "all other parameters count". Recommendation: accept; the admin removes it again or suspends. **RESOLVED:** accepted risk T-03-11.
3. **No limit on how many links a member adds** through the API. Recommendation: accept for an invite-only group, record in the threat model. **RESOLVED:** accepted risk T-03-10.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node / npm | build, tests | yes | 22.23.2 / 10.9.8 | none needed |
| Docker | local stack | yes | 29.10.2 | none |
| Supabase CLI | migrations, pgTAP | yes (devDependency) | 3.8.0 | none |
| Local Supabase stack | all database work | yes, running | Postgres 17.12 | none |
| Chrome for tests | Karma, browser tests | yes | `/home/dstaehel/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome` (export `CHROME_BIN`) | none |
| youtube.com from the browser | title fetch | yes | probe 2026-12-28 | member types the title |

`jq` and `gh` are not installed (Phase 2 notes). No missing blocking dependency.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Karma/Jasmine (Angular), pgTAP (`supabase test db`), `node --test` (stack and browser) |
| Config file | `karma.conf.js`, `angular.json`; pgTAP files in `supabase/tests/database/` |
| Quick run command | `npx ng test --watch=false --browsers=ChromeHeadlessNoSandbox --include='**/links/**/*.spec.ts'` or `npx supabase test db supabase/tests/database/links_access.test.sql` |
| Full suite command | `node scripts/check-architecture.mjs && node --test scripts/check-architecture.test.mjs && npm run build && npm run test:ci && npx supabase test db && node --test supabase/functions/invite-member/logic.test.ts && npm run test:stack` |

Run the build before every commit: some template errors appear only there (Phase 2 lesson). `test:stack` serves `dist/`, so it needs a fresh build.

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| LNK-01 | Visitor gets all fields and pseudonym, no user id; rows render, "former member" | pgTAP, unit | `npx supabase test db supabase/tests/database/links_access.test.sql` | Wave 0 |
| LNK-02 | Member adds; anon, joining, suspended refused; input limits, tag cleaning | pgTAP, unit, browser | same; `node --test tests/browser/tutorials.test.mjs` | Wave 0 |
| LNK-03 | Id extraction, stubbed fetch, typed title never overwritten, late answer ignored | unit | Karma quick run | Wave 0 |
| LNK-04 | Accepted and refused address table (scheme, userinfo, spaces, backslash, port, length) | pgTAP | pgTAP quick run | Wave 0 |
| LNK-05 | Variants give `listed`; other game gives `added`; two clients at once give one `added` and one `listed`; removed; deleted frees | pgTAP, integration | `node --test tests/integration/tutorials.test.mjs` | Wave 0 |
| LNK-06 | Owner edits, URL unchanged, others and suspended refused | pgTAP, unit | pgTAP quick run | Wave 0 |
| LNK-07 | Delete own only; removed cannot be deleted | pgTAP | pgTAP quick run | Wave 0 |
| LNK-08/09 | Address read and write, "or" within, "and" between, history state kept | unit | Karma quick run | Wave 0 |
| LNK-10 | `my_links` returns own only, with reason, also suspended | pgTAP, unit | pgTAP quick run | Wave 0 |
| CAT-03 | Counts exclude removed; unknown count leaves text out | pgTAP, unit | both quick runs | Wave 0 (tile spec exists) |
| MOD-04 | Admin removes and restores; member refused; reason hidden from anon and members | pgTAP, unit, browser | pgTAP quick run | Wave 0 |
| D-12 | Removed address cannot be re-added; title hidden from members | pgTAP | pgTAP quick run | Wave 0 |
| REL-03 (kept) | Backup and restore bring back links and removed links | integration | `node --test tests/integration/restore.test.mjs` | exists, extend |

The concurrency case in the integration test can call `add_link` from two signed-in clients with `Promise.all`; assert the set of outcomes.

Manual or visual only (UI spec backstops): 320px and 200% zoom checks of dialog, header, rows and tiles.

### Sampling Rate
- **Per task commit:** the quick run for the layer touched, plus `npm run build` and the architecture check
- **Per wave merge:** `npm run test:ci` and `npx supabase test db`
- **Phase gate:** full suite green, portal container rebuilt, `bash scripts/smoke.sh http://localhost:8080`

### Wave 0 Gaps
- [ ] `supabase/tests/database/links_access.test.sql`
- [ ] `tests/integration/tutorials.test.mjs` (cleanup deletes links first)
- [ ] `tests/browser/tutorials.test.mjs` (stubbed YouTube answer, duplicate path, focus, "Back to games" after filtering)
- [ ] Specs and `links.testing.ts` in `src/app/links/`; specs for select field and text area
- [ ] Update: `members_access.test.sql`, `members_pseudonym.test.sql`, `helpers.mjs`, `demo.test.mjs`, `restore.test.mjs`, game-page, game-tile, catalogue-page, legal, header and app specs
- Framework install: none

## Security Domain

Security enforcement on, ASVS level 1.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | no change | Existing Supabase Auth, invite only |
| V3 Session Management | no change | Existing `SessionService`; reads retry as visitor on a refused session |
| V4 Access Control | yes | `security definer` functions that check member, owner and admin; no table grants |
| V5 Input Validation | yes | Named table checks and normalization in the database; Signal Forms for messages |
| V6 Cryptography | no | md5 is only an index key, not a security control |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| `javascript:` or `data:` URL stored | Tampering, elevation | `links_url` check; Angular also sanitizes `[href]` |
| Stored script in title, description, tag, reason | Tampering | Interpolation only, never `innerHTML` |
| Look-alike or credential URL (`user@host`, IDN) | Spoofing | Refuse userinfo and `%` in the host; show the parsed host (`xn--` stays visible) |
| Opened page controls the portal tab | Tampering | `target="_blank" rel="noopener noreferrer"` |
| Editing or deleting another member's link by id | Elevation | `author_id = auth.uid()` in the same statement |
| Removal reasons or removed links leak | Information disclosure | Filtered in the function by `is_admin()`; counts and tags exclude removed; `add_link` gives members no id or title of a removed link |
| Author user ids or emails leak | Information disclosure | Functions return the pseudonym only |
| Links of unapproved or later hidden games visible | Information disclosure | Every visitor function joins on `status = 'approved'` |
| Removed address re-added, or removal evaded by delete | Tampering | Unique constraint covers removed rows; delete refuses them |
| Write by a member suspended meanwhile | Elevation | Member check with row lock in the same transaction |
| Server error text shown or logged in the client | Information disclosure | `LinksError` carries a problem name only (check violations echo the failing row) |
| Title fetch leaks more than needed | Information disclosure | `credentials: 'omit'`, no referrer, only the canonical video address, only while adding, stated in the privacy notice |
| Mass adding through the API | Denial of service | Accepted (invite only, suspension); see Open Question 3 |
| SQL injection | Tampering | Parameters only, no dynamic SQL |

## Sources

### Primary (HIGH confidence)
- Repository files read this session: `supabase/migrations/*.sql`, `supabase/tests/database/*.sql`, `supabase/config.jsonc`, `scripts/*.mjs`, `scripts/smoke.sh`, `tests/**`, `src/app/**` (core, catalogue, members, shared, legal), `deploy/nginx/default.conf.template`, `public/.htaccess`, `compose.yaml`, `.github/workflows/ci.yml`, `README.md`
- `node_modules/@angular/router` 22.3.4 (`setBrowserUrl`)
- CLI help of `supabase db push`, `supabase test db`, `ng test`
- Probes this session: oEmbed by curl and headless Chrome; throwaway Postgres 17 containers for the schema draft, duplicate race, index size and data dump (removed afterwards)

### Secondary (MEDIUM confidence)
- `.planning/research/` and `.claude/CLAUDE.md` guidance on grants and functions

### Tertiary (LOW confidence)
- Items in the Assumptions Log

No external documentation lookup provider was configured; none was needed for library APIs already in use. YouTube's oEmbed behaviour is observed, not documented here.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, nothing new
- Architecture: HIGH, follows existing patterns; SQL draft run on plain Postgres
- Pitfalls: HIGH, mostly reproduced or read in the code

**Research date:** 2026-12-28
**Valid until:** 2027-01-27 (the oEmbed behaviour may change without notice)
