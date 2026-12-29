---
phase: 03-tutorial-links
plan: 10
subsystem: ui
tags: [angular, signals, linkedsignal, dialog, focus, browser-test]

requires:
  - phase: 03-tutorial-links
    provides: the complete add form (plans 05 and 06), updateLink and deleteLink with the page /my-links (plan 08), the content place of the link row (plan 09)
provides:
  - the edit form, as the second use of LinkFormDialogComponent (inputs link, outputs saved and refused)
  - DeleteLinkDialogComponent, the question before a link is deleted
  - "Edit link" and "Delete link" on /my-links
affects: [03-11 remove and restore, 03-14 final check]

actuals:
  tokens: 30000
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: e2511074c99cc83ca2d6f579a06c72a36cac87f0
plan_head_after: 075a26f381aae06de2d0408a26a26797847ac9b9
commits: 4

tech-stack:
  added: []
  patterns:
    - "A page remembers the link whose row loses its buttons, so that the closed dialog leaves the focus on the h1 also while the list is still being read"

key-files:
  created:
    - src/app/links/components/delete-link-dialog/delete-link-dialog.component.ts
    - src/app/links/components/delete-link-dialog/delete-link-dialog.component.spec.ts
    - tests/browser/my-links.test.mjs
  modified:
    - src/app/links/components/link-form-dialog/link-form-dialog.component.ts
    - src/app/links/components/link-form-dialog/link-form-dialog.component.html
    - src/app/links/components/link-form-dialog/link-form-dialog.component.scss
    - src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts
    - src/app/links/pages/my-links-page/my-links-page.component.ts
    - src/app/links/pages/my-links-page/my-links-page.component.html
    - src/app/links/pages/my-links-page/my-links-page.component.spec.ts
    - src/app/links/data/links.testing.ts

key-decisions:
  - "The edit form holds no address value, so there is nothing to ask YouTube about and nothing to validate or send"
  - "slug and gameName of the form dialog are no longer required inputs; only adding uses them"
  - "The refused output of both dialogs says notAllowed only when the right is really gone (the edit form reports that as rightGone)"

requirements-completed: [LNK-06, LNK-07]

coverage:
  - id: D1
    description: "A member changes title, type, language, tags and description of an own link; the address stays"
    requirement: LNK-06
    verification:
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#editing a link"
        status: pass
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts#shows the new values in the same place after saving"
        status: pass
      - kind: e2e
        ref: "tests/browser/my-links.test.mjs#a member corrects the title of an own link and deletes it"
        status: pass
    human_judgment: false
  - id: D2
    description: "A member deletes an own link for good, after a question that names it"
    requirement: LNK-07
    verification:
      - kind: unit
        ref: "src/app/links/components/delete-link-dialog/delete-link-dialog.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts#deleting"
        status: pass
      - kind: e2e
        ref: "tests/browser/my-links.test.mjs#a member corrects the title of an own link and deletes it"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition (never delete without a question) as verification: judgment"
  - id: D3
    description: "Removed links and suspended members get neither Edit link nor Delete link"
    verification:
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts (offers ... in every row that is not removed; offers no action for suspended)"
        status: pass
    human_judgment: false
  - id: D4
    description: "At 320px and at 200% zoom a 150-character title wraps in the delete question, and editing and deleting work by keyboard with visible focus"
    verification:
      - kind: automated_ui
        ref: "Throwaway headless Chrome run outside the repository, 320 and 640 CSS pixels, real key events"
        status: pass
    human_judgment: true
    rationale: "human-check of the plan (backstop item of the UI-SPEC): the look and the feel of the focus are for a person"

duration: 10min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 10: Editing and deleting own links Summary

**On `/my-links` a member now corrects an own link in the form that also adds links, and deletes it for good after a question with its title.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-28T18:55:48Z (first edit; reading came before)
- **Completed:** 2026-12-28T19:05:00Z
- **Tasks:** 2
- **Files:** 11 (3 new, 8 changed)

## Accomplishments

- The edit form shows the address as text, asks YouTube nothing and discards when it is closed
- The delete question has "Keep link" focused; the row goes only after the server has confirmed
- The focus returns to the button of the row, or goes to the `h1` when that button goes away
- A browser test corrects a title and deletes the link

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: The author corrects a link** - `9c730a7` (test), `99703e5` (feat)
2. **Task 2: The author deletes a link for good, after a question** - `45fcd38` (test), `075a26f` (feat)

**RED:** task 1 had 30 failing tests, task 2 had 27, all in new or changed expectations, against empty stubs. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats. The browser test was written with the code and was never seen failing.

## Verification

Run on the committed code (`075a26f`; unit tests, rule check and build on the same content just before the commit).

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 931 of 931 |
| `node scripts/check-architecture.mjs` | pass, 193 files, 0 problems |
| `npm run build` | pass, no budget warning |
| `node --test tests/browser/my-links.test.mjs tests/browser/tutorials.test.mjs` | pass, 5 of 5 |

**320px and 640px (backstop), by script and not by a person:** a test member with a 150-character title and a long address, keys only. Page and dialogs did not scroll sideways, nothing stuck out of a dialog, and every step had a visible focus. Escape closed both dialogs and returned to the button of the row. The test person and the link are deleted.

## Decisions Made

The three in the frontmatter.

## Deviations from Plan

**1. [Rule 2 - Missing critical] A late deletion does not drop the focus**
- **Found during:** Task 2
- **Issue:** after "Keep link" during "Deleting…" the focus stands on the row that the answer then removes
- **Fix:** it goes to the `h1`, and stays where it is if it is elsewhere; two tests
- **Commit:** `075a26f`

`src/app/links/data/links.testing.ts`, which the plan does not list, got the stand-ins for `updateLink` and `deleteLink`.

**Total deviations:** 1. **Impact:** no change of scope.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Plan 11:** its actions can use the same three signals of a page (link of the open dialog, announcement, link whose buttons go away).
- **Left open:** if "removed" or "gone" arrives only after the edit form or the question was closed, and the focus stands on that row, it is lost when the list arrives. The `refused` output names no link.
- **Not checked:** a screen reader, real browser zoom (640px stood in for 200%), a suspended member in the browser, the full `npm run test:stack`, and the portal in the container on port 8080, which is an older build.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
