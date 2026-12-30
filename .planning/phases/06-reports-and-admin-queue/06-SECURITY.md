---
phase: "06"
slug: reports-and-admin-queue
status: verified
threats_open: 0
asvs_level: 1
block_on: high
register_authored_at_plan_time: true
---

# Phase 6: Security checks

Audit of 2026-12-30 against the threat registers of the eight plans. M1 to M5 are the migrations
`20261230100000` to `20261230100400`, in order. `supabase test db` passed with 17 files and 415 tests.

| ID | Severity | Status | Evidence |
|---|---|---|---|
| T-06-01 | high | closed | M1:24 no table rights; M1:73 admin check on the read; M3:171-175 the actor is the live, joined, unsuspended account |
| T-06-02 | medium | closed | M1:19 partial unique index; M3:179-181 locks before the insert |
| T-06-03 | high | closed | M2:35-37 account lock and live admin check; M2:45-48 lock order game, link, report |
| T-06-04 | high | closed | M2:7-18 trigger settles in the removal transaction; M2:49 repeated decisions; `report_moderation.test.sql` |
| T-06-05 | high | closed | `app.routes.ts` admin gate on both addresses; the read functions check the admin |
| T-06-06 | medium | closed | Both queue sections abort superseded reads and read again after a decision |
| T-06-07 | high | closed | M3:9 policy and the predicates of every public read; `game_visibility.test.sql:85-108` |
| T-06-08 | high | closed | M3:255-260 admin check under lock; game before link in all writes |
| T-06-09 | high | closed | The shared store holds the public list only; `game-page.component.ts:94-106` |
| T-06-10 | medium | closed | `game-page.component.ts:185-202` |
| T-06-11 | high | closed | M4:6-24 kind, id and delivery fields only, no client rights |
| T-06-12 | high | closed | M5:13-21 lease and limit; M5:43 guarded finish; service role only |
| T-06-13 | high | closed | `scripts/admin-notifications.mjs` fixed destination, no mentions, logs without secrets |
| T-06-14 | medium | closed | Same script: timeouts, retry-after, backoff, attempt limit, stop on refusal |
| T-06-15 | high | closed | `scripts/backup.mjs` leaves out outbox rows; no secrets in images or fixtures |
| T-06-16 | medium | closed | `tests/integration/restore.test.mjs` old and current backups, no replay |
| T-06-SC | high | closed | No package added; the lock file changes the version only |

## Notes

- By plan, a hidden game stays visible in the member's own links, own proposals and the duplicate lookup.
- Reports have no limit per member and hour (IN-03 in 06-REVIEW.md); the user decides.
