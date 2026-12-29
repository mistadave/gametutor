---
phase: 02-members-by-invitation
plan: 05
subsystem: ui
tags: [angular, signal-forms, accessibility, shared-ui, input-field, checkbox, button, deadline]

requires:
  - phase: 02-members-by-invitation
    provides: --form-width token, app-notice (02-03), join page button with aria-disabled (02-01)
provides:
  - app-input-field as FormValueControl<string> with hint, error and focus()
  - app-checkbox as FormCheckboxControl
  - global .form class
  - button variant danger, looks for aria-disabled and aria-current="page"
  - StatusMessageComponent.focusHeading()
  - withDeadline() in core/deadline.ts
affects: [02-06, 02-09, 02-13, 02-14]

commits: 5
plan_head_before: 11ccbc09f54840a9d492aadf9d384438f7a5d007
plan_head_after: bf00e22118f8a094860400d6b2c000eed044cb0d

actuals:
  tokens: 9244
  tasks: 2
  commits: 5

tech-stack:
  added: []
  patterns:
    - "Forms are Signal Forms with [formRoot] and [formField]; the shared controls report no touch, so errors show only after a submit and then follow every change"
    - "A form element takes the global class .form"
    - "Calls without an abort signal are wrapped in withDeadline()"

key-files:
  created:
    - src/app/shared/ui/checkbox/
    - src/app/core/deadline.ts
    - src/app/core/deadline.spec.ts
  modified:
    - src/app/shared/ui/input-field/
    - src/app/shared/ui/button/
    - src/app/shared/ui/status-message/
    - src/app/shared/ui/notice/notice.component.spec.ts
    - src/styles.scss

key-decisions:
  - "withDeadline rejects with a DOMException named TimeoutError, the same name AbortSignal.timeout() gives the other calls"
  - "The paragraph margin in app-notice is removed by a global rule, because a notice cannot style projected content"

requirements-completed: []

coverage:
  - id: D1
    description: "Text field carries a Signal Forms form: error after submit only, named for screen readers, gone when the value is right; long input scrolls, long errors wrap"
    requirement: "ACC-02"
    verification:
      - kind: unit
        ref: "src/app/shared/ui/input-field/input-field.component.spec.ts#InputFieldComponent in a form"
        status: pass
    human_judgment: false
  - id: D2
    description: "Native 24px checkbox with a clickable 44px row, linked error, never ticked by itself"
    requirement: "ACC-02"
    verification:
      - kind: unit
        ref: "src/app/shared/ui/checkbox/checkbox.component.spec.ts#CheckboxComponent"
        status: pass
    human_judgment: false
  - id: D3
    description: "Button states danger, aria-disabled and aria-current; focusHeading(); ten second limit"
    requirement: "ACC-02"
    verification:
      - kind: unit
        ref: "button.component.spec.ts, status-message.component.spec.ts, core/deadline.spec.ts"
        status: pass
    human_judgment: false

duration: 2min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 05: Shared form parts Summary

**The text field and a new checkbox plug into Angular Signal Forms, buttons and status messages have the states later pages need, and `withDeadline` ends a call after ten seconds.**

## Performance

- **Duration:** about 2 min from the first edit to the last code commit (reading not included)
- **Completed:** 2026-12-27T21:41Z
- **Tasks:** 2
- **Files:** 16 changed

## Task Commits

1. **Task 1, RED:** `76b69ea` (test)
2. **Task 1, GREEN:** `833f416` (feat)
3. **Task 2, RED:** `919fcdc` (test)
4. **Task 2, GREEN:** `61a1320` (feat)
5. **Notice paragraph margin:** `bf00e22` (fix, test and rule together)

## TDD Gate Compliance

One RED run with all new specs and compiling skeletons: 30 of 241 tests failed, all of them new ones. `check tdd-red-evidence` returned `RED_EVIDENCE_OK` for one named target in each of the six parts (input field, checkbox, button, status message, deadline, notice). Each failed on its planned assertion; no load or compile fault. Reporter and records are in the ignored `.gsd/tdd-evidence/02-05/`.

## Verification

| Check | Result |
|-------|--------|
| `npm run test:ci` (through the JUnit reporter config) | 241 tests, 0 failures |
| `node scripts/check-architecture.mjs` | 86 files, 0 problems |
| `npm run build` | exit 0, no budget warning, initial 297.98 kB |
| `node scripts/render.mjs /games/no-such-game "Game not found"` | PASS |
| Docker, compose, ports 8080/8081 | not used by this plan |

The catalogue's template and specs and the earlier input-field assertions are unchanged and pass.

## Deviations from Plan

**1. [Rule 1 - Bug] Paragraph in a notice kept browser margins**
- **Found during:** hand-over note from 02-03
- **Fix:** global `app-notice p { margin: 0; }` with a spec
- **Files:** `src/styles.scss`, `src/app/shared/ui/notice/notice.component.spec.ts` (the spec is not in the plan's file list)
- **Commit:** `bf00e22`

## Notes for the next plans

- A validator needs a `message`; without one the field is not marked invalid.
- With `[formField]` do not bind `value`, `checked`, `errors`, `touched`, `required`, `readonly`, `disabled`, `name` or `maxLength`.
- `touched` stays after a successful submit; reset the form if its fields are used again.
- `withDeadline` does not stop the call. A late `verifyOtp` can still create a session, so a retry must look for one first.
- The join page button already sets `aria-disabled` while it checks. It now also looks disabled then.
- Still open for 02-06: the join page does not yet use `withDeadline` or `focusHeading()`.

## Known Stubs

None.

## Self-Check: PASSED

`checkbox.component.ts`, `checkbox.component.scss`, `checkbox.component.spec.ts`, `deadline.ts`, `deadline.spec.ts` exist; commits `76b69ea`, `833f416`, `919fcdc`, `61a1320`, `bf00e22` are ancestors of HEAD.
