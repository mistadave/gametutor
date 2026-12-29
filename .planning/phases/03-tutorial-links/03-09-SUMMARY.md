---
phase: 03-tutorial-links
plan: 09
subsystem: ui
tags: [angular, link-row, content-projection, header, sign-out]

requires:
  - phase: 03-tutorial-links
    provides: the complete link row (plan 04), OwnLink with its game and the page /my-links (plan 08)
provides:
  - the inputs headingLevel and game of LinkRowComponent, and its place for content below the byline
  - the look of a removed link, with and without a game
  - the line for suspended members on /my-links
  - the header button "My links", and sign-out that leaves /my-links
affects: [03-10 edit and delete dialogs, 03-11 remove and restore, 03-14 final check]

actuals:
  tokens: 20000
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: 826382f046d71eec50f62b229ae0748160fb478e
plan_head_after: b5b0043cf17dbe2f7a4934a1dffa6675f4eb7c97
commits: 4

tech-stack:
  added: []
  patterns:
    - "A page puts its buttons and notices into app-link-row; they are flex children of the row, so a page that needs them side by side wraps them itself"

key-files:
  created: []
  modified:
    - src/app/links/components/link-row/link-row.component.ts
    - src/app/links/components/link-row/link-row.component.html
    - src/app/links/components/link-row/link-row.component.scss
    - src/app/links/components/link-row/link-row.component.spec.ts
    - src/app/links/pages/my-links-page/my-links-page.component.ts
    - src/app/links/pages/my-links-page/my-links-page.component.html
    - src/app/links/pages/my-links-page/my-links-page.component.scss
    - src/app/links/pages/my-links-page/my-links-page.component.spec.ts
    - src/app/app-header.component.html
    - src/app/app-header.component.spec.ts
    - src/app/app.component.ts
    - src/app/app.component.spec.ts

key-decisions:
  - "The tag 'Removed' stands beside the title and moves below it when the title fills the line"

requirements-completed: [LNK-10]

coverage:
  - id: D1
    description: "Each row on My links names its game and leads to it; a removed link shows the tag, date and reason"
    requirement: LNK-10
    verification:
      - kind: unit
        ref: "src/app/links/components/link-row/link-row.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts#names the game of each link, under h2"
        status: pass
      - kind: e2e
        ref: "node --test tests/browser/tutorials.test.mjs (the row on the page of a game is unchanged)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A suspended member reads on My links why nothing can be changed there"
    requirement: LNK-10
    verification:
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts#tells a suspended member above the list why nothing can be changed"
        status: pass
    human_judgment: false
  - id: D3
    description: "Member, suspended member and admin reach My links through the header; signing out there leads to the catalogue"
    requirement: LNK-10
    verification:
      - kind: unit
        ref: "src/app/app-header.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/app.component.spec.ts#AppComponent with the keyboard"
        status: pass
    human_judgment: false
  - id: D4
    description: "Header and rows wrap long words at 320px and 200% zoom, with visible focus"
    verification:
      - kind: automated_ui
        ref: "Throwaway headless Chrome run as a test admin at 320, 640 and 1280px"
        status: pass
    human_judgment: true
    rationale: "The plan asks a person to look at the wrapping and the focus; 200% zoom was only stood in for by the narrower widths"
  - id: D5
    description: "The reason of a removal is shown to nobody but the author of the link and the admin"
    requirement: LNK-10
    verification: []
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment. The row shows what it is given; game_links and my_links of the database decide who is given a removed link"

duration: 9min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 09: My links says everything about an own link Summary

**Each own link now names its game and, if the admin removed it, says when and why; "My links" is in the header and is left on sign-out.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 9 min
- **Started:** 2026-12-28T18:42:00Z
- **Completed:** 2026-12-28T18:51:00Z
- **Tasks:** 2
- **Files:** 12, all changed

## Accomplishments

- On `/my-links` a row has an `h2`, the line "Game: …" with its link and the byline without a pseudonym
- A removed link carries the tag "Removed" and an alert box with date and reason, "by the admin" only for the author
- Suspended members read why they cannot change anything there
- "My links" is in the header for member, suspended member and admin

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: Each own link tells its game and what the admin decided** - `354dce2` (test), `5646cf9` (feat)
2. **Task 2: "My links" is one click away, and signing out leaves it** - `1761af5` (test), `b5b0043` (feat)

**RED:** task 1 had 7 new tests failing on their expectations, task 2 had 5. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set.

## Verification

Run on the committed code (`b5b0043`).

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 872 of 872 |
| `node scripts/check-architecture.mjs` | pass, 191 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test tests/browser/tutorials.test.mjs` | pass, 4 of 4 |
| `grep -c '/my-links' src/app/app-header.component.html` | 1 |

**Looked at by a throwaway script, not by a person:** a test admin with a 24-character pseudonym, two links with a title of 150 and a tag of 30 characters without a space, one of them marked as removed by hand with a reason of 200 characters. At 320, 640 and 1280 CSS pixels the page did not scroll sideways, everything stayed inside its box, and screenshots showed the focus on the header button and on a title. The test person and both links are deleted.

The button of the current page is drawn 4px down and right, as everywhere in the header; at 320 and 640px it reaches those 4px into the padding of the header.

## Decisions Made

The one in the frontmatter.

## Deviations from Plan

None - plan executed exactly as written.

The test helper `titles()` of the page spec now reads only the title links, because each row has a second link.

## Issues Encountered

None.

## Known Stubs

None. Nothing can remove a link before plan 11, as the plan says.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Plans 10 and 11:** buttons and notices go between the tags of `app-link-row`; the styles for them belong to the page that puts them there.
- **Not checked:** real browser zoom, a suspended member in the browser, the full `npm run test:stack`, and the portal in the container on port 8080, which is an older build.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
