---
phase: 01-public-game-catalogue
reviewed: 2026-12-27T19:20:27Z
depth: standard
files_reviewed: 89
files_reviewed_list:
  - .dockerignore
  - .github/workflows/ci.yml
  - .gitignore
  - Dockerfile
  - README.md
  - angular.json
  - compose.yaml
  - deploy/nginx/default.conf.template
  - package.json
  - public/.htaccess
  - public/config.json
  - public/favicon.svg
  - scripts/check-architecture.mjs
  - scripts/check-architecture.test.mjs
  - scripts/render.mjs
  - scripts/smoke.sh
  - src/app/app.component.html
  - src/app/app.component.scss
  - src/app/app.component.spec.ts
  - src/app/app.component.ts
  - src/app/app.config.ts
  - src/app/app.routes.ts
  - src/app/catalogue/components/filter-group/filter-group.component.spec.ts
  - src/app/catalogue/components/filter-group/filter-group.component.ts
  - src/app/catalogue/components/game-header/game-header.component.html
  - src/app/catalogue/components/game-header/game-header.component.scss
  - src/app/catalogue/components/game-header/game-header.component.spec.ts
  - src/app/catalogue/components/game-header/game-header.component.ts
  - src/app/catalogue/components/game-tile/game-tile.component.html
  - src/app/catalogue/components/game-tile/game-tile.component.scss
  - src/app/catalogue/components/game-tile/game-tile.component.spec.ts
  - src/app/catalogue/components/game-tile/game-tile.component.ts
  - src/app/catalogue/data/game.store.ts
  - src/app/catalogue/data/games.api.spec.ts
  - src/app/catalogue/data/games.api.ts
  - src/app/catalogue/data/games.testing.ts
  - src/app/catalogue/index.ts
  - src/app/catalogue/model/filter-games.spec.ts
  - src/app/catalogue/model/filter-games.ts
  - src/app/catalogue/model/game.ts
  - src/app/catalogue/model/genres.ts
  - src/app/catalogue/model/platforms.ts
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.scss
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
  - src/app/catalogue/pages/game-page/game-page.component.html
  - src/app/catalogue/pages/game-page/game-page.component.scss
  - src/app/catalogue/pages/game-page/game-page.component.spec.ts
  - src/app/catalogue/pages/game-page/game-page.component.ts
  - src/app/core/database.types.ts
  - src/app/core/supabase.service.spec.ts
  - src/app/core/supabase.service.ts
  - src/app/core/title.strategy.ts
  - src/app/not-found/not-found.component.spec.ts
  - src/app/not-found/not-found.component.ts
  - src/app/shared/ui/button/button.component.scss
  - src/app/shared/ui/button/button.component.spec.ts
  - src/app/shared/ui/button/button.component.ts
  - src/app/shared/ui/filter-button/filter-button.component.scss
  - src/app/shared/ui/filter-button/filter-button.component.spec.ts
  - src/app/shared/ui/filter-button/filter-button.component.ts
  - src/app/shared/ui/icon/icon.component.spec.ts
  - src/app/shared/ui/icon/icon.component.ts
  - src/app/shared/ui/icon/icons.ts
  - src/app/shared/ui/input-field/input-field.component.scss
  - src/app/shared/ui/input-field/input-field.component.spec.ts
  - src/app/shared/ui/input-field/input-field.component.ts
  - src/app/shared/ui/status-message/status-message.component.html
  - src/app/shared/ui/status-message/status-message.component.scss
  - src/app/shared/ui/status-message/status-message.component.spec.ts
  - src/app/shared/ui/status-message/status-message.component.ts
  - src/app/shared/ui/tag/tag.component.spec.ts
  - src/app/shared/ui/tag/tag.component.ts
  - src/app/shared/ui/tile-frame/tile-frame.component.scss
  - src/app/shared/ui/tile-frame/tile-frame.component.spec.ts
  - src/app/shared/ui/tile-frame/tile-frame.component.ts
  - src/index.html
  - src/main.ts
  - src/styles.scss
  - src/styles/_mixins.scss
  - src/styles/tokens.scss
  - supabase/.gitignore
  - supabase/config.jsonc
  - supabase/migrations/20261227120000_games.sql
  - supabase/tests/database/games_access.test.sql
  - supabase/tests/database/games_seed.test.sql
  - tsconfig.app.json
  - tsconfig.json
findings:
  critical: 0
  warning: 5
  info: 2
  total: 7
  necessity: 0
status: issues_found
---

# Phase 1: Code Review Report

**Reviewed:** 2026-12-27T19:20:27Z
**Depth:** standard
**Files Reviewed:** 89
**Status:** issues_found

## Summary

I found no critical defect. The read-only boundary (grants plus RLS), the handling of address parameters and slugs, the external link, and the loading and error states held up against the edge cases traced. A malformed percent-encoding in the address is caught by the Angular router and falls back to `/`.

The findings are in operation (Compose file), the safety net (CI), keyboard focus, and one gap in a table constraint.

Limits of this review: it is static. No tests were run and no container or database was touched. The one script run was `check-architecture.mjs` on a throwaway folder, to reproduce IN-01. Spec files were scanned for reliability problems, not all read line by line. The path data in `icons.ts` was not compared with upstream.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Compose publishes the plain HTTP port on all interfaces

**File:** `compose.yaml:11-12`
**Issue:** `'8080:8080'` binds to `0.0.0.0`. `README.md:71` uses this same file for the Docker server and says "do not open port 8080 to the internet". On a server with a public address the port is open as soon as the container starts. Docker writes its own iptables rules, so a `ufw` deny rule does not close it. An operator who follows the README, adds an HTTPS proxy and blocks 8080 in `ufw` still serves the portal over plain HTTP at `http://<server>:8080`.
**Fix:** Make the bind address configurable and tell the server operator to set it to `127.0.0.1`. The default keeps the LAN test of the README working.
```yaml
ports:
  - '${PORTAL_BIND:-0.0.0.0}:8080:8080'
```

### WR-02: The portal does not come back after a server restart

**File:** `compose.yaml:8-21`
**Issue:** The `portal` service has no `restart` policy, and Compose defaults to `no`. After a reboot or a Docker daemon update on the server described in `README.md:61-71`, the container stays stopped and the portal is down until somebody starts it by hand.
**Fix:**
```yaml
  portal:
    image: gametutor
    build: .
    restart: unless-stopped
```

### WR-03: CI runs neither the access rule tests nor the tests of the architecture check

**File:** `.github/workflows/ci.yml:28-31`
**Issue:** CI runs the architecture script, the build and the Karma tests only. `supabase/tests/database/*.test.sql` is never executed, although the migration states that its grants and policy are the security boundary. A later migration that adds `grant update on public.games to authenticated` or a permissive policy passes CI. `scripts/check-architecture.test.mjs` is not run either (there is no npm script for it), so a change that stops the check from reporting a rule also passes.
**Fix:** Add `- run: node --test scripts/check-architecture.test.mjs` to the existing job, and a second job with its own timeout:
```yaml
  database:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@v7
        with:
          node-version: 26
          cache: npm
      - run: npm ci
      - run: npx supabase db start
      - run: npx supabase test db
```

### WR-04: Keyboard focus is lost when the activated button removes itself

**File:** `src/app/catalogue/pages/catalogue-page/catalogue-page.component.html:10`, `src/app/catalogue/pages/game-page/game-page.component.html:26`, `src/app/catalogue/components/filter-group/filter-group.component.ts:18-29`
**Issue:** "Reload games" and "Reload game" sit inside the error box. Pressing one swaps the box for the loading message, so the focused button leaves the DOM and focus drops to `body`. It stays there when the games or the error come back. A keyboard or screen reader user has to start again from the skip link. The same happens on `/games?genre=puzzle`: "Puzzle" is offered only because the address selects it, so un-pressing it deletes the button. `clearFilters()` already handles this problem for its own button (`catalogue-page.component.ts:102-103`).
**Fix:** Move focus to a stable element before the focused one goes away. For reload, focus the page heading or `main`. For example:
```ts
protected reload(): void {
  const heading = this.heading().nativeElement; // <h1 #heading tabindex="-1">
  this.games.reload();
  heading.focus({ preventScroll: true });
}
```
For the filter group, focus a neighbouring button or the group itself when the toggled option is no longer offered.

### WR-05: The genre and platform arrays accept NULL elements

**File:** `supabase/migrations/20261227120000_games.sql:29-30,39`
**Issue:** `not null` covers the array, not its elements. For `main_genre = 'action'` and `extra_genres = '{null}'`, `not (main_genre = any (extra_genres))` evaluates to NULL, and a CHECK constraint accepts NULL. An admin who leaves a null element while editing a row in Studio gets it stored. In the app, `genreInfo(null)` falls back to "Other", so the tile reads "Action, Other" and an "Other" filter button appears. The generated TypeScript type does not allow for the null.
**Fix:** In a new migration (or in this one, as long as it has only run locally):
```sql
alter table public.games
  add constraint games_no_null_elements check (
    array_position(extra_genres, null) is null
    and array_position(platforms, null) is null
  );
```
Add a matching `throws_ok` case to `games_access.test.sql`.

## Info

### IN-01: The architecture check reports the wrong line for a repeated raw control

**File:** `scripts/check-architecture.mjs:250-261`
**Issue:** `markup.indexOf(found)` returns the first occurrence of the tag text. With `<input />` on lines 1 and 3, the script printed line 1 twice (reproduced). The developer is sent to the wrong place, and can think one fix was not picked up.
**Fix:** Use the position of the match:
```js
for (const match of markup.matchAll(controls)) {
  const [, tag, rest] = match;
  // ...
  report(offset + match.index, 'R5', message);
}
```

### IN-02: nginx and Apache answer a missing `.json` file differently

**File:** `deploy/nginx/default.conf.template:19` (compare `public/.htaccess:11`)
**Issue:** `.htaccess` answers 404 for a missing `.json` file, but `json` is not in the nginx extension list. There `/missing.json` answers 200 with `index.html`, although `.htaccess` says both do the same.
**Fix:** Add `json` to the list. The exact location `= /config.json` still takes precedence.
```nginx
location ~* \.(?:js|css|map|json|woff2?|svg|ico|txt)$ { try_files $uri =404; }
```

---

_Reviewed: 2026-12-27T19:20:27Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
