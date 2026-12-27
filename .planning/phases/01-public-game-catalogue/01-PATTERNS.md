# Phase 1: Public Game Catalogue - Pattern Map

**Mapped:** 2026-12-27
**Files analyzed:** 45 rows in File Classification (spec files counted with their subject), plus removals
**Analogs found:** 27 with some analog (most are partial or a config file edited in place) / 45; 18 with none

## Read this first

The codebase is a small mock app. It offers **conventions** (formatting, naming, spec skeleton, lazy routes, `providedIn: 'root'`), not architecture. For standalone components, signals, async data, Supabase, SQL, Docker and scripts there is **no analog**. For those, use the patterns in `01-RESEARCH.md` and `01-UI-SPEC.md`.

All analog paths below are git-tracked.

### Must NOT be copied

| Existing pattern | Where | Replace with |
|---|---|---|
| `standalone: false`, any `@NgModule` | all components, `*.module.ts`, `name-filter.pipe.ts` | standalone, no modules (D-19) |
| `changeDetection: ChangeDetectionStrategy.Eager` | all components | omit (OnPush default) or explicit OnPush (D-19) |
| `@Input() game?: Game` | `view/game/game.component.ts:12` | `input.required<Game>()` |
| Constructor injection, `implements OnInit`, empty `constructor`/`ngOnInit` | all components | `inject()`, field initialisers, `computed` |
| `this.x = service.get()` into a plain field | `home.component.ts:19-21`, `game-detail.component.ts:40-44` | signals or `resource()`; an `await` into a plain field will not re-render |
| Nested `params.subscribe` without unsubscribe | `game-detail.component.ts:28-30` | `toSignal(route.paramMap / queryParamMap)` |
| `[(ngModel)]` with `FormsModule` | `home.component.html:4` | `app-input-field` with `value` / `valueChange` |
| `routerLink="{{game.id}}"` | `game.component.html:3` | `[routerLink]="['/games', game.slug]"` with `[state]="{ fromCatalogue: true }"` |
| Literal colours, sizes, font names | all `.scss`, `styles.scss:3-5` | tokens (D-18); 2 kB warning, 4 kB error per component |
| `RouterTestingModule`, `declarations: [...]` in specs | all specs | `imports: [...]`, `provideRouter([])`, `RouterTestingHarness` |
| `platformBrowserDynamic().bootstrapModule`, `enableProdMode`, `environment` | `main.ts` | `bootstrapApplication` |
| `GAMES` array mutation, `splice(idToDelete)` bug | `view/game.service.ts:20-27` | delete `add`/`remove`, do not fix |
| `any` types | `name-filter.pipe.ts:10`, `local-storage.service.ts:29` | typed (`Database` types, `Game`) |

## File Classification

Names marked `*` are suggestions. RESEARCH.md fixes the folders but not these file names.

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/main.ts` | config | request-response | `src/main.ts` (itself) | partial |
| `src/app/app.config.ts` | config | - | `src/app/app.module.ts` | none (intent only) |
| `src/app/app.routes.ts` | route | request-response | `src/app/app-routing.module.ts` | role-match |
| `src/app/app.component.{ts,html,scss,spec.ts}` | component (shell) | request-response | itself | partial |
| `src/app/title.strategy.ts` | utility | event-driven | none | none |
| `src/app/core/supabase.service.ts` | service | request-response | `core/services/local-storage.service.ts` | partial (DI shell) |
| `src/app/core/app-config.ts` | model | file-I/O | `view/game.ts` | partial (interface only) |
| `src/app/core/database.types.ts` | model (generated) | - | none | none (generate) |
| `src/app/shared/ui/button/` | component | event-driven | `shared/button/` (stub) | partial (folder and naming only) |
| `src/app/shared/ui/filter-button/` | component | event-driven | none | none |
| `src/app/shared/ui/tag/` | component | transform | none | none |
| `src/app/shared/ui/tile-frame/` | component | transform | `view/game/game.component.*` | partial |
| `src/app/shared/ui/input-field/` | component | event-driven | `view/home/home.component.html:2-5` | partial |
| `src/app/shared/ui/status-message/` | component | transform | none | none |
| `src/app/shared/ui/icon/` (component and icon map) | component | transform | none | none |
| `src/app/catalogue/index.ts` | config (barrel) | - | none | none |
| `src/app/catalogue/catalogue.routes.ts` | route | request-response | `view/view-routing.module.ts` | role-match |
| `src/app/catalogue/data/games.api.ts`* | service | CRUD (read) | `view/game.service.ts` | role-match |
| `src/app/catalogue/data/game.store.ts` | store | request-response | `view/game.service.ts` | partial |
| `src/app/catalogue/data/fake-games.ts`* | test fixture | - | `view/mock-games.ts` | role-match |
| `src/app/catalogue/model/game.ts`* | model | - | `view/game.ts` | exact |
| `src/app/catalogue/model/filter-games.ts`* | utility | transform | `shared/name-filter.pipe.ts` | role-match |
| `src/app/catalogue/model/genres.ts`, `platforms.ts`* | config (map) | transform | none | none |
| `src/app/catalogue/pages/catalogue-page`* | component | request-response | `view/home/` | role-match |
| `src/app/catalogue/pages/game-page`* | component | request-response | `view/game-detail/` | role-match |
| `src/app/catalogue/components/game-tile`* | component | transform | `view/game/` | role-match |
| `src/app/catalogue/components/filter-group`* | component | event-driven | none | none |
| `src/app/catalogue/components/game-header`* | component | transform | `view/game-detail/game-detail.component.html:2-10` | partial |
| `src/app/not-found/` | component | request-response | `page-not-found/` | role-match |
| `src/styles/tokens.scss` | config | - | none | none |
| `src/styles.scss` | config | - | itself | partial |
| `src/index.html` | config | - | itself | exact (edit) |
| `angular.json` | config | - | itself | exact (edit) |
| `package.json` | config | - | itself | exact (edit) |
| `tsconfig.json`, `tsconfig.app.json` | config | - | themselves | exact (edit) |
| `.gitignore` | config | - | itself | exact (edit) |
| `public/config.json`, `public/.htaccess`, `public/favicon.svg` | config / asset | file-I/O | none | none |
| `supabase/config.jsonc` | config | - | none (`supabase init`) | none |
| `supabase/migrations/<ts>_games.sql` | migration | CRUD | none | none |
| `supabase/migrations/<ts>_seed_games.sql` | migration (data) | batch | `view/mock-games.ts` (content only) | none for form |
| `supabase/tests/database/games_access.test.sql` | test | CRUD | none | none |
| `deploy/nginx/default.conf.template` | config | request-response | none | none |
| `Dockerfile`, `compose.yaml`, `.dockerignore` | config | - | none | none |
| `scripts/check-architecture.mjs` | utility | batch, file-I/O | none | none |
| `scripts/smoke.sh` | test | request-response | none | none |

## Pattern Assignments

### `app.routes.ts` (route) from `src/app/app-routing.module.ts`

**Keep** the shape (lines 5-7, 13): empty-path redirect, lazy `games`, wildcard last.

```typescript
const routes: Routes = [
  { path: '', redirectTo:'games', pathMatch: 'full'},
  { path: 'games', loadChildren: () => import('./view/view.module').then(m => m.ViewModule) },
  ...
  { path: '**', component: PageNotFoundComponent }
];
```

Change the lazy target to the feature's public entry, `import('./catalogue').then(m => m.<ROUTES>)` (D-16). Drop the `edit` route (lines 9-12); `/edit` then falls to not-found.

### `catalogue/catalogue.routes.ts` (route) from `src/app/view/view-routing.module.ts`

Lines 6-10. Keep `''` for the list and a child parameter for the detail page. Rename `:id` to `:slug`. Delete the unreachable `category` route (line 9).

### `app.config.ts` and `main.ts` (config)

The one thing to carry over from `src/main.ts` line 11 is zone change detection (`src/test.ts` lines 10-19 does the same for tests):

```typescript
platformBrowserDynamic().bootstrapModule(AppModule, { applicationProviders: [provideZoneChangeDetection()], })
  .catch(err => console.error(err));
```

Keep the `.catch(err => console.error(err))`. New providers (RESEARCH, "Recommended Project Structure"): `provideZoneChangeDetection()`, `provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }))`, `{ provide: TitleStrategy, useClass: AppTitleStrategy }`. Do not import supabase-js from anything reachable from `main.ts` (bundle budget).

`src/test.ts` and `src/polyfills.ts` stay unchanged. `test.ts` still uses `@angular/platform-browser-dynamic/testing`, so keep that dependency.

### `core/supabase.service.ts` (service) from `core/services/local-storage.service.ts`

Only the DI shell carries over (lines 5-8):

```typescript
@Injectable({
  providedIn: 'root'
})
export class LocalStorageService {
```

Body: RESEARCH Pattern 1 (memoised promise, cleared on failure). No existing service does async work.

### `catalogue/data/games.api.ts`, `game.store.ts` (service, store) from `view/game.service.ts`

Existing API surface (lines 12-18), which shows the two reads needed:

```typescript
public getGames(): Game[]{
  return GAMES;
}

public getById(id: string): Game | undefined{
  return GAMES.find(o => o.id === id);
}
```

Keep "list all" and "find one in the list" (now by slug, derived from the store). Everything else follows RESEARCH Pattern 2: explicit `select` columns, `throwOnError()`, `retry(false)`, abort deadline as an `InjectionToken`, `resource()` in a root store. Read `error()` before `value()`.

### `catalogue/model/game.ts` (model) from `view/game.ts`

```typescript
export interface Game {
    id: string;
    name: string;
    link: string;
    genre?: string;
    releaseDate?: Date;
    platform?: string[];
}
```

Keep a plain exported interface. Fields become `slug`, `name`, `mainGenre`, `extraGenres`, `platforms`, `provider`, `providerId` (D-08, D-09), with enum types taken from the generated `Database` type. Drop `link`, `releaseDate`. `view/game-links.ts` is deleted; links are Phase 3.

### `catalogue/model/filter-games.ts` (utility) from `shared/name-filter.pipe.ts`

Lines 15-20:

```typescript
if (!searchText || searchText.trim().length < 2) {
    return objects;
}

searchText = searchText.toLowerCase();
return objects.filter(object => object.name.toLowerCase().includes(searchText));
```

Keep the idea (empty query returns everything, lowercase substring). Change: pure function and not a pipe, matches from the first character, uses `normalise()` from RESEARCH Pattern 4, adds genre and platform (or within, and between).

### `catalogue/pages/catalogue-page` (component) from `view/home/`

Template loop (`home.component.html` lines 6-10):

```html
<div class="center-games">
  @for (game of games | nameFilter: searchText; track game) {
    <app-game [game]="game"></app-game>
  }
</div>
```

Keep the `@for` block syntax. Iterate a `computed` filtered list, `track game.slug`, sorted by name. State lives in the URL (RESEARCH Pattern 3), not in `searchText`. Layout: UI-SPEC "Catalogue page" (grid, not the flex rules in `home.component.scss`).

### `catalogue/pages/game-page` (component) from `view/game-detail/`

Back navigation (`game-detail.component.ts` lines 36-38):

```typescript
back(): void{
  this.location.back();
}
```

Keep `Location.back()` only when `history.state?.fromCatalogue`; otherwise navigate to `/games` (RESEARCH Pattern 5). Do not copy `loadLinks()` (lines 46-52) or the link list in the template (lines 11-21). The existing `@if (game)` without an `@else` renders a blank page for an unknown id; the new page needs loading, error, not-found and found branches.

### `catalogue/components/game-tile` (component) from `view/game/`

`game.component.html` lines 1-7: the whole tile is one anchor wrapping a heading.

```html
<a routerLink="{{game.id}}" class="card">
  <h1>{{game.name}}</h1>
</a>
```

Keep "whole tile is a link". Use `a[appTileFrame]`, `h2` (not `h1`), a genre band and platform tags (UI-SPEC "Tile"). Do not copy `game.component.scss` (`all: unset` would remove the focus outline).

### `not-found/` (component) from `page-not-found/`

Only the wildcard wiring is reusable. The template text (`<h1>Hoppla, das gits nöd</h1>`) is replaced by `app-status-message` with `headingLevel` 1, "Page not found", "There is no page at this address.", primary "Back to games". The game page reuses the same component for "Game not found" through `app-status-message`, not by importing from `not-found/`.

### `shared/ui/*` (components)

No real analog. `shared/button/` is an unused stub (`<p>button works!</p>`, empty SCSS). Take only the file layout (`x/x.component.{ts,html,scss,spec.ts}`) and the `app-` prefix. Selectors, inputs and appearance come from UI-SPEC "Component Contracts". Buttons and tile frame use attribute selectors. These files import nothing from `core/`, features, `@angular/router` or `@supabase` (D-17).

### `app.component.*` (shell)

Keep the file split, `selector: 'app-root'` and the `<router-outlet>`. Replace the template entirely (skip link, `<header>` wordmark, `<main>`, `<footer>` with Wikidata credit). Remove `title = 'gametutor'` and the two specs that assert it and the "Game" heading (`app.component.spec.ts` lines 23-34). The skip link needs a click handler because of `<base href="/">`.

### Spec files (all `*.spec.ts`)

**Analog:** `view/game.service.spec.ts` lines 1-16 (valid as is for services):

```typescript
import { TestBed } from '@angular/core/testing';

import { GameService } from './game.service';

describe('GameService', () => {
  let service: GameService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GameService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
```

For components, `view/game/game.component.spec.ts` lines 9-20 gives the skeleton. Change `declarations` to `imports`, set required inputs with `fixture.componentRef.setInput(...)` and wait with `await fixture.whenStable()`. The existing specs only check creation; there is no analog for behaviour tests, fake providers or router harness tests. Never use a real backend in Karma. The filter function is tested without TestBed.

### Config edits

**`angular.json`**
- `build.options.assets` (lines 34-37) and `test.options.assets` (lines 102-105): replace `src/favicon.ico` with `{ "glob": "**/*", "input": "public" }`.
- `styles` (lines 38-40, 106-108): add the three `@fontsource` CSS files before `src/styles.scss`.
- Delete `fileReplacements` (lines 57-62).
- Keep budgets (lines 45-56) and `outputPath` (lines 23-26; output is `dist/gametutor/`).
- Keep the `schematics` blocks (lines 118-143); they give the `.component.ts` / `.service.ts` naming.

**`tsconfig.json`**: add `skipLibCheck: true`; move `paths` from `tsconfig.app.json` lines 5-10 here. Drop the `@env` entry along with `src/environments/`.

**`package.json`**: dependencies per RESEARCH "Installation" (CLI pinned exactly). Keep `test:ci` (line 10).

**`.gitignore`**: follow the existing comment-section style; add `.env*` and `supabase/.temp/`.

**`src/index.html`**: line 8 favicon becomes `favicon.svg`; add `<meta name="theme-color" content="#12101C">`. Keep `lang="en"` and `<base href="/">`.

**`src/styles.scss`**: remove both existing rules (lines 3-13); import `tokens.scss`; add global base, focus, skip link and hard-edge mixin.

### Seed migration

`view/mock-games.ts` is replaced by the data migration. It provides no values: take all 15 rows from RESEARCH "Seed Data" with D-21 to D-23 applied, `status = 'approved'`, `provider = 'wikidata'`. Test fixtures in the catalogue feature can follow its typed-array form:

```typescript
export const GAMES: Game[] = [
    {id: 'some-id', name: 'Call of Duty', ...},
```

## Shared Patterns

### Formatting and naming
**Source:** `.editorconfig`, `angular.json` lines 118-143. **Apply to:** all files.
2-space indent, single quotes in TS, final newline. kebab-case names with `.component.ts` / `.service.ts` suffixes, selector prefix `app-`. Ignore the 4-space decorator blocks in existing components.

### Strict TypeScript
**Source:** `tsconfig.json` lines 9-13, 24-29. **Apply to:** all TS.
`strict`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`, `strictTemplates`.

### Control flow
**Source:** `home.component.html` line 7, `game-detail.component.html` lines 1, 12, 15. Built-in `@if` / `@for` are already in use; keep them.

### Error handling
**No analog.** The only handling in the codebase is `main.ts` line 12. Use RESEARCH Pitfall 3 and UI-SPEC "Loading and failure": throw on Supabase errors, one 10 s deadline, `resource().error()`, shared status message with reload.

### Validation and access control
**No analog.** Database: RESEARCH "Database" (enums, checks, `revoke` then `grant select`, RLS `status = 'approved'`, pgTAP negatives). Browser: query parameters filtered against the generated `Constants` allow-lists. No guards and no auth in this phase.

### Import direction (D-15, D-16)
**No analog.** Features use `shared` and `core`; neither imports a feature; outside code imports a feature only via its `index.ts`. Enforced by `scripts/check-architecture.mjs` (RESEARCH, Open Questions 4).

## Removals

| Path | Note |
|---|---|
| `src/app/app.module.ts`, `app-routing.module.ts` | replaced by config and routes |
| `src/app/view/**` | rewritten as `catalogue/`; read the analogs above before deleting |
| `src/app/edit/` | empty module |
| `src/app/page-not-found/` | replaced by `not-found/` |
| `src/app/shared/button/`, `shared.module.ts`, `name-filter.pipe.ts` | replaced by `shared/ui/` and `filter-games.ts` |
| `src/app/core/core.module.ts`, `core/services/**` | stubs used only by their own specs |
| `src/environments/`, `src/favicon.ico` | replaced by `public/config.json` and `favicon.svg` |

Old analogs disappear during the phase. A plan that reads one of them must do so before, or in the same task as, its removal.

## No Analog Found

Use RESEARCH.md and UI-SPEC.md for these.

| File | Source to use |
|---|---|
| `title.strategy.ts` | RESEARCH Pattern 5 |
| `core/database.types.ts` | `supabase gen types` (never hand-written) |
| `shared/ui/` filter-button, tag, status-message, icon | UI-SPEC "Component Contracts", "Icons" |
| `catalogue/index.ts` | D-16 |
| `catalogue/model/genres.ts`, `platforms.ts` | UI-SPEC "Genres" and "Platforms" |
| `catalogue/components/filter-group` | UI-SPEC "Filters", "Catalogue page" |
| `styles/tokens.scss` | UI-SPEC "Spacing Scale", "Typography", "Color", "Tokens and styles" |
| `public/config.json`, `.htaccess` | RESEARCH Pattern 1, "Hosting" |
| `public/favicon.svg` | UI-SPEC "Tokens and styles" |
| `supabase/config.jsonc`, migrations, pgTAP | RESEARCH "Database" |
| nginx template, `Dockerfile`, `compose.yaml`, `.dockerignore` | RESEARCH "Hosting" (`compose.yaml` has no sample; Dockerfile is marked assumed) |
| `scripts/check-architecture.mjs`, `smoke.sh` | RESEARCH Open Questions 4, Validation Architecture |

**Not covered by CONTEXT or RESEARCH:** `.github/workflows/ci.yml` (replaced `.travis.yml`) runs `npm run build` and `npm run test:ci` on Node 26 and needs no change for these. `README.md` has no stated update; local-run and web-host instructions would be a natural place for it (planner's choice).

## Metadata

**Analog search scope:** all tracked files under `src/` and the root config files
**Strongest analogs:** `app-routing.module.ts`, `view/game.ts`, `view/game.service.ts`, `view/home/`, `view/game-detail/`
**Pattern extraction date:** 2026-12-27
