---
phase: 03-tutorial-links
plan: 08
subsystem: database
tags: [supabase, postgres, pgtap, security-definer, angular, resource, routing]

requires:
  - phase: 03-tutorial-links
    provides: private.links and its functions (plan 01), the link row and LinksApi (plans 02 to 06)
provides:
  - public.my_links, public.update_link and public.delete_link, errors no_such_link and link_removed
  - OwnLink, LinksApi.myLinks, updateLink and deleteLink
  - MyLinksPageComponent at /my-links behind the access gate
affects: [03-09 row and header, 03-10 edit and delete dialogs, 03-11 remove and restore]

actuals:
  tokens: 47000
  basis: touched
  tasks: 2
  commits: 4
plan_head_before: 0c428009f30879e717d217808d53d2a7fd048be4
plan_head_after: be793bc1072f38c4834e0b299967e722565acb5e
commits: 4

tech-stack:
  added: []
  patterns:
    - "A write of an own row names id, author and 'not removed' in the one statement that changes it; only the refusal is looked up afterwards"

key-files:
  created:
    - supabase/migrations/20261228150000_my_links.sql
    - src/app/links/pages/my-links-page/my-links-page.component.ts
    - src/app/links/pages/my-links-page/my-links-page.component.html
    - src/app/links/pages/my-links-page/my-links-page.component.scss
    - src/app/links/pages/my-links-page/my-links-page.component.spec.ts
  modified:
    - supabase/tests/database/links_access.test.sql
    - supabase/tests/database/members_access.test.sql
    - src/app/core/database.types.ts
    - src/app/links/index.ts
    - src/app/links/model/link.ts
    - src/app/links/data/links.api.ts
    - src/app/links/data/links.api.spec.ts
    - src/app/links/data/links.testing.ts
    - src/app/app.routes.ts
    - src/app/access-gate.component.spec.ts
    - scripts/smoke.sh

key-decisions:
  - "my_links has no filter on the status of the game: an author sees every own link"
  - "The page asks for the session again when the database refuses the read, as the member page does, so that an ended session leads to the gate"

requirements-completed: [LNK-06, LNK-07, LNK-10]

coverage:
  - id: D1
    description: "Only the author reads, changes and deletes their links; removed links and suspended members are refused, and the address never changes"
    requirement: LNK-07
    verification:
      - kind: integration
        ref: "supabase/tests/database/links_access.test.sql (My links; Changing and deleting)"
        status: pass
      - kind: integration
        ref: "supabase/tests/database/members_access.test.sql (exact function list)"
        status: pass
      - kind: manual_procedural
        ref: "Executor probe over HTTP: delete_link during an uncommitted removal waited and answered link_removed"
        status: pass
    human_judgment: false
  - id: D2
    description: "A member finds all own links of all games at /my-links, newest first, with loading, failed and empty states"
    requirement: LNK-10
    verification:
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts"
        status: pass
      - kind: unit
        ref: "src/app/access-gate.component.spec.ts#the address /my-links"
        status: pass
      - kind: unit
        ref: "src/app/links/data/links.api.spec.ts"
        status: pass
      - kind: automated_ui
        ref: "node scripts/render.mjs /my-links (visitor), and an executor run in headless Chrome as a signed-in member"
        status: pass
    human_judgment: false
  - id: D3
    description: "A failed load of the own links is never shown as an empty list"
    requirement: LNK-10
    verification:
      - kind: unit
        ref: "src/app/links/pages/my-links-page/my-links-page.component.spec.ts#shows a failed load as an error, and reads again with the focus on the heading"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment"

duration: 10min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 08: My links and the rules for changing them Summary

**A member sees all their links of all games at `/my-links`, and the database lets nobody but the author read them there, change them or delete them.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-28T18:28:27Z
- **Completed:** 2026-12-28T18:38:00Z
- **Tasks:** 2
- **Files:** 16 (5 new, 11 changed)

## Accomplishments

- `my_links`, `update_link` and `delete_link`, for signed-in people only; the two writes check the locked account row and decide in one statement
- The page `/my-links` behind the access gate, holding its links itself, so they end with the page
- `updateLink` and `deleteLink` in the API, ready for the dialogs of plan 10

## Task Commits

Both tasks are `tdd="true"`, each with a failing-test commit before the code.

1. **Task 1: Only the author can read, change and delete their links** - `1d91fc7` (test), `8381846` (feat)
2. **Task 2: A member finds all their links on one page** - `37adb78` (test), `be793bc` (feat)

**RED:** in task 1 the link tests stopped at the missing `my_links` and the function list failed. In task 2, 15 new tests failed against empty stubs and the 808 older ones passed. `check tdd-red-evidence` was not run: `workflow.tdd_mode` is not set.

## Migration

Applied to the local stack only. Dry run:

```
Target: local stack (127.0.0.1:54322)
DRY RUN: migrations will *not* be pushed to the database.
Would push these migrations:
 • 20261228150000_my_links.sql
```

Push:

```
Target: local stack (127.0.0.1:54322)
Applying migration 20261228150000_my_links.sql...
{"upToDate":false,"dryRun":false,"migrations":["20261228150000_my_links.sql"],...,"target":{"kind":"local","host":"127.0.0.1","port":54322}}
```

## Verification

Run on the committed code (`be793bc`), under the shared lock of the stack.

| Command | Result |
|---------|--------|
| `db push --dry-run` | local database is up to date |
| `gen types` compared with `database.types.ts` | no difference |
| `db lint` and `supabase test db` | pass, 227 of 227 |
| `npm run test:ci` | pass, 823 of 823 |
| `node scripts/check-architecture.mjs` | pass, 189 files, 0 problems |
| `npm run build` and `render.mjs /my-links` | pass |
| `node --test tests/browser/tutorials.test.mjs` | pass, 3 of 3 |

Two throwaway scripts outside the repository, each with its own test person, deleted afterwards:

- **Over HTTP:** `my_links`, `update_link` and `delete_link` answer as planned. A deletion sent while the owner held an uncommitted removal waited for it and answered `link_removed`; the row stayed.
- **In headless Chrome, signed in:** the empty box, then the links of two games, newest first, with the title "My links · Gametutor".

## Decisions Made

The two in the frontmatter.

## Deviations from Plan

**1. [Rule 3 - Blocking] The test of the gate stands beside the gate**
- **Found during:** Task 2
- **Issue:** rule R2 keeps a spec of `links/` from importing the routes of the shell
- **Fix:** the tests of `/my-links` with the real routes are in `src/app/access-gate.component.spec.ts`, which the plan does not list
- **Commit:** `37adb78`

**2. [Rule 2 - Missing critical] A refused read asks for the session again**
- **Found during:** Task 2
- **Issue:** with an ended session the page would offer "Reload links" without end
- **Fix:** as on the member page, with `console.error` for the cause; one test
- **Commit:** `be793bc`

**Total deviations:** 2. **Impact:** no change of scope.

## Issues Encountered

None.

## Known Stubs

None. Until plan 09 the rows of `/my-links` name no game, mark no removed link and use `h3` headings below the `h1`, and the header has no button; the plan assigns all of this to plan 09.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- **Plan 09:** `OwnLink.game` holds slug and name of each row.
- **Plan 10:** `LinksApi.updateLink` and `deleteLink` reject with `linkRemoved`, `noSuchLink` or `notAllowed`; `FakeLinksApi` has no stand-in for them yet.
- **Not checked:** `scripts/smoke.sh` as a whole (only its syntax and the same render call), the look at 320px, a suspended member or a removed link in the browser, the full `npm run test:stack`, and the portal in the container on port 8080, which is an older build.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.
