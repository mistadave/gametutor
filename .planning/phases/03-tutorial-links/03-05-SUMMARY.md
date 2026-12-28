---
phase: 03-tutorial-links
plan: 05
subsystem: ui
tags: [angular, signal-forms, linked-signal, dialog, text-area, focus, browser-test]

requires:
  - phase: 03-tutorial-links
    provides: app-link-form-dialog and the section "Tutorials" (plan 03), the answers of add_link and the cleaning of tags (plan 01)
provides:
  - app-text-area in shared/ui
  - parseTags with MAX_TAGS and MAX_TAG_LENGTH, and addressProblem
  - the form with tags, description, its own messages and "Show the link"
  - the outputs shown and rightGone of the dialog
affects: [03-06 YouTube title and tags in use, 03-07 filters, 03-11 removed links]

actuals:
  tokens: 40600
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: eb53a394dbe908094c621d8c4242643b33782dac
plan_head_after: 66c5e62f36837d35c9df4e3e34bfea12d1949dea
commits: 4

tech-stack:
  added: []
  patterns:
    - "A refusal of the server about one value is a linkedSignal of that value, so another value empties it"
    - "What a dialog reports about the page behind it waits for its close event, held in a signal"
    - "A row that gets the focus later: wait while a read is to come or the data already has it, else focus the heading"

key-files:
  created:
    - src/app/shared/ui/text-area/text-area.component.ts
    - src/app/shared/ui/text-area/text-area.component.scss
    - src/app/shared/ui/text-area/text-area.component.spec.ts
    - src/app/links/model/tags.ts
    - src/app/links/model/tags.spec.ts
    - src/app/links/model/address.ts
    - src/app/links/model/address.spec.ts
  modified:
    - src/app/links/components/link-form-dialog/link-form-dialog.component.ts
    - src/app/links/components/link-form-dialog/link-form-dialog.component.html
    - src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.html
    - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
    - tests/browser/tutorials.test.mjs

key-decisions:
  - "An answer about an address that was changed while it was on its way shows nothing at the field"
  - "The check of an address in the form is a short pattern and not a copy of the database's; what it lets through and the database refuses gets the same message"
  - "A session check after notAllowed that cannot load the account closes the form too, as the section offers no button then"

requirements-completed: [LNK-02, LNK-04, LNK-05]

coverage:
  - id: D1
    description: "A member adds a link with optional tags and description, both cleaned, and they stand in the row"
    requirement: LNK-02
    verification:
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#a member adds a link in the dialog, is led to it on a second try, and a visitor sees it"
        status: pass
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#sends tags and description cleaned"
        status: pass
      - kind: unit
        ref: "src/app/shared/ui/text-area/text-area.component.spec.ts"
        status: pass
    human_judgment: true
    rationale: "Nobody has looked at the longer dialog or the text area on screen, also not at 320px"
  - id: D2
    description: "A wrong address, title, type, language or tag list is named at its field and nothing is sent"
    requirement: LNK-04
    verification:
      - kind: unit
        ref: "src/app/links/model/address.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/model/tags.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "A member who adds a listed address reads its title, and 'Show the link' puts the focus on that title; no second link appears"
    requirement: LNK-05
    verification:
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#a member adds a link in the dialog, is led to it on a second try, and a visitor sees it"
        status: pass
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#leads to the listed link on 'Show the link', without reading again"
        status: pass
    human_judgment: true
    rationale: "The tests check the focus; that a row far down the page scrolls into view was not checked, it rests on the browser's focus()"
  - id: D4
    description: "A removed address is explained with one fixed sentence; with an id, as the admin gets it, 'Show the link' is offered"
    requirement: LNK-05
    verification:
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#offers 'Show the link' for a removed address with an id, as the admin gets it"
        status: pass
    human_judgment: false
  - id: D5
    description: "Closing, failing and a lost right keep what was typed, and the focus is never left on the body"
    verification:
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#adding a link"
        status: pass
    human_judgment: false
  - id: D6
    description: "No text of the form promises upvoting, reporting or email"
    verification: []
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment; I read the texts and found none of the three"

duration: 8min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 05: Tags, description and the way to the listed link Summary

**The form for a link is complete: tags and description, one message per mistake, and a member who adds a listed address is led to it.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 8 min from the first change to the last check, without the reading before it
- **Started:** 2026-12-28T18:05:09Z
- **Completed:** 2026-12-28T18:12:32Z
- **Tasks:** 2
- **Files:** 14 (7 new, 7 changed)

## Accomplishments

- Fields "Tags (optional)" and "Description (optional)" with a character counter; `app-text-area` is the one multi-line field
- The form checks the address, the tags and the other required values before anything is sent
- "Show the link" closes the dialog, reads the list again if the row is missing and focuses its title, or the heading if the link is gone
- A member who may no longer add is checked again; the form closes and the focus goes to "Tutorials"

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: Tags, description and exact messages** - `3c69991` (test), `3c56845` (feat)
2. **Task 2: The way to the listed link** - `531aa58` (test), `66c5e62` (feat)

**RED:** task 1 had 36 failing tests (empty functions and an empty text area, so that the specs compiled), task 2 had 15 in its last RED run; all of them in new or changed expectations. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats. The added part of the browser test was written with the code and was never seen failing.

## Verification

Run on the committed code (`66c5e62`).

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 753 of 753 |
| `node scripts/check-architecture.mjs` | pass, 178 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test tests/browser/tutorials.test.mjs` | pass, 2 of 2 |
| links of the browser test left in the database | 0 |

## Decisions Made

The three in the frontmatter.

## Deviations from Plan

**1. [Rule 1 - Bug] A late answer would have spoken about another address**
- **Found during:** Task 2
- **Issue:** the fields stay usable while adding, so "already listed" could appear at an address changed meanwhile
- **Fix:** such an answer is not shown; one spec
- **Commit:** `66c5e62`

**Total deviations:** 1. **Impact:** no change of scope.

## Issues Encountered

A first version focused the heading as soon as a completed read had no row, and two specs showed that the row can be read and not yet rendered. The section now also waits while the data has the link.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Plan 03-07 (filters):** `showLink` and the path after an addition must clear filters that would hide the row.
- **Plan 03-11 (removed links):** the section looks for the row among all `LinkRowComponent`, but waits only for links in `visible()`. Removed rows have to be added to that condition. Until then "Show the link" on a removed address ends at the heading.
- **Plan 03-06:** the hint at the address has no sentence about YouTube yet.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
