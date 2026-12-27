---
phase: 02-members-by-invitation
plan: 07
subsystem: auth
tags: [angular, supabase-auth, session, catalogue, accessibility]
requires:
  - phase: 02-members-by-invitation
    provides: Fixed Supabase session storage key, my_account RPC, and shared deadline helper
provides:
  - Browser session state and sign-out through SessionService
  - FakeSessionService for component tests
  - ShellMessages for one-page notices and live announcements
  - Visitor retry for the public catalogue after a stored session is refused
affects: [02-08, 02-09, 02-11, 02-14]
commits: 4
plan_head_before: 46d6c679d86248f8c3e118e01dbfd436ebe0ae41
plan_head_after: 528fa12f5feb4fd23a47ee7056b2be77e870be1b
actuals:
  tokens: 6501
  tasks: 2
  commits: 4
tech-stack:
  added: []
  patterns: [Lazy session lookup, revision checks for overlapping account reads, single retry within a shared deadline]
key-files:
  created:
    - src/app/core/session.service.ts
    - src/app/core/session.service.spec.ts
    - src/app/core/session.testing.ts
    - src/app/core/shell-messages.service.ts
    - src/app/core/shell-messages.service.spec.ts
  modified:
    - src/app/catalogue/data/games.api.ts
    - src/app/catalogue/data/games.api.spec.ts
key-decisions:
  - "Catalogue fallback clears the refused stored value if it is still current, then retries once within the original deadline."
  - "A visitor starts signed out without initialising the Supabase client for the session service."
requirements-completed: []
coverage:
  - id: D1
    description: Session state recognises account roles, follows other tabs, and signs out locally even offline.
    requirement: ACC-04
    verification:
      - kind: unit
        ref: src/app/core/session.service.spec.ts
        status: pass
    human_judgment: false
  - id: D2
    description: The public catalogue retries a rejected stored session once.
    verification:
      - kind: unit
        ref: src/app/catalogue/data/games.api.spec.ts
        status: pass
      - kind: e2e
        ref: 'node scripts/render.mjs /games "Elden Ring"'
        status: pass
    human_judgment: false
  - id: D3
    description: A queued shell notice is visible on one page and announcements update independently.
    verification:
      - kind: unit
        ref: src/app/core/shell-messages.service.spec.ts
        status: pass
    human_judgment: false
duration: 5 min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 07 Session and Catalogue Summary

**The session service exposes the current account in one signal, and the public catalogue retries when a stored sign-in is refused.**

## Accomplishments

- Account lookup recognises joining, member, suspended and admin accounts. A temporary failure keeps the stored session and exposes `detailsUnavailable`.
- Local sign-out, storage events and Supabase auth events update session state. An outdated account response cannot replace the result of sign-out or a newer refresh.
- The shell can queue a notice for one page and publish a separate screen-reader announcement.

## Task Commits

1. Session state and offline sign-out: `4e4dd3b` (RED), `5b80c87` (GREEN).
2. Catalogue recovery and shell messages: `4525466` (RED), `528fa12` (GREEN).

## Verification

| Check | Result |
|---|---|
| `npm run test:ci` after Task 1 | 321 passed |
| `npm run test:ci` after Task 2 | 326 passed |
| `node scripts/check-architecture.mjs` | 101 files, 0 problems |
| `npm run build` | Passed, initial total 306.96 kB |
| `node scripts/render.mjs /games "Elden Ring"` | Passed against local Supabase, 14 page requests, none to a foreign host |

## TDD Gate Compliance

- Task 1 RED ran 20 session tests. GSD returned `RED_EVIDENCE_OK` for the assertion that a visitor starts signed out. The scaffold returned `unknown` and the test failed on that difference.
- Task 2 RED ran 13 tests with 4 expected failures. GSD returned `RED_EVIDENCE_OK` for the catalogue retry and the one-page notice. The rejected request returned no games and the queued message was still empty after opening the page.

## Decisions and Follow-up

- The catalogue preserves a replacement session if another tab signs in while the refused request is in flight.
- Plan 02-08 wires the session and messages into the shell. ACC-04 remains pending until its remaining plans verify the sign-in and browser persistence flows.

## Deviations from Plan

None.

## Self-Check: PASSED

All seven plan files exist. All four task commits are reachable from the current branch.
