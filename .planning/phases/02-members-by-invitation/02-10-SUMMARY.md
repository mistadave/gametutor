---
phase: 02-members-by-invitation
plan: 10
subsystem: member-admin
tags: [supabase, postgres, edge-function, access-control, invites, recovery]
requires:
  - phase: 02-members-by-invitation
    provides: Invitation-only auth, database account roles, the join lock, and existing local integration helpers
provides:
  - Admin-only list, suspend, reinstate, and remove-invite RPCs
  - Admin-only Edge Function for invite and recovery links
  - Generated database client types for member administration
affects: [02-11, 02-12, 02-13, 02-14]
commits: 2
plan_head_before: 345b6b7d60c198dfca69079cd5afb0fb6dcf9145
plan_head_after: 32031fed0324b6f6a5e333b43a53f436bc09ac01
actuals:
  tokens: 7705
  tasks: 2
  commits: 2
tech-stack:
  added: ['@supabase/server@1.10.0']
  patterns: [Caller-scoped RPC authorization before privileged link generation, shared database row lock for removal and joining]
key-files:
  created:
    - supabase/migrations/20261228110000_member_admin.sql
    - supabase/tests/database/members_admin.test.sql
    - supabase/functions/invite-member/index.ts
    - supabase/functions/invite-member/logic.ts
    - supabase/functions/invite-member/deno.json
    - tests/integration/invite.test.mjs
  modified:
    - supabase/tests/database/members_access.test.sql
    - src/app/core/database.types.ts
key-decisions:
  - "An unfinished account renews through an invite until Auth confirms the address. Once confirmed, renewal uses recovery."
  - "Invite removal locks the same auth user row as joining and checks for a pseudonym before deleting."
requirements-completed: []
coverage:
  - id: D1
    description: Database member operations check the current admin role and serialize removal against joining.
    requirement: ACC-06
    verification:
      - kind: integration
        ref: supabase/tests/database/members_admin.test.sql
        status: pass
    human_judgment: false
  - id: D2
    description: The admin can issue and renew invite links, including an account that opened its first link before joining.
    requirement: ACC-01
    verification:
      - kind: integration
        ref: tests/integration/invite.test.mjs
        status: pass
    human_judgment: false
  - id: D3
    description: Recovery links replace earlier links, including when requests overlap.
    requirement: ACC-05
    verification:
      - kind: integration
        ref: tests/integration/invite.test.mjs
        status: pass
    human_judgment: false
duration: 8 min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 10 Member Administration Summary

**Member administration checks the caller’s database role. The Edge Function uses the privileged client only after that check succeeds.**

## Feature Commits

1. Admin-only database functions, pgTAP specs, and generated types in `251194e`.
2. Admin invite and recovery function, request parser, and local integration specs in `32031fe`.

## Local Setup Completed

- The migration history showed `20261228110000_member_admin.sql` as the only pending file. The CLI reported `Target: local stack (127.0.0.1:54322)`, applied that migration, and finished the push. The earlier migrations were left intact.
- Generated the TypeScript types from that local schema. Restarted the Gametutor Supabase stack with its backup enabled and confirmed that the local Edge Runtime container was running.
- The function uses the import map entries for `@supabase/server@1.10.0`, `@supabase/supabase-js@2.121.0`, and `jose@6.3.1`. The runtime had not cached `jose` before the first invocation, so its resolved version is pending final verification.

## Deferred Until the End of Phase 2

The user chose to run the tests together at the end of the phase. The tests are committed, and no RED or GREEN run was performed for this plan. Use the existing Node v22.23.2 and the running local stack for these checks:

```bash
npx --no-install supabase status >/dev/null
npx --no-install supabase db push --dry-run
npx --no-install supabase db lint --schema public,private --fail-on warning
npx --no-install supabase test db
npm run test:ci
npm run build
bash scripts/check-secrets.sh
node --test supabase/functions/invite-member/logic.test.ts
node --test tests/integration/invite.test.mjs
node --test tests/integration/invite.test.mjs
npm run test:stack
```

The dry run should report the local schema up to date. The dedicated integration suite checks the function's responses, concurrent invite and recovery issuance, the join/remove race, log secrecy, and cleanup. After its first invocation, inspect the local Edge Runtime's cached `jose` version without printing runtime logs or credentials. D-13 approves 6.3.1.

## Deferred Run (2026-12-28)

| Check | Result |
|---|---|
| `supabase db push --dry-run`, `db lint` | Up to date, no findings |
| `supabase test db` | 150 passed |
| `logic.test.ts` | 4 passed |
| `invite.test.mjs` | First failed in the test of three simultaneous invitations, after the fix 6 runs in a row with 10 passed |
| `jose` in the Edge Runtime | 6.3.1 |

- Two first invites for one address at the same moment made the auth server answer 500 for the slower one, and the function passed that on. It now tries once more, which renews the account the other request created. auth-js drops the error code of a 5xx, so the function looks at the status.
- The Edge Runtime keeps old function code in memory: run `docker restart supabase_edge_runtime_gametutor` after a change. It also does not come back by itself after a restart of the computer; every call then answers 503.

## Self-Check: PASSED

All nine plan files are recorded in the two reachable feature commits. `git diff --check` passed. Functional verification is pending the phase test run.
