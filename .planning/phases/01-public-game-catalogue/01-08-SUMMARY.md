---
phase: 01-public-game-catalogue
plan: 08
subsystem: ui
tags: [angular, shared-ui, tile, tag, genres, platforms, grid, accessibility, karma]

requires:
  - phase: 01-public-game-catalogue plan 03
    provides: "Game model, Constants, GameStore, EXAMPLE_GAMES, FakeGamesApi, /games/:slug"
  - phase: 01-public-game-catalogue plan 04
    provides: "design tokens, hard-edge and motion mixins, IconComponent"
provides:
  - "TileFrameComponent: a[appTileFrame], div[appTileFrame] with slots [tileBand] and default, band colour from --tile-color"
  - "TagComponent (app-tag)"
  - "GENRES, genreInfo, genreLabels and PLATFORMS, platformInfos"
  - "GameTileComponent (app-game-tile, input game) and the catalogue grid"
affects: [01-10, 01-11]

actuals:
  tokens: 6099
  tasks: 2
  commits: 4
plan_head_before: d6d074d17df783a8849cbc9f7ed0b190de2bdb52
plan_head_after: 4724cae94b9866198db15469011472ecd8957fdf

tech-stack:
  added: []
  patterns:
    - "Label, colour, symbol and order of database enums are described once, as a Record over the enum type, ordered by Constants"
    - "The tile frame only paints the band; whoever fills the slot [tileBand] lays it out and sets its text colour"

key-files:
  created:
    - src/app/shared/ui/tile-frame/tile-frame.component.ts
    - src/app/shared/ui/tile-frame/tile-frame.component.scss
    - src/app/shared/ui/tile-frame/tile-frame.component.spec.ts
    - src/app/shared/ui/tag/tag.component.ts
    - src/app/shared/ui/tag/tag.component.spec.ts
    - src/app/catalogue/model/genres.ts
    - src/app/catalogue/model/platforms.ts
    - src/app/catalogue/components/game-tile/game-tile.component.ts
    - src/app/catalogue/components/game-tile/game-tile.component.html
    - src/app/catalogue/components/game-tile/game-tile.component.scss
    - src/app/catalogue/components/game-tile/game-tile.component.spec.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.scss
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts
  modified:
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts

key-decisions:
  - "A genre is named once per band: extra genres that repeat the main genre or each other (several unknown ones become 'Other') are dropped"
  - "The band text colour belongs to the content of [tileBand], not to the tile frame, because the fallback band is dark"

requirements-completed: []  # set by the ready-ids gate after this file; see STATE.md and REQUIREMENTS.md

coverage:
  - id: D1
    description: "Every game is a tile with the colour, symbol and names of its genres and its name; the whole tile is one link"
    requirement: "CAT-01"
    verification:
      - kind: unit
        ref: "src/app/catalogue/components/game-tile/game-tile.component.spec.ts#GameTileComponent, #genres"
        status: pass
      - kind: e2e
        ref: "node scripts/render.mjs /games \"RPG, Strategy\""
        status: pass
    human_judgment: false
  - id: D2
    description: "Platforms show as tags in a fixed order; unknown values are left out and a game without platforms has no tag row"
    requirement: "CAT-01"
    verification:
      - kind: unit
        ref: "game-tile.component.spec.ts#platforms, #GameTileComponent; src/app/shared/ui/tag/tag.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Grid with a 24px gap, one column width for a single tile, equal heights in a row, tags on the bottom edge"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts#CataloguePageComponent"
        status: pass
    human_judgment: false
  - id: D4
    description: "At 1280px and 320px the long Zelda name wraps fully, nothing is clipped, and the page does not scroll sideways"
    requirement: "UI-01"
    verification:
      - kind: manual_procedural
        ref: "one-off headless Chrome script on the built app (not committed): measurements and screenshots looked at by the executor"
        status: pass
    human_judgment: true
    rationale: "Match with the approved design is a visual judgement; the plan's human check on the Docker image is still open"

duration: 5 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 08: Game tiles Summary

**The catalogue shows the 15 games as pixel-arcade tiles with a genre band (colour, symbol, names), a large name and platform tags, built on a shared tile frame and tag.**

## Performance

- **Duration:** about 5 min
- **Started:** 2026-12-27T13:37:35Z
- **Completed:** 2026-12-27T13:41Z
- **Tasks:** 2
- **Files:** 15 changed

## Task Commits

1. **Task 1 (RED): failing tests for the tiles** - `e58898d` (test)
2. **Task 1 (GREEN): genre colour, symbol and name** - `58fa4d2` (feat)
3. **Task 2 (RED): failing tests for the platform tags** - `2d896b9` (test)
4. **Task 2 (GREEN): platforms on each tile** - `4724cae` (feat)

## TDD record

- **Task 1 RED:** `npm run test:ci`, exit 1, 20 of 84 failed, against skeletons that drew nothing (committed with the tests so that they compile). `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for eight targets:
  - `GameTileComponent`: one link with the full name; colour, symbol and names in the band; fixed order of extra genres
  - `genres`: unknown value gives Other; one entry per database genre in the same order
  - `CataloguePageComponent`: one tile per game in the order of the store
  - `TileFrameComponent`: band colour with fallback; the link form lifts on keyboard focus
- **Passed at once in Task 1 RED:** "stretches the tiles of one row to the same height" (the old name list had equal heights too).
- **Spec fault found in the first GREEN run:** the long-word test compared `scrollHeight` with `clientHeight` and failed by 1px of font rounding. It now asserts that the heading has visible overflow and no line clamp. The corrected spec is in `58fa4d2`. 84 of 84 passed.
- **Task 2 RED:** exit 1, 8 of 94 failed. `RED_EVIDENCE_OK` for five targets: platform order on the tile, unknown value left out, tags as plain text, `platformInfos`, tag text.
- **Passed at once in Task 2 RED:** "has no tag row for a game without platforms" and "cannot be focused". Both guard against adding too much.
- **Task 2 GREEN:** 94 of 94 passed.
- **Semantic assessment:** every recorded target ran and failed on its planned assertion; no load, setup or compile fault.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-08/` (ignored by git).

## Verification results

All checks ran locally against the local Supabase stack.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 94 of 94 passed |
| `npm run build` | exit 0, no budget warning, initial total 290.52 kB (unchanged), catalogue chunk 246.33 kB |
| `node scripts/render.mjs /games "RPG, Strategy"` | PASS, no foreign host |
| `node scripts/render.mjs /games "PlayStation"` | PASS |
| `node scripts/render.mjs /games/elden-ring "Elden Ring"` | PASS |
| Built app at 1280px | 15 tiles, A to Z, 3 columns, equal heights per row, nothing clipped or outside its tile, no sideways scrolling; Zelda name on 2 lines |
| Built app at 320px | 1 column, nothing clipped, no sideways scrolling; Zelda name on 2 lines |
| Built app by keyboard and pointer | Tab reaches the tile (outline, lifted 4px); hover gives the accent shadow without covering neighbours; Enter opens the game with `fromCatalogue` set |
| Component styles of the new files (searched by hand) | no literal colour, font or px/rem/em length |
| `shared/` (searched by hand) | no genre value, no import from `core/`, a feature or the router |
| `node scripts/check-architecture.mjs` | not run: plan 01-09 creates the script |
| Human check (`docker compose up`, http://localhost:8080/games) | not run: the plan places it after wave 4 |

No migration changed, so no database push was needed. No package was installed.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Spec for the catalogue page**
- **Found during:** Task 1
- **Issue:** The acceptance criterion "one tile per game, in the order of the store" had no spec file in the plan's file list.
- **Fix:** Added `catalogue-page.component.spec.ts` (order, grid and gap, single tile width, equal heights, tags on the bottom edge). Plan 01-10 lists the same file and should extend it, not replace it.
- **Committed in:** `e58898d`, `2d896b9`

**Total deviations:** 1 auto-fixed. No scope creep.

## Notes for later plans

- Plan 01-11: the game header uses `div[appTileFrame]`. The frame sets only the band background and padding; the header must lay out its `[tileBand]` content and set `color: var(--color-on-accent)`, as `.genres` in the game tile does.
- The accessible name of a tile link is all its text (genres, name, platforms), not the name alone.

## Known limits

- Loading and failure are still the plain texts of plan 01-03, and an empty catalogue shows an empty grid. Plan 01-10 replaces both with the message box.

## Issues Encountered

The one-off screenshot script failed while removing its temporary Chrome profile, after all checks had run. The profile was removed by hand; no process was left over.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-10 and 01-11 can use the genre and platform maps, the tile frame and the tag. The local Supabase stack is still running.

## Self-Check: PASSED
