---
phase: "6"
slug: reports-and-admin-queue
status: draft
nyquist_compliant: false
wave_0_complete: false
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

Validation status remains draft until execution records the actual outcomes.
