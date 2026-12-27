---
phase: 01-public-game-catalogue
plan: 06
subsystem: ui
tags: [angular, app-shell, accessibility, focus, skip-link, wikidata, karma]

requires:
  - phase: 01-public-game-catalogue plan 04
    provides: "design tokens, wide mixin, skip-link class, IconComponent"
  - phase: 01-public-game-catalogue plan 05
    provides: "standalone AppComponent, routes, AppTitleStrategy specs"
provides:
  - "Frame of every page: skip link, header with wordmark, main#main, footer with the Wikidata credit"
  - "Focus moves to main after a change to another path, not on first load or query changes"
affects: [01-07, 01-09, 01-10, 01-11]

actuals:
  tokens: 3252
  tasks: 2
  commits: 4
plan_head_before: fa860ed3de6ac32332025bb744fde5632945bfb1
plan_head_after: cdf2d52f15100cef1c0036a43138cbc5b1b0f9a8

tech-stack:
  added: []
  patterns:
    - "The shell owns the only main element; pages render inside it and add no frame of their own"

key-files:
  created: []
  modified:
    - src/app/app.component.ts
    - src/app/app.component.html
    - src/app/app.component.scss
    - src/app/app.component.spec.ts

key-decisions:
  - "The focus outline of main is drawn inside its edge, so it shows on narrow screens too"
  - "A new page means a changed path without query and fragment; the first NavigationEnd is only recorded"

requirements-completed: []  # UI-01 and PRP-05 are shared with unfinished plans and stay open

coverage:
  - id: D1
    description: "Every page has the Gametutor wordmark leading to the games; the Angular logo and social links are gone"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/app.component.spec.ts#AppComponent"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every page credits Wikidata (CC0) in the footer with a link to wikidata.org"
    requirement: "PRP-05"
    verification:
      - kind: unit
        ref: "src/app/app.component.spec.ts#AppComponent credits Wikidata in the footer"
        status: pass
      - kind: e2e
        ref: "node scripts/render.mjs /games and /no-such-page \"Game data from\""
        status: pass
    human_judgment: false
  - id: D3
    description: "Skip to content comes first, focus lands in the content after a page change and stays visible for keyboard users"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/app.component.spec.ts#AppComponent with the keyboard"
        status: pass
      - kind: e2e
        ref: "one-off headless Chrome script with real Tab and Enter presses on the built app (not committed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The frame matches the approved design and fits a 320px wide screen"
    requirement: "UI-01"
    verification:
      - kind: manual_procedural
        ref: "no sideways scrolling at 320px on /games, a game page and an unknown address; screenshots looked at by the executor"
        status: pass
    human_judgment: true
    rationale: "The look, including the outline around the content after a page change, is a visual judgment"

duration: 4 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 06: The frame of every page Summary

**Every page now has the Gametutor wordmark, the Wikidata (CC0) credit in the footer, a skip link, and focus that lands in the content after a page change.**

## Performance

- **Duration:** about 4 min
- **Started:** 2026-12-27T13:13:03Z
- **Completed:** 2026-12-27T13:16:49Z
- **Tasks:** 2
- **Files modified:** 4

## Task Commits

1. **Task 1 (RED): failing tests for the frame** - `36e080c` (test)
2. **Task 1 (GREEN): wordmark and Wikidata credit** - `503d34e` (feat)
3. **Task 2 (RED): failing tests for skip link and focus** - `560a315` (test)
4. **Task 2 (GREEN): skip link and focus handling** - `cdf2d52` (feat)

## TDD record

- **Task 1 RED:** `npm run test:ci`, exit 1, 4 failed and 37 passed, against the old shell. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for one target per behaviour line:
  - `AppComponent#leads from the wordmark to the games`
  - `AppComponent#credits Wikidata in the footer`
  - `AppComponent#keeps no logo and no social link of the old shell`
- **Task 1 GREEN:** 41 of 41 passed.
- **Task 2 RED:** exit 1, 3 failed and 43 passed. `RED_EVIDENCE_OK` for all three:
  - `AppComponent with the keyboard#offers to skip to the content before anything else`
  - `AppComponent with the keyboard#moves the focus into the content with the skip link, without leaving the page`
  - `AppComponent with the keyboard#puts the focus in the content after a change to another page, without scrolling`
- **Already passing in Task 2 RED:** the two tests "leaves the focus alone ..." (first load, query only). Nothing moved the focus yet, so they could not fail; they guard against moving it too often.
- **Task 2 GREEN:** 46 of 46 passed.
- **Semantic assessment:** every target ran and failed on its planned assertion; no load, setup or compile fault.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-06/` (ignored by git).

The `AppTitleStrategy` tests of plan 01-05 are unchanged and pass.

## Verification results

All checks ran locally against the local Supabase stack.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 46 of 46 passed |
| `npm run build` | exit 0, no warning, initial total 284.87 kB (was 274.35 kB) |
| `node scripts/render.mjs /games "Game data from"` | PASS, no foreign host |
| `node scripts/render.mjs /no-such-page "Game data from"` | PASS, no foreign host |
| `node scripts/render.mjs /games/elden-ring "Elden Ring"` | PASS |
| `twitter` or `youtube` in `app.component.html` | none |
| Literal colours, font names, px, rem or em lengths in `app.component.scss` | none |
| Built app: first load, Tab, Enter | focus on body, then "Skip to content", then `main`; address stays `/games` |
| Built app: Enter on a game link, then browser Back | focus on `main` both times, outline visible |
| Built app: mouse click on a game link | focus on `main`, no outline |
| Built app at 320px: `/games`, Zelda page, unknown address | no sideways scrolling, header 64px |
| Built app with `/rest/v1` requests blocked | header and footer present beside "Games can't be loaded" |
| `node scripts/check-architecture.mjs` | not run: plan 01-09 creates the script |

No migration changed, so no database push was needed.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Focus outline of `main` drawn inside its edge**
- **Found during:** Task 2
- **Issue:** `main` spans the whole width of a narrow screen. The global outline lies 4px outside an element, so its sides would be off screen.
- **Fix:** `main:focus-visible` uses a negative `outline-offset` built from the outline token.
- **Files modified:** src/app/app.component.scss
- **Verification:** computed offset -4px and a screenshot of the built app
- **Committed in:** `cdf2d52`

**Total deviations:** 1 auto-fixed. No scope creep.

## Known limits

- The wordmark sits at the left edge of the window, while the content is centred and at most 72rem wide. The design says nothing about lining the two up.
- The pages inside the frame are still the plain placeholders; their headings keep the browser's default margins. Plans 01-07 and 01-10 design them.
- The initial bundle grew by about 9 kB with the focus handling, well under the 500 kB warning.
- The commit ledger for `commits:` was written at the end, not before the first commit, with the HEAD read at the start (`fa860ed`).

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-07, 01-09 and 01-10 render inside this frame and need no `main`, header or footer of their own. The local Supabase stack is still running.

## Self-Check: PASSED

The four modified files exist and the four commits are ancestors of HEAD. No stubs found.
