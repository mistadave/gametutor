---
phase: 02-members-by-invitation
plan: 14
subsystem: infra
tags: [ci, readme, smoke-test, privacy, backup, docker, node-test]

requires:
  - phase: 02-members-by-invitation
    provides: Backup and restore (02-04), member administration (02-13), every earlier plan of the phase
provides:
  - CI job stack-tests for the integration and browser tests
  - README sections "Create the admin", "Tests" and "Settings of the hosted project"
  - Smoke test covering sign-in, join and members
  - Privacy notice and guidelines matched to the finished portal
  - Backups without the tokens of open links
affects: [phase-03, phase-07-release]

actuals:
  tokens: 6587
  tasks: 2
  commits: 4

commits: 4
plan_head_before: fc4803f556d21f455e2ff954abc4e28ada629363
plan_head_after: e3dbfcc88694e56a705defd10e267efe75c80dab

tech-stack:
  added: []
  patterns:
    - "The CI job drops the normal output of supabase start, because it lists the keys"
    - "A CI job or a stack restart is replayed in a copy of the repository with its own project id and ports"

key-files:
  created: []
  modified:
    - .github/workflows/ci.yml
    - README.md
    - scripts/smoke.sh
    - scripts/backup.mjs
    - tests/integration/restore.test.mjs
    - src/app/legal/pages/privacy-page/privacy-page.component.html
    - src/app/legal/pages/guidelines-page/guidelines-page.component.html
    - .planning/phases/02-members-by-invitation/02-VALIDATION.md

key-decisions:
  - "A backup empties the link tokens in the account rows: with them the file was a way into the running portal for up to 24 hours"
  - "Guidelines and privacy notice keep version 1 with the date 28 Dec 2026, because nobody has accepted or read a released version"

requirements-completed: [ACC-01, ACC-02, ACC-03, ACC-04, ACC-05, ACC-06, MOD-01, REL-02, REL-03]

coverage:
  - id: D1
    description: "Every change runs the integration and browser tests in CI"
    verification:
      - kind: other
        ref: "steps of the job replayed on a fresh throwaway stack: test:stack 31 pass"
        status: pass
    human_judgment: true
    rationale: "The job has not run on GitHub; that needs a push"
  - id: D2
    description: "The README takes a newcomer from a clone to an admin, the tests and a backup"
    requirement: "ACC-01"
    verification:
      - kind: automated_ui
        ref: "one-off Chrome walk of 'Create the admin' on port 8080 with example.com addresses, not committed"
        status: pass
    human_judgment: true
    rationale: "Following the steps without help can only be judged by the person who will run the portal"
  - id: D3
    description: "A backup holds no token of an open invite or recovery link"
    requirement: "REL-03"
    verification:
      - kind: integration
        ref: "tests/integration/restore.test.mjs (failed before the change, 4/4 after)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Privacy notice and guidelines say what the finished portal stores and does"
    requirement: "REL-02"
    verification:
      - kind: unit
        ref: "npm run test:ci (legal page specs), smoke.sh on 8080 and 8081"
        status: pass
    human_judgment: true
    rationale: "The user reviews the wording (D-08)"
  - id: D5
    description: "The whole portal passes every suite in both hosting variants"
    verification:
      - kind: e2e
        ref: "full run of 2026-12-28, see 02-VALIDATION.md 'Full Run'"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-12-28
status: complete
---

# Phase 2 Plan 14: Checks, operator steps and full run Summary

**CI now runs the integration and browser tests, the README covers the admin, the tests and the hosted settings, backups no longer carry open link tokens, and every suite passed in one run in both hosting variants.**

## Performance

- **Duration:** about 16 min
- **Started:** 2026-12-28T08:09:20Z
- **Completed:** 2026-12-28T08:25Z
- **Tasks:** 2

## Task Commits

1. **Task 1, CI, README, smoke test:** `3ee5b37` (feat)
2. **Backup fix found while checking Task 2:** `c01cac8` (fix)
3. **Task 2, texts:** `0a16966` (docs), `e3dbfcc` (validation table)

## Verification: full run

One run on an unchanged state (`c01cac8` plus the text changes committed afterwards as `0a16966`), 1 min 52 s.

| Suite | Result | Time |
|-------|--------|------|
| Architecture check and its tests | 151 files, 0 problems; 37 pass | 1.8 s |
| Function logic | 4 pass | 0.1 s |
| `npx supabase test db` | 150 pass | 2.2 s |
| Build and check for secret keys | initial total 328.82 kB, pass | 6.3 s |
| `npm run test:ci` | 583 pass | 19.4 s |
| `npm run test:stack` | 31 pass, 0 fail | 53.8 s |
| `docker compose up --build` | healthy | 14.7 s |
| Smoke on 8080 | 23 PASS | 10.3 s |
| Apache variant | healthy | 3.0 s |
| Smoke on 8081 | 23 PASS | 10.6 s |
| `privacyContact` in the repository | empty | under 0.1 s |

`auth.users` and pseudonym claims: 0 before and after. `git status` shows no backup, link or key. No migration changed, so no `db push` was needed.

## Verification: other checks

| Check | Result |
|-------|--------|
| Both verify commands of Task 1 | exit 0; `## Create the admin` once |
| `ci.yml` parsed as YAML, old jobs compared | parses; unchanged apart from the one added step |
| CI job replayed on a fresh stack (own project id and ports) | `npm ci`, start, build, `test:stack` 31 pass; no key, token or link in the output |
| "Create the admin" as written, `you@example.com`, in Chrome | joined; mistyped invite removed under Members; recovery link set a new password |
| Password reset request and function query of point 7, against the local stack | refused with 403, the open link still worked; query returns no row |
| Stop and start, restart of the function container, 503 while it is down | as written in the README, on the throwaway stack |
| First CI run on GitHub | not run (nothing pushed) |
| Settings of a hosted project | not tried (no hosted project) |
| Human check of Task 2 | **not run** |

## What the privacy notice and guidelines say differently

- Pseudonyms: former names are stored only in a simplified form, with the time. The pseudonym is visible to the member and the admin only until links exist.
- Browser: opening a link also stores the sign-in; after a recovery link a note with the account number stays until the password is saved.
- Members' dates include when a link was last created. An email address cannot be changed.
- Guidelines: the admin invites, removes unused invites, creates recovery links and suspends; removing content comes with links.

Checked on the local stack: a sign-out removes the session record, the log of sign-in events holds no IP address and still names the address after the account is deleted, and the portal sets no cookie.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A backup held the token of every open link**
- **Found during:** Task 2 (comparing the texts with the content of a backup file)
- **Issue:** `auth.users` keeps the token in the account row. Whoever had the file could use an open invite or recovery link, also the admin's, for up to 24 hours. The README said links were not in the file.
- **Fix:** `backup.mjs` empties the token values in the account rows of the dump. The restore test checks that the open link's token is not in the file, and compares accounts without the two token columns.
- **Files:** `scripts/backup.mjs`, `tests/integration/restore.test.mjs`
- **Commit:** `c01cac8`

**2. [Rule 1 - Bug] The README's smoke test failed on a fresh clone**
- **Issue:** the check for secret keys needs a build, and the steps before the smoke test made none.
- **Fix:** `npm run build` added to "Run the whole portal locally" and named under "Check the result".
- **Commit:** `3ee5b37`

**3. [Rule 2] The CI start command drops its normal output** (`> /dev/null`), which lists the keys. Commit `3ee5b37`.

**4. Restart commands tried on a throwaway stack, not on the project's own**
- The acceptance criterion asks to run every new README command as written. `npx supabase stop`, `start` and `docker restart` were run in a copy with the project id `gametutor-ci-check`, so the running stack, which this plan did not start, was never stopped. The copy, its containers and volumes are removed.
- The `curl` of point 7 was run against the local address, not a hosted one.

**Total deviations:** 4. No architectural change.

## Known Limits

- The token is found by its form (56 hex digits, with or without `pkce_`). If the login service changes it, the restore test fails.
- A CI runner must set `CHROME_BIN`; GitHub's Ubuntu runners do according to the plan, not tried.

## Known Stubs

None.

## Open for the user

- Human check of this plan: follow "Create the admin" with your own address, invite a second one, join in a private window, suspend and reinstate it.
- Human checks of 02-11, 02-12 and 02-13 (ledger `.planning/WINDOWS.md`, 5 open entries). The portal on 8080 now runs the current build.
- Read `/guidelines` and `/privacy` before the first invite.
- Accepted risk T-02-09: a direct API caller can learn whether an exact address has an account. To confirm in the security review.
- A push is needed for the first CI run.
- After a restart of the computer run `npx supabase stop` and `start`, or every invite answers 503.

## Next Phase Readiness

The phase's plans are done. Open before the phase can be marked complete: code review, security review, test gap audit and verification.

## Self-Check: PASSED

- FOUND: the eight modified files
- FOUND: `3ee5b37`, `c01cac8`, `0a16966`, `e3dbfcc` as ancestors of HEAD
