---
phase: 03-tutorial-links
plan: 14
subsystem: infra
tags: [demo, backup, restore, release, semver, changelog, smoke-test, docker]

requires:
  - phase: 03-tutorial-links
    provides: add_link and admin_remove_link (plans 01, 11), the link counts on the tiles (plan 12), guidelines version 2 (plan 13)
provides:
  - example links in "npm run demo", one of them removed, one of the suspended member
  - backup and restore proven with visible and removed links; restore names the number of links
  - version 0.3.0 with changelog entry and fitting README
  - the portal container on 8080 running the new build
affects: [phase 4 (upvotes), 07-01 public release (hosted checklist item 7)]

actuals:
  tokens: 42000
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: 97a6187f7ac18101f61015eb5f2b54a76d9179fb
plan_head_after: c426f191af3bcb85546fffc21118f0302aaffbb9
commits: 2

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/03-tutorial-links/deferred-items.md
  modified:
    - scripts/demo.mjs
    - scripts/backup.mjs
    - scripts/restore.mjs
    - tests/integration/demo.test.mjs
    - tests/integration/restore.test.mjs
    - README.md
    - CHANGELOG.md
    - package.json
    - package-lock.json

key-decisions:
  - "A second demo run removes the example link again when the admin restored it, as it also puts the accounts back as they were"
  - "The README says 'There is no upvoting yet' and promises no date; reporting and email notices are not mentioned"

requirements-completed: [LNK-01, LNK-10, CAT-03, MOD-04]

coverage:
  - id: D1
    description: "npm run demo also makes example links at example.com, one removed and one of the suspended member, and a second run keeps them"
    requirement: LNK-10
    verification:
      - kind: integration
        ref: "tests/integration/demo.test.mjs"
        status: pass
    human_judgment: false
  - id: D2
    description: "A backup brings back visible and removed links with reason, tags and address key, and the member goes on with them"
    requirement: MOD-04
    verification:
      - kind: integration
        ref: "tests/integration/restore.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A backup made before this phase is still accepted"
    verification: []
    human_judgment: true
    rationale: "No file from before the phase was restored. It rests on the unchanged list of required tables in scripts/restore.mjs and on no migration of this phase changing the columns of an older table."
  - id: D4
    description: "Version 0.3.0 runs in the container on 8080, and both hosting variants pass the smoke test"
    requirement: LNK-01
    verification:
      - kind: e2e
        ref: "bash scripts/smoke.sh http://localhost:8080 and http://localhost:8081"
        status: pass
    human_judgment: false
  - id: D5
    description: "Changelog entry 0.3.0 and a README that describes links, the example links, the backup and the two functions visitors may call"
    requirement: CAT-03
    verification: []
    human_judgment: true
    rationale: "The plan marks the prohibition on promising upvoting, reporting or email as verification: judgment, and no test reads the texts"
  - id: D6
    description: "Adding, editing, deleting, removing, restoring and filtering feel right, and the two legal texts are acceptable"
    requirement: LNK-01
    verification: []
    human_judgment: true
    rationale: "Human-check of the plan, still open for the user"

duration: 12min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 14: Demo links, backup and version 0.3.0 Summary

**The demo now shows links in every state, a backup is proven to bring them back, and the container on port 8080 runs version 0.3.0.**

Claude wrote all the code of this plan; neither `harness.sh` nor `orchestrator.py` was called.

## Performance

- **Duration:** about 12 min of work and checks, after the first reading
- **Started:** 2026-12-28T19:38:25Z (time of the first record)
- **Completed:** 2026-12-28T19:50:00Z
- **Tasks:** 2
- **Files:** 10 (1 new, 9 changed)

## Accomplishments

- `npm run demo` adds five links at `example.com` to Elden Ring and Hollow Knight: four by the member, one of them removed by the admin with a reason, and one by the suspended member
- `npm run restore` names accounts, games and links, and its warning names links
- README and changelog describe links; `package.json` and `package-lock.json` say 0.3.0

## Task Commits

1. **Task 1: Links are in the demo data and in every backup** - `1eba559` (feat)
2. **Task 2: Version 0.3.0, described and checked as a whole** - `c426f19` (feat)

## Verification

Run on the committed code (`c426f19`).

| Command | Result |
|---------|--------|
| `node --test tests/integration/demo.test.mjs tests/integration/restore.test.mjs` with link count before and after (run on the code of `1eba559` before its commit) | pass, 6 of 6, 0 links before and after |
| `grep -c "private.links" tests/integration/restore.test.mjs` | 3 |
| version and changelog check | pass, 0.3.0 and 0.3.0 |
| full suite, first run | **fail**, 44 of 48 stack tests (see below) |
| `node --test tests/integration/restore.test.mjs` alone | pass, 4 of 4 |
| full suite, second run | pass: architecture 197 files 0 problems, 37 checker tests, build, secret check, 996 unit, 251 database, 4 function, 48 stack tests, 0 links before and after |
| `docker compose up --build --detach --wait && bash scripts/smoke.sh http://localhost:8080` | pass, every line PASS |
| `npm run build && docker compose --profile webhost up --detach --wait webhost && bash scripts/smoke.sh http://localhost:8081` | pass, every line PASS |

The page on 8080 loads the same main bundle as the build of the committed code. The web host container is stopped again; the portal container stays up.

## Decisions Made

The two in the frontmatter.

## Deviations from Plan

None - plan executed as written. The working tree held one change that is not of this plan (`.gitignore`), against the letter of the precondition of task 2; it was left uncommitted, as instructed.

## Issues Encountered

**The stack of the restore test did not start once.** In the first full run its 4 tests failed in the setup with `supabase start failed`. Before repeating: no container, volume, network or temporary folder of it was left, and nothing listened on 553xx or 8084. About two minutes passed between "database system is ready" and the containers being stopped, which looks like a health check running out of time; this is an inference, the test keeps only the last three lines of the error. The test then passed alone (29 s), and the second full run passed. The same happened once in plan 03-01. Recorded in `deferred-items.md`.

## Human check, open

Not done, it is for the user:

Run `npm run demo` and open http://localhost:8080. As a visitor look at a game with links and filter them. As the member add a link, edit it and delete it under "My links". As the admin remove a link with a reason and restore it. As the suspended member open "My links". Read sections 3 and 6 of the guidelines and sections 3 to 9 of the privacy notice.

Expected: every step works as in the success criteria of the phase, the number on the tile follows, and the texts say what you want to promise your friends.

## Known Stubs

None. Every link still shows an upvote count of 0 until Phase 4, as decided before.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Not run: `npm run demo` and `npm run restore` themselves (the plan forbids it; their code ran through the tests, except the printed text of the demo).
- Not checked: a restore of a real backup from before this phase, and CI, which has not run without a push.
- `LNK-04` and `LNK-05` are still "Pending" in REQUIREMENTS.md, although their plans are finished; this plan does not declare them.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

The files and both commits exist, the coverage block classifies, and the verification above ran on the committed code.
