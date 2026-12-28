---
phase: 02-members-by-invitation
plan: 13
subsystem: member-admin
tags: [angular, resource, signal-forms, dialog, rpc, accessibility]

requires:
  - phase: 02-members-by-invitation
    provides: Admin database functions and link function (02-10), one dialog, MembersApi and the page with the invite form (02-12)
provides:
  - Account model with openInvites, joinedMembers, linkValidUntil and linkExpired
  - MembersApi listAccounts, suspend, reinstate, removeInvite
  - AccountRowComponent and the remove-invite, suspend and reinstate dialogs
  - Both lists with all row actions on /admin/members
affects: [02-14]

tech-stack:
  added: []
  patterns: [Member data in a resource of the page, A stale flag that reloads once no load runs, Dialogs held by the page and focus moved after their close event]

key-files:
  created:
    - src/app/members/model/account.ts
    - src/app/members/components/account-row/account-row.component.ts
    - src/app/members/components/remove-invite-dialog/remove-invite-dialog.component.ts
    - src/app/members/components/suspend-dialog/suspend-dialog.component.ts
    - src/app/members/components/reinstate-dialog/reinstate-dialog.component.ts
  modified:
    - src/app/members/data/members.api.ts
    - src/app/members/data/members.testing.ts
    - src/app/members/components/invite-form/invite-form.component.ts
    - src/app/members/pages/members-page/members-page.component.ts

key-decisions:
  - "Dates are formatted by three lines in the row, not by DatePipe, which added 12 kB to the initial bundle"
  - "The dialogs call the API themselves and report done or refused; the page reads the lists again"
  - "A refusal that shows the list is old (already joined, no such member or account) reads the lists again"

requirements-completed: [ACC-01, ACC-05, ACC-06]

coverage:
  - id: D1
    description: The admin sees open invites (newest first) and members (by pseudonym) with state, date and actions; loading, failure and empty states.
    requirement: ACC-06
    verification:
      - kind: unit
        ref: src/app/members (specs of model, api, account row and page)
        status: pass
    human_judgment: false
  - id: D2
    description: The admin renews an invite, creates a recovery link and removes an open invite after a question.
    requirement: ACC-05
    verification:
      - kind: unit
        ref: src/app/members (specs of account row, remove-invite dialog and page)
        status: pass
      - kind: automated_ui
        ref: one-off Chrome walk at 320px against the local stack, not committed
        status: pass
    human_judgment: false
  - id: D3
    description: The admin suspends a member with a reason and reinstates them.
    requirement: ACC-06
    verification:
      - kind: unit
        ref: src/app/members (specs of suspend dialog, reinstate dialog and page)
        status: pass
      - kind: automated_ui
        ref: one-off Chrome walk at 320px against the local stack, not committed
        status: pass
    human_judgment: false
  - id: D4
    description: Look of wrapping, feel of the focus, and the suspension seen by the member in a private window.
    verification: []
    human_judgment: true
    rationale: The plan's human check was not done by a person, and the walk read the member's side from the server only.

commits: 7
plan_head_before: 5a47240b48ab9de0d25a7fcd7d9e434d9197d506
plan_head_after: 16e26bf33d2bfd3257ab2d29e142a122602f792e

actuals:
  tokens: 23078
  tasks: 3
  commits: 7

duration: 12 min
completed: 2026-12-28
status: complete
---

# Phase 2 Plan 13: Members and Open Invites Summary

**`/admin/members` lists open invites and members, and the admin renews links, creates recovery links, removes invites and suspends or reinstates members from the row.**

## Task Commits

1. **Task 1, the lists:** `36ba215` (RED), `eaa59b3` (GREEN)
2. **Task 2, links and removing:** `a59be3d` (RED), `49b4cc1` (GREEN)
3. **Task 3, suspend and reinstate:** `ff80b83` (RED), `8990703` (GREEN)
4. **Cosmetic fix after the walk:** `16e26bf`

## Verification

| Check | Result |
|-------|--------|
| `npm run test:ci` after task 1 / 2 / 3 / fix | 538 / 563 / 583 / 583 passed |
| `node scripts/check-architecture.mjs` | 151 files, 0 problems |
| `npm run build` | exit 0, initial total 328.82 kB, no budget warning |
| `node --test tests/browser/invite.test.mjs` | 1 pass, 0 fail (before the style fix) |
| One-off Chrome walk with real keys, 320px and 1100px | 21 of 21 checks passed, also after the style fix; 0 accounts left |
| Human check of task 3 | **not run** |
| `npm run test:stack`, `supabase test db`, `db push` | not run, no backend file changed |

The walk used the local stack: a 60-character address, a 24-character pseudonym and a 200-character reason wrapped without sideways scrolling, the suspend and reinstate dialogs worked with Enter and Escape, focus landed where the UI-SPEC says, and the server gave the member the reason and removed it again. It did not look at the member's own page.

## TDD Gate Compliance

Each task has a RED commit before its implementation, and `check tdd-red-evidence` returned `RED_EVIDENCE_OK` for each:

- Task 1: 27 of 72 member tests failed; target "openInvites lists accounts that have not joined, newest link first" got an empty list. A first run was refused only because the target was not named as `suite#test`.
- Task 2: 25 of 97 failed; target "RemoveInviteDialogComponent asks with the address" found no dialog.
- Task 3: 20 of 117 failed; target "SuspendDialogComponent asks with the name" found no dialog.

RED commits contain empty stubs so that the specs compile.

## Deviations from Plan

**1. [Rule 1 - Bug] A failed reload kept showing the error box.** The resource keeps its old error while it loads again, so the template now asks for the value, then loading, then the error. Commit `eaa59b3`.

**2. [Rule 1 - Bug] A change during a running load would have been missed.** `reload()` does nothing then. The page marks the lists as old and reads once the load has ended. Commit `eaa59b3`.

**3. [Rule 3] No `DatePipe`.** It raised the initial bundle from 328.76 to 340.95 kB. Commit `eaa59b3`.

**4. [Rule 2] Refusals the plan does not name.** "New invite link" for someone who has joined meanwhile says "This person has already joined. Reload the members." in the row. That, `alreadyJoined` in the remove dialog and `noSuchMember` also read the lists again. A refused admin asks for the session again, as the invite form does. Commits `eaa59b3`, `49b4cc1`, `8990703`.

**5. [Rule 1 - Bug] The focus outline of a name covered the email address.** Found in the screenshot of the walk. Commit `16e26bf`.

**6. Small changes beyond the listed files:** the invite form uses the shared failure sentence (`NOT_ANSWERED`); `linkExpired` was added to the model.

**Total deviations:** 6, none architectural.

## Known Limits

- Two link buttons pressed in different rows before the first answers: the later link replaces the earlier one in the dialog. The title names the person, and a lost link costs one click.

## Known Stubs

None.

## Next Phase Readiness

- ACC-01, ACC-05 and ACC-06 stay unmarked in REQUIREMENTS.md: plan 02-14 shares them.
- Open: the human check of this plan (ledger entry), beside those of 02-11 and 02-12.
- The portal containers on 8080 and 8081 still run an old build.

## Self-Check: PASSED
