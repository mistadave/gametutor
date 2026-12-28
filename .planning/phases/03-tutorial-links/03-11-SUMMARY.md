---
phase: 03-tutorial-links
plan: 11
subsystem: ui
tags: [supabase, rpc, pgtap, angular, signals, linkedsignal, dialog, focus, browser-test]

requires:
  - phase: 03-tutorial-links
    provides: the section "Tutorials" with its signal wanted (plans 05 and 07), the row that shows a removed link (plan 09), private.links and its functions (plans 01 and 08)
provides:
  - public.admin_remove_link and public.admin_restore_link
  - LinksApi.removeLink and LinksApi.restoreLink
  - RemoveLinkDialogComponent, the question with the required reason
  - the section "Removed links" with "Restore link", for the admin only
affects: [03-12 and later (link counts after removing and restoring), 03-14 final check]

actuals:
  tokens: 70000
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: 77a1a32415661e5ba70d69b5338e870565c394be
plan_head_after: aba5af4eb86981711a2aa0ad70e4a1ed940ccfda
commits: 4

tech-stack:
  added: []
  patterns:
    - "What only one role may see is derived from the account state, and a change of that state starts one more read instead of being a parameter of the resource"
    - "A row that gets the focus is found by its object, so that a row about to move elsewhere is not taken"

key-files:
  created:
    - supabase/migrations/20261228160000_link_moderation.sql
    - src/app/links/components/remove-link-dialog/remove-link-dialog.component.ts
    - src/app/links/components/remove-link-dialog/remove-link-dialog.component.spec.ts
  modified:
    - supabase/tests/database/links_access.test.sql
    - supabase/tests/database/members_access.test.sql
    - src/app/core/database.types.ts
    - src/app/links/data/links.api.ts
    - src/app/links/data/links.api.spec.ts
    - src/app/links/data/links.testing.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.html
    - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
    - tests/browser/tutorials.test.mjs

key-decisions:
  - "A restored link moves back into the list at once, without a new read: the list holds the removed links too, so it keeps its place"
  - "The announcement is emptied when the person stops or starts being the admin, as it can name a removed link"
  - "Who removed a link is not stored"

requirements-completed: [MOD-04, LNK-10]

coverage:
  - id: D1
    description: "Only the admin removes and restores, also through the API; a second removal keeps the first reason and date"
    requirement: MOD-04
    verification:
      - kind: integration
        ref: "supabase/tests/database/links_access.test.sql (Removing and restoring)"
        status: pass
      - kind: integration
        ref: "supabase/tests/database/members_access.test.sql#authenticated can call exactly sixteen functions"
        status: pass
    human_judgment: false
  - id: D2
    description: "The admin removes a link with a required reason on the page of the game, and it is listed under 'Removed links'"
    requirement: MOD-04
    verification:
      - kind: unit
        ref: "src/app/links/components/remove-link-dialog/remove-link-dialog.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#the admin and removed links"
        status: pass
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#the admin removes a link with a reason and restores it, and only its author reads the reason"
        status: pass
    human_judgment: false
  - id: D3
    description: "A visitor no longer sees a removed link, and its author reads the reason on My links"
    requirement: LNK-10
    verification:
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#the admin removes a link with a reason and restores it, and only its author reads the reason"
        status: pass
      - kind: integration
        ref: "supabase/tests/database/links_access.test.sql (What a removed link leaves behind)"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition (nobody but author and admin) as verification: judgment"
  - id: D4
    description: "The admin restores a link with one press, and it returns to its old place"
    requirement: MOD-04
    verification:
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#the admin and removed links"
        status: pass
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#the admin removes a link with a reason and restores it, and only its author reads the reason"
        status: pass
    human_judgment: false
  - id: D5
    description: "Removed links leave the page as soon as the person is no longer the admin"
    verification:
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts#drops title and reason of every removed link at once when the admin signs out, before any request"
        status: pass
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#the admin removes a link with a reason and restores it, and only its author reads the reason"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment"
  - id: D6
    description: "At 320px long titles, tags and reasons wrap in the dialog and the rows, and removing and restoring work by keyboard with visible focus"
    verification:
      - kind: automated_ui
        ref: "Throwaway headless Chrome run outside the repository, 320 CSS pixels, real key events"
        status: pass
    human_judgment: true
    rationale: "human-check of the plan (two backstop items of the UI-SPEC): the look of the wrapping and the feel of the focus are for a person"

duration: 16min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 11: The admin removes and restores links Summary

**The admin takes a bad link off the page with a reason and puts it back with one press; only the admin and its author see the reason.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 16 min, including the reading
- **Started:** 2026-12-28T19:08:10Z
- **Completed:** 2026-12-28T19:24:00Z
- **Tasks:** 2
- **Files:** 13 (3 new, 10 changed)

## Accomplishments

- `admin_remove_link` and `admin_restore_link`, each one update that names the state it expects
- "Remove link" in every row for the admin, with a dialog that requires a reason
- "Removed links" below the list, newest first and unfiltered, with "Restore link"; several rows can wait at once
- The list is read once more when the state becomes admin, and "Show the link" on a removed address ends on its row

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: The admin removes a link with a reason** - `2c80f4b` (test), `5e498b1` (feat)
2. **Task 2: The admin restores it, and removed links never outlast the session** - `b66544b` (test), `aba5af4` (feat)

**RED:** task 1 had 23 failing unit tests and failing pgTAP tests (the functions did not exist), task 2 had 14 failing unit tests, and the new browser test failed at the missing "Restore link". `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set. Two expectations were corrected with the code: the date in a removed row (`2 Jan 2026`) and the number of planned pgTAP tests.

## The push to the local stack

```
$ npx supabase db push --dry-run
Target: local stack (127.0.0.1:54322)
DRY RUN: migrations will *not* be pushed to the database.
Would push these migrations:
 • 20261228160000_link_moderation.sql

$ npx supabase db push --yes
Target: local stack (127.0.0.1:54322)
Applying migration 20261228160000_link_moderation.sql...
Finished supabase db push.
```

## Verification

Run on the committed code (`aba5af4`).

| Command | Result |
|---------|--------|
| `npx supabase db push --dry-run` | local database is up to date |
| types against `gen types` | no difference |
| `npx supabase db lint --schema public,private --fail-on warning` | pass |
| `npx supabase test db` | pass, 250 tests |
| `npm run test:ci` | pass, 971 of 971 |
| `node scripts/check-architecture.mjs` | pass, 195 files, 0 problems |
| `npm run build` | pass, no budget exceeded |
| `node --test --test-concurrency=1 tests/browser/tutorials.test.mjs tests/browser/my-links.test.mjs` | pass, 6 of 6 |

**By a throwaway script, not by a person:** a title of 150 and a tag of 30 characters and a reason of 200 characters, all without spaces, at 320 CSS pixels. Dialog, "Removed links" and the row on "My links" did not scroll sideways and nothing stuck out. With real key events the focus went to "Tutorials" after removing and to the title after restoring, with a visible outline. Two removals sent at the same moment gave one "removed" and one `link_removed`. The test people and their link are deleted.

## Decisions Made

The three in the frontmatter.

## Deviations from Plan

None - plan executed as written. `tutorials-section.component.scss` is listed by the plan and needed no change.

## Issues Encountered

After "Restore link" the focus first went to the row still standing under "Removed links", which then vanished (seen in the unit tests). The row is now looked up by its object.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Link counts:** removed links are left out by `link_counts` already.
- **Left open:** if "Restore link" is answered while the admin has meanwhile opened a dialog, the page behind it takes no focus and reads nothing out.
- **Not checked:** a screen reader, real browser zoom, the full `npm run test:stack`, and the portal in the container on port 8080, which is an older build.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
