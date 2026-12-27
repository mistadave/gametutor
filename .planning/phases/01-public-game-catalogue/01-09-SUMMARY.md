---
phase: 01-public-game-catalogue
plan: 09
subsystem: infra
tags: [angular, architecture-check, node-test, ci]

# Dependency graph
requires:
  - phase: 01-public-game-catalogue
    provides: standalone shell and catalogue (01-05), tokens and mixins (01-04), shared UI parts (01-06 to 01-08)
provides:
  - "The old NgModule app, its mock games and its specs are removed (34 files)"
  - "scripts/check-architecture.mjs: rules R1 to R6 for D-15 to D-20, one command with file and line"
  - "The check runs in CI right after npm ci"
affects: [01-10, 01-11, all later phases]

actuals:
  tokens: 6000
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 314c095841cfe829411dc1449768e5579bf6a0d1
plan_head_after: 0c9e3deb932d0d30359c503e78f6b2fbbf17e25c

tech-stack:
  added: []
  patterns:
    - "Module rules are enforced by a script without dependencies, tested with node:test on example folders"

key-files:
  created:
    - scripts/check-architecture.mjs
    - scripts/check-architecture.test.mjs
  modified:
    - .github/workflows/ci.yml

key-decisions:
  - "node scripts/check-architecture.mjs guards D-15 to D-20 (R1 to R6), locally and in CI; a folder under src/app other than core, shared and not-found counts as a feature"
  - "R4 also covers style attributes in templates and literal fallbacks inside var(), and R6 also reports ChangeDetectionStrategy.Default, the old name of Eager"

patterns-established:
  - "Run node scripts/check-architecture.mjs before committing UI code"

requirements-completed: [UI-01]

coverage:
  - id: D1
    description: "Only the new app is left; it still tests, builds and renders the catalogue"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "npm run test:ci (86 of 86)"
        status: pass
      - kind: automated_ui
        ref: "node scripts/render.mjs /games \"Elden Ring\""
        status: pass
    human_judgment: false
  - id: D2
    description: "A broken module rule is reported with file, line and rule; a clean tree passes"
    requirement: "UI-01"
    verification:
      - kind: unit
        ref: "node --test scripts/check-architecture.test.mjs (36 of 36)"
        status: pass
      - kind: other
        ref: "node scripts/check-architecture.mjs (45 files, 0 problems)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The check runs as a step of the CI pipeline"
    verification:
      - kind: other
        ref: ".github/workflows/ci.yml; no pipeline run, nothing was pushed"
        status: unknown
    human_judgment: true
    rationale: "Only a pipeline run on GitHub proves the step; executors do not push"

duration: 7min
completed: 2026-12-27
status: complete
---

# Phase 1 Plan 09: Old App Removed, Module Rules Checked Summary

**The 34 files of the old app are gone, and `node scripts/check-architecture.mjs` now reports every break of the module and design-token rules with file, line and rule, locally and in CI.**

## Performance

- **Duration:** about 7 min
- **Started:** 2026-12-27T13:42:49Z
- **Completed:** 2026-12-27T13:49Z
- **Tasks:** 2
- **Files:** 34 deleted, 2 created, 1 modified

## Task Commits

1. **Task 1: Only the real catalogue is left** - `e2ca96b` (chore)
2. **Task 2: One command reports broken module rules** - `70b98cf` (test, RED), `0c9e3de` (feat, GREEN)

No refactor commit.

## Verification

| Check | Result |
|-------|--------|
| Precondition `git grep` of task 1 | no hit; a wider search of the kept files found no use either |
| Listed files vs. tracked files in those folders | identical, 34 |
| `npm run test:ci` | exit 0, 86 of 86 |
| `npm run build` | exit 0, initial total 290.52 kB, no warning |
| `node scripts/render.mjs /games "Elden Ring"` | PASS, no request to a foreign host |
| `git ls-files` of the old folders | empty |
| `node --test scripts/check-architecture.test.mjs` | 36 of 36 |
| `node scripts/check-architecture.mjs` on the merged tree (01-06 to 01-08 included) | `Checked 45 files, 0 problems`, no exception needed for the app component |
| Violations planted in a scratch copy of `src/app` | each reported at the right file, line and rule |
| CI pipeline run | not run, nothing was pushed |

## TDD Record

- **RED:** `node --test --test-reporter=tap scripts/check-architecture.test.mjs`, exit 1, 36 of 36 failed. It ran against an uncommitted stub that only printed `Checked 0 files, 0 problems`, so that the tests failed on their assertions and not on a missing module. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` for the clean-folder test, the first R1 test and the no-source-file test.
- **Semantic assessment:** each of the three ran and failed on the planned assertion.
- **GREEN:** `0c9e3de`, 36 of 36.

## Decisions Made

See `key-decisions`. R4 and R6 go slightly beyond the plan's wording, as noted there.

## Deviations from Plan

None - plan executed as written. No violation was found in the code of plans 01-06 to 01-08.

## Known limits of the check

- It reads text and does not compile. It does not see named colours (`red`), colour functions other than rgb and hsl (`oklch()`, `hwb()`), values bound in templates (`[style.width.px]`), `host: { style: ... }` or import paths built at run time.
- A feature imported through its `index.ts` by `shared/` is still an R1 problem, by design.
- CI runs the check, not its tests; the plan asked for the check only.

## Issues Encountered

- A shell command of mine used a process substitution that hangs in zsh. I stopped its `sort` process by PID and repeated the comparison with files. Nothing in the repository was affected.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Plans 01-10 and 01-11 start with a clean check. The input field of 01-10 has to live in `shared/ui/`, and its filter buttons need the `appFilterButton` attribute, as their plan already says. The local Supabase stack is still running.

## Self-Check: PASSED

The created files exist and the three commits are ancestors of HEAD. No stubs found.
