---
phase: 02-members-by-invitation
plan: 08
subsystem: auth
tags: [angular, supabase-auth, sign-in, browser, accessibility]
requires:
  - phase: 02-members-by-invitation
    provides: Join form, SessionService, ShellMessages, and the Chrome test driver
provides:
  - Account-aware header and suspension notice
  - Password sign-in with in-app return navigation
  - Browser restart coverage for session persistence
  - Welcome notice after joining
affects: [02-09, 02-11, 02-12, 02-14]
commits: 4
plan_head_before: 9fe4ce8cb3402e43782ec004393d27888d45a94f
plan_head_after: 89b92765e3f7367f916284858e6b965edee34b53
actuals:
  tokens: 13101
  tasks: 2
  commits: 4
tech-stack:
  added: []
  patterns: [Router navigation history as the sign-in return target, shared Chrome test profiles]
key-files:
  created:
    - src/app/app-header.component.ts
    - src/app/account/pages/sign-in-page/sign-in-page.component.ts
    - tests/browser/session.test.mjs
  modified:
    - src/app/app.component.ts
    - src/app/account/data/account.api.ts
    - src/app/account/pages/join-page/join-page.component.ts
    - src/app/core/session.service.ts
    - scripts/browser.mjs
key-decisions:
  - "Sign-in returns to the last eligible internal route in the router's memory. A direct load returns to the catalogue."
  - "The join form supplies its accepted pseudonym for the welcome notice if the account refresh is temporarily unavailable."
requirements-completed: []
coverage:
  - id: D1
    description: Sign-in returns to the previous catalogue page, survives a Chrome restart and supports sign-out.
    requirement: ACC-04
    verification:
      - kind: e2e
        ref: tests/browser/session.test.mjs
        status: pass
      - kind: unit
        ref: src/app/account/pages/sign-in-page/sign-in-page.component.spec.ts
        status: pass
    human_judgment: false
  - id: D2
    description: The header shows the actions for the current account, and the shell shows a suspended member their reason as plain text.
    requirement: ACC-06
    verification:
      - kind: unit
        ref: src/app/app-header.component.spec.ts
        status: pass
      - kind: unit
        ref: src/app/app.component.spec.ts
        status: pass
    human_judgment: false
  - id: D3
    description: A two-tab sign-out updates both tabs, and long header and suspension text fits at 320 px and 200% zoom.
    verification: []
    human_judgment: true
    rationale: The plan reserves actual tab synchronisation and visual wrapping as browser backstop checks.
duration: 9 min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 08 Sign-in and Header Summary

**Members can sign in and out from the shell. A browser restart keeps the session, and suspended members see the reason on every page.**

## Task Commits

1. Account header and shell notices: `e6bf910` (RED), `baf749f` (GREEN).
2. Sign-in, join welcome and browser persistence: `d6f4390` (RED), `89b9276` (GREEN).

## Verification

| Check | Result |
|---|---|
| `npm run test:ci` after Task 1 | 340 passed |
| `npm run test:ci` after Task 2 | 358 passed |
| `node scripts/check-architecture.mjs` | 108 files, 0 problems |
| `npm run build` | Passed, initial total 324.03 kB |
| `node --test --test-concurrency=1 tests/browser/session.test.mjs tests/browser/join.test.mjs` | 2 passed against local Supabase |
| Two tabs, 320 px and 200% zoom | Pending human backstop checks |

The browser test verified that the first catalogue load made no account request. The sign-in spec covers query and fragment targets, and the shell spec covers markup in suspension reasons.

## TDD Gate Compliance

- Task 1 RED showed that the signed-out header had no account navigation. GSD validated the named failure.
- Task 2 RED showed that invalid credentials had no generic error, empty fields had no errors, joining queued no welcome notice, and an explicit session refresh made a duplicate account request. GSD validated all four named failures before GREEN.

## Deviations from Plan

- The explicit sign-in refresh cancels a pending auth-event refresh. A focused session spec reproduced the two account requests before this fix.
- The join form passes its normalised pseudonym to the join page so the welcome notice can still be shown when the account refresh fails.

## Follow-up

- The account and members links are wired. The target pages are scheduled in plans 02-09 and 02-12. Plan 02-11 adds resuming a partially completed join.
- ACC-04 and ACC-06 remain open for the phase plans that still reference them.

## Self-Check: PASSED

All 25 changed files are recorded in the four reachable task commits.
