---
phase: 01-public-game-catalogue
plan: 04
subsystem: ui
tags: [scss, design-tokens, fontsource, pixelarticons, angular, icons, favicon]

requires:
  - phase: 01-public-game-catalogue plan 01
    provides: "installed @fontsource packages, scripts/render.mjs, /games page"
provides:
  - "Design tokens in src/styles/tokens.scss and global base styles"
  - "Mixins hard-edge, motion and wide, usable with @use 'mixins' as *;"
  - "Global classes visually-hidden and skip-link"
  - "IconComponent (app-icon: name, size), ICONS and IconName"
  - "Bundled fonts Jersey 10 and Atkinson Hyperlegible, gamepad favicon"
affects: [01-05, 01-06, 01-07, 01-08, 01-09, 01-10, 01-11]

actuals:
  tokens: 4211
  tasks: 2
  commits: 4
plan_head_before: b078276894a5e79589fd56eafa55707b173cedf7
plan_head_after: 88dc301a229aa00aec87b64887f0dc032d992570

tech-stack:
  added: []
  patterns:
    - "Components take colours, spacing, fonts and lengths from the tokens only (D-18)"
    - "Static files live in public/ only"

key-files:
  created:
    - src/styles/tokens.scss
    - src/styles/_mixins.scss
    - src/app/shared/ui/icon/icons.ts
    - src/app/shared/ui/icon/icon.component.ts
    - src/app/shared/ui/icon/icon.component.spec.ts
    - public/favicon.svg
  modified:
    - src/styles.scss
    - angular.json
    - src/index.html

key-decisions:
  - "Global base styles also set box-sizing: border-box and remove the body margin"
  - "app-icon carries aria-hidden on its host element"

requirements-completed: []  # UI-01 is shared with unfinished plans and stays open

coverage:
  - id: D1
    description: "Pages show the dark palette, pixel headings and the readable body font"
    requirement: "UI-01"
    verification:
      - kind: e2e
        ref: "npm run build && node scripts/render.mjs /games \"Elden Ring\""
        status: pass
      - kind: manual_procedural
        ref: "headless Chrome screenshot of /games at 800x900, looked at by the executor"
        status: pass
    human_judgment: true
    rationale: "The look is a visual judgment"
  - id: D2
    description: "No font, script, image or icon comes from a third-party host"
    requirement: "UI-01"
    verification:
      - kind: e2e
        ref: "node scripts/render.mjs for /games, /games/elden-ring and /no-such-page; no http url() in the built stylesheet"
        status: pass
    human_judgment: false
  - id: D3
    description: "Keyboard focus outline on links and buttons; transitions off under reduced motion"
    requirement: "UI-01"
    verification: []
    human_judgment: true
    rationale: "Written as global style and mixin, not exercised: no keyboard or reduced-motion check ran, and no component uses the motion mixin yet"
  - id: D4
    description: "app-icon draws any of the 18 symbols at 24 or 48, hidden from screen readers"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/shared/ui/icon/icon.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "The portal has a gamepad favicon and theme colour"
    requirement: "UI-01"
    verification:
      - kind: manual_procedural
        ref: "test -f dist/gametutor/favicon.svg; screenshot of the SVG looked at by the executor"
        status: pass
    human_judgment: false

duration: 4 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 04: Design tokens, fonts and icons Summary

**The approved pixel-arcade colours and self-hosted fonts apply to every page, all values sit in one token file, and app-icon draws the 18 design symbols.**

## Performance

- **Duration:** about 4 min
- **Started:** 2026-12-27T13:04:15Z
- **Completed:** 2026-12-27T13:08Z
- **Tasks:** 2
- **Files:** 12 changed (3 of them deleted)

## Task Commits

1. **Task 1: approved colours and fonts** - `85710f7` (feat)
2. **Task 2 (RED): failing tests for the icon component** - `437c13d` (test)
3. **Task 2 (RED, correction): render before asserting** - `3afd709` (test)
4. **Task 2 (GREEN): symbols and favicon** - `88dc301` (feat)

Deleted as the plan orders: `src/favicon.ico`, `src/assets/.gitkeep`, `src/environments/environment.prod.ts`.

## TDD record (Task 2)

- **RED:** `npm run test:ci`, exit 1, 7 failed and 30 passed, against an empty skeleton (committed with the test so that it compiles).
- **Spec fault found in the first GREEN run:** the spec never called `detectChanges`, so 5 tests also failed against the finished component. The first RED run therefore proved less than it seemed.
- **RED repeated:** with the corrected spec and the skeleton restored, again exit 1, 7 failed and 30 passed. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for one target per behaviour (6 checked). Semantic assessment: each named test ran and failed on its planned assertion; no load, setup or compile fault.
- **GREEN:** 37 of 37 passed.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-04/` (ignored by git).

## Verification results

| Check | Result |
|-------|--------|
| `npm run test:ci` | 37 of 37 passed |
| `npm run build` | exit 0, no budget warning, initial total 291.17 kB |
| `ls dist/gametutor/styles-*.css` and no `url(http...)` in it | pass |
| `dist/gametutor/media/` | holds the Jersey 10 and Atkinson Hyperlegible files |
| `node scripts/render.mjs /games "Elden Ring"` | PASS, no foreign host |
| `node scripts/render.mjs /games/elden-ring "Elden Ring"` | PASS, no foreign host |
| `node scripts/render.mjs /no-such-page "Game Tutorial"` | PASS, no foreign host |
| `test -f dist/gametutor/favicon.svg` | pass |
| Token values of the acceptance criteria, 14 genre tokens | present |
| `pixelarticons` in package.json and package-lock.json | absent |
| Other host in src/index.html | none |
| Docker image build and smoke test | not run (plan 01-11); no file it copies by name was removed |

No migration changed, so no database push was needed.

## Decisions Made

See `key-decisions`. `pixelarticons-2.4.2.tgz` was unpacked in the session scratchpad only; `icons.ts` was generated from its SVG files, which hold nothing but `path` elements, and keeps the MIT notice.

## Deviations from Plan

None - plan executed as written. The spec correction is described in the TDD record.

## Known limits

- The old shell (blue toolbar with the Angular logo, "Game Tutorial" heading) is still there in the new colours and fonts. Plan 01-06 replaces it.
- Until plan 01-05 removes the import from `src/main.ts`, production builds read `environment.ts` (`production: false`), so `enableProdMode()` is not called.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-05 to 01-11 can use the tokens, mixins and `IconComponent`. The local Supabase stack is still running.

## Self-Check: PASSED

All created files exist and the four commits are ancestors of HEAD. No stubs found.
