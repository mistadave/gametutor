---
phase: 01-public-game-catalogue
plan: 07
subsystem: ui
tags: [angular, shared-ui, button, status-message, accessibility, not-found, karma]

requires:
  - phase: 01-public-game-catalogue plan 04
    provides: "design tokens, hard-edge and motion mixins, IconComponent"
  - phase: 01-public-game-catalogue plan 05
    provides: "NotFoundComponent and its route"
provides:
  - "ButtonComponent: button[appButton], a[appButton] with variant primary or secondary"
  - "StatusMessageComponent: app-status-message with kind, heading, text, headingLevel, icon and a projected action"
  - "Designed not-found page"
affects: [01-09, 01-10, 01-11]

actuals:
  tokens: 4017
  tasks: 2
  commits: 5
plan_head_before: 612adb0b48040539dfff5cd3c9f0071996a822f2
plan_head_after: 5454066b255126cc5fef9ebb327bd23b2aae8a6f

tech-stack:
  added: []
  patterns:
    - "Attribute selectors keep native button and a elements; features apply routerLink themselves"
    - "Specs of looks compare computed styles with the design tokens"

key-files:
  created:
    - src/app/shared/ui/button/button.component.ts
    - src/app/shared/ui/button/button.component.scss
    - src/app/shared/ui/button/button.component.spec.ts
    - src/app/shared/ui/status-message/status-message.component.ts
    - src/app/shared/ui/status-message/status-message.component.html
    - src/app/shared/ui/status-message/status-message.component.scss
    - src/app/shared/ui/status-message/status-message.component.spec.ts
    - src/app/not-found/not-found.component.spec.ts
  modified:
    - src/app/not-found/not-found.component.ts

key-decisions:
  - "A disabled primary button drops its accent fill, because muted text on accent would be unreadable"
  - "app-status-message carries its role on the host element and draws no heading element when the heading is empty"

requirements-completed: []  # UI-01 is shared with unfinished plans and stays open

coverage:
  - id: D1
    description: "One button for button and link elements, primary and secondary, disabled without shadow"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/shared/ui/button/button.component.spec.ts#ButtonComponent"
        status: pass
    human_judgment: false
  - id: D2
    description: "One box for loading, empty and error messages, announced politely or at once"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/shared/ui/status-message/status-message.component.spec.ts#StatusMessageComponent"
        status: pass
    human_judgment: true
    rationale: "Roles are asserted, but no screen reader was used to hear the announcements"
  - id: D3
    description: "Unknown addresses show 'Page not found' with 'Back to games' as the main button"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "src/app/not-found/not-found.component.spec.ts#NotFoundComponent"
        status: pass
      - kind: e2e
        ref: "node scripts/render.mjs /no-such-page \"There is no page at this address.\""
        status: pass
    human_judgment: false
  - id: D4
    description: "The not-found page matches the approved design, fits 320px and works by keyboard"
    requirement: "UI-01"
    verification:
      - kind: manual_procedural
        ref: "one-off headless Chrome script (not committed): screenshots at 800 and 320px, Tab to the button, Enter"
        status: pass
    human_judgment: true
    rationale: "The look is a visual judgment; hover and pushed-in states were not looked at"

duration: 4 min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 07: Shared button and message box Summary

**Unknown addresses now show a designed message box with a primary "Back to games" button, and both parts are shared components for the loading, empty and error states of the other pages.**

## Performance

- **Duration:** about 4 min
- **Started:** 2026-12-27T13:17:58Z
- **Completed:** 2026-12-27T13:21:43Z
- **Tasks:** 2
- **Files:** 9 changed

## Task Commits

1. **Task 1 (RED): failing tests for the button** - `885b88c` (test)
2. **Task 1 (RED, correction): render before asserting** - `e761089` (test)
3. **Task 1 (GREEN): Back to games is a real button** - `3b6b2eb` (feat)
4. **Task 2 (RED): failing tests for message box and not-found page** - `34e980c` (test)
5. **Task 2 (GREEN): designed message for unknown addresses** - `5454066` (feat)

## TDD record

- **Task 1 RED:** `npm run test:ci`, exit 1, 6 failed and 47 passed, against a skeleton that drew nothing (committed with the test so that it compiles).
- **Spec fault found in the first GREEN run:** the button spec did not call `detectChanges`, so 3 tests also failed against the finished component. RED was repeated with the corrected spec and the skeleton restored: again exit 1, 6 failed and 47 passed. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for all six targets (works on button, works on a, secondary by default, switches variant, disabled primary, disabled secondary).
- **Already passing in Task 1 RED:** "cannot be pressed while disabled", which is native behaviour of the element.
- **Task 1 GREEN:** 53 of 53 passed.
- **Task 2 RED:** exit 1, 8 failed and 55 passed. `RED_EVIDENCE_OK` for one target per behaviour line: loading, blinking squares, empty, error, heading levels, and the message box of the not-found page.
- **Already passing in Task 2 RED:** two not-found tests (heading and text; link to `/games` with the primary look), which Task 1 and plan 01-05 had already delivered.
- **Task 2 GREEN:** 63 of 63 passed.
- **Semantic assessment:** every recorded target ran and failed on its planned assertion; no load, setup or compile fault.
- **REFACTOR:** none.
- **Evidence:** JUnit reporter from plan 01-03, in `.gsd/tdd-evidence/01-07/` (ignored by git).

## Verification results

All checks ran locally against the local Supabase stack.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 63 of 63 passed |
| `npm run build` | exit 0, no budget warning, initial total 290.52 kB (was 284.87 kB) |
| `node scripts/render.mjs /no-such-page "There is no page at this address."` | PASS, no foreign host |
| `node scripts/render.mjs /no-such-page "Page not found"` | PASS |
| `node scripts/render.mjs /edit "Back to games"` | PASS |
| `node scripts/render.mjs /games "Elden Ring"` | PASS |
| `button[appButton], a[appButton]` in button.component.ts | present |
| Karma with `--force-prefers-reduced-motion` | 62 passed, 1 failed as intended: the squares no longer blink |
| Built page at 800 and 320px | no sideways scrolling, heading 32px, button 44px high |
| Built page by keyboard | skip link, wordmark, button, each with outline; Enter opens `/games`, focus on `main` |
| Module rules for the new files (searched by hand) | no literal colour, font or px/rem/em length in component styles; `shared/` imports nothing from `core/`, a feature or the router |
| `node scripts/check-architecture.mjs` | not run: plan 01-09 creates the script |

No migration changed, so no database push was needed. No package was installed.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

None - plan executed as written. The spec correction is described in the TDD record.

## Known limits

- `role="status"` sits on a box that appears together with its text. Some screen readers announce a live region only when its content changes after it exists. The role follows the UI-SPEC; no screen reader was tried. Plans 01-10 and 01-11 should keep this in mind for the loading message.
- The hover and pushed-in looks of the button have no test and were not looked at.
- The old stub in `src/app/shared/button/` also has a class named `ButtonComponent`. Plan 01-09 deletes it.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-10 and 01-11 can use `ButtonComponent` and `StatusMessageComponent` as in the plan's interfaces block. The local Supabase stack is still running.

## Self-Check: PASSED

The created files exist and the five commits are ancestors of HEAD. No stubs found.
