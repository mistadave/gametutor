# Phase 1 — UI Review

**Audited:** 2026-12-27
**Baseline:** 01-UI-SPEC.md (approved)
**Screenshots:** captured at 1280x900 and 400x900 (Chrome headless) for /games, /games?genre=rpg, /games?q=zelda, /games/elden-ring, /games/no-such-game, /no-such-page. Stored outside the repo in /tmp/claude-1000/s/231510878029/scratchpad/ui-audit/. Not captured: 768px, 320px, 200% zoom, hover/focus/pressed states, the loading and error states, Firefox/WebKit.
**Interaction captures:** off (not requested; interaction findings below are code-derived)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | All declared CTA, empty, error, not-found and count strings match the contract |
| 2. Visuals | 3/4 | Filter block fills most of the first 900px viewport; tiles start at about y=570 |
| 3. Color | 4/4 | No literal colours in components; accent limited to contract roles |
| 4. Typography | 4/4 | Four sizes and two weights, all via tokens; pixel font only at 32px and up |
| 5. Spacing | 4/4 | No literal px/rem in component SCSS; spacing via tokens |
| 6. Experience Design | 3/4 | Loading, error, timeout, empty and not-found states are coded; hover, focus, pressed and Back-restore behaviour are not verified in a browser |

**Overall: 22/24**

No pillar scored 1. No BLOCKER found.

---

## Top 3 Priority Fixes

1. **Interaction behaviour is unverified** — the Experience score cannot be raised without evidence — capture hover, keyboard focus, pressed filter, Clear filters, Back-restore and the Reload path (interaction capture or a browser test).
2. **Filter block dominates the first viewport at 1280x900** — the tile grid starts near y=570, so the catalogue has no visible focal point above the fold — consider a more compact filter layout or fewer rows of genre buttons at desktop widths.
3. **Font loading relies on defaults** — `font-display: swap` from the spec is not set explicitly; fonts come from `angular.json` styles (lines 43-45, 112-114). Confirm the built CSS, or set it in the fontsource import.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)
- Catalogue error, empty, no-results, loading, not-found and "Game not found" strings match UI-SPEC copy exactly (`catalogue-page.component.html` lines 2-60, `game-page.component.html` lines 5-26, `not-found.component.ts:16-20`).
- Old Swiss German and template copy is gone from the shell (`app.component.html` contains only skip link, wordmark, router outlet and footer).
- Minor: "Games can't be loaded" uses a straight apostrophe; typographic apostrophe would be consistent with the spec's typography, but this is cosmetic.

### Pillar 2: Visuals (3/4)
- At 1280x900 the header, title, search field, two filter groups, count and "Clear filters" occupy about 570px before the first tile. The main subject (tiles with genre bands) is pushed below the fold (screenshot `_games__1280.png`).
- Genre bands, pixel symbols, hard shadows and the game header frame are rendered as specified; the game page focal point is clear (`_games_elden_ring__1280.png`).
- Tile genre label is 14px on a coloured band, legible but small relative to the tile name.

### Pillar 3: Color (4/4)
- Grep for `#hex`/`rgb(` outside `styles/tokens.scss` finds only `index.html:8` (`theme-color`) and a spec file. The theme-colour meta is an acceptable duplicate.
- Pressed filter (RPG, `_games_genre_rpg__1280.png`) uses accent fill with dark ink, as specified.
- Accent appears only on pressed filters, primary buttons ("Back to games", not-found), footer link and focus; genre colours never use violet.
- Favicon is the gamepad glyph in accent on the bg colour (`public/favicon.svg`), matching the contract.

### Pillar 4: Typography (4/4)
- Only `--font-size-label/body/heading/display` tokens are used; weights are 400 and 700 (grep of `font-weight` in component SCSS).
- Pixel font is used for headings only; body, buttons, tags and labels use Atkinson.
- Long tile names wrap ("The Legend of Zelda: Breath of the Wild" on two lines at 1280), with `overflow-wrap: anywhere` in `game-tile.component.scss:18`.

### Pillar 5: Spacing (4/4)
- No literal px or rem values in `app/**/*.scss`; all spacing tokens (`--space-*`).
- At 400px the page padding is 16px and the filter buttons wrap without horizontal scroll (`_games__400.png`).
- Genre symbols are hidden below 640px as specified (400px screenshot shows labels only).

### Pillar 6: Experience Design (3/4)
- Coded and visible: empty, no-results with "Clear filters", not-found, game-not-found, 10s timeout (`games.api.ts:9`), error state with reload, skip link, focus move on route change (`app.component.ts:35-39`), document titles via `AppTitleStrategy`.
- Not verified: hover lift, focus ring, pressed push-in, filter toggling, address-state sync with `replaceUrl`, Back-restore of scroll and filters, reload from the error state, loading state. These are code-derived only.
- Not verified: whether Racing and Puzzle genre buttons have any matching game (spec says only offered when present; Racing is shown in the 1280 screenshot).
- Error copy is always the fixed text; the detailed error is logged only (`catalogue-page.component.ts:75-77`), which is correct.

---

## Files Audited
- .planning/phases/01-public-game-catalogue/01-UI-SPEC.md
- src/app/app.component.html, app.component.ts, app.component.scss
- src/app/catalogue/pages/catalogue-page/*, pages/game-page/*
- src/app/catalogue/components/game-tile/*, game-header/*, filter-group/*
- src/app/catalogue/data/games.api.ts, src/app/catalogue/model/genres.ts
- src/app/shared/ui/* (status-message, button, filter-button, tile-frame, icon)
- src/app/not-found/not-found.component.ts, src/app/core/title.strategy.ts
- src/styles.scss, src/styles/tokens.scss, src/styles/_mixins.scss, src/index.html, public/favicon.svg, angular.json
- Screenshots in /tmp/claude-1000/s/231510878029/scratchpad/ui-audit/
