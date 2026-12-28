---
phase: 03-tutorial-links
plan: 03
subsystem: ui
tags: [angular, signal-forms, dialog, select, access-states, browser-test]

requires:
  - phase: 03-tutorial-links
    provides: LinksApi.addLink, the section "Tutorials" and the link row (plan 02), the rules of add_link (plan 01)
provides:
  - app-select-field in shared/ui, and the type 'url' of app-input-field
  - app-link-form-dialog with address, title, type and language
  - "Add link" for member and admin, and one line per other account state
  - links.testing.ts with FakeLinksApi and a sample link
affects: [03-04 complete link row and filters, 03-05 tags description and "Show the link", 03-06 YouTube title]

actuals:
  tokens: 55000
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: 1cb18af2c8587974464082e1046d279a3b47f041
plan_head_after: b3fddf408c6c90b95cff1fed2949fdc07e66c04c
commits: 4

tech-stack:
  added: []
  patterns:
    - "A select field marks the choice with [selected] on its options, so a value set before the options shows"
    - "After a dialog added something, the section holds the new id until the dialog has reported its close, then announces and focuses"

key-files:
  created:
    - src/app/shared/ui/select-field/select-field.component.ts
    - src/app/shared/ui/select-field/select-field.component.scss
    - src/app/shared/ui/select-field/select-field.component.spec.ts
    - src/app/links/data/links.testing.ts
    - src/app/links/components/link-form-dialog/link-form-dialog.component.ts
    - src/app/links/components/link-form-dialog/link-form-dialog.component.html
    - src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts
  modified:
    - src/app/shared/ui/input-field/input-field.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.html
    - src/app/links/components/tutorials-section/tutorials-section.component.scss
    - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
    - src/app/catalogue/pages/game-page/game-page.component.spec.ts
    - tests/browser/tutorials.test.mjs

key-decisions:
  - "An addition whose answer arrives after the form was closed is read and announced, but does not move the focus"
  - "A title of spaces only counts as missing in the form already; the database refusal would have shown as 'server not responding'"

requirements-completed: [LNK-02, LNK-04, LNK-05]

coverage:
  - id: D1
    description: "A member adds a link with address, title, type and language in a dialog on the game's page, and a visitor sees it there"
    requirement: LNK-02
    verification:
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#a member adds a link in the dialog, and a visitor sees it"
        status: pass
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/shared/ui/select-field/select-field.component.spec.ts"
        status: pass
    human_judgment: true
    rationale: "Nobody has looked at the dialog, the select field or the button on screen; the tests check structure, behaviour and a few styles"
  - id: D2
    description: "A listed or removed address is explained at the address field and stores nothing; a member learns nothing about a removed link"
    requirement: LNK-05
    verification:
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#explains a removed address with one fixed sentence, without title or id"
        status: pass
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#explains a listed address at the address field"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment"
  - id: D3
    description: "An address the database refuses is explained at the address field"
    requirement: LNK-04
    verification:
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#explains an address the database refuses"
        status: pass
    human_judgment: false
  - id: D4
    description: "Visitors, suspended members, people who have not finished joining and accounts that cannot be loaded read why there is no button"
    verification:
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#for those who cannot add a link"
        status: pass
      - kind: e2e
        ref: "node scripts/render.mjs /games/elden-ring \"Sign in to add a link.\""
        status: pass
    human_judgment: false

duration: 22min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 03: Adding a link on the game page Summary

**A member now adds a tutorial link in a dialog on the game's page, and everybody else reads in one line why there is no button.**

The local model server was down, so Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** 22 min
- **Started:** 2026-12-28T17:32:47Z
- **Completed:** 2026-12-28T17:54:55Z
- **Tasks:** 2
- **Files:** 14 (7 new, 7 changed)

## Accomplishments

- "Add link" opens a dialog with four required fields; after adding, the list is read again, the new title has the focus and "Link added." is announced
- Listed, removed and refused addresses are explained at the address field, and no answer is explained in a notice; the typed values stay
- Each account state without the right to add has its own line, and the empty box asks member and admin for the first link

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: A member adds a link in the dialog** - `1474553` (test), `066c60a` (feat)
2. **Task 2: Everybody else reads why there is no button** - `b8f1d45` (test), `b3fddf4` (feat)

**RED:** task 1 had 28 failing tests (empty select field and dialog, so that the specs compiled), task 2 had 8; all failures were in new or changed expectations. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats.

## Verification

Run on the committed code (`b3fddf4`).

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 672 of 672 |
| `node scripts/check-architecture.mjs` | pass, 167 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test tests/browser/tutorials.test.mjs` | pass, 2 of 2 |
| `node scripts/render.mjs /games/elden-ring "Sign in to add a link."` | pass, no foreign host |
| links in the database after the browser test | 0 |

## Decisions Made

The two in the frontmatter.

## Deviations from Plan

**1. [Rule 3 - Blocking] Changed two tests of the game page, a file the plan did not list**
- **Found during:** both tasks
- **Issue:** the closed dialog has a heading of its own, and the section now has the link "Sign in"
- **Fix:** the heading list leaves dialogs out; the link test expects "Sign in" as well
- **Commits:** `066c60a`, `b8f1d45`

**2. [Rule 2 - Missing] A title of spaces only is refused in the form**
- **Found during:** Task 1
- **Issue:** the database refuses it, and the dialog would have said that the server is not responding
- **Fix:** one more check on the title, with "Enter a title." (plan 03-05 lists the same line)
- **Commit:** `066c60a`

**Total deviations:** 2. **Impact:** no change of scope.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Until plan 03-05, which names all three:
- An address over 2000 characters gets the sentence about `http://` and `https://`.
- A member who was suspended or signed out while the dialog was open reads that the server is not responding.
- The error at the address field stays until the next try, also after the address was changed.

The hint at the address has no sentence about YouTube yet (plan 03-06).

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
