---
phase: "2"
slug: "members-by-invitation"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-27"
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: "Validation Architecture" in `02-RESEARCH.md`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Karma/Jasmine (Angular), pgTAP (database), `node --test` (function logic and integration, new) |
| **Config file** | `karma.conf.js`, `supabase/config.jsonc`; none needed for `node --test` |
| **Quick run command** | `npm run test:ci` or `npx supabase test db`, whichever matches the change |
| **Full suite command** | `node scripts/check-architecture.mjs && npm run build && npm run test:ci && npx supabase test db` plus the function and integration tests and `bash scripts/smoke.sh http://localhost:8080` |
| **Estimated runtime** | not measured yet |

---

## Sampling Rate

- **After every task commit:** quick run for the touched layer
- **After every plan wave:** architecture check, build, unit, pgTAP, integration
- **Before `/gsd-verify-work`:** full suite green, smoke on 8080 and 8081

---

## Per-Task Verification Map

The planner replaces "TBD" with the task IDs.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD | TBD | TBD | ACC-01 | TBD | Only the admin gets a link; member, visitor and forged token are refused | integration | `node --test tests/integration/invite.test.mjs` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACC-02 | TBD | No account without an invite; look-alike pseudonyms refused | pgTAP, integration, unit | `npx supabase test db` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACC-03 | TBD | No joining without accepted guidelines | pgTAP, unit | `npx supabase test db` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACC-04 | TBD | Sign-out ends the stored session, also offline | unit | `npm run test:ci` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACC-05 | TBD | Public endpoints cannot break an admin's link | integration | `node --test tests/integration/recovery.test.mjs` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | ACC-06 | TBD | Suspension takes effect at once with a running session | pgTAP, unit | `npx supabase test db` | ❌ W0 | ⬜ pending |
| TBD | TBD | TBD | MOD-01 | N/A | N/A | unit, smoke | `bash scripts/smoke.sh http://localhost:8080` | extend | ⬜ pending |
| TBD | TBD | TBD | REL-02 | N/A | Placeholder shows while the contact is empty | unit, smoke | `bash scripts/smoke.sh http://localhost:8080` | extend | ⬜ pending |
| TBD | TBD | TBD | REL-03 | TBD | A broken backup file changes nothing | integration on a throwaway stack | `node --test tests/integration/restore.test.mjs` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `supabase/tests/database/members_access.test.sql`, `members_pseudonym.test.sql`
- [ ] `tests/integration/helpers.mjs` and the integration tests above
- [ ] `supabase/functions/invite-member/logic.test.ts`
- [ ] Karma fakes for session and sign-in calls
- [ ] CI job with auth and edge runtime
- [ ] `backups/` and `supabase/functions/.env` ignored by git and Docker

Each file may be created by the plan that needs it first, before its feature code.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Still signed in after closing the browser | ACC-04 | Needs a real browser restart | Sign in, close all windows, open the portal again |
| Look at 320px and at 200% zoom | ACC-01 to ACC-06 | Visual judgement (6 backstop items in the UI-SPEC) | Header, dialogs, notice, member rows |
| Guidelines and privacy texts | MOD-01, REL-02 | The user reviews the wording (D-08) | Read both pages |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
