---
phase: 06-reports-and-admin-queue
plan: "07"
subsystem: infra
tags: [discord, webhook, notifications, worker, docker-compose, outbox]

requires:
  - phase: 06-reports-and-admin-queue
    provides: private.admin_notifications, claim_admin_notifications and finish_admin_notification
provides:
  - scripts/admin-notifications.mjs, one batch or a loop, run with npm run notify:admin
  - Dockerfile.notifications and the opt-in Compose profile admin-notifications
affects: [06-08]

actuals:
  tokens: 18300
  basis: touched
  tasks: 2
  commits: 2
plan_head_before: f2a1b4de124e4598013656fa2be3a2890d55ac28
plan_head_after: 036e7c8014432155f63d848997e0e6d843050117
commits: 2

tech-stack:
  added: []
  patterns:
    - "The worker takes its transport, database client, clock and log as parameters, so tests send nothing"

key-files:
  created:
    - scripts/admin-notifications.mjs
    - tests/integration/admin-notifications-worker.test.mjs
    - Dockerfile.notifications
    - .planning/phases/06-reports-and-admin-queue/06-USER-SETUP.md
  modified:
    - compose.yaml
    - package.json
    - README.md

key-decisions:
  - "A batch is at most 10 events, each request limited to 10 s, so it fits the lease of 5 minutes"
  - "Retry delay grows from 30 s to 1 h; after 50 attempts (about two days) an event is marked failed"
  - "A 401, 403 or 404 of the webhook fails that event and stops claiming until restart, so the waiting events are not all lost"
  - "After a 429 the batch ends and the loop waits at least the time Discord gave"
  - "Only https://discord.com/api/webhooks/<id>/<token> is accepted as destination"

requirements-completed: []  # MOD-06 is also declared by plan 06-08 and stays open

coverage:
  - id: D1
    description: "A report or proposal is sent as a fixed label with the admin queue link, mentions disabled; retries, terminal answers, stop handling and missing configuration behave as described"
    requirement: MOD-06
    verification:
      - kind: unit
        ref: "node --test tests/integration/admin-notifications-worker.test.mjs (tests 1 to 8)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A real report and proposal in the local database are claimed with the service key and reach delivered, one after a failed attempt"
    requirement: MOD-06
    verification:
      - kind: integration
        ref: "node --test tests/integration/admin-notifications-worker.test.mjs#a new report and proposal reach the settled state in the local database"
        status: pass
    human_judgment: false
  - id: D3
    description: "Opt-in Compose service and image for the worker"
    requirement: MOD-06
    verification:
      - kind: other
        ref: "docker compose --profile admin-notifications config --quiet; image built and run with --network none"
        status: pass
    human_judgment: false
  - id: D4
    description: "A message arrives in the operator's Discord channel"
    requirement: MOD-06
    verification: []
    human_judgment: true
    rationale: "No real Discord call was made; it needs the operator's webhook and explicit permission to send"

duration: 5min
completed: 2026-12-30
status: complete
---

# Phase 6 Plan 07: Admin notification worker Summary

**An opt-in server worker sends each waiting report or proposal to a Discord webhook as a fixed text with the admin queue link, tested only against a fake transport.**

## Performance

- **Duration:** about 5 min
- **Started:** 2026-12-30T09:22:33Z
- **Completed:** 2026-12-30T09:26:33Z
- **Tasks:** 2 of 2
- **Files changed:** 6

## Accomplishments

- A message holds a fixed label and the queue address, nothing a member wrote; logs name the event and the status, never the webhook, the key or a response body.
- Failed delivery changes nothing about the report or proposal; transient problems are retried, terminal ones are marked for the operator.
- The worker runs as its own Compose service that is off by default; only it gets the secrets, and an unconfigured one claims nothing.
- A real report and proposal in the local database reached `delivered` through the fake transport.

## Task Commits

1. **Task 1: Deliver queued items through a testable dispatcher** - `46ee0aa` (feat)
2. **Task 2: Provide an opt-in periodic worker service** - `036e7c8` (feat)

Both were written by Claude. The local model server was unreachable (`harness.sh check` exit 3, no route to host); `harness.sh tokens` has counted none.

## Verification

- `node --test tests/integration/admin-notifications-worker.test.mjs`: 9 of 9, none skipped
- `docker compose --profile admin-notifications config --quiet`: exit 0; without the profile the only service is `portal`
- Image of `Dockerfile.notifications`, built and run with `--network none`, then removed: unconfigured exits 1 and names the settings; with fake settings it logs a failed claim; `docker stop` of the loop ends with exit code 0; it runs as `node`
- `host.docker.internal:54321` answers 200 from a container (the address the README gives for the local stack)
- `node scripts/check-architecture.mjs`: 216 files, 0 problems
- `bash scripts/check-secrets.sh`: PASS, against the build already in `dist/`
- Not run: `npm run test:stack` as a whole, `npm run test:ci` and `npm run build` (no file under `src/` changed)

The plan has no migration. No real Discord call was made, the Compose profile was not started, and the running portal container was not touched.

## Decisions Made

See `key-decisions`.

## Deviations from Plan

**1. [Rule 2 - Missing Critical] A refused webhook stops claiming**
- **Found during:** Task 1
- **Issue:** With a deleted or mistyped webhook, marking each event failed and going on would fail every waiting event, and there is no requeue.
- **Fix:** After 401, 403 or 404 that event is failed and the loop claims nothing more until restart.
- **Committed in:** `46ee0aa`

**2. [Addition]** `compose.yaml` maps `host.docker.internal` to the host, so that the worker can reach a local stack.

**Total deviations:** 2. **Impact:** no change in scope.

## Issues Encountered

- The local outbox held 7 pending events at the end, created between 09:21:21 and 09:21:30, before this plan started. Their items are deleted and none was claimed. They were left as they are; the events this plan's test made were deleted.

## Known Stubs

None.

## User Setup Required

A real destination needs the operator's settings, see [06-USER-SETUP.md](./06-USER-SETUP.md).

## Next Plan Readiness

For plan 06-08:

- The worker is finished; MOD-06 stays open until 06-08, which also declares it.
- Restore still brings pending notifications back (see 06-06-SUMMARY.md); a running worker would send them again.
- The new test file is part of `npm run test:stack` and needs the running stack.

## Self-Check: PASSED

The four created files and the commits `46ee0aa` and `036e7c8` exist.
