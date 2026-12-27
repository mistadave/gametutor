---
phase: "1"
slug: "public-game-catalogue"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-27"
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: `01-RESEARCH.md`, "Validation Architecture".

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Karma 6.4 + Jasmine 5.1 via `@angular/build:karma`; pgTAP via `supabase test db` |
| **Config file** | `karma.conf.js`, `src/test.ts`; `supabase/tests/database/` (Wave 0 creates it) |
| **Quick run command** | `npm run test:ci` |
| **Full suite command** | `node scripts/check-architecture.mjs && npm run test:ci && npm run build && npx supabase test db` |
| **Estimated runtime** | not measured for the full suite; the quick run takes a few seconds today |

---

## Sampling Rate

- **After every task commit:** Run `npm run test:ci` (plus `npx supabase test db` when SQL changed)
- **After every plan wave:** Run the full suite
- **Before `/gsd-verify-work`:** Full suite green, and `scripts/smoke.sh <base-url>` against the Docker image and the public address
- **Max feedback latency:** 120 seconds (target)

---

## Per-Task Verification Map

The planner assigns task IDs; the rows below are the behaviours each requirement must have covered.

| Requirement | Behaviour | Test Type | Automated Command | File Exists | Status |
|-------------|-----------|-----------|-------------------|-------------|--------|
| CAT-01 | Only approved games readable; anonymous cannot write | pgTAP | `npx supabase test db` | ❌ W0 | ⬜ pending |
| CAT-01 | 15 starting games present; tile shows name, genres, platforms, "Other" fallback | pgTAP, component | `npx supabase test db`; `npm run test:ci` | ❌ | ⬜ pending |
| CAT-02 | Case, diacritics, apostrophes, first character | unit | `npm run test:ci` | ❌ | ⬜ pending |
| CAT-04 | "Or" within, "and" between groups; only offered values; unknown parameters ignored | unit, router harness | `npm run test:ci` | ❌ | ⬜ pending |
| CAT-07 | By slug; loading, error, not found | component | `npm run test:ci` | ❌ | ⬜ pending |
| PRP-05 | Link address, `rel`, hidden for other providers; footer text | component | `npm run test:ci` | ❌ | ⬜ pending |
| UI-01 | Tokens only, shared parts only, budgets | script, build | `node scripts/check-architecture.mjs && npm run build` | ❌ W0 | ⬜ pending |
| REL-01 | Direct link 200, `config.json` valid, missing asset 404 | smoke | `scripts/smoke.sh <base-url>` | ❌ W0 | ⬜ pending |
| D-06 | Failure and timeout show the error, reload works | component | `npm run test:ci` | ❌ | ⬜ pending |
| D-14 | Address updates with `replaceUrl`, no scroll | component | `npm run test:ci` | ❌ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `supabase/tests/database/games_access.test.sql` (needs `supabase init` and the CLI dependency)
- [ ] `scripts/check-architecture.mjs`, `scripts/smoke.sh`
- [ ] A shared fake games service and fixtures in the catalogue feature
- [ ] `skipLibCheck` and `paths` in `tsconfig.json`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Look matches the approved design; long names wrap; no horizontal scrolling | UI-01 | Visual judgement | Open the catalogue and the Zelda page at 320px, 1280px and 200% zoom |
| Focus outline and Back restoring filters and scroll position | UI-01, CAT-07 | Browser behaviour | Use the keyboard only; open a tile from a filtered, scrolled list, then go back |
| Public address opens without an account from another network | REL-01 | Needs the real host | Open the address and a game's direct link on a phone without Wi-Fi |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
