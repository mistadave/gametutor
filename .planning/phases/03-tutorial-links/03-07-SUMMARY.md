---
phase: 03-tutorial-links
plan: 07
subsystem: ui
tags: [angular, signals, router, query-params, filters, focus, browser-test]

requires:
  - phase: 03-tutorial-links
    provides: the section "Tutorials" with its rows and the path to a new or listed link (plans 03, 05 and 06)
provides:
  - LinkFilter, readLinkFilter, toLinkQueryParams, offeredTypes, offeredLanguages and filterLinks
  - the filters "Type" and "Language" with the result line, kept in the address
  - app-filter-group in shared/ui, used by catalogue and links
affects: [03-11 removed links]

actuals:
  tokens: 44200
  basis: touched
  tasks: 2
  commits: 5
plan_head_before: 0c428009f30879e717d217808d53d2a7fd048be4
plan_head_after: b057478a68640653b42217ba47a4f3a7a70c2d9f
commits: 5

tech-stack:
  added: []
  patterns:
    - "A navigation that only changes a filter passes on the history state, which the router would replace"
    - "A row that has to be on the page is held in the signal wanted; the section clears the filters only if they would hide it"

key-files:
  created:
    - src/app/links/model/filter-links.ts
    - src/app/links/model/filter-links.spec.ts
    - src/app/shared/ui/filter-group/filter-group.component.ts (moved from catalogue/components/)
    - src/app/shared/ui/filter-group/filter-group.component.spec.ts (moved from catalogue/components/)
  modified:
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.html
    - src/app/links/components/tutorials-section/tutorials-section.component.scss
    - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
    - tests/browser/tutorials.test.mjs

key-decisions:
  - "A link that the filters would hide clears both groups, not only the one that hides it"
  - "They are also cleared when the answer arrives after the form was closed; the focus then stays where it is"

requirements-completed: [LNK-08, LNK-09]

coverage:
  - id: D1
    description: "A visitor narrows the links by type and by language, with the result line and the box for no match"
    requirement: LNK-08
    verification:
      - kind: unit
        ref: "src/app/links/model/filter-links.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#filters"
        status: pass
    human_judgment: false
  - id: D2
    description: "The language filter offers the languages of the material, side by side with the types from 640px and stacked below"
    requirement: LNK-09
    verification:
      - kind: unit
        ref: "src/app/links/model/filter-links.spec.ts"
        status: pass
    human_judgment: true
    rationale: "No test asserts the layout; I looked at two screenshots (1000px and 500px wide), nobody has looked at 320px"
  - id: D3
    description: "A filtered list opens again from its address, and 'Back to games' still returns to the filtered catalogue"
    requirement: LNK-08
    verification:
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#a filtered list keeps the way back to the search, and its address opens the same list again"
        status: pass
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#passes on the history state of a page opened from a tile with every filter change"
        status: pass
    human_judgment: false
  - id: D4
    description: "A link the member has just added, or was led to, is visible even if a filter would hide it"
    verification:
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#with filters in the address"
        status: pass
    human_judgment: false
  - id: D5
    description: "The group of filter buttons is one component in shared/ui, and the catalogue works unchanged"
    verification:
      - kind: unit
        ref: "src/app/shared/ui/filter-group/filter-group.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts"
        status: pass
    human_judgment: false
  - id: D6
    description: "No link is hidden behind a filter without the result line saying so"
    verification: []
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment; while a filter is active the line says 'n of m links' and 'Clear filters' stands beside it"

duration: 8min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 07: Filters by type and language Summary

**Two groups of filter buttons above the links, kept in the address, that survive going back and never hide a link just added.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 8 min from the first change to the last check, without the reading before it
- **Started:** 2026-12-28T18:29:31Z
- **Completed:** 2026-12-28T18:37:47Z
- **Tasks:** 2
- **Files:** 10 (2 new, 2 moved, 6 changed)

## Accomplishments

- Filters "Type" and "Language": "or" within a group, "and" between them, written into the address without a history entry
- Result line "1 of 3 links" with "Clear filters", and the box "No links found" when nothing matches
- A filter change keeps the history state, so "Back to games" still returns to the filtered catalogue
- A link just added or led to with "Show the link" clears the filters only if they would hide it
- `app-filter-group` moved to `shared/ui/`

## Task Commits

The move is a commit of its own; both tasks are `tdd="true"` with a failing-test commit before the code.

1. **Task 1: Filters by type and language** - `ab55bfe` (refactor, the move), `90f7cb1` (test), `e6fd1f8` (feat)
2. **Task 2: Sharing, going back and adding** - `9ad51f8` (test), `b057478` (feat)

**RED:** task 1 had 20 failing tests against a stub model; task 2 had 7 failing unit tests, and the new browser test failed at "the way back to the search". A few new specs passed already there, as they describe what task 1 built or what must not change. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats.

## Verification

Run on the committed code (`b057478`, or the same tree just before its commit for Karma and the module rules).

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 842 of 842 |
| `node scripts/check-architecture.mjs` | pass, 187 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test tests/browser/tutorials.test.mjs` | pass, 4 of 4 |
| `shared/ui/filter-group` exists, `catalogue/components/filter-group` does not | pass |
| links in the database before and after the browser test | 0 and 0 |

`npm run test:stack` and `npx supabase test db` were not run: plan 03-08 changes the database beside this one.

## Decisions Made

The two in the frontmatter.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Plan 03-11 (removed links):** `focusId` is now `wanted` (`{ id, focus }`). "Restore link" can set it, which also clears filters that would hide the restored row. The note of 03-05 still holds: the section waits only for links in `visible()`, so removed rows have to be added to that condition. "Removed links" stays unfiltered.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
