---
phase: 03-tutorial-links
plan: 04
subsystem: ui
tags: [angular, link-row, line-clamp, resize-observer, stale-session]

requires:
  - phase: 03-tutorial-links
    provides: the link row, its model and LinksApi (plan 02)
provides:
  - the complete link row with type symbol, language, domain, description, tags and byline
  - LINK_TYPES with a symbol each, domainOf and dayOf in links/model/link.ts
  - the symbols video, article, book-open, message, tool-case and link
  - retryAsVisitor in core/refused-session.ts for what visitors read
affects: [03-05 tags and description in the dialog, filters, My links, removed links]

actuals:
  tokens: 25355
  basis: touched
  tasks: 2
  commits: 5
plan_head_before: 0a6e8eb068eff6a936771c2989871c7dec90a421
plan_head_after: aed81a258c2b13149fa3ae41ad532777fefacb8d
commits: 5

tech-stack:
  added: []
  patterns:
    - "Cut text is measured only while it is closed, by a ResizeObserver that starts again after closing and for a new text"
    - "Reads for visitors go through retryAsVisitor; writes never do"

key-files:
  created:
    - src/app/links/components/link-row/link-row.component.html
    - src/app/links/components/link-row/link-row.component.scss
    - src/app/links/components/link-row/link-row.component.spec.ts
    - src/app/links/model/link.spec.ts
    - src/app/core/refused-session.ts
    - src/app/core/refused-session.spec.ts
  modified:
    - src/app/links/components/link-row/link-row.component.ts
    - src/app/links/model/link.ts
    - src/app/shared/ui/icon/icons.ts
    - src/app/shared/ui/icon/icon.component.spec.ts
    - src/app/links/data/links.api.ts
    - src/app/links/data/links.api.spec.ts
    - src/app/catalogue/data/games.api.ts

key-decisions:
  - "The row measures its description only while closed and observes it anew after closing: a row widened while open would else keep 'Show more' for text that is not cut"
  - "lang stands on a span around the title, so the English hint '(opens in new tab)' is not marked with the language of the material"

requirements-completed: [LNK-01]

coverage:
  - id: D1
    description: "A visitor reads title, domain, type, language, tags, description, pseudonym, date and upvote count of a link and opens it in a new tab"
    requirement: LNK-01
    verification:
      - kind: unit
        ref: "src/app/links/components/link-row/link-row.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/model/link.spec.ts"
        status: pass
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs"
        status: pass
    human_judgment: true
    rationale: "The plan asks a person to look at the wrapping at 320px and 200% zoom and to open a title; no person has done that yet"
  - id: D2
    description: "Looking at a page with a link asks no other site for anything"
    requirement: LNK-01
    verification:
      - kind: e2e
        ref: "node scripts/render.mjs /games/elden-ring, while the game had a link"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment"
  - id: D3
    description: "A visitor whose stored sign-in the server refuses still sees games and links; a write is never repeated as a visitor"
    requirement: LNK-01
    verification:
      - kind: unit
        ref: "src/app/core/refused-session.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/data/links.api.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/catalogue/data/games.api.spec.ts"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 04: The complete link row Summary

**One row now says what a link is, where it leads, who added it and when, and a refused stored sign-in hides neither games nor links.**

Claude wrote all the code of this plan; the local model was not used.

## Performance

- **Duration:** about 8 min
- **Started:** 2026-12-28T17:56:41Z
- **Completed:** 2026-12-28T18:05:00Z
- **Tasks:** 2
- **Files:** 13 (6 new, 7 changed)

## Accomplishments

- The row shows symbol, type, language, domain, description cut at three lines with "Show more", tags and byline
- The title opens in a new tab without telling the other site anything but the visit; no image and no request to another site
- The second try after a refused session stands in `core/refused-session.ts` only, used by games and links

## Task Commits

1. **Task 1: A visitor reads everything about a link and opens it safely** - `351da8b` (test), `673e9a3` (feat), `eb53a39` (fix)
2. **Task 2: A stale sign-in never hides the links** - `82fafe9` (test), `aed81a2` (feat)

**RED:** task 1 had 27 failing tests (model functions as stubs, so that the specs compiled), task 2 had 3; all failed on their expectations. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats.

## Verification

Run on the committed code (`aed81a2`); the commands that reach the database ran under the shared lock once plan 03-05 had started.

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 708 of 708 |
| `node scripts/check-architecture.mjs` | pass, 173 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test tests/browser/tutorials.test.mjs` | pass, 2 of 2 |
| `node scripts/render.mjs /games "Elden Ring"` | pass, no foreign host |
| `render.mjs /games/elden-ring` while the game had a link | pass, no foreign host |
| links in the database afterwards | 0 |

**Looked at by a throwaway script, not by a person:** a link with a 150-character title and a 30-character tag without spaces and a description of 500 characters, at 320, 640 and 1280 CSS pixels. No sideways scrolling, "Show more" opened the whole text, and screenshots at 320 and 1280 pixels showed everything inside the row. Real browser zoom and the click that opens the material were not tried.

## Decisions Made

The two in the frontmatter.

## Deviations from Plan

**1. [Rule 1 - Bug] "Show more" had the small type of the byline**
- **Found during:** Task 1, screenshot
- **Issue:** the UI-SPEC sets buttons in the body size
- **Fix:** the row no longer sets a size for its button. **Commit:** `eb53a39`

**Total deviations:** 1. **Impact:** none on scope.

## Issues Encountered

None.

## Known Stubs

None. `upvotes` is 0 until Phase 4, as the plan says.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The row takes everything from `TutorialLink`; the filters can show the type symbols from `LINK_TYPES`.
- `.gitignore` still holds one uncommitted line that is not from this plan.

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*
