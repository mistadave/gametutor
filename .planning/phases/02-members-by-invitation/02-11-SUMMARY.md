---
phase: 02-members-by-invitation
plan: 11
subsystem: account
tags: [angular, signal-forms, supabase-auth, recovery, accessibility]

requires:
  - phase: 02-members-by-invitation
    provides: join page and LinkStepComponent (02-06), SessionService and shell notices (02-08), route setup (02-09)
provides:
  - /new-password page (NewPasswordPageComponent)
  - LinkProblemComponent, shared by the two link pages
  - SessionService.passwordPending, markPasswordPending, clearPasswordPending
  - join page states for unknown, joining and signed-in sessions
affects: [02-12, 02-13, 02-14]

tech-stack:
  added: []
  patterns: [Until a link is pressed the session decides the view, from then on the page's progress]

key-files:
  created:
    - src/app/account/pages/new-password-page/new-password-page.component.ts
    - src/app/account/components/link-problem/link-problem.component.ts
    - src/app/account/model/one-time-link.ts
  modified:
    - src/app/account/pages/join-page/join-page.component.ts
    - src/app/account/components/link-step/link-step.component.ts
    - src/app/core/session.service.ts
    - src/app/core/session.testing.ts
    - src/app/account/model/credentials.ts
    - src/app/app.routes.ts

key-decisions:
  - "A sign-out starts a link page over, so nobody stays on a form that can no longer save"
  - "Somebody who has not finished joining is sent from /new-password to /join"
  - "The password-pending mark is a user id in localStorage and only decides what is shown"

patterns-established:
  - "linkProgress (account/model/one-time-link.ts): a new link and a sign-out reset the page, removing a used token does not"

requirements-completed: [ACC-02, ACC-05]

coverage:
  - id: D1
    description: The join page covers every cell of its session and token table; a token is used only after a press.
    verification:
      - kind: unit
        ref: src/app/account/pages/join-page/join-page.component.spec.ts
        status: pass
      - kind: e2e
        ref: tests/browser/join.test.mjs
        status: pass
    human_judgment: false
  - id: D2
    description: A member sets a new password through a recovery link; the form survives a reload.
    requirement: ACC-05
    verification:
      - kind: unit
        ref: src/app/account/pages/new-password-page/new-password-page.component.spec.ts
        status: pass
      - kind: unit
        ref: src/app/core/session.service.spec.ts
        status: pass
    human_judgment: false
  - id: D3
    description: Interrupted joining and a forgotten password with real links, including closing and reopening the browser.
    verification: []
    human_judgment: true
    rationale: The plan's human check on port 8080 was not run; no committed browser test covers it (D-14).

commits: 4
plan_head_before: af8b7b249a5a9afcaac410ded8b76d0e3ebc0ded
plan_head_after: c3c1dda3437a094a704b1ea9d1f9dcabc9d22c29

actuals:
  tokens: 15957
  tasks: 2
  commits: 4

duration: 8 min
completed: 2026-12-28
status: complete
---

# Phase 2 Plan 11: Links in Real Situations Summary

**Interrupted joining continues at the form, a signed-in person signs out before a link is used, and a recovery link leads to a new page at `/new-password`.**

## Task Commits

1. **Task 1:** `4120f3c` (RED), `5758096` (GREEN)
2. **Task 2:** `fc9bfe1` (RED), `c3c1dda` (GREEN)

## Verification

| Check | Result |
|-------|--------|
| `npm run test:ci` after task 1 | 420 passed |
| `npm run test:ci` after task 2 | 457 passed |
| `node scripts/check-architecture.mjs` | 121 files, 0 problems |
| `npm run build` | exit 0, initial total 325.03 kB, no warning |
| `node scripts/render.mjs /new-password "This link is incomplete"` | PASS |
| `node --test --test-concurrency=1 'tests/browser/*.test.mjs'` | 2 pass, 0 fail (join and session) |
| One-off Chrome walk against the local stack (not committed) | passed, see below |
| Human check on `http://localhost:8080` | **not run** |
| Database and integration tests | not run, no backend file changed |
| `db push` | not needed, no migration changed |

The one-off walk used real links on the served build: leave and reload during joining, "Finish joining", sign out before a recovery link, reload between link and password, save, old password refused and new one accepted, used link dead. It did not close and reopen the browser. It removed its account; the stack has zero accounts.

## TDD Gate Compliance

Each task has a RED commit before its implementation. `check tdd-red-evidence` returned `RED_EVIDENCE_OK` for both:

- Task 1: 25 of 38 failed; target "asks a signed-in account (member) to sign out and leaves the token unused" expected the sign-out box and got step 1.
- Task 2: 34 of 58 failed; target "leads somebody who has not finished joining to the join page" expected `/join` and stayed on `/new-password`.

"A password that is already set counts as saved" is covered by the existing `account.api.spec.ts`.

## Deviations from Plan

**1. [Rule 2] A sign-out starts the page over.** Without it, signing out in the header left step 2 on screen, where saving could only fail. Commit `5758096`.

**2. [Rule 2 - accessibility] Focus after "Sign out and continue"** goes to the heading of step 1; `link-step.component.ts` got a focusable heading. Commit `5758096`.

**3. [Structure] Shared pieces for the two pages:** `model/one-time-link.ts` (reading the address, page progress) and `PASSWORD_REFUSALS` in `credentials.ts`, which changes `join-form.component.ts`. Commits `5758096`, `c3c1dda`.

**4. Two cases the UI-SPEC table leaves open:** somebody "joining" who opens `/new-password` without a token goes to `/join`; the link of a joined account on `/join` announces "You are signed in as {pseudonym}."

**Total deviations:** 4, none architectural.

## Known Limits

Both need the account request to fail right when it matters; a reload once the server answers fixes both.

- A reload of `/new-password` between link and password, while the account cannot be loaded, shows "You need a recovery link". The mark stays.
- A link of an account that has not joined, opened on `/new-password`, shows "You are already signed in" on `/join` if the account cannot be loaded just then.

## Next Phase Readiness

- Before the human check, rebuild the portal container on 8080: it still runs an old build.
- ACC-05's admin side gets its page in plans 02-12 and 02-13. ACC-02 and ACC-05 stay unmarked in REQUIREMENTS.md: later plans share them.
- Still open from 02-06: too many attempts with a link shows "server is not responding".

## Known Stubs

None.

## Self-Check: PASSED

The three created files exist and the four commits are ancestors of HEAD.
