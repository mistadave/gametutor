---
phase: 01-public-game-catalogue
verified: 2026-12-27T19:38:11Z
status: human_needed
score: 13/14 must-haves verified
covered_files: [".dockerignore",".github/workflows/ci.yml",".gitignore",".planning/phases/01-public-game-catalogue/01-01-PLAN.md",".planning/phases/01-public-game-catalogue/01-01-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-02-PLAN.md",".planning/phases/01-public-game-catalogue/01-02-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-03-PLAN.md",".planning/phases/01-public-game-catalogue/01-03-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-04-PLAN.md",".planning/phases/01-public-game-catalogue/01-04-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-05-PLAN.md",".planning/phases/01-public-game-catalogue/01-05-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-06-PLAN.md",".planning/phases/01-public-game-catalogue/01-06-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-07-PLAN.md",".planning/phases/01-public-game-catalogue/01-07-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-08-PLAN.md",".planning/phases/01-public-game-catalogue/01-08-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-09-PLAN.md",".planning/phases/01-public-game-catalogue/01-09-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-10-PLAN.md",".planning/phases/01-public-game-catalogue/01-10-SUMMARY.md",".planning/phases/01-public-game-catalogue/01-11-PLAN.md",".planning/phases/01-public-game-catalogue/01-11-SUMMARY.md","Dockerfile","README.md","angular.json","compose.yaml","deploy/nginx/default.conf.template","karma.conf.js","package-lock.json","package.json","public/.htaccess","public/config.json","public/favicon.svg","scripts/check-architecture.mjs","scripts/check-architecture.test.mjs","scripts/render.mjs","scripts/smoke.sh","src/app/app.component.html","src/app/app.component.scss","src/app/app.component.spec.ts","src/app/app.component.ts","src/app/app.config.ts","src/app/app.routes.ts","src/app/catalogue/components/filter-group/filter-group.component.spec.ts","src/app/catalogue/components/filter-group/filter-group.component.ts","src/app/catalogue/components/game-header/game-header.component.html","src/app/catalogue/components/game-header/game-header.component.scss","src/app/catalogue/components/game-header/game-header.component.spec.ts","src/app/catalogue/components/game-header/game-header.component.ts","src/app/catalogue/components/game-tile/game-tile.component.html","src/app/catalogue/components/game-tile/game-tile.component.scss","src/app/catalogue/components/game-tile/game-tile.component.spec.ts","src/app/catalogue/components/game-tile/game-tile.component.ts","src/app/catalogue/data/game.store.ts","src/app/catalogue/data/games.api.spec.ts","src/app/catalogue/data/games.api.ts","src/app/catalogue/data/games.testing.ts","src/app/catalogue/index.ts","src/app/catalogue/model/filter-games.spec.ts","src/app/catalogue/model/filter-games.ts","src/app/catalogue/model/game.ts","src/app/catalogue/model/genres.ts","src/app/catalogue/model/platforms.ts","src/app/catalogue/pages/catalogue-page/catalogue-page.component.html","src/app/catalogue/pages/catalogue-page/catalogue-page.component.scss","src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts","src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts","src/app/catalogue/pages/game-page/game-page.component.html","src/app/catalogue/pages/game-page/game-page.component.scss","src/app/catalogue/pages/game-page/game-page.component.spec.ts","src/app/catalogue/pages/game-page/game-page.component.ts","src/app/core/database.types.ts","src/app/core/supabase.service.spec.ts","src/app/core/supabase.service.ts","src/app/core/title.strategy.ts","src/app/not-found/not-found.component.spec.ts","src/app/not-found/not-found.component.ts","src/app/shared/ui/button/button.component.scss","src/app/shared/ui/button/button.component.spec.ts","src/app/shared/ui/button/button.component.ts","src/app/shared/ui/filter-button/filter-button.component.scss","src/app/shared/ui/filter-button/filter-button.component.spec.ts","src/app/shared/ui/filter-button/filter-button.component.ts","src/app/shared/ui/icon/icon.component.spec.ts","src/app/shared/ui/icon/icon.component.ts","src/app/shared/ui/icon/icons.ts","src/app/shared/ui/input-field/input-field.component.scss","src/app/shared/ui/input-field/input-field.component.spec.ts","src/app/shared/ui/input-field/input-field.component.ts","src/app/shared/ui/status-message/status-message.component.html","src/app/shared/ui/status-message/status-message.component.scss","src/app/shared/ui/status-message/status-message.component.spec.ts","src/app/shared/ui/status-message/status-message.component.ts","src/app/shared/ui/tag/tag.component.spec.ts","src/app/shared/ui/tag/tag.component.ts","src/app/shared/ui/tile-frame/tile-frame.component.scss","src/app/shared/ui/tile-frame/tile-frame.component.spec.ts","src/app/shared/ui/tile-frame/tile-frame.component.ts","src/index.html","src/main.ts","src/polyfills.ts","src/styles.scss","src/styles/_mixins.scss","src/styles/tokens.scss","src/test.ts","supabase/config.jsonc","supabase/migrations/20261227120000_games.sql","supabase/tests/database/games_access.test.sql","supabase/tests/database/games_seed.test.sql","tsconfig.app.json","tsconfig.json","tsconfig.spec.json"]
covered_digest: "v4:sha256:48d5eea567fab87ef17c092f16c82f365fc48b4fe25215400e45b0e7036dbf24"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "The games can be browsed online, at a public web address (the word 'online' in the phase goal, REL-01)"
    addressed_in: "Phase 7"
    evidence: "Phase 7 success criterion 1: 'Anyone can open the portal at a public https address, without an account, and see the approved games'. The user moved REL-01 there on 2026-12-27 and accepts Phase 1 locally."
human_verification:
  - test: "Open http://localhost:8080 in your own Windows browser, at a wide window and at about 320px, and once at 200% zoom. Hover a tile, open a game, and go through both pages with Tab."
    expected: "15 tiles in the approved pixel-arcade look: hard edges, genre bands, large pixel names. Hovering lifts a tile without covering its neighbours. The focus is always visible. Nothing scrolls sideways."
    why_human: "Whether the result is the look you approved is your judgement. Layout, wrapping, focus and Back behaviour were measured in headless Chrome on Linux, not in your browser."
  - test: "With a screen reader (NVDA or Windows Narrator), reload /games, then search for text that matches one game and text that matches none. To hear the error, stop the backend or block port 54321 and reload."
    expected: "'Loading games…', the result count and 'No games found' are read politely, and the error is read at once."
    why_human: "The roles are present, but the loading and empty boxes appear together with their text. Some screen readers do not announce that, and no tool here can hear it."
  - test: "Confirm the three must-not rules of the plans (judgement tier): nothing is loaded from third-party hosts; a failed load is never shown as an empty catalogue or an unknown game; no invented tutorial links, ratings or counts."
    expected: "You agree that all three hold. The evidence is in the table 'Prohibitions'."
    why_human: "The plans mark these rules as decided by judgement, so an automated verdict is not final."
---

# Phase 1: Public Game Catalogue Verification Report

**Phase Goal:** As a visitor, I want to browse, search and open the group's games online, so that I can find the game I need help with. ("online" is Phase 7 since 2026-12-27.)
**Verified:** 2026-12-27T19:38:11Z
**Status:** human_needed
**Re-verification:** No (initial verification)

No gaps were found. Three points need a person.

## User Flow Coverage

| Step | Expected | Evidence | Status |
| ---- | -------- | -------- | ------ |
| Open the portal without an account | All approved games as tiles | Fresh browser profile on 8080: `/` leads to `/games`, 15 tiles A to Z, same set as the database | VERIFIED |
| Browse | Name, genre, platforms on each tile | All 15 tiles read from the page, with genre band colour, symbol and tags | VERIFIED |
| Search and filter | Only matching games | Real key events: search and toggle buttons, results compared with the database rows | VERIFIED |
| Open a game | Its page | Enter on a tile, mouse click on a tile edge, 15 direct addresses, reload | VERIFIED |
| Outcome: find the game I need help with | The wanted game is reached and can be shared | `/games?q=zelda&genre=adventure&platform=nintendo` restores the view; `/games/<slug>` opens directly on nginx and Apache | VERIFIED |

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1: the Docker image shows the approved games as designed tiles, without an account | VERIFIED | Container serves the same bundle hashes as a fresh build of the current source. 15 of 15 tiles correct |
| 2 | SC2: tiles can be narrowed by name, platform and genre | VERIFIED | "Or" within a group and "and" between groups matched the database for rpg, rpg+shooter, rpg+shooter+nintendo |
| 3 | SC3: game page shows name, platforms, genre; same page on reload and from a direct link | VERIFIED | 15 of 15 pages match the database. Reload keeps the page. Direct links 200 on 8080 and 8081, also from Windows |
| 4 | SC4: every page, also not-found, has the approved gaming look | VERIFIED | Same header, footer, background and pixel heading on catalogue, game, unknown game, unknown address and `/edit`. Token values equal the UI-SPEC tables. Screenshots checked. Final look is human item 1 |
| 5 | SC5: Wikidata credited, and each game page links to its Wikidata entry | VERIFIED | Footer on every page. 15 of 15 links have the game's ID, `target=_blank`, `rel="noopener noreferrer"`. The 15 IDs resolve on wikidata.org to labels equal to the game names. Enter on the link opened "Elden Ring - Wikidata" in a new tab |
| 6 | SC6: buttons, filter buttons, tiles, tags, inputs and messages exist once as shared components | VERIFIED | Every `<button>` outside `shared/` carries `appButton` or `appFilterButton`; the only `<input>` is in `app-input-field`. Architecture check: 61 files, 0 problems; its 37 tests pass |
| 7 | Search ignores case, accents, apostrophes and outer spaces; blank search shows all; unknown address values are ignored | VERIFIED | Browser: "baldurs", "  ELDEN ", spaces only, `genre=bogus&platform=amiga`. Unit tests cover accents |
| 8 | The address describes the view; filters add no history entry; Back restores search, filters and scroll position | VERIFIED | Back from a filtered catalogue left to the previous page. From a game, button and browser Back restored `platform=pc` and scrollY 998. After a direct visit, "Back to games" opens `/games` |
| 9 | Loading, failure, 10 s timeout, reload and empty catalogue are told apart (D-06) | VERIFIED | Injected in the browser: refused connection, 503, silent backend (error after 10.9 s), failing `config.json`, empty answer. Retry succeeds in each tried case |
| 10 | Keyboard focus stays visible and is never lost | VERIFIED | 4px outline along the tab order; skip link lands in main; filters keep focus without scrolling; Clear filters and releasing an unmatched filter move it to search; Reload games to the heading; Reload game to "Back to games", also when it ends in "Game not found" |
| 11 | No sideways scrolling or clipped text at 320, 640 (200% of 1280) and 1280px; long names wrap | VERIFIED | 21 addresses at each width: no element outside the window, none clipped, scroll width equals window width. The Zelda name takes two lines inside its tile |
| 12 | Visitors read approved games only and change nothing; the 15 games have the approved data | VERIFIED | pgTAP 26 of 26; refused insert (42501) and closed sign-up in the smoke test |
| 13 | One image serves any backend; nothing from foreign hosts; direct links on both web servers | VERIFIED | `smoke.sh` all PASS on 8080 and 8081. `docker run` without the two variables exits 1. No request to a foreign host |
| 14 | Loading, empty and error messages and the result count are announced to screen readers | ? UNCERTAIN | `role=status`, `role=alert` and `aria-live=polite` are present; no screen reader was used. Human item 2 |

**Score:** 13/14 truths verified (0 present, behavior-unverified)

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | Public web address (REL-01, "online" in the goal) | Phase 7 | Phase 7 success criterion 1; user decision of 2026-12-27 |

### Required Artifacts

`verify.artifacts` on all 11 plans: 38 of 38 pass (exist and are substantive). Imports and routes were read for wiring; all are used.

### Key Link Verification

`verify.key-links`: 25 of 26 pass. The other one, plan 01-01 `app-routing.module.ts` to `catalogue/index.ts`, is superseded: plan 01-05 replaced that file with `app.routes.ts`, which lazy-loads `./catalogue`. WIRED.

### Data-Flow Trace (Level 4)

| Artifact | Source | Produces Real Data | Status |
| -------- | ------ | ------------------ | ------ |
| Catalogue page and game page | `GameStore` -> `GamesApi` -> `games` table through the row level security policy | Yes, 15 rows equal to what is rendered | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Unit tests | `npm run test:ci` | 178 of 178 | PASS |
| Module rules | `node scripts/check-architecture.mjs`; `node --test scripts/check-architecture.test.mjs` | 0 problems; 37 of 37 | PASS |
| Access rules and seed data | `npx supabase test db` | 26 of 26 | PASS |
| Production build | `ng build --output-path <scratchpad>` | success, initial 295.65 kB, no budget warning | PASS |
| Built app on both hosts | `bash scripts/smoke.sh` on 8080 and 8081 | all lines PASS | PASS |
| Interaction | Chrome DevTools protocol scripts against 8080 | see truths 1 to 11 | PASS |

The build went to the scratchpad so that `dist/gametutor`, which the Apache container mounts, stayed untouched.

### Probe Execution

No probes declared and none found (`scripts/*/tests/probe-*.sh`).

### Prohibitions (judgement tier, not final until confirmed)

| Must not | Automated verdict | Evidence |
| -------- | ----------------- | -------- |
| Load fonts, scripts, images or trackers from third-party hosts | holds | Network log check on four kinds of page, both hosts |
| Present a failed or timed-out load as an empty catalogue or unknown game | holds | Failure cases of truth 9 all show the error box |
| Show invented tutorial links, ratings or counts | holds | All 15 pages show "No tutorials yet" and nothing else |

### Requirements Coverage

| Requirement | Source Plan | Status | Evidence |
| ----------- | ---------- | ------ | -------- |
| UI-01 | 01-04 to 01-09 | SATISFIED (final look: human item 1) | Truths 4, 6, 11 |
| CAT-01 | 01-01, 01-02, 01-03, 01-08, 01-10 | SATISFIED | Truths 1, 12 |
| CAT-02 | 01-10 | SATISFIED | Truths 2, 7 |
| CAT-04 | 01-10 | SATISFIED | Truths 2, 8 |
| CAT-07 | 01-03, 01-11 | SATISFIED | Truth 3 |
| PRP-05 | 01-06, 01-11 | SATISFIED | Truth 5 |
| REL-01 | 01-02 (frontmatter) | Moved to Phase 7, pending | REQUIREMENTS.md traceability and ROADMAP Phase 7 list it |

No orphaned requirements: REQUIREMENTS.md maps exactly the six IDs above to Phase 1.

### Test Quality Audit

No disabled or focused tests (`fit`, `xit`, `fdescribe`, `xdescribe`, `pending`, `.skip`) in `src`, `scripts` or `supabase/tests`. The seed test states its expected values from the reviewed table, not from the migration, by plan instruction. No blocker.

### Decision Coverage (warning only)

21 of 24 entries found in shipped artifacts. Not found: D-04 (hosted Supabase) and both D-05 entries (public release). All three belong to the release that moved to Phase 7.

### Anti-Patterns Found

No `TBD`, `FIXME`, `XXX`, `TODO`, `HACK` or placeholder markers, no `innerHTML` binding or sanitizer bypass, no `console.log` in application code.

| File | Pattern | Severity | Impact |
| ---- | ------- | -------- | ------ |
| `.planning/ROADMAP.md` (Phase 1 goal) | Still says "online" | Info | Text lags the move of the release to Phase 7 |
| `Dockerfile`, `.github/workflows/ci.yml` | Node 26, while `README.md` asks for Node 22 | Info | Both work; the plan named Node 22 |
| `.github/workflows/ci.yml` | Has not run since the database job was added (nothing pushed) | Info | Its commands pass locally |
| `01-SECURITY.md` | T-01-08, T-01-11, T-01-16 (low) wait for your acceptance | Info | Does not block the phase |

### Human Verification Required

1. **Look and feel in your browser.** Open http://localhost:8080 wide, at about 320px and at 200% zoom; hover, open a game, use Tab. Expected: the approved look, visible focus, no sideways scrolling.
2. **Screen reader.** Reload, search with and without matches, then break the backend. Expected: loading, count and "No games found" read politely, the error at once.
3. **Three must-not rules.** Confirm the table "Prohibitions".

The human checks deferred in plans 01-08, 01-10 and 01-11 are merged into item 1. Their machine-observable parts (keyboard flow, Back and scroll position, reload, 320px, 640px, wrapping, access from Windows by `curl.exe`) were verified above.

### Gaps Summary

None. The phase goal is met locally; the public address is Phase 7.

---

_Verified: 2026-12-27T19:38:11Z_
_Verifier: Claude (gsd-verifier)_
