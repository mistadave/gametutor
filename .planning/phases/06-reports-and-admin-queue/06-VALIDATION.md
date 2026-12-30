---
phase: "6"
slug: reports-and-admin-queue
status: validated
nyquist_compliant: true
wave_0_complete: true
---

# Phase 6 validation strategy

| Requirement | Automated evidence | Manual evidence |
|---|---|---|
| MOD-02 | Exercise eligibility, required reasons, optional notes, duplicate submissions and a persisted browser report that appears in the admin queue. | Verify keyboard focus, the success announcement and preserved input after failure. |
| MOD-03 | Verify admin-only access, both queue sections, independent retries, zero/one/many counts, legacy route continuity and proposal decisions. | Walk the queue at 320px and 200% zoom. |
| MOD-05 | Exercise dismissal, removal with a required reason, concurrent decisions, count updates and author-visible removal behavior. | Verify focus on the next row or the empty section heading after a decision. |
| MOD-06 | Verify both transaction enqueue paths with database tests and delivery, retry and disabled configuration with a fake transport. Verify restore does not replay old events. | The operator configures a Discord destination. A message to the live channel requires separate authorization. |
| CAT-08 | Verify the admin-only visibility transition, public read and write guards, proposal compatibility and preservation of links and votes when the game returns. | Verify the hidden games view, direct navigation and the return path to the previous catalogue view. |

Use each plan's targeted verification commands when its fixtures land. Full verification includes `npm run test:ci`, `node scripts/check-architecture.mjs`, `npm run build`, `npx supabase test db`, and `npm run test:stack` using the local stack. Verify clean upgrade and backup compatibility through the existing restore suite. Run the smoke checks for both supported hosting variants where affected.

## Outcomes of 2026-12-30

| Check | Result |
|---|---|
| `npm run test:ci` | 462 of 462 |
| `npx supabase test db` | 415 of 415 in 17 files |
| `npm run test:stack` | 75 of 75, before the last UI fixes; the 14 browser tests again after them, 14 of 14 |
| `node scripts/check-architecture.mjs` | 216 files, 0 problems |
| `npm run build` | succeeded |
| Smoke checks of both hosting variants | 24 of 24 each, in plan 06-08 |

| Requirement | Tests |
|---|---|
| MOD-02 | `link_reports.test.sql`, `link-reports.test.mjs`, `admin-queue.test.mjs`, tutorials section spec |
| MOD-03 | `report_moderation.test.sql`, admin queue specs, `admin-queue.test.mjs`, `game-proposals.test.mjs` |
| MOD-05 | `report_moderation.test.sql`, `link-reports.test.mjs`, open reports spec |
| MOD-06 | `admin_notifications.test.sql`, `admin-notifications-worker.test.mjs` (fake transport), `restore.test.mjs` |
| CAT-08 | `game_visibility.test.sql`, `game-visibility.test.mjs` (HTTP and browser), catalogue and game page specs |

Manual only: the user passed the hand checks and the wording of the legal pages on 2026-12-30 (06-UAT.md). A live Discord message is still untested, deferred until a webhook is set up.
