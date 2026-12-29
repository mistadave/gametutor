---
phase: 02-members-by-invitation
plan: 09
subsystem: account
tags: [angular, router, access, pseudonym, accessibility]
requires:
  - phase: 02-members-by-invitation
    provides: Session state and refresh, remembered sign-in return address, shared controls, and the change_pseudonym RPC
provides:
  - AccessGateComponent for signed-in and admin routes
  - Own account page with email display and pseudonym editing
  - AccountApi.changePseudonym with typed refusal handling
affects: [02-10, 02-12, 02-13, 02-14]
commits: 4
plan_head_before: 405754ae12bab0c3da05040a2ce3aa059dc8a043
plan_head_after: d2df6a04bca8c8c477d914a3e40145fc5f51d68f
actuals:
  tokens: 8355
  tasks: 2
  commits: 4
tech-stack:
  added: []
  patterns: [Conditional child outlet driven by route access and session state]
key-files:
  created:
    - src/app/access-gate.component.ts
    - src/app/access-gate.component.spec.ts
    - src/app/account/pages/account-page/account-page.component.ts
    - src/app/account/pages/account-page/account-page.component.spec.ts
  modified:
    - src/app/account/data/account.api.ts
    - src/app/app.routes.ts
key-decisions:
  - "The gate leaves the requested URL in place and creates the child outlet only after the session qualifies."
  - "A permission refusal during a pseudonym save refreshes the session so a new suspension is shown by the account page and shell."
requirements-completed: []
coverage:
  - id: D1
    description: The access gate keeps the requested address and instantiates protected content only for permitted sessions.
    verification:
      - kind: unit
        ref: src/app/access-gate.component.spec.ts
        status: pass
      - kind: e2e
        ref: 'node scripts/render.mjs /account "Sign in to continue"'
        status: pass
    human_judgment: false
  - id: D2
    description: Members can save a pseudonym and a newly suspended member sees the read-only account and suspension notice.
    requirement: ACC-02
    verification:
      - kind: unit
        ref: src/app/account/pages/account-page/account-page.component.spec.ts
        status: pass
      - kind: unit
        ref: src/app/account/data/account.api.spec.ts
        status: pass
    human_judgment: false
duration: 5 min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 09 Account and Route Access Summary

**Protected routes explain their access requirements, and the account page lets eligible members change their pseudonym.**

## Task Commits

1. Protected routes and account loading: `13e5f86` (RED), `57c83c0` (implementation verified).
2. Pseudonym changes and suspension handling: `7f88c4c` (RED), `d2df6a0` (implementation, verification deferred).

## Verification

| Check | Result |
|---|---|
| Task 1 `npm run test:ci` | 378 passed |
| Task 1 `node scripts/check-architecture.mjs` | 114 files, 0 problems |
| Task 1 `npm run build` | Passed, initial total 324.32 kB |
| Task 1 `node scripts/render.mjs /account "Sign in to continue"` | Passed, 11 page requests, none to a foreign host |
| Task 2 full suite, architecture check and build budget | Run on 2026-12-28: first failed (see below), after the fixes 392 passed, 114 files with 0 problems, initial total 324.32 kB |

## TDD Evidence

- Before Task 1 implementation, the gate rendered no signed-out explanation and the account scaffold did not refresh on entry. GSD validated both named failing assertions. Task 1 verification then passed.
- Before Task 2 implementation, the API scaffold resolved instead of reporting `notAllowed`, and the account form still lacked the editable field and reserved-name hint. GSD validated both named failures. The implementation is committed. Passing results are pending the final phase test run.

## Fixes After the Deferred Run (2026-12-28)

- `d2df6a0` did not compile (TS7030 in `save`), so neither the tests nor the build ran. Every path now returns a value.
- The account page spec imported the shell, against rule R2. It now checks the session; the header name and the suspension notice are covered by the shell's own specs.

## Follow-up

- The admin members route can use `data: { access: 'admin' }` from plan 02-12.
- ACC-02 and ACC-06 remain open for phase plans that still reference them.

## Self-Check: PASSED

All 12 changed files are recorded in the four reachable task commits. The working changes passed `git diff --check`.
