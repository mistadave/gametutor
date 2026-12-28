# Phase 3: Tutorial Links - Pattern Map

**Mapped:** 2026-12-28
**Analogs found:** all files except the YouTube fetch and video id/tags helpers (see "No Analog Found")

All analog paths are git-tracked. Paths without a prefix are relative to the repository root. `links/` does not exist yet.
SQL drafts for the table, `url_key`, tags, `add_link`, `game_links` and delete are in `03-RESEARCH.md` "Code Examples"; they are not repeated here.

## File Classification

### Database

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `supabase/migrations/<new>_links*.sql` (one per slice) | migration | CRUD | `supabase/migrations/20261228100000_members.sql`, `20261228110000_member_admin.sql` | exact |
| `supabase/migrations/<new>_guidelines_v2.sql` | migration | CRUD | `join_portal` in `20261228100000_members.sql:77-95` | exact |
| `supabase/tests/database/links_access.test.sql` | test | CRUD | `members_access.test.sql`, `members_admin.test.sql` | exact |
| `supabase/tests/database/members_access.test.sql`, `members_pseudonym.test.sql` (mod) | test | CRUD | self | - |
| `src/app/core/database.types.ts` (regenerate) | model | - | generated | - |

### Feature `src/app/links/`

| New File | Role | Data Flow | Closest Analog (under `src/app/`) | Match |
|---|---|---|---|---|
| `index.ts` | config | - | `account/index.ts` | exact |
| `data/links.api.ts` | service | CRUD | `members/data/members.api.ts` (+ retry from `catalogue/data/games.api.ts`) | exact |
| `data/links.api.spec.ts` | test | CRUD | `members/data/members.api.spec.ts` | exact |
| `data/link-counts.ts` | store | request-response | `catalogue/data/game.store.ts` | exact |
| `data/youtube.api.ts` (+spec) | service | request-response | none | - |
| `data/links.testing.ts` | test utility | - | `members/data/members.testing.ts` | exact |
| `model/link.ts` | model | transform | `catalogue/model/genres.ts`, `members/model/account.ts` | role |
| `model/filter-links.ts` (+spec) | utility | transform | `catalogue/model/filter-games.ts` | exact |
| `model/youtube.ts`, `model/tags.ts` (+specs) | utility | transform | `members/model/portal-link.ts` (shape only) | partial |
| `components/tutorials-section/` | component | CRUD | `members/pages/members-page/` + `catalogue/pages/catalogue-page/` | exact |
| `components/link-row/` | component | request-response | `members/components/account-row/` | exact |
| `components/link-form-dialog/` | component | CRUD | `members/components/suspend-dialog/` | role |
| `components/remove-link-dialog/` | component | CRUD | `members/components/suspend-dialog/` | exact |
| `components/delete-link-dialog/` | component | CRUD | `members/components/remove-invite-dialog/` | exact |
| `pages/my-links-page/` | component (page) | CRUD | `members/pages/members-page/` | exact |

### Shared UI and existing files

| File | Role | Closest Analog | Match |
|---|---|---|---|
| `shared/ui/select-field/`, `shared/ui/text-area/` (new, +specs) | component | `shared/ui/input-field/` | exact |
| `shared/ui/filter-group/` (moved from `catalogue/components/filter-group/`, spec too) | component | self; update import in `catalogue-page.component.ts` | - |
| `shared/ui/input-field/input-field.component.ts` (`'url'`), `shared/ui/icon/icons.ts` | component | self | - |
| `catalogue/pages/game-page/*`, `catalogue/pages/catalogue-page/*`, `catalogue/components/game-tile/*` (mod) | component | self | - |
| `app.routes.ts`, `app-header.component.html`, `app.component.ts` (mod, +specs) | route/component | `account` and `admin/members` entries | exact |
| `core/guidelines.ts`, `legal/pages/*` (+specs) | config/component | self | - |
| `core/` refused-session retry helper (optional) | utility | `catalogue/data/games.api.ts:21-33` | exact |

### Tests and scripts

| File | Role | Closest Analog | Match |
|---|---|---|---|
| `tests/integration/tutorials.test.mjs` (NOT `links.test.mjs`, which exists for invite links) | test | `tests/integration/demo.test.mjs`, `helpers.mjs` | role |
| `tests/browser/tutorials.test.mjs` | test | `tests/browser/invite.test.mjs` | exact |
| `tests/integration/{helpers,invite.test,links.test,restore.test,demo.test}.mjs` (mod) | test | self | - |
| `scripts/{demo,backup,restore}.mjs`, `scripts/smoke.sh` (mod) | script | self | - |
| `README.md`, `CHANGELOG.md`, `package.json`, `package-lock.json` | docs/config | self | - |

---

## Pattern Assignments

### Migrations

**Analog:** `supabase/migrations/20261228100000_members.sql`, `20261228110000_member_admin.sql`. Never edit an applied migration.

Header comment first, then RLS and revoke (members 30-33):
```sql
alter table private.accounts enable row level security;
revoke all on public.profiles, private.accounts, private.pseudonym_claims from public, anon, authenticated;
```

Admin function (member_admin 172-188). Copy for `admin_remove_link` (same reason cleaning and error codes) and `admin_restore_link`:
```sql
create function public.admin_suspend(p_user uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare reason text;
begin
  if not private.is_admin() then
    raise exception using errcode = '42501', message = 'not_admin';
  end if;
  reason := btrim(regexp_replace(p_reason, '\s+', ' ', 'g'));
  if reason is null or char_length(reason) not between 1 and 200 then
    raise exception using errcode = '23514', message = 'invalid_reason';
  end if;
  update private.accounts set suspended_at = now(), suspension_reason = reason
   where user_id = p_user and joined_at is not null and role <> 'admin';
  if not found then
    raise exception using errcode = 'P0001', message = 'no_such_member';
  end if;
end $$;
```

Member write guard with row lock (members 99-103; research asks for `for share`):
```sql
declare uid uuid := (select auth.uid()); ...
begin
  perform 1 from private.accounts
    where user_id = uid and joined_at is not null and suspended_at is null for update;
  if not found then raise exception using errcode = '42501', message = 'not_allowed'; end if;
```

Grants, at the end of every migration (members 126-132):
```sql
revoke all on function public.join_portal(text, integer), public.change_pseudonym(text), public.my_account(),
  public.set_admin(uuid) from public, anon, authenticated, service_role;
grant execute on function public.join_portal(text, integer), public.change_pseudonym(text), public.my_account()
  to authenticated;
```
Private helpers are revoked the same way (128-129). `game_links` and `link_counts` are the first functions granted to `anon`.

Guidelines v2: `create or replace` of members 77-95, changing only line 85 `is distinct from 1` to `2`.

### pgTAP

**Analogs:** `members_access.test.sql`, `members_admin.test.sql`. Frame: `begin; create extension if not exists pgtap with schema extensions; select plan(N);` ... rollback. Fixtures are `auth.users` rows with fixed UUIDs and `zz-` names (use a new hex prefix, e.g. `c1..`).

Impersonation and refusal matrix (members_admin):
```sql
create temporary table admin_operations (name text, statement text);
insert into admin_operations values ('list', $$select * from public.admin_list_accounts()$$), ...;
grant select on admin_operations to anon, authenticated;

set local role anon;
select throws_ok(statement, '42501', null, 'a visitor cannot ' || name) from admin_operations;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select throws_ok(statement, '42501', 'not_admin', 'a joining account cannot ' || name) from admin_operations;
```
Table rights: `select table_privs_are('private', 'accounts', 'anon', array[]::text[], '...')` and the RLS `relrowsecurity` check (members_access).

Must change: the two function lists at `members_access.test.sql:45-58` ("anon can call no function", "exactly seven functions"), and every `join_portal(..., 1)` in the two member test files.

---

### `links/data/links.api.ts`

**Analog:** `src/app/members/data/members.api.ts`

Imports and error type (lines 1-34):
```ts
import { inject, Injectable } from '@angular/core';
import { withDeadline } from '@core/deadline';
import { SupabaseService } from '@core/supabase.service';

type Client = Awaited<ReturnType<SupabaseService['getClient']>>;

/** Carries the problem name only: what the server said stays out of the console and the page. */
export class MembersError extends Error {
  constructor(readonly problem: MembersProblem) { super(problem); this.name = 'MembersError'; }
}
export function problemOf(error: unknown): MembersProblem {
  return error instanceof MembersError ? error.problem : 'unreachable';
}
```
`NOT_ANSWERED` (line 22) is the same sentence the UI spec requires; the links feature needs its own constant (R3 forbids importing it from `members`).

Refusal mapping (lines 37-42). For links: `42501`/401, `P0001` `no_such_game`/`no_such_link`/`link_removed`, `23514` with `links_url` in the message:
```ts
function refusal(error: { code: string; message: string }, status: number): MembersProblem {
  if (status === 401 || error.code === '42501') return 'notAdmin';
  if (error.code === 'P0001' && error.message === 'no_such_member') return 'noSuchMember';
  return 'unreachable';
}
```

Call wrapper (lines 123-141), used as `client.rpc(name, args).abortSignal(signal).retry(false)`:
```ts
const deadline = AbortSignal.timeout(10_000);
const signal = abortSignal ? AbortSignal.any([abortSignal, deadline]) : deadline;
try {
  const { data, error, status } = await withDeadline(
    this.supabase.getClient(signal).then((client) => request(client, signal)),
  );
  if (error) throw new MembersError(refusal(error, status));
  return data;
} catch (error) {
  throw error instanceof MembersError ? error : new MembersError('unreachable');
}
```
Map rows by hand (lines 63-74); the generated types wrongly call nullable columns non-null.

Visitor reads (`game_links`, `link_counts`) need the stale-session retry, `catalogue/data/games.api.ts:27-33`:
```ts
const storedSession = readStoredSession();
let result = await query();
if (result.status === 401 && storedSession !== null) {
  forgetStoredSession(storedSession);
  signal.throwIfAborted();
  result = await query();
}
```
Both functions come from `@core/session.service`.

**Spec:** `members.api.spec.ts` builds a real `createClient` with a `fetch` spy and provides `{ provide: SupabaseService, useValue: { getClient: () => Promise.resolve(client) } }`; use a unique `storageKey` per client.

### `links/data/link-counts.ts`

**Analog:** `catalogue/data/game.store.ts`
```ts
@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly api = inject(GamesApi);
  readonly games = resource({ loader: ({ abortSignal }) => this.api.listGames(abortSignal) });
}
```
Add `refresh()`. Keep it separate from `GameStore` (the catalogue shows a loading box on every games reload).

### `links/data/links.testing.ts`

**Analog:** `members/data/members.testing.ts`. A factory with `Partial<>` overrides (`account(part)`), plus a fake class with `calls: string[][]`, `answer*`, `fail*(problem)`, `hold*()` (returns the function that resolves). Catalogue specs may not import this file (R3); they provide inline fakes for `LinksApi` / `LinkCounts` exported by `links/index.ts`.

### `links/model/filter-links.ts`

**Analog:** `catalogue/model/filter-games.ts:207-235`
```ts
export const offeredGenres = (games: Game[], filter: GameFilter): GenreInfo[] => {
  const offered = new Set([...games.flatMap(genresOf), ...filter.genres]);
  return GENRES.filter((genre) => offered.has(genre.value));
};

export const readFilter = (params: ParamMap): GameFilter => ({
  q: params.get('q') ?? '',
  genres: Constants.public.Enums.genre.filter((genre) => params.getAll('genre').includes(genre)),
  ...
});

export const toQueryParams = ({ q, genres, platforms }: GameFilter): Params => ({
  q: q || null,
  genre: genres.length ? genres : null,
  platform: platforms.length ? platforms : null,
});
```
Imports: `import type { ParamMap, Params } from '@angular/router';`, `Constants` from `@core/database.types`. Keys `type`, `language`.

### `links/components/tutorials-section/` (filters, list)

**Analog:** `catalogue/pages/catalogue-page/catalogue-page.component.{ts,html,scss}`

State from the address (ts 57-76):
```ts
private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
protected readonly filter = computed(() => readFilter(this.params()));
```
Toggle and write (ts 39-41, 91-118). The links version **must add the history `state`** from research Pitfall 3:
```ts
const toggle = <T extends string>(all: readonly T[], selected: readonly T[], value: string): T[] =>
  all.filter((item) => selected.includes(item) !== (item === value));

void this.router.navigate([], {
  relativeTo: this.route,
  queryParams: toQueryParams({ ...this.filter(), ...part }),
  replaceUrl: true,
  scroll: 'manual',
});
```
Disappearing button keeps focus (ts `keepFocus`, 122-128): if the pressed value is not offered by the data, focus the heading.

Markup (html 25-48):
```html
<div class="filters">
  <app-filter-group label="Genre" [options]="genres()" [selected]="filter().genres" (toggled)="toggleGenre($event)" />
</div>
<div class="result">
  <p aria-live="polite">{{ count() }}</p>
  @if (active()) { <button appButton type="button" (click)="clearFilters()">Clear filters</button> }
</div>
```
`.result` styles: catalogue-page scss 22-34. `.filters` here is side by side from 640px (`@use 'mixins' as *;` + `@include wide`).

**Resource, stale reload, after-close focus:** copy from `members-page.component.ts` (see "Shared Patterns"). Show states in the order `hasValue()`, `isLoading()`, error (members-page html 8-61). The section component receives the slug and game name as inputs from the game page.

### `links/components/link-row/`

**Analog:** `members/components/account-row/`

Component shape (ts): `input.required`, boolean inputs `working`/`busy`, `problem = input<string>('')`, `picked = output<RowAction>()`, and a focus method:
```ts
private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
focusName(): void { this.title().nativeElement.focus(); }
```
Date format (ts, top). It is private to `members`, so copy it into `links/model/`; do not use `DatePipe`:
```ts
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
```
Row action with hidden suffix, and row error (html):
```html
<button appButton type="button" (click)="picked.emit('remove')">Remove invite<span class="visually-hidden"> for {{ name() }}</span></button>
@if (problem()) {
  <app-notice class="problem" kind="alert" role="alert"><p>{{ problem() }}</p></app-notice>
}
```
Box styles (scss `:host`):
```scss
:host {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md);
  background: var(--color-surface);
  border: var(--border-width) solid var(--color-border);
  border-radius: var(--radius);
  overflow-wrap: anywhere;
}
```
The links row stays a column at all widths.

### Dialogs: `link-form-dialog`, `remove-link-dialog`, `delete-link-dialog`

**Analog:** `members/components/suspend-dialog/suspend-dialog.component.ts` (form), `remove-invite-dialog.component.ts` (question)

Imports:
```ts
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
```
State that resets per subject:
```ts
protected readonly open = linkedSignal(() => this.account() !== null);
protected readonly pending = linkedSignal(() => (this.account(), false));
protected readonly problem = linkedSignal(() => (this.account(), ''));
```
Signal Form:
```ts
private readonly data = signal({ reason: '' });
protected readonly suspendForm = form(this.data, (path) => {
  required(path.reason, { message: NO_REASON });
  validate(path.reason, ({ value }) => (value().trim() ? undefined : { kind: 'rule', message: NO_REASON }));
}, {
  submission: {
    // Not waited for: the form would stay "submitting" for the next account.
    action: async () => void this.suspend(),
    onInvalid: (tree) => tree.reason().focusBoundControl(),
  },
});
```
Send and late answers:
```ts
if (!member || this.pending()) return;
this.pending.set(true);
this.problem.set('');
try {
  await this.members.suspend(member.userId, this.data().reason.trim());
  this.suspended.emit(member);
  if (this.account() === member) this.open.set(false);
} catch (error) {
  this.refused.emit(problemOf(error));
  if (this.account() !== member) return;
  this.problem.set(NOT_ANSWERED);
  this.pending.set(false);
}
```
Template:
```html
<app-dialog [heading]="..." [open]="open()" (closed)="close()">
  @if (account(); as member) {
    <form class="form" [formRoot]="suspendForm">
      <app-input-field label="Reason" [maxlength]="200" [formField]="suspendForm.reason" />
      @if (problem()) { <app-notice kind="alert" role="alert"><p>{{ problem() }}</p></app-notice> }
      <div class="actions">
        <button appButton variant="danger" type="submit" [attr.aria-disabled]="pending() || null">
          {{ pending() ? 'Suspending…' : 'Suspend member' }}
        </button>
        <button appButton type="button" (click)="open.set(false)">Keep member active</button>
      </div>
    </form>
  }
</app-dialog>
```
Delete question: no form; `autofocus` on the keep button. `.form` and `.actions` are global (`src/styles.scss:84-109`).

Differences for the add form: `close()` must **not** reset (values stay until added or page left), and the dialog is open by a boolean, not by a subject. `app-dialog` must stay in the page while closed; put `@if` inside it.

**Spec:** `suspend-dialog.component.spec.ts`: helpers `settle()` (two rounds of `detectChanges` + 20 ms), `press(name)`, `type(text)`, `enter()` via `form.requestSubmit()`; element appended to `document.body` and removed in `afterEach`.

### `shared/ui/select-field/`, `shared/ui/text-area/`

**Analog:** `shared/ui/input-field/input-field.component.{ts,scss}`. Copy the whole `FormValueControl<string>` contract:
```ts
let lastId = 0;
export class InputFieldComponent implements FormValueControl<string> {
  readonly label = input.required<string>();
  readonly value = model<string>('');
  readonly hint = input<string>('');
  readonly error = input<string>('');          // wins over form errors
  readonly required = input<boolean>(false);
  readonly touched = input<boolean>(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  protected readonly id = `app-input-field-${++lastId}`;
  protected readonly message = computed(() => this.error() || (this.touched() ? (this.errors()[0]?.message ?? '') : ''));
  protected readonly describedBy = computed(() =>
    [this.hint() && `${this.id}-hint`, this.message() && `${this.id}-error`].filter(Boolean).join(' ') || null);
  focus(options?: FocusOptions): void { this.field().nativeElement.focus(options); }
}
```
ARIA: `[attr.aria-required]`, `[attr.aria-invalid]`, `[attr.aria-describedby]`. It reports no `touch`, so errors show only after submit. SCSS: `:host` column with `--space-xs`, `label`, field (`--control-height`, surface, `--border-width`, `--radius`, `font: inherit`), `[aria-invalid='true']`, `.hint`/`.error`. Raw controls are allowed only in `shared/ui/` (R5); no literal lengths or colours (R4).

### `shared/ui/filter-group/` and `icons.ts`

Move `catalogue/components/filter-group/filter-group.component{,.spec}.ts` unchanged. Inside `shared/`, import siblings without reaching into core or features (R1). Icons: add entries to `ICONS` as `name: ['M...', ...]`, keys as the UI spec symbols (`book-open`, `tool-case` need quotes).

### `links/pages/my-links-page/`

**Analog:** `members/pages/members-page/` (ts, html, scss): `h1 #heading tabindex="-1"`, `resource` held by the page ("must not outlive the page or a sign-out"), loading/error boxes, `<p class="visually-hidden" role="status">{{ announcement() }}</p>`, dialogs at the bottom with `display: contents` in scss, `ul` column with `--space-sm`.

### Route, header, sign-out

`app.routes.ts` (copy the `account` entry, before `**`):
```ts
{
  path: 'my-links',
  loadComponent: () => import('./access-gate.component').then((m) => m.AccessGateComponent),
  data: { access: 'signedIn' },
  children: [{ path: '', title: 'My links', loadComponent: () => import('./links').then((m) => m.MyLinksPageComponent) }],
},
```
Header: inside the `@else` branch for non-`joining` (after "Members", before the pseudonym). `detailsUnavailable` falls into that branch today, so exclude it explicitly:
```html
<a appButton routerLink="/admin/members" routerLinkActive [routerLinkActiveOptions]="pageMatch"
  ariaCurrentWhenActive="page">Members</a>
```
`app.component.ts`, `signOut()`: `if ((path === '/account' || path.startsWith('/admin/')) && ...` add `/my-links`.

### Game page

`catalogue/pages/game-page/game-page.component.html`: replace the `<section>` inside `@else if (game(); as found)` (the `h2` "Tutorials" plus `app-status-message`) with the component from `links`. `section` styles (`margin-top: var(--space-2xl)`) stay with whoever owns the element. Import from the feature index only, with a relative path (`../../../links`). Spec lines ~80-100 assert the placeholder headings, text and that `section a, section button, section li` count 0; rewrite them.

### Game tile

`game-tile.component.ts`: add `readonly linkCount = input<number>();` beside `game`. In the html the count line goes above `<ul class="platforms">`, inside the `<a appTileFrame>`. The bottom pinning is currently on the list (`.platforms { margin: auto 0 0; }`); move `margin-top: auto` to a wrapper or to the count line so both stay at the bottom, also for games without platforms. The catalogue page passes `[game]="game"` at `catalogue-page.component.html` in the `@for`.

### Scripts and integration tests

`scripts/demo.mjs`: add calls after the `join` calls, through member clients, wrapped in the existing `done()`:
```js
const member = await join('member');
done(await admin.client.rpc('admin_reinstate', { p_user: member.id }));
const suspended = await join('suspended');
done(await admin.client.rpc('admin_suspend', { p_user: suspended.id, p_reason: 'Example of a suspension.' }));
```
The suspended account is re-suspended each run, so reinstate it before adding its link. Addresses include `prefix`.

`tests/integration/helpers.mjs:67-72` `cleanUp()` (and `demo.test.mjs:11-14`): delete links by these authors **before** the users:
```js
sql(`delete from private.pseudonym_claims where user_id in (select id from auth.users where email = '${email}');
     delete from auth.users where email = '${email}';`);
```
New integration tests use `joinedMember({ admin })`, `client()`, `sql()`, `cleanUp()` from `helpers.mjs`.

`tests/browser/tutorials.test.mjs`, analog `invite.test.mjs`: `serveBuild()`, `openBrowser(server.base)`, `browser.open/type/click/js/waitForText`; `after()` closes browser, server, then `cleanUp()`; sign in through `/sign-in`. Never print link tokens.

`restore.test.mjs:65-75` `rows()`: add `'links', (select json_agg(l order by l.id) from private.links l)`. Line 161 area: delete a game without links. The "4 accounts and 15 games" assertion and `scripts/restore.mjs:66-69` closing message change together. Leave `EXPECTED` (restore.mjs:27-29) alone.

`scripts/smoke.sh:150-162`: add `render /my-links 'You need to be signed in to see this page.'`.

---

## Shared Patterns

### Reload after a change, and focus after a dialog
**Source:** `members-page.component.ts`. **Apply to:** tutorials section, My links.
```ts
private readonly stale = signal(false);
private afterClose?: () => void;

effect(() => {
  // Waits for a running load: a reload during one would be dropped.
  if (this.stale() && !this.accounts.isLoading()) { this.stale.set(false); this.accounts.reload(); }
});

private confirmed(account: Account, text: string, focus: () => void): void {
  this.stale.set(true);
  const announce = () => this.announcement.set(text);
  if (this.asked()?.account !== account) return announce();
  // Behind the open dialog the page is inert.
  this.afterClose = () => { announce(); focus(); };
}
```
Also `keepFocus` (acts only if focus is on `body` or in a closed dialog) and `reload()` (focus the heading, then `reload()`).

### Errors and session
`effect()` logs `resource.error()` with `console.error`; on a "not allowed" problem call `void this.session.refresh()` (members-page `refused`). The visitor sees fixed texts only, in `app-status-message kind="error"` with a primary "Reload ..." button.

### Account state
**Source:** `core/session.service.ts`. `SessionStatus = 'unknown' | 'signedOut' | 'joining' | 'member' | 'suspended' | 'admin' | 'detailsUnavailable'`, read as `inject(SessionService).state()`. Drives the access line, admin actions and header.

### Component conventions
Standalone, `changeDetection: ChangeDetectionStrategy.OnPush`, signal inputs/outputs, `inject()`, `@core/...` and `@shared/...` aliases, relative paths inside a feature, inline template for small components. Static routes may be lazy via the feature index. Check with `node scripts/check-architecture.mjs`.

## No Analog Found

| File | Role | Data Flow | Use instead |
|---|---|---|---|
| `links/data/youtube.api.ts` | service | request-response (external, debounced, superseded) | Research Pattern 5 and Code Example 5; make it injectable so specs can fake it |
| `links/model/youtube.ts`, `links/model/tags.ts` | utility | transform | Research Code Example 5; UI spec "Tags in use" |
| "Show more" clamp measurement in `link-row` | component | DOM | UI spec "Link row"; research assumption A4 |

## Metadata

**Analog search scope:** `src/app/`, `supabase/`, `scripts/`, `tests/`
**Pattern extraction date:** 2026-12-28
