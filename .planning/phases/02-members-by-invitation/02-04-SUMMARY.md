---
phase: 02-members-by-invitation
plan: 04
subsystem: database
tags: [backup, restore, supabase-cli, psql, integration-test]

requires:
  - phase: 02-members-by-invitation
    provides: Members schema, scripts/stack.mjs
provides:
  - "npm run backup: games and accounts into backups/<date and time>.sql, readable by the owner only"
  - "npm run restore -- <file>: checked, confirmed by typing restore, one transaction"
  - Restore test on a throwaway stack with its own project id and ports, up to signing in again
affects: [02-14, phase-07-release]

actuals:
  tokens: 4354
  tasks: 2
  commits: 2

plan_head_before: 8d3b039b8aaa97ccb9c5d7e0225bf9084d8f671c
plan_head_after: eb63ae3b90d021ab74bb35b88afa68d0a4055ac0

tech-stack:
  added: []
  patterns:
    - "stackEnv(workdir) reads any local stack; scripts take --workdir so a test can aim them at a throwaway one"

key-files:
  created:
    - scripts/backup.mjs
    - scripts/restore.mjs
    - tests/integration/restore.test.mjs
  modified:
    - scripts/stack.mjs
    - package.json
    - .gitignore
    - .dockerignore
    - README.md

key-decisions:
  - "A dump counts as ours by the pg_dump headings for auth.users, public.games and private.accounts, not by rows, so a backup of a portal without accounts still restores"
  - "Backups are written below the folder given by --workdir (by default the repository)"

requirements-completed: []

coverage:
  - id: D1
    description: "One command saves games and accounts to a file only the owner can read, outside Git and Docker"
    requirement: "REL-03"
    verification:
      - kind: integration
        ref: "tests/integration/restore.test.mjs (file mode 600, folder 700)"
        status: pass
      - kind: other
        ref: "npm run backup && git check-ignore -q backups/x.sql && test -z \"$(find backups -name '*.sql*' ! -perm 600)\""
        status: pass
    human_judgment: false
  - id: D2
    description: "One command and one typed word restore them; members sign in with their old password"
    requirement: "REL-03"
    verification:
      - kind: integration
        ref: "tests/integration/restore.test.mjs"
        status: pass
    human_judgment: false
  - id: D3
    description: "A restore that is unconfirmed, or of a cut, broken or foreign file, changes nothing"
    requirement: "REL-03"
    verification:
      - kind: integration
        ref: "tests/integration/restore.test.mjs#a restore that is not confirmed, cut off or broken changes nothing"
        status: pass
      - kind: other
        ref: "echo restore | npm run restore -- package.json (exit 1, 'not a backup')"
        status: pass
    human_judgment: false
  - id: D4
    description: "README section Back up and restore"
    verification: []
    human_judgment: true
    rationale: "Wording for the operator, not testable"

duration: 6min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 04: Backup and restore Summary

**`npm run backup` and `npm run restore` save and bring back games and accounts, proven on a throwaway stack up to all three members signing in with their old passwords.**

## Performance

- **Duration:** about 6 min
- **Completed:** 2026-12-27T21:40Z
- **Tasks:** 2
- **Commits:** `92c9c04`, `eb63ae3`

## Accomplishments

- Backup: data only of `auth`, `public` and `private`, without sessions and one-time tokens; written to `.partial` and renamed only when complete.
- Restore: the file is checked before the database is touched, then the word `restore` is asked for, then everything is cleared and loaded in one transaction. Of a refusal only the database's `ERROR:` line is printed.
- The test compares accounts, identities, profiles, claims and games row for row, checks that no session comes back and that the invite open at backup time answers `otp_expired`.

## Verification

| Check | Result |
|-------|--------|
| Task 1: backup, ignored by Git, mode 600 | passed |
| Task 1: restore of `package.json` refused as "not a backup" | passed |
| Restore of a good file without input: exit 1, rows unchanged | passed |
| `node --test tests/integration/restore.test.mjs`, twice in a row | 4/4 and 4/4, about 30 s each |
| No container, volume, network or temp folder of `gametutor-restore-test` left; own stack running | passed |
| Own project's `auth.users` / `public.games` before and after the test | 0/15 and 0/15 |
| `node --test tests/integration/links.test.mjs` (after the `stackEnv` change) | 14/14 |

The backups made for these checks are deleted. No migration changed, so no `db push` was needed.

## Deviations from Plan

None - plan executed exactly as written. `psql` gets `-f -` besides `--single-transaction`, so the transaction surely covers what comes from stdin.

## Notes for later plans

- `npm run test:stack` now includes the restore test: it starts a second stack (ports 55320 to 55329 and 8084) and takes about 30 s longer with the images present.
- The project's own database has no accounts yet, so the restore with real accounts was proven on the throwaway stack only.

## Self-Check: PASSED

- FOUND: scripts/backup.mjs, scripts/restore.mjs, tests/integration/restore.test.mjs
- FOUND: 92c9c04, eb63ae3
