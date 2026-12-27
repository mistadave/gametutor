---
phase: 01-public-game-catalogue
plan: 11
subsystem: ui
tags: [angular, game-page, navigation, apache, nginx, docker-compose, security-headers, smoke-test, karma]

requires:
  - phase: 01-public-game-catalogue plan 02
    provides: "Dockerfile, compose.yaml, nginx template, smoke.sh, render.mjs"
  - phase: 01-public-game-catalogue plan 03
    provides: "GameStore, Game, FakeGamesApi, route /games/:slug"
  - phase: 01-public-game-catalogue plan 07
    provides: "ButtonComponent, StatusMessageComponent, withAppName"
  - phase: 01-public-game-catalogue plan 08
    provides: "tile frame, tag, genre and platform maps, fromCatalogue navigation state"
  - phase: 01-public-game-catalogue plan 09
    provides: "scripts/check-architecture.mjs"
  - phase: 01-public-game-catalogue plan 10
    provides: "filter state in the address, which the way back restores"
provides:
  - "GameHeaderComponent (app-game-header, input game) with the Wikidata link"
  - "GamePageComponent with loading, failure, unknown and found states, way back and title"
  - "public/.htaccess: direct links, caching and headers on Apache"
  - "compose service and profile webhost (port 8081)"
  - "smoke.sh: every page rendered, response headers, caching of config.json"
  - "README section 'Put the portal on a web server'"
affects: [phase 3 (tutorial links go into the Tutorials section), phase 7 (public release)]

actuals:
  tokens: 6700
  tasks: 3
  commits: 5
commits: 5
plan_head_before: 034fc04018b7e5f503e0535ee22929ae6856387a
plan_head_after: ad5219925c182941d221e105cf6f20442f909c04

tech-stack:
  added: []
  patterns:
    - "A page finds its item in the loaded store: undefined while there are no items, null when none matches"
    - "A page whose title depends on data has no route title and sets it in an effect with withAppName"
    - "Both hosting variants must pass the same scripts/smoke.sh"

key-files:
  created:
    - src/app/catalogue/components/game-header/game-header.component.ts
    - src/app/catalogue/components/game-header/game-header.component.html
    - src/app/catalogue/components/game-header/game-header.component.scss
    - src/app/catalogue/components/game-header/game-header.component.spec.ts
    - src/app/catalogue/pages/game-page/game-page.component.html
    - src/app/catalogue/pages/game-page/game-page.component.scss
    - public/.htaccess
  modified:
    - src/app/catalogue/pages/game-page/game-page.component.ts
    - src/app/catalogue/pages/game-page/game-page.component.spec.ts
    - deploy/nginx/default.conf.template
    - compose.yaml
    - scripts/smoke.sh
    - README.md

key-decisions:
  - "The game page asks for loading before failure: during a reload the resource still reports the old error"
  - "The navigation state is read through Location.getState(), not history.state, so specs can see it"
  - "The three protective headers are sent on error answers too (nginx 'always', Apache 'Header always')"

requirements-completed: [CAT-07, PRP-05]

coverage:
  - id: D1
    description: "A game page shows name, genres and platforms like its tile, the Wikidata link only for Wikidata games, and that there are no tutorials yet"
    requirement: "CAT-07"
    verification:
      - kind: unit
        ref: "game-header.component.spec.ts#GameHeaderComponent; game-page.component.spec.ts#shows the header of the game, then its tutorials"
        status: pass
      - kind: e2e
        ref: "bash scripts/smoke.sh http://localhost:8080 (renders /games/elden-ring)"
        status: pass
    human_judgment: false
  - id: D2
    description: "'View on Wikidata' opens the game's own entry in a new tab; other sources show no link"
    requirement: "PRP-05"
    verification:
      - kind: unit
        ref: "game-header.component.spec.ts#leads to the Wikidata entry of the game in a new tab, #has no Wikidata link for a game from another game list"
        status: pass
    human_judgment: false
  - id: D3
    description: "Loading, failure with reload, unknown game, the way back and the tab title"
    requirement: "CAT-07"
    verification:
      - kind: unit
        ref: "game-page.component.spec.ts#GamePageComponent"
        status: pass
      - kind: manual_procedural
        ref: "one-off headless Chrome script on the Docker image (not committed): search, filter and scroll position restored by the button and by browser Back"
        status: pass
    human_judgment: false
  - id: D4
    description: "Direct links, headers and caching on the Docker image and on Apache"
    verification:
      - kind: e2e
        ref: "bash scripts/smoke.sh http://localhost:8080 and http://localhost:8081, 16 of 16 PASS each"
        status: pass
    human_judgment: false
  - id: D5
    description: "The long name wraps inside the header at 320px; no sideways scrolling at 320px or 200% zoom"
    requirement: "CAT-07"
    verification:
      - kind: unit
        ref: "game-header.component.spec.ts#wraps the name ... inside the header at 320px"
        status: pass
      - kind: manual_procedural
        ref: "same headless Chrome script: scrollWidth equals clientWidth on catalogue, game, unknown game and unknown address; screenshots looked at by the executor"
        status: pass
    human_judgment: true
    rationale: "Backstop truths of the plan; the check in a real Windows browser is still open"
  - id: D6
    description: "No invented tutorial links, ratings or counts (prohibition)"
    verification:
      - kind: unit
        ref: "game-page.component.spec.ts#says plainly that there are no tutorials, and shows no invented links or numbers"
        status: pass
    human_judgment: true
    rationale: "The plan marks this prohibition as verification by judgment"

duration: 8 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 11: Game page and direct links Summary

**A game's page shows its header, Wikidata source and the empty Tutorials section with a clear answer in every state, and direct links to it open both in the Docker image (nginx) and on an ordinary Apache web host.**

## Performance

- **Duration:** about 8 min
- **Started:** 2026-12-27T19:08:01Z
- **Completed:** 2026-12-27T19:16Z
- **Tasks:** 3
- **Files:** 13 changed (7 created, 6 modified)

## Task Commits

1. **Task 1 (RED): game header and Tutorials section** - `2ffc492` (test)
2. **Task 1 (GREEN): details and Wikidata source** - `0c96f3c` (feat)
3. **Task 2 (RED): page states and way back** - `165a73d` (test)
4. **Task 2 (GREEN): waiting, failure, unknown game, way back, title** - `12b8ffb` (feat)
5. **Task 3: direct links on both hosts** - `ad52199` (feat)

## TDD record

- **Task 1 RED:** `npm run test:ci`, exit 1, 12 of 160 failed (all 12 new tests), against a header skeleton that drew nothing. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for seven targets (main heading, Wikidata link, genre band, platform tags, no link for another source, page headings, empty message).
- **Task 1 GREEN:** 160 of 160.
- **Task 2 RED:** exit 1, 15 of 172 failed. `RED_EVIDENCE_OK` for six targets (loading below the way back, reload, unknown box, back after a tile, back after a direct visit, title).
- **Task 2 GREEN:** 172 of 172. The first GREEN run had one failure, see deviation 1.
- **Semantic assessment:** every recorded target ran and failed on its planned assertion; no load, setup or compile fault.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-11/` (ignored by git).

## Verification results

All checks ran locally against the local Supabase stack. The tree already contained plan 01-10, so the image built here includes it.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 172 of 172 passed |
| `npm run build` | exit 0, no budget warning, initial total 291.86 kB |
| `node scripts/check-architecture.mjs` | 61 files, 0 problems; also before each implementation commit |
| `node --test scripts/check-architecture.test.mjs` | 36 of 36 |
| `docker compose up --build --detach --wait && bash scripts/smoke.sh http://localhost:8080` | 16 PASS, 0 FAIL |
| `npm run build && docker compose --profile webhost up --detach --wait webhost && bash scripts/smoke.sh http://localhost:8081` | 16 PASS, 0 FAIL |
| `smoke.sh` header checks against a server without the headers | FAIL as expected |
| `docker compose config --services` | only `portal` |
| `dist/gametutor/.htaccess` | present after build |
| Wikidata base address in `src/app/catalogue/` | one file |
| `render.mjs /games/elden-ring "This game can't be loaded"` with an unreachable backend | PASS |
| `sb_secret_` / `service_role` in `dist/` | one match, the key prefix test inside supabase-js; no key |
| Headless Chrome: way back | search, filter and scroll position 450 restored by the button and by browser Back; direct visit opens `/games` |
| Headless Chrome: 320px, 640px at scale 2, 1280px | no sideways scrolling; Zelda name on 3, 2 and 1 lines inside the header |
| Headless Chrome: keyboard on the game page | 4px focus outline on skip link, wordmark, back, Wikidata button, footer link |
| Human check (Windows browser) | not run |

No migration changed, so no database push was needed. No package was installed. The image `httpd:2.4`, named by the plan, was used for the local check only.

The portal and webhost containers are removed again. The Supabase stack is still running.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Loading is asked before failure**
- **Found during:** Task 2
- **Issue:** The plan's order (failure, loading) kept the old error box on screen while "Reload game" ran, against the UI-SPEC and the plan's own behaviour.
- **Fix:** Loading first, as on the catalogue page and in RESEARCH Pattern 2.
- **Files modified:** game-page.component.html
- **Committed in:** `12b8ffb`

**2. [Rule 2 - Missing Critical] Cause of a failed load in the console**
- **Found during:** Task 2
- **Issue:** A visitor who opens a game directly never runs the catalogue page, so the error was logged nowhere.
- **Fix:** Same effect as on the catalogue page, with a spec.
- **Committed in:** `165a73d`, `12b8ffb`

**3. [Rule 2 - Missing Critical] Two small additions to the hosting checks**
- `smoke.sh` checks the three headers on `/config.json` too, because nginx repeats them there separately.
- The `webhost` service has a health check, so that `--wait` waits for a listening server.
- **Committed in:** `ad52199`

**Total deviations:** 3 auto-fixed. No scope creep.

## Known limits

- After a reload on a game page, "Back to games" restores search and filters, but the list starts at the top: the router keeps scroll positions in memory only.
- On the local Apache, `/media/` shows a folder listing (public font files only). Whether a web host does that depends on its settings. nginx answers 403.
- Without `mod_headers` an Apache host sends neither the protective headers nor the no-cache rule; the smoke test reports it.
- The portal must sit at the root of a domain.

## Open for the end-of-phase check

The plan's human check: `docker compose up --build --detach --wait`, then in a Windows browser filter, scroll, open the Zelda game, go back by button and by browser Back, reload, use the keyboard, 320px and 200% zoom.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

This was the last plan of phase 1. Phase 3 fills the "Tutorials" section of the game page. Phase 7 can use either hosting variant.

## Self-Check: PASSED

The created files exist, the five commits are ancestors of HEAD, and the changed files hold no stubs. No security surface beyond the plan's threat model.
