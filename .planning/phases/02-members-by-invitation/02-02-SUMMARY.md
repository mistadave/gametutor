---
phase: 02-members-by-invitation
plan: 02
subsystem: auth
tags: [pgtap, rls, supabase-auth, invite-link, node-test, secret-scan, ci]

requires:
  - phase: 02-members-by-invitation
    provides: Members migration, admin command and test helpers from plan 02-01
provides:
  - Database tests for the access matrix and the pseudonym rules
  - Abuse tests for invite and recovery links against the running stack, npm run test:stack
  - Test helpers client, createInvite, createRecovery, joinedMember
  - scripts/check-secrets.sh, run in CI after the build and by every smoke test
affects: [02-04, 02-05, 02-06, 02-07, 02-08, 02-09, 02-10, 02-11, 02-12, 02-14]

actuals:
  tokens: 6212
  tasks: 3
  commits: 4

plan_head_before: d49d8e940a03dca2df8b84645ddc8ab1746feffe
plan_head_after: 5ce10491839c1c45766044ce558a30c65607005f

tech-stack:
  added: []
  patterns:
    - pgTAP asserts the exact set of functions each role can call, over all of public and private
    - Integration tests make their people with random names and delete exactly those

key-files:
  created:
    - supabase/tests/database/members_access.test.sql
    - supabase/tests/database/members_pseudonym.test.sql
    - tests/integration/links.test.mjs
    - scripts/check-secrets.sh
  modified:
    - tests/integration/helpers.mjs
    - package.json
    - scripts/smoke.sh
    - .github/workflows/ci.yml

key-decisions:
  - "The migration needed no change: no test found a fault"
  - "The pseudonym test empties private.pseudonym_claims inside its rolled-back transaction, so names of real local accounts cannot decide it"

requirements-completed: [ACC-02, ACC-03, ACC-05]

coverage:
  - id: D1
    description: "The access rules for accounts, profiles, claims and functions are held by tests"
    requirement: "ACC-03"
    verification:
      - kind: integration
        ref: "npx supabase test db (members_access.test.sql, 46 assertions)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The pseudonym rules and look-alike refusal, also for two joins at the same moment"
    requirement: "ACC-02"
    verification:
      - kind: integration
        ref: "npx supabase test db (members_pseudonym.test.sql, 40 assertions)"
        status: pass
      - kind: integration
        ref: "tests/integration/links.test.mjs#of two look-alike pseudonyms taken at the same moment one is refused"
        status: pass
    human_judgment: false
  - id: D3
    description: "Links are the only way in, work once and for 24 hours, survive public calls, and set a new password"
    requirement: "ACC-05"
    verification:
      - kind: integration
        ref: "node --test tests/integration/links.test.mjs (14 tests)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A secret key in the build or the repository fails the check without showing the key"
    verification:
      - kind: other
        ref: "bash scripts/check-secrets.sh with a made-up key in a new file and in the build; scripts/smoke.sh on 8080 and 8081"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 02: Closed doors, link protection and secret check Summary

**The access matrix and pseudonym rules are held by 86 database assertions, 14 tests show that links cannot be broken from outside, and a secret key now fails CI and the smoke test.**

## Performance

- **Duration:** about 6 min
- **Started:** 2026-12-27T21:29Z
- **Completed:** 2026-12-27T21:35Z
- **Tasks:** 3
- **Files:** 8 (4 new, 4 changed)

## Task Commits

1. **Task 1: The database keeps its rules against anyone** - `e98676d` (test)
2. **Task 2: Strangers can neither get in nor break a link** - `f680293` (test)
3. **Task 3: No secret key reaches the build or the repository** - `5ce1049` (feat)

The measured count of 4 includes `daac13e`, a docs commit for the discussion log made by someone else during the run.

## Proof that the tests can fail

Each rule was broken inside a copy of the test transaction and rolled back with it.

| Broken rule | Assertions that caught it |
|-------------|---------------------------|
| `change_pseudonym` without the suspended check | "a suspended person cannot change their pseudonym" |
| A new function granted to `anon` and `authenticated` | "anon can call no function in public or private", "authenticated can call exactly three functions" |
| `pseudonym_key` without the 0/o, 1/i/l and `_`/`-` folding | "taken: zoe1owe" and 12 more |

## Verification

| Check | Result |
|-------|--------|
| `npx supabase test db` | 4 files, 112 tests, pass; the two games files unchanged |
| `node --test tests/integration/links.test.mjs` | 14 pass |
| `npm run build && npm run test:stack` | 15 pass (second run of links.test.mjs), initial 296.15 kB |
| `auth.users` and `private.pseudonym_claims` | 0 and 0 before and after |
| Keys or tokens in the test output | none found |
| `npm run test:ci` | 183 pass |
| `node scripts/check-architecture.mjs`, its tests | 0 problems, 37 pass |
| `bash scripts/check-secrets.sh` | pass clean; fails for a probe in a new file and in the build, without showing it |
| `bash scripts/smoke.sh` on 8080 and 8081, containers rebuilt | all PASS, both serve `/join` |
| `npx supabase status` | exit 0 |
| The new CI step on GitHub | not run (nothing pushed) |

The migration is unchanged, so no `db push` was needed.

## TDD Gate Compliance

Task 1 is marked `tdd="true"`, but the behaviour it tests was built by plan 02-01, so there is no natural RED and no `feat` commit. The broken-rule runs above are the substitute; the suspended and folding runs were classified `RED_EVIDENCE_OK`, the opened-function run too.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

**1. [Plan assumption wrong] A new function with default rights does not fail the test**
- **Issue:** The plan expects that "a later function with default rights fails here". The games migration revokes `execute` from `public` for all functions `postgres` creates, so on this database such a function can be called by nobody, and the test rightly passes.
- **Fix:** None in the code. The assertion is proven with a function that is granted instead.
- **For Phase 7:** the tests run on the local database only; they say nothing about rights on a hosted one.

Otherwise as written.

## Known Stubs

None.

## Notes for later plans

- `joinedMember()` returns `{ email, pseudonym, password, userId, client }`; `{ admin: true }` makes the admin.
- Link tests must wait about a second after making a link, or the rate limit answers before the send email hook.
- `links.test.mjs` needs `confirmation_sent_at` (invite) and `recovery_sent_at` (recovery) to age a link.
- pgTAP: `name` columns carry the "C" collation; add `collate "default"` before comparing with a text array.
- CI runs `test db` but not `test:stack` yet (plan 02-14).

## Next Phase Readiness

Ready for the next plans. The local stack is running with no accounts; the containers on 8080 and 8081 serve the current build.

## Self-Check: PASSED

The created files exist and the three task commits are ancestors of HEAD.
