---
phase: 03-tutorial-links
plan: 12
subsystem: ui
tags: [angular, resource, linkedsignal, rpc, catalogue, link-counts]

requires:
  - phase: 03-tutorial-links
    provides: public.link_counts() (plan 01), retryAsVisitor (plan 04), LinksApi and links/index.ts (plans 02 to 11)
provides:
  - LinkCounts, the number of visible links of every game, exported by links/index.ts
  - LinksApi.linkCounts
  - the input linkCount and the line with the number on each game tile
affects: [03-14 final check, phase 4 (upvotes)]

actuals:
  tokens: 24568
  basis: touched
  tasks: 1
  commits: 2
plan_head_before: 1846841707e0b11fd875651f4a00046633fa8409
plan_head_after: 0f130f88f22fb5b4897aac96d07ed40fa5b275dd
commits: 2

tech-stack:
  added: []
  patterns:
    - "A value that must survive a new read is kept in a linkedSignal; each read is started by a new value of the resource's params, so none is lost during a running one"

key-files:
  created:
    - src/app/links/data/link-counts.ts
    - src/app/links/data/link-counts.spec.ts
  modified:
    - src/app/links/index.ts
    - src/app/links/data/links.api.ts
    - src/app/links/data/links.api.spec.ts
    - src/app/links/data/links.testing.ts
    - src/app/catalogue/components/game-tile/game-tile.component.ts
    - src/app/catalogue/components/game-tile/game-tile.component.html
    - src/app/catalogue/components/game-tile/game-tile.component.scss
    - src/app/catalogue/components/game-tile/game-tile.component.spec.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts
    - src/app/catalogue/pages/game-page/game-page.component.spec.ts

key-decisions:
  - "LinkCounts.refresh changes the params of its resource instead of calling reload(), which is dropped during a running read"
  - "The counts are read each time the catalogue opens and with 'Reload games'; the pages that change links know nothing about counts"

requirements-completed: [CAT-03]

coverage:
  - id: D1
    description: "Each tile says how many links its game has: 'No links yet', '1 link', 'n links', above the platform tags and part of the link's name"
    requirement: CAT-03
    verification:
      - kind: unit
        ref: "src/app/catalogue/components/game-tile/game-tile.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts#the number of links"
        status: pass
      - kind: automated_ui
        ref: "Throwaway headless Chrome run against the local stack with links inserted by SQL: '2 links' and 'No links yet'"
        status: pass
    human_judgment: false
  - id: D2
    description: "Opening the catalogue again shows the new numbers without a loading message and at the old scroll position"
    requirement: CAT-03
    verification:
      - kind: unit
        ref: "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts#asks once on the first opening, and on the next one again, showing the old numbers meanwhile"
        status: pass
      - kind: automated_ui
        ref: "Throwaway headless Chrome run: scroll position 1832 before and after, no loading message, another game went to '1 link'"
        status: pass
    human_judgment: false
  - id: D3
    description: "A number that is not known is left out, never shown as zero, and failed or slow counts do not hold up the catalogue"
    requirement: CAT-03
    verification:
      - kind: unit
        ref: "src/app/links/data/link-counts.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts#stays usable without the numbers, and writes the problem to the console"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment"
  - id: D4
    description: "At 320px a tile with a long name, a four-digit count and wrapped tags shows everything"
    requirement: CAT-03
    verification:
      - kind: unit
        ref: "src/app/catalogue/components/game-tile/game-tile.component.spec.ts#wraps a very long word inside the tile, without cutting it"
        status: pass
      - kind: automated_ui
        ref: "Throwaway headless Chrome run at 320 CSS pixels: no sideways scrolling, nothing sticks out of a tile"
        status: pass
    human_judgment: true
    rationale: "Backstop item of the UI-SPEC and human-check of the plan: the look of the tile is for a person"

duration: 9min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 12: The number of links on each tile Summary

**The catalogue now says on every tile how many links wait behind it, read apart from the games so that nothing waits for the number.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 9 min, including the reading
- **Started:** 2026-12-28T19:26:50Z
- **Completed:** 2026-12-28T19:36:00Z
- **Tasks:** 1
- **Files:** 14 (2 new, 12 changed)

## Accomplishments

- `LinkCounts` reads `link_counts`, keeps the last answer during a new read and after a failed one, and writes only the problem name to the console
- Every tile has one muted line above the platform tags; it keeps its height while the number is unknown, so nothing moves
- The catalogue reads the counts on every opening; `GameStore` is unchanged

## Task Commits

1. **Task 1: Each tile says how many links wait behind it** - `b7d89df` (test), `0f130f8` (feat)

**RED:** 19 new tests failed on their expectations against stubs, the 971 existing ones passed. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats.

## Verification

Run on the committed code (`0f130f8`); the commands that reach the database ran under the shared lock.

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 990 of 990 |
| `node scripts/check-architecture.mjs` | pass, 197 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node scripts/render.mjs /games "$t"` | pass, no foreign host |

**The render check proved only the zero case:** the local database holds no link, so the expected text was "No links yet", which any tile satisfies.

**By a throwaway script, not by a person:** three links inserted by SQL (not through the form) showed as "2 links" and, after going back from a game page, "1 link" on another tile. At 320 CSS pixels nothing scrolled sideways; screenshots of the tile with the longest name and of Elden Ring showed name, number and tags below each other. The three links were deleted by id; the database holds 0 links, as before.

## Decisions Made

The two in the frontmatter.

## Deviations from Plan

**1. [Rule 3 - Blocking] The fake of the game page spec answers `linkCounts`**
- **Found during:** Task 1
- **Issue:** `game-page.component.spec.ts` opens the catalogue too, and its fake of `LinksApi` had no `linkCounts`
- **Fix:** one entry in the fake; the file is not in the plan's list
- **Committed in:** `b7d89df`

**Total deviations:** 1. **Impact:** none on scope.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- A person still has to do the human-check of the plan (the look at 320px, and a link added through the form).
- Not run: the browser and integration tests under `tests/` (plan 13 changes the guidelines version beside this plan), a screen reader, real browser zoom.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
