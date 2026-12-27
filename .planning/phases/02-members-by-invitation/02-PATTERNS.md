# Phase 2: Members by Invitation - Pattern Map

**Mapped:** 2026-12-27
**Analog sources:** git-tracked files only

File names under `account/`, `members/` and `legal/` below the folder level are suggestions; CONTEXT, RESEARCH and UI-SPEC fix only the folders. "exact" = same role and data flow, "role" = same role only, "partial" = only parts carry over.

## File Classification

### Database, function, scripts

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `supabase/migrations/<ts>_members.sql` (new) | migration | CRUD | `supabase/migrations/20261227120000_games.sql` | role (no RPC, trigger or private schema yet) |
| `supabase/tests/database/members_access.test.sql`, `members_pseudonym.test.sql` (new) | test | CRUD | `supabase/tests/database/games_access.test.sql` | exact |
| `supabase/config.jsonc` | config | - | itself (lines 206, 212, 263, 272) | - |
| `supabase/functions/invite-member/index.ts` (new) | controller | request-response | none | **none** |
| `.../invite-member/logic.ts` (new) | utility | transform | `src/app/catalogue/model/filter-games.ts` (pure functions) | partial |
| `.../invite-member/logic.test.ts` (new) | test | transform | `scripts/check-architecture.test.mjs` (`node:test`) | role |
| `.../invite-member/deno.json` (new) | config | - | none | **none** |
| `scripts/admin.mjs` (new) | script | request-response | `scripts/render.mjs` (ESM script shape) | partial |
| `scripts/backup.mjs`, `scripts/restore.mjs` (new) | script | file-I/O, batch | `scripts/render.mjs` (spawn, temp files, cleanup) | partial |
| `scripts/smoke.sh` | test | request-response | itself | - |
| `tests/integration/helpers.mjs`, `invite.test.mjs`, `recovery.test.mjs`, `restore.test.mjs` (new) | test | request-response | none against a running stack; `node:test` layout from `scripts/check-architecture.test.mjs` | partial |

### Angular

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `src/app/core/supabase.service.ts` + spec | service | request-response | itself | - |
| `src/app/core/app-config.ts` + spec (new) | service | file-I/O | `supabase.service.ts` lines 19-38 | exact |
| `src/app/core/session.service.ts` + spec, `session.testing.ts` (new) | store | event-driven | `supabase.service.ts`; `catalogue/data/game.store.ts`; `games.testing.ts` (fake) | partial |
| `src/app/core/database.types.ts` | model | - | generated (README "Database") | - |
| `src/app/account/index.ts`, `members/index.ts`, `legal/index.ts` (new) | route | - | `src/app/catalogue/index.ts` | exact |
| `src/app/account/data/*.api.ts`, `members/data/members.api.ts` + specs (new) | service | CRUD | `catalogue/data/games.api.ts` + spec | role (reads only so far) |
| `members/data/member.store.ts` (new) | store | CRUD | `catalogue/data/game.store.ts` | exact for reading |
| `account/pages/` sign-in, join, new-password, account (new) | component | request-response | `catalogue/pages/game-page/`, `catalogue-page/` | partial (no form exists) |
| `members/pages/members-page/` (new) | component | CRUD | `catalogue/pages/catalogue-page/` | role |
| `members/components/` member-row, link-dialog, confirm dialogs (new) | component | event-driven | `catalogue/components/filter-group/filter-group.component.ts` | role |
| `legal/pages/` guidelines, privacy (new) | component | static | `not-found/not-found.component.ts` | partial |
| `shared/ui/button/*` | component | - | itself | - |
| `shared/ui/input-field/*` | component | event-driven | itself | - |
| `shared/ui/checkbox/*` + spec (new) | component | event-driven | `shared/ui/input-field/` | role |
| `shared/ui/notice/*` + spec (new) | component | static | `shared/ui/status-message/` | role |
| `shared/ui/dialog/*` + spec (new) | component | event-driven | none (`<dialog>` is new); `tile-frame` for projection slots | **none** |
| `src/app/app-header.component.ts` + spec (new, shell) | component | event-driven | `app.component.{html,scss}` | partial |
| `app.component.{ts,html,scss,spec.ts}` | component | - | itself | - |
| `app.routes.ts` | route | - | itself | - |
| `src/styles.scss`, `src/styles/tokens.scss` | config | - | themselves | - |

### Deployment and repository

`Dockerfile`, `compose.yaml`, `deploy/nginx/default.conf.template`, `public/config.json` (add `privacyContact`); `.github/workflows/ci.yml` (integration job); `.gitignore`, `.dockerignore` (add `backups/`); `package.json` (`admin`, `backup`, `restore` scripts); `README.md`. Each is its own analog. `supabase/functions/.env` is already ignored by `.gitignore` line 45 (`.env*`).

## Module rules every Angular file must pass (`scripts/check-architecture.mjs`)

Lines 5-10 state R1 to R6. Consequences for this phase:
- R5 (lines 249-263): no `input`, `select` or `textarea` outside `shared/ui/`. Read-only email, the link field and the reason field must be `app-input-field`. Every `<button>` needs `appButton` or `appFilterButton`.
- R4 (lines 22-23): no literal colour or length in component styles, including `2px` and media queries. Add tokens and use `@include wide`.
- R1: `shared/ui/` imports no `core/`, router or Supabase.
- R2, R3: `core/` imports no feature; shell reaches a feature only through `index.ts`. `app-header.component.ts` directly in `src/app/` counts as shell (lines 140-145).
- Style budget (`angular.json`, `anyComponentStyle`): warning 2 kB, error 4 kB.
- Path aliases: `@core/*`, `@shared/*` (`tsconfig.json`).

## Pattern Assignments: database

### `supabase/migrations/<ts>_members.sql`

**Analog:** `supabase/migrations/20261227120000_games.sql`. The SQL itself is in RESEARCH "Code Examples"; take header comment, constraint style and grant order from the analog.

Header and defaults (lines 1-4):
```sql
-- The game catalogue: table, access rule and the 15 starting games.
-- The browser talks to the Data API directly, so these grants and the policy are the security boundary.

alter default privileges for role postgres revoke execute on functions from public;
```
Table access, always in this order (lines 35-41):
```sql
alter table public.games enable row level security;
revoke all on table public.games from anon, authenticated;
grant select on table public.games to anon, authenticated;

create policy "Anyone can read approved games"
  on public.games for select to anon, authenticated
  using (status = 'approved');
```
Named constraints with a reason in a comment: lines 27-32. A new migration; do not edit the games file.

No analog for: `security definer` functions, `private` schema, triggers on `auth.users`, the auth hook. Use RESEARCH Patterns 1-3.

### `supabase/tests/database/members_*.test.sql`

**Analog:** `games_access.test.sql`.

Frame (lines 4-6, 150-151):
```sql
begin;
create extension if not exists pgtap with schema extensions;
select plan(25);
...
select * from finish();
rollback;
```
Role switch and negative assertion (lines 54-67):
```sql
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}';
...
select throws_ok(
  $$insert into public.games (slug, name, provider, provider_id, status)
    values ('zz-user', 'zz user', 'wikidata', 'Q900000005', 'approved')$$,
  '42501', null, 'authenticated cannot add a game'
);
```
Also copy: `table_privs_are` and the column privilege check (lines 20-28), the `zz-` fixture prefix (lines 8-12), and the closing check that fixtures really exist (lines 142-148). `games_seed.test.sql` must keep passing unchanged.

New here: fixtures are `insert into auth.users (instance_id, id, aud, role, email)` (RESEARCH "Test techniques"). `plan(n)` must equal the assertion count.

## Pattern Assignments: core

### `core/supabase.service.ts` (modify) and `core/app-config.ts` (new)

**Analog:** `core/supabase.service.ts`.

Memoised load that forgets failures (lines 19-26), to reuse for the config loader:
```typescript
getClient(signal?: AbortSignal): Promise<SupabaseClient<Database>> {
  this.client ??= this.create(signal).catch((error: unknown) => {
    // Forget the failure, so that the next call tries again.
    this.client = undefined;
    throw error;
  });
  return this.client;
}
```
Config fetch and validation, moves to `app-config.ts` (lines 29-36):
```typescript
const response = await fetch('config.json', { cache: 'no-store', signal });
if (!response.ok) {
  throw new Error(`config.json could not be loaded: status ${response.status}`);
}
const config = (await response.json()) as Partial<AppConfig>;
if (!config.supabaseUrl || !config.supabasePublishableKey) {
  throw new Error('config.json needs supabaseUrl and supabasePublishableKey');
}
```
Changes: line 2 static import becomes `import type` plus `await import('@supabase/supabase-js')`; add `auth: { storageKey: 'gametutor-auth' }` at line 37. An empty `privacyContact` must not throw.

**Spec analog:** `supabase.service.spec.ts` lines 6-18 (`answer()` helper, `spyOn(window, 'fetch')`), lines 51-65 (abort through signal).

### `core/session.service.ts` (new)

No service with auth state exists. Take `@Injectable({ providedIn: 'root' })` and `private readonly x = inject(X)` from `games.api.ts` lines 12-15. State lives in signals. Behaviour: RESEARCH Pattern 6. Provide a `FakeSessionService` in `core/session.testing.ts` shaped like `FakeGamesApi` (below).

## Pattern Assignments: feature data

### `members/data/members.api.ts`, `account/data/*.api.ts`

**Analog:** `catalogue/data/games.api.ts`.

Imports and deadline token (lines 1-10):
```typescript
import { inject, Injectable, InjectionToken } from '@angular/core';

import { SupabaseService } from '@core/supabase.service';
import { Game } from '../model/game';

/** One deadline for settings and query together. */
export const GAMES_TIMEOUT_MS = new InjectionToken<number>('GAMES_TIMEOUT_MS', {
  providedIn: 'root',
  factory: () => 10_000,
});
```
Call shape (lines 17-43): combine signals, get client, `.abortSignal(signal).retry(false).throwOnError()`, map snake_case rows to camelCase model. Replace `.from(...)` with `.rpc(...)`; `functions.invoke` has no analog.
```typescript
const signal = AbortSignal.any([abortSignal, AbortSignal.timeout(this.timeoutMs)]);
const client = await this.supabase.getClient(signal);
```
Error mapping by `error.code` has no analog: use the RESEARCH "Error mapping" table. Do not import auth-js error classes statically.

### `members/data/member.store.ts`

**Analog:** `catalogue/data/game.store.ts` lines 6-13:
```typescript
@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly api = inject(GamesApi);

  readonly games = resource({
    loader: ({ abortSignal }) => this.api.listGames(abortSignal),
  });
}
```
Difference: member data is private. A root-provided resource would outlive sign-out; scope it to the page or clear it on account change.

### API specs and fakes

`games.api.spec.ts` lines 36-58: a real supabase-js client with a fake `fetch`, `persistSession: false`, unique `storageKey`. Reuse for RPC and error-code tests.

`games.testing.ts` lines 76-99, the component-test fake:
```typescript
export class FakeGamesApi {
  calls = 0;
  private next: () => Promise<Game[]> = () => Promise.resolve(EXAMPLE_GAMES);
  answer(games: Game[]): void { this.next = () => Promise.resolve(games); }
  fail(error = new Error('the database does not answer')): void { this.next = () => Promise.reject(error); }
  wait(): void { this.next = () => new Promise<Game[]>(() => undefined); }
  listGames(): Promise<Game[]> { this.calls++; return this.next(); }
}
```
(condensed; keep it in `*.testing.ts`)

## Pattern Assignments: pages and routes

### `account/index.ts`, `members/index.ts`, `legal/index.ts`, `app.routes.ts`

`catalogue/index.ts` lines 1-9:
```typescript
import { Routes } from '@angular/router';
...
export const CATALOGUE_ROUTES: Routes = [
  { path: '', component: CataloguePageComponent, title: 'Games' },
  { path: ':slug', component: GamePageComponent },
];
```
`app.routes.ts` line 5: `{ path: 'games', loadChildren: () => import('./catalogue').then((m) => m.CATALOGUE_ROUTES) },`. New routes go before `**` (lines 6-10). `/admin/members` loads from `./members`. Titles get the app name from `core/title.strategy.ts`.

### Pages

**Imports and component head:** `catalogue-page.component.ts` lines 36-48 (OnPush, explicit `imports`, `templateUrl`, `styleUrl`).

**Loading, error, empty** (`catalogue-page.component.html` lines 2-13), for members and account:
```html
@if (games.isLoading()) {
  <app-status-message kind="loading" text="Loading games…" />
} @else if (games.error()) {
  <app-status-message kind="error" heading="Games can't be loaded" text="...">
    <button appButton variant="primary" type="button" (click)="reload()">Reload games</button>
  </app-status-message>
} @else if (!games.value()?.length) {
```
**Technical error to console only** (`catalogue-page.component.ts` lines 74-81):
```typescript
effect(() => {
  const error = this.games.error();
  if (error) {
    console.error(error);
  }
});
```
Never log a token or a link.

**Focus when a button disappears** (lines 109-113): focus the `viewChild` heading (`<h1 #heading tabindex="-1">`) before `reload()`. `game-page.component.ts` lines 56-61 show `afterRenderEffect` for focus after a re-render (join step 1 to step 2, dialog opener gone).

**Title set by the page** (join: two titles on one path), `game-page.component.ts` lines 62-67:
```typescript
const title = inject(Title);
effect(() => {
  ...
  title.setTitle(withAppName(game === null ? 'Game not found' : (game?.name ?? 'Game')));
});
```
**Route data into signals:** `toSignal(inject(ActivatedRoute).paramMap, { requireSync: true })` (`game-page.component.ts` line 34); for the token use the `fragment` the same way.

**Refusal and link-problem boxes:** `not-found.component.ts` lines 8-23:
```typescript
<app-status-message kind="empty" icon="search" heading="Page not found"
  text="There is no page at this address." [headingLevel]="1">
  <a appButton variant="primary" routerLink="/games">Back to games</a>
</app-status-message>
```
Gap: UI-SPEC wants focus on the `h1` of a link problem, and `status-message.component.html` renders `h1` without `tabindex`. Extend the component or set it from the page.

**Page layout styles:** `catalogue-page.component.scss` lines 1-13 (`:host` column with token gap, `h1 { margin: 0; }`). The `.form` and `.prose` classes are global, in `src/styles.scss`, next to `.visually-hidden` (lines 54-65).

**Forms:** no analog. No `<form>`, no Signal Forms, no submit handling exists. Follow UI-SPEC "Forms" and RESEARCH. `app-input-field` is value/`valueChange` based; whether it implements `FormValueControl` (and checkbox `FormCheckboxControl`) is a planner decision to make once for all forms.

## Pattern Assignments: shared UI

### Button (modify)

`button.component.ts` lines 4-13: attribute selector, `host: { '[class.primary]': ... }`, `variant` input. Add `'danger'` to the union and a `[class.danger]`.

`button.component.scss` lines 45-53, the "last wins" disabled block; add `:host([aria-disabled='true'])` to this selector list and keep it last:
```scss
:host(:disabled),
:host(.primary:disabled) {
  background: var(--color-surface);
  border-color: var(--color-border);
  box-shadow: none;
  color: var(--color-text-muted);
  transform: none;
  cursor: default;
}
```
`aria-disabled` does not block clicks: each caller ignores repeat submits. Pushed-in current state: copy `filter-button.component.scss` lines 26-37 (`[aria-current='page']` gets accent border, `box-shadow: none`, `translate(var(--push), var(--push))`, no accent fill).

### Input field (modify) and Checkbox (new)

**Analog:** `input-field.component.ts`.

Unique id and label (lines 3, 10-11, 32-36):
```typescript
let lastId = 0;
...
  template: `
    <label [for]="id">{{ label() }}</label>
...
  protected readonly id = `app-input-field-${++lastId}`;
  protected typed(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
```
Signal inputs and one output (lines 25-30). Bind new attributes like line 17: `[attr.placeholder]="placeholder() || null"`. Extend the `type` union at line 26. `focus()` needs a `viewChild` on the input (none yet; `catalogue-page.component.ts` lines 122-124 reaches in with `querySelector('input')`, which keeps working).

Styles: `input-field.component.scss` lines 1-13 (column, `--space-xs`, bold label), lines 31-45 (field). Add danger border on `[aria-invalid='true']`.

**Spec:** `input-field.component.spec.ts` lines 6-19 (inline `HostComponent`), lines 32-40 (label connected to control), lines 63-71 (computed size and border). Existing assertions must still pass.

### Notice (new)

`status-message.component.ts` lines 7-24 (host bindings lines 11-14) and `.scss` lines 13-19:
```scss
:host(.error) {
  border-color: var(--color-danger);
  app-icon { color: var(--color-danger); }
}
```
Differences: the notice sets no role, is left-aligned, padding `--space-md`, heading is bold text, not `h2`.

### Dialog (new)

No analog for `<dialog>`/`showModal()`, `open` effect, or focus return. Reusable parts: hard shadow and border via `@include hard-edge` (`_mixins.scss` lines 6-10); `aria-labelledby` with a counter id (`filter-group.component.ts` lines 14 and 69); named projection slots (`tile-frame.component.ts` lines 10-13, `<ng-content select="[tileBand]" />`). Karma runs real Chrome, so `showModal()` can be tested directly.

## Pattern Assignments: shell

### `app-header.component.ts` (new), `app.component.*`

Move from `app.component.html` lines 3-8 (wordmark) and `app.component.scss` lines 11-30 (`header`, `.wordmark`), plus the `header` part of the `@include wide` block (lines 54-60). `height` (line 14) becomes `min-height`. `app.component.html` lines 14-16 is the footer that gains the Legal nav.

`app.component.ts` lines 36-42 moves focus to main on every path change. Replacing only the fragment does not (path split at line 24), which the join page relies on. Sign-out "focus moves to main" needs its own call when the path stays.

## Pattern Assignments: scripts, function, deployment

### `scripts/admin.mjs`, `backup.mjs`, `restore.mjs`

**Analog:** `scripts/render.mjs`: usage comment at top (lines 1-9), `node:` imports only (lines 10-15), single try/catch printing one line and setting `process.exitCode` (lines 33-40), temp dir with `try/finally` cleanup (`mkdtempSync` / `rmSync`). Commands and SQL: RESEARCH Patterns 7 and 8. No analog for confirmation prompts, `umask`, or reading keys from `supabase status -o env`.

### `supabase/functions/invite-member/`

No Deno or Edge Function code exists. Use the RESEARCH "Function" example. `logic.ts` stays import-free. Note: `tsconfig` covers `src/` only, so nothing type-checks this folder.

### `logic.test.ts`, `tests/integration/*.test.mjs`

`check-architecture.test.mjs` lines 1-12 (`node:assert/strict`, `node:test`, intent comment), lines 13-29 (helper with `try/finally` cleanup), lines 191-200 (table-driven cases):
```javascript
for (const [rule, what, file, content, line] of BREAKING) {
  test(`${rule} reports ${what}`, () => { ... });
}
```

### `scripts/smoke.sh`

Helpers: `pass`/`fail` (lines 23-24), `request` (lines 26-35), `json` (lines 37-43). Config check to extend for `privacyContact` (lines 79-90); sign-up check (lines 136-141); page renders (lines 148-153):
```bash
render() { node "$(dirname "$0")/render.mjs" "$base$1" "$2" || failed=1; }
render /games 'Elden Ring'
```
Pitfall: the new footer puts "User guidelines" and "Privacy notice" on every page, so those strings would pass even on "Page not found". Expect body-only text for `/guidelines` and `/privacy`.

### `privacyContact` through the three front ends

- `deploy/nginx/default.conf.template` line 17: `return 200 '{"supabaseUrl":"${SUPABASE_URL}","supabasePublishableKey":"${SUPABASE_PUBLISHABLE_KEY}"}';`
- `compose.yaml` lines 16-19: `SUPABASE_URL: ${SUPABASE_URL:-http://127.0.0.1:54321}`; add `PRIVACY_CONTACT: ${PRIVACY_CONTACT:-}`
- `Dockerfile` after line 14: add `ENV PRIVACY_CONTACT=""` (unset variable stops nginx, RESEARCH pitfall 9)
- `public/config.json`: add `"privacyContact": ""`; `README.md` "Web host" step 2 names two values today

### `.github/workflows/ci.yml`

Copy the `database-tests` job (lines 34-49): checkout with `persist-credentials: false`, Node 26, `npm ci`, `timeout-minutes: 15`; replace the two run steps with `supabase start -x ...` and `node --test`. `build-and-test` (lines 26-32) shows where `node --test` for function logic fits.

## Existing Specs and Checks That Will Break or Need Care

| File | Test / lines | Why |
|---|---|---|
| `src/app/app.component.spec.ts` | "leads from the wordmark to the games", lines 36-42 | expects exactly one `header a` |
| same | "credits Wikidata in the footer", lines 44-51 | exact footer text; `footer.querySelector('a')` becomes a legal link |
| same | all three `describe` blocks, lines 12-15, 60-73, 143-157 | the header injects `SessionService`; provide a fake so tests do not depend on `localStorage`. `header a` at line 84 takes the first link, so keep the wordmark first |
| `src/app/core/supabase.service.spec.ts` | lines 20-66 | `fetch` count and config error messages move with the config split |
| `scripts/smoke.sh` | render lines | see pitfall above |

`not-found`, catalogue, button and input-field specs should stay green. `appConfig` tests stub `SupabaseService` to reject (`app.component.spec.ts` lines 149-152); the session code must tolerate that.

## Shared Patterns

| Concern | Source | Apply to |
|---|---|---|
| Grants and RLS | games migration lines 35-41; functions: explicit `revoke` then `grant` (RESEARCH) | every table and function |
| 10 s deadline, no retry | `games.api.ts` lines 6-10, 18-25 | all API services |
| Fixed UI copy, raw error to console | `catalogue-page.component.ts` lines 74-81 | all pages; no tokens or keys |
| Status boxes and roles | `status-message.component.ts` lines 11-14 | loading, error, empty, refusal |
| Doc comment on each class, comments say why | `supabase.service.ts` lines 11-14 | all new files |
| Component test rendering with zone.js | `catalogue-page.component.spec.ts` lines 24-30 (`detectChanges`, `whenStable`, `detectChanges`) | all page specs |
| Cosmetic access only | database enforces | pages show messages in place; no redirecting guard (UI-SPEC "Routes and Access") |

## No Analog Found

| Item | Use instead |
|---|---|
| Edge Function and `deno.json` | RESEARCH "Function" |
| `security definer` RPCs, private schema, `auth.users` triggers, send-email hook | RESEARCH "Code Examples", Patterns 1-3 |
| Auth calls, session state, `functions.invoke` | RESEARCH Patterns 5-6 |
| Forms, validation, submit and pending states | UI-SPEC "Interaction and Accessibility Contracts" |
| Native dialog, clipboard | UI-SPEC "New", "Link dialog" |
| Backup, restore, first-admin commands | RESEARCH Patterns 7-8 |
| Integration tests against a running stack | RESEARCH "Validation Architecture" |
| Long static prose pages | UI-SPEC "Guidelines and privacy" |
