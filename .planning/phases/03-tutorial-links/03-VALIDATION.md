---
phase: "3"
slug: "tutorial-links"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-28"
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: "Validation Architecture" in `03-RESEARCH.md`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Karma/Jasmine (Angular), pgTAP (database), `node --test` (integration against the local stack, headless Chrome on the built app) |
| **Config file** | `karma.conf.js`, `angular.json`, `supabase/config.jsonc` |
| **Quick run command** | `npm run test:ci` or `npx supabase test db`, whichever matches the change |
| **Full suite command** | `node scripts/check-architecture.mjs && node --test scripts/check-architecture.test.mjs && npm run build && bash scripts/check-secrets.sh && npm run test:ci && npx supabase test db && node --test supabase/functions/invite-member/logic.test.ts && npm run test:stack` |
| **Estimated runtime** | ~120 seconds (Phase 2 measured 1 min 52 s) |

---

## Sampling Rate

- **After every task commit:** quick run for the touched layer, the build and the architecture check
- **After every plan wave:** `npm run test:ci` and `npx supabase test db`
- **Before `/gsd-verify-work`:** full suite green, portal container rebuilt, `bash scripts/smoke.sh http://localhost:8080`
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

By requirement until the plans name the tasks; each plan's `<verify>` blocks are binding.

| Requirement | Secure or required behaviour | Test Type | File | Status |
|-------------|------------------------------|-----------|------|--------|
| LNK-01 | Visitor gets all fields and the pseudonym, never a user id | pgTAP, unit | `supabase/tests/database/links_access.test.sql` ❌ W0 | ⬜ pending |
| LNK-02 | Member adds; visitor, joining and suspended are refused; input limits hold | pgTAP, unit, browser | same, `tests/browser/tutorials.test.mjs` ❌ W0 | ⬜ pending |
| LNK-03 | Title filled in, typed title never overwritten, late answer ignored | unit | specs in `src/app/links/` ❌ W0 | ⬜ pending |
| LNK-04 | Only http and https accepted, by the database | pgTAP | `links_access.test.sql` ❌ W0 | ⬜ pending |
| LNK-05 | Same address leads to the existing link, also when two members add it at once | pgTAP, integration | `tests/integration/tutorials.test.mjs` ❌ W0 | ⬜ pending |
| LNK-06, LNK-07 | Only the author edits or deletes; URL fixed; removed links and suspended members refused | pgTAP, unit | `links_access.test.sql` ❌ W0 | ⬜ pending |
| LNK-08, LNK-09 | Filters read from and written to the address | unit | specs in `src/app/links/` ❌ W0 | ⬜ pending |
| LNK-10 | Own links only, with the removal reason | pgTAP, unit | `links_access.test.sql` ❌ W0 | ⬜ pending |
| CAT-03 | Count excludes removed links | pgTAP, unit | tile spec exists | ⬜ pending |
| MOD-04 | Only the admin removes and restores; reason hidden from others | pgTAP, unit, browser | `links_access.test.sql` ❌ W0 | ⬜ pending |
| REL-03 (kept) | Backup and restore bring links back | integration | `tests/integration/restore.test.mjs` ✅ extend | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `supabase/tests/database/links_access.test.sql`
- [ ] `tests/integration/tutorials.test.mjs`
- [ ] `tests/browser/tutorials.test.mjs`
- [ ] Specs and testing helpers in `src/app/links/`, specs for the select field and the text area

Each may be created by the plan that needs it. No framework to install.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Dialog, header, rows and tiles at 320px width and at 200% zoom | LNK-01, LNK-02, LNK-10, CAT-03 | Visual judgement | Open the game page, the add dialog and "My links" at both settings; nothing overlaps or is cut off |
| Real YouTube title | LNK-03 | Automated tests use a stubbed answer | Add a public video; the title appears and can be changed |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
