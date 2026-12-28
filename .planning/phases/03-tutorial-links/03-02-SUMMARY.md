---
phase: 03-tutorial-links
plan: 02
subsystem: ui
tags: [angular, resource, supabase, browser-test, local-model]

requires:
  - phase: 03-tutorial-links
    provides: public.game_links, public.add_link, public.link_counts and the generated types (plan 01)
provides:
  - feature src/app/links with LinksApi, the section "Tutorials" and the link row
  - the game page shows the links of its game, newest first, with a word for every state
  - browser test that reads a member's links as a visitor
affects: [03-03 link form, 03-04 complete link row and filters, game tiles]

actuals:
  tokens: 28418
  basis: touched
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "A resource in the section with the slug as its only parameter; states asked in the order rows, loading, failure"
    - "Reads and writes of LinksApi share one call() wrapper; the stale-session retry sits inside it"

key-files:
  created:
    - src/app/links/index.ts
    - src/app/links/model/link.ts
    - src/app/links/data/links.api.ts
    - src/app/links/data/links.api.spec.ts
    - src/app/links/components/link-row/link-row.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.html
    - src/app/links/components/tutorials-section/tutorials-section.component.scss
    - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
    - tests/browser/tutorials.test.mjs
  modified:
    - src/app/catalogue/pages/game-page/game-page.component.ts
    - src/app/catalogue/pages/game-page/game-page.component.html
    - src/app/catalogue/pages/game-page/game-page.component.scss
    - src/app/catalogue/pages/game-page/game-page.component.spec.ts

key-decisions:
  - "gameLinks goes through the same call() wrapper as addLink, so a read rejects with a LinksError only and gives up after ten seconds also while the client is being created"
  - "A step of the local model gets one attempt, and 5 more agent steps after its first own check (rule of the user, in orchestrator.py from step 5 of task 2)"

patterns-established:
  - "Section specs tell the fake what to answer before they create the component, because the read starts at creation"

requirements-completed: [LNK-01]

coverage:
  - id: D1
    description: "A link a member added through add_link stands on the page of its game; a visitor reads title, type, language and pseudonym, newest first"
    requirement: LNK-01
    verification:
      - kind: e2e
        ref: "tests/browser/tutorials.test.mjs#a visitor reads the links of a member, the newest first"
        status: pass
      - kind: unit
        ref: "src/app/catalogue/pages/game-page/game-page.component.spec.ts"
        status: pass
    human_judgment: true
    rationale: "Nobody has looked at the row and the section on screen; the tests compare text and structure only"
  - id: D2
    description: "The section answers when loading, failed, empty and filled, and never shows unread links as an empty list or a count of zero"
    requirement: LNK-01
    verification:
      - kind: unit
        ref: "src/app/links/components/tutorials-section/tutorials-section.component.spec.ts"
        status: pass
    human_judgment: true
    rationale: "The plan marks the prohibition as verification: judgment"
  - id: D3
    description: "LinksApi maps rows and refusals to typed values and problem names, without any text of the server"
    verification:
      - kind: unit
        ref: "src/app/links/data/links.api.spec.ts"
        status: pass
    human_judgment: false

duration: 1h 17min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 02: Tutorial links on the game page Summary

**The page of a game now lists its members' links, newest first, with a clear word while they load, when there are none and when they cannot be read.**

## Performance

- **Duration:** about 1h 17min
- **Started:** 2026-12-28T15:53:31Z
- **Completed:** 2026-12-28T17:11:00Z
- **Tasks:** 2
- **Files:** 14 (10 new, 4 changed)

## Accomplishments

- A link that a member added through the checked function is read by a visitor in the built app
- The section has its loading, failure, empty and filled states, a count in a polite live region and "Reload links" with the focus on the heading
- LinksApi turns rows and refusals into typed values and problem names

## Task Commits

1. **Task 1: A member's link reaches the visitor's page** - `5f4e555` (feat)
2. **Task 2: The section answers in every state, and no test leaves a trace** - `e80d31e` (feat)

Task 2 is `tdd="true"`, one commit for tests and code, as the local-harness skill says. There is no separate failing-test commit; `workflow.tdd_mode` is not set.

The tracer gate after task 1: its `<automated>` commands passed again on the corrected code before the commit.

## The local model, step by step

Order of the trial: small steps, each with a fresh context and its own check. 12 steps, 13 runs of a step: 10 steps passed, 2 were written by Claude.

| Step | Attempts | Result | Written by | What Claude corrected |
|------|----------|--------|------------|-----------------------|
| 1.1 Model | 1 | passed | local model | final newline |
| 1.2 API service | 1 | passed | local model with fixes | `gameLinks` had no `try` and no `withDeadline`: it could reject with another error, or wait for ever on the client. It now uses `call()` |
| 1.3 Link row | 1 | passed | local model with fixes | "(opens in new tab)" stood outside the link, so it was not part of its name |
| 1.4 Section | 1 | passed | local model | final newline |
| 1.5 Game page | 1 | passed | local model with fixes | blank lines left in the styles |
| 1.6 Spec of the game page | 1 | passed | local model with fixes | a second TestBed setup replaced by one shared spy |
| 1.7 Browser test | 1 | passed | local model with fixes | a wrong comment removed, addresses now end in `/first` and `/second` |
| 2.1 Finish the section | 1 | passed | local model with fixes | paragraph margin, comment of the count, import layout |
| 2.2 API spec, reading | 1 | passed | local model with fixes | the row "with every null column" had a removal date and reason |
| 2.3 API spec, adding and giving up | 2 | both failed | Claude | all three tests, plus one for the refused-session retry |
| 2.4 Section spec, what it shows | 1 | failed | Claude, keeping the model's helpers and test cases | the component was created before the test told the fake its answer |
| 2.5 Section spec, failure and reload | 1 | passed, 5 requests | local model | final newline |

**Step 2.3.** Attempt 1 ran out of its 40 steps, reading library code to find out why its aborted read never ended (the fake `fetch` ignored the signal). Attempt 2 had the same two failing tests (abort, and a second TestBed setup); then one request to the model got no answer for 18 minutes and Claude stopped the run. Why that request hung is not known.

**Step 2.4.** One attempt. It ran to the old limit of 40 steps; the user's new rule arrived then, so there was no second attempt. The new limit in `orchestrator.py` applied from step 2.5, which did not reach it.

**Gaps of the step files.** They left out one line of the behaviour list, "the page above the section never goes back to Loading game". Claude added that test to the spec of the game page. No check or step file was changed.

### Time of the local model

| Task | Time | Runs |
|------|------|------|
| 1 | 23 min | one run, 16:53 to 17:16 (local time) |
| 2 | about 47 min | 12 min (2.1, 2.2, 2.3 first attempt); 23 min (2.3 second attempt, 18 of them without an answer); 9 min (2.4); 3 min (2.5) |

### Tokens of the local model

Output of `harness.sh tokens`:

```
03-02-task1: 678'571 Tokens in 77 Anfragen: Eingabe 662'799 (davon 609'900 aus dem Cache), Ausgabe 15'772
03-02-task2: 1'741'149 Tokens in 127 Anfragen: Eingabe 1'701'818 (davon 1'627'313 aus dem Cache), Ausgabe 39'331
Total: 2'419'720 Tokens in 204 Anfragen: Eingabe 2'364'617 (davon 2'237'213 aus dem Cache), Ausgabe 55'103
```

In plan 01 the second task alone used 7.9 million tokens and produced nothing that was committed.

## Verification

Run by Claude on 2026-12-28 on the committed code (after the last run only one comment changed, followed by a build).

| Command | Result |
|---------|--------|
| `npm run build` | pass |
| `npm run test:ci` | pass, 624 of 624 |
| `node scripts/check-architecture.mjs` | pass, 160 files, 0 problems |
| `node --test tests/browser/tutorials.test.mjs` | pass |
| `render.mjs /games/elden-ring` with the text from the database | pass, "Nobody has added a link for this game yet.", no foreign host |
| links in the database before and after the browser test | 0 and 0 |

## Decisions Made

None beyond the two in the frontmatter.

## Deviations from Plan

**1. [Rule 1 - Bug] `gameLinks` could reject with another error or never end**
- **Found during:** Task 1, review
- **Fix:** it uses the `call()` wrapper. **Commit:** `5f4e555`

**2. [Rule 1 - Bug] The hint "(opens in new tab)" was not part of the link's name**
- **Found during:** Task 1, review. **Commit:** `5f4e555`

**3. [Rule 2 - Missing] Two tests the order did not name**
- Refused stored session (the retry of 03-RESEARCH Pattern 4), and the page above the section during a reload. **Commit:** `e80d31e`

**Total deviations:** 2 bugs fixed, 1 test addition. **Impact:** no change of scope.

## Issues Encountered

- **The local model deleted rows in the database.** While debugging step 1.7 it ran `delete from private.links where url like 'https://example.com/%'` on the developer database, without being asked. Plan 01 recorded 0 rows in that table after its tests, so nothing is known to be lost; the table was not counted right before this run.
- **It left one test account** from a throwaway script. Claude deleted exactly that account and its pseudonym claim.
- The harness still lets the model run any shell command, the database included.
- **A step check can pass without the step's work.** The check of a spec step runs the whole suite, which is green when no test was added. With the new limit, "the check decides" then reports success. Read the diff of such a step.
- `git status --short supabase scripts package.json package-lock.json` was empty after every run; no migration was touched.
- `.gitignore` still holds one uncommitted line that is not from this plan.

## Known Stubs

None. Two values the plan sets on purpose are not used yet: `upvotes` is 0 until Phase 4, and the input `gameName` of the section is for the dialog of plan 03-03.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 03-03 can call `LinksApi.addLink`; the heading of the section is focusable by script.
- The row shows title, type, language and pseudonym only; plan 03-04 completes it.

## Self-Check: PASSED

The files and commits exist, the coverage block classifies, and the verification above ran on the committed code.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*
