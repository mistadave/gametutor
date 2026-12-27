---
phase: "1"
slug: public-game-catalogue
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-27"
---

# Phase 1 — UI Design Contract

> Visual and interaction contract for the Public Game Catalogue. Direction: retro / pixel arcade, dark, hard edges, limited palette, violet accent, English interface.

**Source markers:** `[user]` answered by the user in the ui-phase session, `[D-xx]` decision in `01-CONTEXT.md`, `[default]` chosen by the researcher and open to change. Unmarked values in token and layout tables are defaults.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (Angular 22; the shadcn gate applies to React only) |
| Preset | not applicable |
| Component library | none; own standalone components in `src/app/shared/ui/` [D-19, D-20] |
| Icon library | `pixelarticons@2.4.2` (MIT), path data copied into the app, no runtime dependency [default] |
| Font | Jersey 10 (pixel, headings) and Atkinson Hyperlegible (body), both OFL-1.1, self-hosted [default] |
| Theme | Dark only, `color-scheme: dark`; no light theme [default] |

There is no third-party design system, so there is no component inventory section. The components this phase builds are under `## Component Contracts`.

---

## Visual Language

| Property | Contract |
|----------|----------|
| Corners | `border-radius: 0` everywhere [user: hard edges] |
| Borders | 2px solid |
| Shadow | Hard offset, no blur: `4px 4px 0 var(--color-shadow)` on buttons and tiles |
| Hover on tile | `translate(-4px, -4px)`, shadow `8px 8px 0 var(--color-accent)` |
| Hover on button | Border `--color-accent` (secondary, filter); background `--color-accent-hover` (primary) |
| Pushed in (`:active`, and pressed filter) | `translate(4px, 4px)`, no shadow |
| Motion | `transition: transform 100ms steps(2), box-shadow 100ms steps(2)`; under `prefers-reduced-motion: reduce` no transition and no blinking |
| Focus | `:focus-visible { outline: 4px solid var(--color-accent); outline-offset: 4px }` on every focusable element; never removed |
| Effects not used | No gradients, glow, blur, scanlines or background images |

**Focal points:** catalogue page = the tile grid with its coloured genre bands; game page = the game header (genre band and large name); not-found and error = the pixel heading in the message box.

---

## Spacing Scale

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | 4px | Gap between icon and text, gap between tags |
| `--space-sm` | 8px | Tag padding (inline), gap between filter buttons, group label to buttons |
| `--space-md` | 16px | Tile padding, button inline padding, gap between filter groups, page padding below 640px |
| `--space-lg` | 24px | Grid gap, page heading to filters, filters to result count |
| `--space-xl` | 32px | Page padding from 640px, message box padding, header to page content |
| `--space-2xl` | 48px | Game header to "Tutorials" section |
| `--space-3xl` | 64px | Content to footer |

Exceptions: line weights are not spacing (2px borders, 4px focus outline). Minimum height of buttons, filter buttons and inputs is 44px (touch target).

---

## Typography

| Role | Size | Weight | Line Height | Font | Used for |
|------|------|--------|-------------|------|----------|
| Label | 14px (0.875rem) | 400 or 700 | 1.5 | Body | Tags (400); genre name on band, filter group labels, input label (700); footer (400) |
| Body | 16px (1rem) | 400 (700 for buttons) | 1.5 | Body | Running text, buttons, input, result count, messages |
| Heading | 32px (2rem) | 400 | 1.125 | Pixel | Tile name, "Tutorials", message headings, header wordmark |
| Display | 48px (3rem) | 400 | 1.0 | Pixel | Page title "Games", game name on the game page |

Four sizes, two weights (400, 700). Sizes are set in rem so the browser's text size setting works.

**Pixel font rules**
- Jersey 10 is used only at 32px or larger. Never for body text, buttons, tags, inputs or labels.
- Jersey 10 has weight 400 only. Set `font-weight: 400` on `h1`–`h6` and `font-synthesis: none`, so the browser never fakes a bold.
- Sentence/title case as stored; only the header wordmark uses `text-transform: uppercase`.

**Long names** (for example "The Legend of Zelda: Breath of the Wild")
- Wrap onto as many lines as needed. No truncation, ellipsis, line clamp or font shrinking.
- `overflow-wrap: anywhere` on tile name and game name, as protection against a very long single word.
- Tiles in one grid row stretch to the same height; platform tags stay at the bottom of the tile.
- Checked by rendering: at 32px this name takes three lines in a 256px tile.

**Font delivery** [default]
- Dependencies `@fontsource/jersey-10@6.0.0` and `@fontsource/atkinson-hyperlegible@6.0.0`.
- Import `@fontsource/jersey-10/400.css`, `@fontsource/atkinson-hyperlegible/400.css` and `.../700.css` globally. The build bundles the files; no request to a font CDN. `font-display: swap`.
- `--font-display: 'Jersey 10', 'Atkinson Hyperlegible', system-ui, sans-serif`
- `--font-body: 'Atkinson Hyperlegible', system-ui, sans-serif`
- Remove the current `* { font-family: "Franklin Gothic Medium" ... }` rule and the bold heading rule in `src/styles.scss`.

---

## Color

The look as a whole (dark only, palette, hard edges, genre bands, fonts) was approved by the user on 2026-12-27 [user].

| Role | Token | Value | Usage |
|------|-------|-------|-------|
| Dominant (60%) | `--color-bg` | `#12101C` | Page background |
| Secondary (30%) | `--color-surface` | `#1E1B2E` | Header, footer, tile body, input, filter and secondary buttons, message boxes |
| Secondary, raised | `--color-surface-raised` | `#2A2640` | Tag fill, secondary button hover fill |
| Accent (10%) | `--color-accent` | `#A78BFA` | Violet [user]; shade [default]. See list below |
| Accent hover | `--color-accent-hover` | `#C4B5FD` | Hover on filled accent buttons |
| On accent | `--color-on-accent` | `#12101C` | Text and icons on accent fill |
| Text | `--color-text` | `#F4F1FF` | Primary text |
| Text muted | `--color-text-muted` | `#B5AFD0` | Footer, result count, placeholder, supporting message text |
| Line | `--color-border` | `#7A739E` | Borders of inputs, buttons, tiles, header and footer rules |
| Shadow | `--color-shadow` | `#000000` | Hard offset shadow (decorative) |
| Destructive | `--color-danger` | `#FF7A7A` | No destructive action in this phase. Only the border and icon of the error message box |

**Accent reserved for:**
1. Pressed filter buttons (fill)
2. Primary buttons (fill): "Clear filters" in the no-results box, "Reload games" / "Reload game", "Back to games" on not-found pages
3. Focus outline
4. Border on hover of filter and secondary buttons
5. Offset shadow of a hovered or focused tile
6. Links in running text (footer), always underlined
7. Favicon

Not accent: headings, wordmark, icons, tags, genre bands, header and footer rules.

### Contrast (WCAG 2.x, computed)

| Foreground | on bg | on surface | on raised | Requirement |
|------------|-------|------------|-----------|-------------|
| text `#F4F1FF` | 16.90 | 15.08 | 13.02 | 4.5 |
| muted `#B5AFD0` | 8.96 | 8.00 | 6.90 | 4.5 |
| accent `#A78BFA` | 6.91 | 6.17 | 5.32 | 4.5 (link text), 3.0 (outline) |
| border `#7A739E` | 4.28 | 3.81 | 3.29 | 3.0 |
| danger `#FF7A7A` | 7.45 | 6.65 | 5.74 | 3.0 |
| on-accent on accent `#A78BFA` | 6.91 | | | 4.5 |
| on-accent on accent-hover `#C4B5FD` | 10.19 | | | 4.5 |

Accent against body text is only 2.45, so links are underlined and not marked by colour alone.

---

## Genres

Each game has one main genre and any number of extra genres [user]. The main genre sets colour and symbol of the tile [D-09, D-11]; the genre filter matches the main genre and the extra genres. The list and the main genre of each starting game below are approved [user]. Baldur's Gate 3 has Strategy as extra genre [user]; extra genres of the other games are set when the seed data is reviewed. Text on a genre band is `--color-on-accent` (`#12101C`, the dark ink). No genre colour is violet, so a genre is never confused with a selected state. Genre name and symbol are always shown with the colour. The band lists the main genre first, then the extra genres, separated by commas ("RPG, Strategy"), so a tile found through an extra genre explains itself [default]. The text wraps if needed; there is only ever one symbol and one colour.

| Label | URL value | Token | Colour | Ink contrast | Symbol (`pixelarticons` name) | Starting games by main genre [D-10] |
|-------|-----------|-------|--------|--------------|-------------------------------|-----------------------|
| Action | `action` | `--genre-action` | `#FF6B5E` | 6.73 | `zap` | — |
| Adventure | `adventure` | `--genre-adventure` | `#4ADE80` | 10.79 | `map` | The Legend of Zelda: Breath of the Wild |
| MMO | `mmo` | `--genre-mmo` | `#22D3EE` | 10.41 | `users` | World of Warcraft |
| MOBA | `moba` | `--genre-moba` | `#F472B6` | 7.10 | `crown` | League of Legends |
| Platformer | `platformer` | `--genre-platformer` | `#FDE047` | 14.27 | `human-arms-up` | Hollow Knight |
| Puzzle | `puzzle` | `--genre-puzzle` | `#A5F3FC` | 15.07 | `blocks` | — |
| Racing | `racing` | `--genre-racing` | `#FDA4AF` | 9.95 | `car` | — |
| RPG | `rpg` | `--genre-rpg` | `#FBBF24` | 11.27 | `sword` | Elden Ring, Baldur's Gate 3 |
| Sandbox | `sandbox` | `--genre-sandbox` | `#D9A066` | 8.21 | `box` | Minecraft |
| Shooter | `shooter` | `--genre-shooter` | `#FF8A3D` | 8.02 | `target` | Call of Duty: Warzone, Counter-Strike 2, Fortnite |
| Simulation | `simulation` | `--genre-simulation` | `#A3E635` | 12.47 | `sliders` | Stardew Valley, Factorio |
| Sports | `sports` | `--genre-sports` | `#60A5FA` | 7.40 | `trophy` | Rocket League |
| Strategy | `strategy` | `--genre-strategy` | `#2DD4BF` | 10.10 | `castle` | Civilization VI, Age of Empires IV |
| Other | `other` | `--genre-other` | `#BDB8B0` | 9.54 | `gamepad` | fallback for an unmapped genre |

Order everywhere: as in this table (alphabetical, "Other" last). The genre-to-label/colour/symbol map lives once, in the catalogue feature; shared components do not know genres [D-17].

### Platforms [default]

| Label | URL value | Covers |
|-------|-----------|--------|
| PC | `pc` | Windows, macOS, Linux |
| PlayStation | `playstation` | all PlayStation consoles |
| Xbox | `xbox` | all Xbox consoles |
| Nintendo | `nintendo` | all Nintendo consoles |
| Mobile | `mobile` | iOS, Android |

Order as listed, on tiles and filters. Other platforms are not shown.

---

## Icons

- Sizes 24px and 48px only (the art has a 24-unit grid; other sizes blur). `fill: currentColor`, `shape-rendering: crispEdges`.
- Decorative: `aria-hidden="true"`. Every icon sits next to a text label; there are no icon-only buttons.
- UI icons: `gamepad` (wordmark, favicon, empty catalogue), `search` (search field, no results, not found), `arrow-left` (back), `external-link` (Wikidata), `warning-diamond` (error), plus the genre symbols above.
- Keep the MIT licence notice with the copied path data.

---

## Layout

**Shell (all pages)**

| Part | Contract |
|------|----------|
| Skip link | "Skip to content", first focusable element, visible on focus |
| Header | `<header>`, height 64px, surface, 2px bottom border, not sticky. Only the wordmark: `gamepad` icon (24px) and "Gametutor" (Heading role, uppercase), one link to `/games` |
| Main | `<main>`, centred, `max-width: 72rem`, padding 16px below 640px and 32px from 640px |
| Footer | `<footer>`, surface, 2px top border, padding 24px. Text "Game data from Wikidata (CC0)." with "Wikidata" linking to `https://www.wikidata.org` |
| Sticky footer | Shell is at least `100vh`; footer stays at the bottom on short pages |

Remove the Angular logo, the "Home" label, the Twitter and YouTube links and the "Game Tutorial" heading from `app.component`.

One breakpoint: 640px (an SCSS variable, because media queries cannot read custom properties).

**Catalogue page `/games`** (top to bottom)

1. `h1` "Games" (Display)
2. Search field, full width up to 24rem
3. "Genre" filter group, then "Platform" filter group: each `role="group"` with a visible 700/14px label, buttons wrap with 8px gap
4. Result line: count on the left, "Clear filters" (secondary) beside it when any search or filter is active
5. Tile grid: `grid-template-columns: repeat(auto-fill, minmax(min(16rem, 100%), 1fr))`, gap 24px

Filters stay visible on small screens (no drawer or collapse). Below 640px genre filter buttons show no symbol, to save space.

**Tile** [D-11, D-12]

```
+------------------------------------+
| [48px symbol]  RPG, Strategy       |  band: main genre colour, dark ink, padding 8px 16px
+------------------------------------+
| Baldur's Gate 3                    |  Heading role, h2, padding 16px
|                                    |
| [PC] [PlayStation] [Xbox]          |  tags, pinned to bottom
+------------------------------------+
```

**Game page `/games/:slug`** (top to bottom)

1. "Back to games" (secondary button style, `arrow-left` icon)
2. Game header: non-interactive tile frame, full content width. Band: main genre symbol, main and extra genre names. Body: `h1` name (Display), platform tags, "View on Wikidata" (secondary button style, `external-link` icon)
3. `h2` "Tutorials" (Heading)
4. Empty message box (links arrive in Phase 3)

The game's website field, release date and mock link list are not shown.

**Not found** (`**` route and unknown slug): one centred message box with `h1`, text and primary "Back to games".

---

## Interaction Contracts

**Tiles**
- The whole tile is one link (`a`) to the game page. Keyboard focus and hover look the same plus the focus outline for keyboard.
- Sorted by name A–Z.

**Search** [CAT-02]
- Filters while typing, from the first character; no submit button.
- Case-insensitive substring of the name; surrounding spaces, diacritics and apostrophes are ignored ("baldurs" finds "Baldur's Gate 3").

**Filters** [D-13]
- Toggle buttons with `aria-pressed`. Several per group. "Or" within a group, "and" between genre, platform and search. A game matches a genre if it is its main genre or one of its extra genres.
- Pressed: accent fill, dark ink, accent border, pushed in. The position and fill change, so the state does not rest on colour alone.
- A group offers only values that at least one loaded game has, plus any value selected through the address.
- "Clear filters" empties search, genre and platform.

**Address state** [D-14]
- `/games?q=zelda&genre=rpg&genre=shooter&platform=pc`: one repeated parameter per selected value; order `q`, `genre`, `platform`; empty ones are left out.
- Every change updates the address immediately with `replaceUrl`, so the browser's Back button leaves the catalogue instead of undoing filters.
- Unknown values are ignored.
- Opening a shared address shows the same search and pressed buttons.

**Navigation**
- "Back to games" returns to the catalogue with the search, filters and scroll position the visitor had. On a direct visit it opens `/games` unfiltered. Browser Back does the same.
- Route change moves focus to the main content.
- Document titles: "Games · Gametutor", "{game name} · Gametutor", "Page not found · Gametutor".
- Game address: readable slug from the name, stored with the game, for example `/games/the-legend-of-zelda-breath-of-the-wild` [default].
- `/` redirects to `/games`. The unreachable `category` route is removed; `/edit` shows not-found.

**External link**
- "View on Wikidata" opens `https://www.wikidata.org/wiki/{id}` in a new tab with `rel="noopener noreferrer"`; accessible name ends with "(opens in new tab)". Hidden if the game's provider is not Wikidata [D-08, PRP-05].

**Loading and failure** [D-06]
- Loading message appears at once in place of filters and grid (game page: in place of the content below "Back to games").
- After 10 seconds without an answer, or on any failed request, show the error message. An error is never shown as an empty catalogue.
- "Reload games" / "Reload game" runs the request again; the loading message returns meanwhile.
- "Unknown slug" (request succeeded, no game) shows "Game not found", not the error.

---

## Component Contracts

In `src/app/shared/ui/`, standalone, OnPush, signal inputs and outputs, no services, routes or Supabase [D-17, D-19, D-20]. Attribute selectors let features keep native `button` and `a` elements and apply `routerLink` themselves.

| Component | Selector | Inputs / outputs | Appearance and behaviour |
|-----------|----------|------------------|--------------------------|
| Button | `button[appButton], a[appButton]` | `variant: 'primary' \| 'secondary'` (default secondary) | Body 700, padding 8px 16px, min-height 44px, border 2px, hard shadow. Primary: accent fill, dark ink. Secondary: surface fill, text colour. Disabled: no shadow, muted text |
| Filter button | `button[appFilterButton]` | `pressed: boolean` | Body 700, `type="button"`, sets `aria-pressed`; optional projected icon (24px). The click is the native event |
| Tag | `app-tag` | projected text | Label 400, padding 4px 8px, raised fill, no border, no shadow, not focusable (so it does not look like a button) |
| Tile frame | `a[appTileFrame], div[appTileFrame]` | slots `[tileBand]` and default | Surface, border 2px, hard shadow; band background `var(--tile-color, var(--color-surface-raised))`. Lift on hover and focus only on the `a` form |
| Input field | `app-input-field` | `label`, `type`, `value`, `placeholder`; output `valueChange` | Visible label above, 44px high, surface, 2px border, optional projected leading icon |
| Status message | `app-status-message` | `kind: 'loading' \| 'empty' \| 'error'`, `heading`, `text`; projected action | Surface box, 2px border, padding 32px, centred. Loading: three 16px squares blinking in steps and the text, `role="status"`. Empty: 48px icon, `role="status"`. Error: danger border and icon, `role="alert"` |
| Icon | `app-icon` | `name`, `size: 24 \| 48` | Inline SVG from the local icon map |

The status message also takes `headingLevel: 1 | 2 | 3` (default 2): 1 on not-found pages, 3 under "Tutorials". The heading looks the same at every level.

Feature-level (catalogue), not shared: game tile, filter group, game header, genre and platform map. App shell: header and footer. The existing empty `shared/button` stub is replaced.

### Tokens and styles [D-18]

- All colour, spacing, font, size, border and shadow values are CSS custom properties on `:root`, in one file (`src/styles/tokens.scss`, imported by `src/styles.scss`). Also `--radius: 0`, `--border-width: 2px`, `--control-height: 44px`, `--content-width: 72rem`.
- Components contain no literal colours, font names or spacing values.
- Base element styles (body, headings, links, focus, skip link) and any repeated hard-edge mixin are global, which keeps component styles under the 2 kB warning budget.
- Favicon: the `gamepad` symbol in accent on bg as SVG, replacing the Angular icon. `<meta name="theme-color" content="#12101C">`.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary action | Opening a game tile (label is the game name). There is no create or submit action in this phase |
| Button labels | "Clear filters", "Reload games", "Reload game", "Back to games", "View on Wikidata" |
| Page title | "Games" |
| Search label / placeholder | "Search games" / "Game name" |
| Filter group labels | "Genre", "Platform" |
| Result count | "15 games", "1 game", "3 of 15 games" (the "of" form while anything is active), announced via `aria-live="polite"` |
| Loading | "Loading games…" / "Loading game…" |
| Empty state heading (no games at all) | "No games yet" |
| Empty state body | "The catalogue is empty. Check back soon." |
| No results heading | "No games found" |
| No results body | "No game matches your search and filters." with "Clear filters" |
| Error state (catalogue) | Heading "Games can't be loaded". Body "The game database is not responding. It may be paused after a quiet period. Try again in a few minutes. If it still fails, tell the group's admin." with "Reload games" |
| Error state (game page) | Heading "This game can't be loaded", same body, with "Reload game" |
| Tutorials section (no links yet) | Heading "No tutorials yet". Body "Adding tutorial links is not available yet." |
| Unknown address | Heading "Page not found". Body "There is no page at this address." with "Back to games" |
| Unknown game | Heading "Game not found". Body "This game is not in the catalogue." with "Back to games" |
| Destructive confirmation | None: this phase has no destructive action |

The existing Swiss German not-found text is replaced.

---

## UI Considerations

Applicable state considerations resolved: 18 covered, 3 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | Tile grid | ✅ covered | An empty catalogue shows "No games yet"; a filtered-out catalogue shows "No games found" with "Clear filters" |
| empty | Tutorials section | ✅ covered | The game page shows "No tutorials yet" under "Tutorials" |
| empty | Search field and filters | ✅ covered | With nothing entered or pressed, all games show and "Clear filters" is hidden |
| loading | Tile grid, filters, game page | ✅ covered | A loading message with `role="status"` replaces the content until data or failure |
| error | Tile grid, game page | ✅ covered | Failure or a 10 second timeout shows the error copy and a reload button, never an empty grid |
| error | Address parameters | ✅ covered | Unknown filter values are ignored; an unknown slug shows "Game not found" |
| populated | Tile grid | ✅ covered | 15 tiles, A–Z, each with genre band, symbol, name and platform tags |
| partial | Game tile and header | ✅ covered | An unmapped main genre shows "Other"; without extra genres the band shows only the main genre; a game without platforms shows no tag row; a non-Wikidata game shows no Wikidata link |
| partial | Filter groups | ✅ covered | Only values present in the catalogue or selected in the address are offered |
| overflow | Tile grid | ✅ covered | The page scrolls; grid columns follow the width; no pagination |
| overflow | Filter groups | ✅ covered | Buttons wrap onto further rows; no horizontal scrolling |
| overflow | Header | ✅ covered | Only the wordmark, which fits at 320px |
| zero-one-many | Tile grid and count | ✅ covered | Zero shows the message, one tile keeps its column width, the count reads "1 game" or "n games" |
| long-text | Tile name | 🧪 backstop | Visual check at 320px and 1280px: "The Legend of Zelda: Breath of the Wild" wraps fully inside its tile, nothing clipped |
| long-text | Game name on game page | 🧪 backstop | Visual check at 320px: the same name at 48px wraps without horizontal page scrolling |
| long-text | Search input | ✅ covered | Long input scrolls inside the field and filters normally |
| long-text | Buttons and tags | ✅ covered | Labels are fixed short strings; tags and buttons wrap as whole items |
| overflow | Whole page | 🧪 backstop | Visual check at 320px and at 200% zoom: no horizontal scrolling on any page |
| loading, error | Header, footer, not-found page | ✅ covered | Static content that needs no game data, so it stays usable while the backend loads or fails |
| long-text | Genre band | ✅ covered | Several genre names wrap inside the band; the band grows |
| loading | Reload button | ✅ covered | Reloading swaps the error box for the loading message, so a second click is not possible |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not applicable (no shadcn) |
| third-party registries | none | not applicable |

Third-party assets taken from npm (licence and version checked 2026-12-27):

| Package | Version | Licence | Use |
|---------|---------|---------|-----|
| `@fontsource/jersey-10` | 6.0.0 | OFL-1.1 | Font files and CSS |
| `@fontsource/atkinson-hyperlegible` | 6.0.0 | OFL-1.1 | Font files and CSS |
| `pixelarticons` | 2.4.2 | MIT | SVG path data copied, not installed |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved 2026-12-27 (checker 7/7; look, genre list and state coverage confirmed by the user)
