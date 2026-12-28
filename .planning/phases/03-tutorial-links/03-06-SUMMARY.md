---
phase: 03-tutorial-links
plan: 06
subsystem: ui
tags: [angular, signals, resource, youtube, oembed, tags, dialog, browser-test]

requires:
  - phase: 03-tutorial-links
    provides: link_tags and the address key for videos and playlists (plan 01), the complete add form (plan 05)
provides:
  - youtubeAddress, the plain address of a video or playlist
  - YoutubeApi, the one request to YouTube
  - suggestTags, takeTag and LinksApi.linkTags
  - the title line and the group "Tags in use" in the add form
affects: [03 edit dialog must not ask YouTube, 03-13 privacy notice names the request to YouTube]

actuals:
  tokens: 37800
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: fba68e1d097b20829197ea75cd87e2e11a9ed32f
plan_head_after: 8ce8039e97c6b7a249da92a33eaec29fc7c38063
commits: 4

tech-stack:
  added: []
  patterns:
    - "A request to another company lives in its own injectable class, so that specs and browser tests stand in for it"
    - "A debounced request is an effect with a timeout and onCleanup; the answer is taken only if the input still means the same"

key-files:
  created:
    - src/app/links/model/youtube.ts
    - src/app/links/model/youtube.spec.ts
    - src/app/links/data/youtube.api.ts
    - src/app/links/data/youtube.api.spec.ts
    - src/app/links/components/link-form-dialog/link-form-dialog.component.scss
  modified:
    - src/app/links/components/link-form-dialog/link-form-dialog.component.ts
    - src/app/links/components/link-form-dialog/link-form-dialog.component.html
    - src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts
    - src/app/links/model/tags.ts
    - src/app/links/model/tags.spec.ts
    - src/app/links/data/links.api.ts
    - src/app/links/data/links.api.spec.ts
    - src/app/links/data/links.testing.ts
    - tests/browser/tutorials.test.mjs

key-decisions:
  - "A fetched title that was not edited is emptied as soon as the address means another video or playlist, so a title of one is never sent with the other"
  - "A title the member typed empties the line, also when YouTube gave no title"
  - "The limit of 5 tags counts the tags up to the last comma, so the fifth one can still be completed"

requirements-completed: [LNK-02, LNK-03]

coverage:
  - id: D1
    description: "The title of a YouTube video or playlist fills itself in and can be changed"
    requirement: LNK-03
    verification:
      - kind: unit
        ref: "src/app/links/model/youtube.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/data/youtube.api.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#the title from YouTube"
        status: pass
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#a member adds a YouTube video with the title from YouTube"
        status: pass
    human_judgment: true
    rationale: "Every test uses a made-up answer; the real titles of a video, a playlist and an unknown video have to be seen on the running portal"
  - id: D2
    description: "A typed title is never overwritten, and YouTube is asked only while a link is added"
    requirement: LNK-03
    verification:
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#the title from YouTube"
        status: pass
    human_judgment: true
    rationale: "The plan marks both prohibitions as verification: judgment"
  - id: D3
    description: "Tags in use are offered below the field, and a picked one is put in place and announced"
    requirement: LNK-02
    verification:
      - kind: unit
        ref: "src/app/links/model/tags.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/data/links.api.spec.ts#gives the tags in use in the order of the database"
        status: pass
      - kind: unit
        ref: "src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts#tags in use"
        status: pass
    human_judgment: false
  - id: D4
    description: "At 320px the full form with errors and 8 tag buttons scrolls inside the dialog and stays in the window"
    verification:
      - kind: manual_procedural
        ref: "Executor run of headless Chrome at 320x640 with a throwaway script outside the repository"
        status: pass
    human_judgment: true
    rationale: "Backstop item of the UI-SPEC: the look and the whole way through the form by keyboard are for a person"

duration: 9min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 06: YouTube title and tags in use Summary

**The title of a YouTube video or playlist fills itself in, and tags already in use are one click away.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 9 min
- **Started:** 2026-12-28T18:15:55Z
- **Completed:** 2026-12-28T18:24:35Z
- **Tasks:** 2
- **Files:** 14 (5 new, 9 changed)

## Accomplishments

- The title of a video or playlist is asked 500 ms after the last change, without cookies and referrer, and only in the open add form
- The hint of the address says that the browser asks YouTube
- Up to 8 tags in use stand below the field as buttons; they are read when the dialog opens

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: The title from YouTube** - `feaeae2` (test), `1b786c3` (feat)
2. **Task 2: Tags in use** - `3db7855` (test), `8ce8039` (feat)

**RED:** task 1 had 26 failing tests, task 2 had 11, all in new or changed expectations, against empty stubs. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set and Karma output is not one of its formats. The new part of the browser test was written with the code and was never seen failing.

## Verification

Run on the committed code (`8ce8039`).

| Command | Result |
|---------|--------|
| `npm run test:ci` | pass, 808 of 808 |
| `node scripts/check-architecture.mjs` | pass, 185 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test tests/browser/tutorials.test.mjs` | pass, 3 of 3 |
| links of the test people left in the database | 0 |

**320px (backstop):** dialog inside the window, scrolls down and not sideways, no element outside it, no clipped button, Tab from the tags field reaches the first tag button with a visible focus, Enter picks it and returns to the field.

## Decisions Made

The three in the frontmatter. The first goes a step further than the UI-SPEC, which says a new address "replaces" a fetched title: the old one is already gone while the new one is asked.

## Deviations from Plan

**1. [Rule 1 - Bug] A development warning from the tag buttons**
- **Found during:** Task 2, before its code commit
- **Issue:** `track tag` logged NG0956 when typing replaced the whole short list
- **Fix:** `track $index`; the buttons hold no state
- **Commit:** `8ce8039`

**Total deviations:** 1. **Impact:** no change of scope.

## Issues Encountered

None.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Edit dialog:** it must not ask YouTube. The effect in `LinkFormDialogComponent` asks whenever the dialog is open and the address is a video or playlist, so an edit form built on this component needs a condition there.
- **Privacy notice (03-13):** name the request to `https://www.youtube.com/oembed`.
- **Not checked:** the real answers of YouTube from this code, a screen reader, and the portal in the container on port 8080, which is an older build.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
