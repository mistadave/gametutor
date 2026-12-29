---
phase: 02-members-by-invitation
plan: 12
subsystem: member-admin
tags: [angular, dialog, signal-forms, edge-function, clipboard, accessibility]

requires:
  - phase: 02-members-by-invitation
    provides: Edge Function invite-member (02-10), access gate (02-09), join and new password pages (02-06, 02-11)
provides:
  - DialogComponent (shared/ui), the one dialog
  - MembersApi with createInvite and createRecovery, MembersError, FakeMembersApi
  - portalLink, InviteFormComponent, LinkDialogComponent
  - Page /admin/members with the section "Invite someone"
affects: [02-13, 02-14]

tech-stack:
  added: []
  patterns: [Native dialog opened by an input, a created link lives in one signal of the page]

key-files:
  created:
    - src/app/shared/ui/dialog/dialog.component.ts
    - src/app/members/data/members.api.ts
    - src/app/members/model/portal-link.ts
    - src/app/members/components/invite-form/invite-form.component.ts
    - src/app/members/components/link-dialog/link-dialog.component.ts
    - src/app/members/pages/members-page/members-page.component.ts
    - tests/browser/invite.test.mjs
  modified:
    - src/app/app.routes.ts
    - scripts/browser.mjs
    - src/styles.scss

key-decisions:
  - "app-dialog reports closed for every close, also one that open asked for"
  - "Dialog buttons stand in a global .actions row, so a form inside a dialog can hold them"
  - "Status 401 and 403 both mean notAdmin, and the page asks for the session again"

patterns-established:
  - "Put the @if around the content of app-dialog, never around the dialog; mark the first focus with autofocus"

requirements-completed: [ACC-01, ACC-05]

coverage:
  - id: D1
    description: The one dialog opens as a modal, closes with Escape and not on the backdrop, gives the focus back and scrolls inside.
    verification:
      - kind: unit
        ref: src/app/shared/ui/dialog/dialog.component.spec.ts
        status: pass
    human_judgment: false
  - id: D2
    description: The admin enters an address on /admin/members, gets an invite link for the open portal and copies it.
    requirement: ACC-01
    verification:
      - kind: e2e
        ref: tests/browser/invite.test.mjs
        status: pass
      - kind: unit
        ref: src/app/members (specs of api, portal link, invite form, link dialog and page)
        status: pass
    human_judgment: false
  - id: D3
    description: A visitor who opens /admin/members is asked to sign in.
    verification:
      - kind: e2e
        ref: 'node scripts/render.mjs /admin/members "Sign in to continue"'
        status: pass
      - kind: unit
        ref: src/app/access-gate.component.spec.ts
        status: pass
    human_judgment: false
  - id: D4
    description: Look of the dialog at 320px with a 60-character address in its title.
    verification: []
    human_judgment: true
    rationale: The plan's human check was not run; only sizes and positions were measured.

commits: 4
plan_head_before: 5e62924a4c3da7da65e4058f6a75d881436fbcde
plan_head_after: b2dbe04df5103ba081d1de65867d16b0ba0f8e43

actuals:
  tokens: 12270
  tasks: 2
  commits: 4

duration: 11 min
completed: 2026-12-28
status: complete
---

# Phase 2 Plan 12: The Admin Invites a Friend Summary

**On `/admin/members` the admin enters an address, gets the invite link in a dialog and copies it; the link is kept nowhere after the dialog closes.**

## Task Commits

1. **Task 1, the one dialog:** `90dc329` (RED), `c841422` (GREEN)
2. **Task 2, invite and copy:** `df3f29d` (RED), `b2dbe04` (GREEN)

## Verification

| Check | Result |
|-------|--------|
| `npm run test:ci` after task 1 / task 2 | 466 passed / 510 passed |
| `node scripts/check-architecture.mjs` | 139 files, 0 problems |
| `npm run build` | exit 0, initial total 328.76 kB (limit of the plan 340 kB), no warning |
| `node --test tests/browser/invite.test.mjs` | 1 pass, 0 fail |
| `node scripts/render.mjs /admin/members "Sign in to continue"` | PASS |
| `npm run test:stack` | 31 pass, 0 fail (before the last change to the link dialog; unit tests, build, rules check, invite test and render were run again after it) |
| One-off Chrome walk at 320px (not committed) | passed, see below |
| Human check at 320px | **not run** |
| Database tests (`supabase test db`), `db push` | not run, no backend file changed |

The one-off walk opened the page in a 320px wide frame against the local stack with a 60-character address: the dialog stayed inside the window, scrolled inside, had no sideways scrolling and both buttons were reachable. After "Close link" the focus was in the email field and no token was in the page, the address or storage. A second invite said "Use the newest link", and the admin's own address got the field error from the real function. The walk removed its accounts; the stack has zero.

## TDD Gate Compliance

Each task has a RED commit before its implementation, and `check tdd-red-evidence` returned `RED_EVIDENCE_OK` for both:

- Task 1: 8 of 9 new tests failed; target "DialogComponent opens as a modal named by its heading".
- Task 2: 43 of 44 new tests failed; target "portalLink leads an account that has not joined to the join page" got the base address instead of the `/join` link.

## Deviations from Plan

**1. [Rule 3] `src/styles.scss` is also changed.** Projected paragraphs and buttons cannot be styled by the dialog component: `app-dialog p` and `.actions` are global, like `.form`. Commit `b2dbe04`.

**2. [Rule 2 - security] The link stayed in a signal after closing.** `linkedSignal({ source: this.link, ... })` keeps the last source value while nobody reads it, so the "Copied" and "failed" flags held the last link. Both now use the short form. Found by review before the commit; no test can see the inside of a signal. Commit `b2dbe04`.

**3. [Test] The invite form spec renders between typing and pressing.** Without it, typing and emptying the field fell into one rendering and the field kept its text. The browser test checks the emptied field in the real app.

**4. Additions beyond the plan:** the problems `noSuchAccount` and `invalidRequest` (404, 400); the browser test also checks that the email field is emptied.

**Total deviations:** 4, none architectural.

## Known Limits

- If the function answers after 10 seconds, its link is never shown. The next press makes a new one and says to use the newest.

## Next Phase Readiness

For plan 02-13:

- The page's `linkClosed` moves the focus to the email field. That is right for the invite form only: for "New invite link" and "Create recovery link" the browser already returns the focus to the row button, so it must not be moved.
- `LinkDialogComponent` takes `{ name, url, joined, earlier }`; `joined` picks "Recovery link" and its sentence.
- `FakeMembersApi` has one outcome for both calls.
- ACC-01 and ACC-05 stay unmarked in REQUIREMENTS.md: later plans share them.
- The portal containers on 8080 and 8081 still run an old build.

## Known Stubs

None.

## Self-Check: PASSED

The seven created files exist and the four commits are ancestors of HEAD.
