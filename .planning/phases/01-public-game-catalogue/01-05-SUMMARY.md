---
phase: 01-public-game-catalogue
plan: 05
subsystem: ui
tags: [angular, standalone, router, lazy-loading, title-strategy, karma]

requires:
  - phase: 01-public-game-catalogue plan 01
    provides: "lazy /games route through src/app/catalogue/index.ts, scripts/render.mjs"
provides:
  - "Standalone start: bootstrapApplication(AppComponent, appConfig), no application module"
  - "routes: redirect to games, lazy catalogue, lazy not-found page for everything else"
  - "AppTitleStrategy and withAppName in core/"
  - "NotFoundComponent with fixed text and a link back to the games"
affects: [01-06, 01-07, 01-09, 01-11]

actuals:
  tokens: 2841
  tasks: 2
  commits: 3
plan_head_before: f29f67f0519d8f060e1bf0fe99764fbd6362d6a2
plan_head_after: 75a15ec60c4cc2d1cc83f9da52825a4edc2fffe8

tech-stack:
  added: []
  patterns:
    - "Route titles hold the page name only; AppTitleStrategy adds the app name"
    - "Shell specs use appConfig.providers and replace only SupabaseService"

key-files:
  created:
    - src/app/app.config.ts
    - src/app/app.routes.ts
    - src/app/core/title.strategy.ts
    - src/app/not-found/not-found.component.ts
  modified:
    - src/main.ts
    - src/app/app.component.ts
    - src/app/app.component.spec.ts

key-decisions:
  - "The not-found page is loaded lazily, like the catalogue"
  - "A route without a title leaves the document title alone, so the page can set it itself"

requirements-completed: []  # UI-01 is shared with unfinished plans and stays open

coverage:
  - id: D1
    description: "The start address leads to the games; unknown addresses, also /edit, say 'Page not found' with a link back"
    requirement: "UI-01"
    verification:
      - kind: e2e
        ref: "node scripts/render.mjs for /, /games, /games/elden-ring, /edit, /no-such-page"
        status: pass
    human_judgment: false
  - id: D2
    description: "The browser tab reads 'Games · Gametutor' and 'Page not found · Gametutor'"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/app.component.spec.ts#AppTitleStrategy"
        status: pass
      - kind: e2e
        ref: "document title of the built app in headless Chrome (one-off script, not committed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The app starts without an application module"
    verification:
      - kind: integration
        ref: "npm run build; git ls-files of the removed modules prints nothing"
        status: pass
    human_judgment: false

duration: 2 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 05: Standalone start, routes and page titles Summary

**The app starts standalone without an application module, every unknown address says "Page not found", and the browser tab names the page.**

## Performance

- **Duration:** about 2 min
- **Started:** 2026-12-27T13:09:56Z
- **Completed:** 2026-12-27T13:11:37Z
- **Tasks:** 2
- **Files:** 13 changed (6 of them deleted)

## Task Commits

1. **Task 1: every address opens a page** - `dd86fef` (feat)
2. **Task 2 (RED): failing tests for the page titles** - `a0ec62f` (test)
3. **Task 2 (GREEN): the tab names the page** - `75a15ec` (feat)

Deleted as the plan orders: `app.module.ts`, `app-routing.module.ts` and the four files of `page-not-found/`.

## TDD record (Task 2)

- **RED:** `npm run test:ci`, exit 1, 3 failed and 35 passed, with `withAppName` as a placeholder that returned the title unchanged. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for all three targets:
  - `AppTitleStrategy#names the catalogue`: got `Games`.
  - `AppTitleStrategy#names an unknown address`: got `Page not found`.
  - `AppTitleStrategy#adds the app name to any title`: got `Elden Ring`.
  - Semantic assessment: each test ran and failed on its planned assertion; no load, setup or compile fault.
- **GREEN:** 38 of 38 passed.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-05/` (ignored by git).

## Verification results

| Check | Result |
|-------|--------|
| `npm run test:ci` after Task 1 | 35 of 35 passed |
| `npm run test:ci` after Task 2 | 38 of 38 passed |
| `npm run build` | exit 0, no warning, initial total 274.35 kB (was 291.17 kB) |
| `node scripts/render.mjs / "Elden Ring"` | PASS |
| `node scripts/render.mjs /edit "Page not found"` | PASS |
| `node scripts/render.mjs /no-such-page "Page not found"` | PASS |
| After Task 1 also `/no-such-page "Back to games"`, `/games`, `/games/elden-ring` | PASS |
| `/xyz-marker-address` searched for its own address | not found, as intended (T-01-30) |
| Tab title of the built app | `/` and `/games`: "Games · Gametutor"; `/edit` and `/no-such-page`: "Page not found · Gametutor"; `/games/elden-ring`: "Gametutor" |
| `git ls-files` of the removed modules | prints nothing |
| Precondition of plan 01-09 (`git grep` for old folders) | prints nothing |

No migration changed, so no database push was needed. Everything ran against the local Supabase stack.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

None - plan executed as written. In the adapted `AppComponent` spec, the checks for the unused `title` property and the old heading are replaced by a check for the router outlet, and the property is removed (as `01-PATTERNS.md` says).

## Known limits

- The game page sets no title yet: opened directly it reads "Gametutor", opened from the list it keeps "Games · Gametutor". Plan 01-11 sets it.
- The not-found page is plain text and a link. Plan 01-07 designs it.
- The modules in `view/`, `edit/`, `core/` and `shared/` are no longer reachable but still exist, with their specs. Plan 01-09 deletes them.
- Plan 01-06 rewrites `app.component.spec.ts`: the `AppTitleStrategy` block in that file must stay.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-06 and 01-07 can build on the standalone shell and `NotFoundComponent`. The local Supabase stack is still running.

## Self-Check: PASSED

The created files exist and the three commits are ancestors of HEAD. No stubs found.
