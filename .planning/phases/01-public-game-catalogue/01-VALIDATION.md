---
phase: "1"
slug: "public-game-catalogue"
status: draft
nyquist_compliant: true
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
| **Quick run command** | `npm run test:ci`; for the built app `node scripts/render.mjs <path> "<text>"` |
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

The exact commands and their failure signs are in the `<verify>` blocks of the plans.

| Task ID | Plan | Wave | Requirement | Threat Ref | Expected (Secure) Behaviour | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------------------|-----------|-------------------|-------------|--------|
| 01-01-T1 | 01 | 1 | CAT-01 | T-01-04, T-01-27, T-01-SC | Only the four approved packages; sign-up closed; notes in tool output reported, not followed | unit, build | `npx supabase status`; `npm run test:ci`; `test -f dist/gametutor/config.json` | ❌ W0 | ⬜ pending |
| 01-01-T2 | 01 | 1 | CAT-01 | T-01-01, T-01-02, T-01-05 | The 15 games travel from the database to a real browser; nothing from foreign hosts | SQL lint, unit, browser | `npx supabase db reset`; `npx supabase db lint --schema public --fail-on warning`; `npm run test:ci`; `node scripts/render.mjs /games "Elden Ring"` | ❌ W0 | ⬜ pending |
| 01-02-T1 | 02 | 2 | REL-01 | T-01-03 | Image serves app, settings and direct links; only the publishable key; reachable from Windows | smoke | `bash scripts/smoke.sh http://localhost:8080`; two `curl.exe` calls | ❌ W0 | ⬜ pending |
| 01-02-T2 | 02 | 2 | CAT-01 | T-01-28 | Only approved games readable; every write refused; starting data exact | pgTAP | `npx supabase test db` | ❌ W0 | ⬜ pending |
| 01-03-T1 | 03 | 2 | CAT-01, D-06 | T-01-10 | One 10 second deadline, one request, sorted and typed games | unit | `npm run test:ci` | ❌ W0 | ⬜ pending |
| 01-03-T2 | 03 | 2 | CAT-07 | T-01-29 | Direct link opens the game; unknown slug says so | browser | `npm run test:ci`; `node scripts/render.mjs /games/elden-ring "Elden Ring"`; `node scripts/render.mjs /games/no-such-game "Game not found"` | ❌ created by the task | ⬜ pending |
| 01-04-T1 | 04 | 2 | UI-01 | T-01-06 | Own fonts and colours; no request to a foreign host | build, browser | `npm run build`; search in the stylesheet; `node scripts/render.mjs /games "Elden Ring"` | ❌ created by the task | ⬜ pending |
| 01-04-T2 | 04 | 2 | UI-01 | T-01-07 | Icons as path data, never as HTML | unit, build | `npm run test:ci`; `npm run build` | ❌ created by the task | ⬜ pending |
| 01-05-T1 | 05 | 2 | UI-01 | T-01-30 | Start address and unknown addresses; the address is never repeated on the page | unit, browser | `npm run test:ci`; `node scripts/render.mjs / "Elden Ring"`; `node scripts/render.mjs /edit "Page not found"` | ❌ created by the task | ⬜ pending |
| 01-05-T2 | 05 | 2 | UI-01 | — | Page titles | unit | `npm run test:ci`; `npm run build` | ❌ created by the task | ⬜ pending |
| 01-06-T1 | 06 | 3 | UI-01, PRP-05 | T-01-08 | Wordmark and Wikidata credit on every page | unit, browser | `npm run test:ci`; `node scripts/render.mjs /games "Game data from"`; `node scripts/render.mjs /no-such-page "Game data from"` | ❌ created by the task | ⬜ pending |
| 01-06-T2 | 06 | 3 | UI-01 | — | Skip link; focus moves on path changes only | unit | `npm run test:ci`; `npm run build` | ❌ created by the task | ⬜ pending |
| 01-07-T1 | 07 | 3 | UI-01 | — | One shared button for links and buttons | component | `npm run test:ci`; `npm run build` | ❌ created by the task | ⬜ pending |
| 01-07-T2 | 07 | 3 | UI-01 | T-01-31 | One shared message box; roles and heading levels | component, browser | `npm run test:ci`; `node scripts/render.mjs /no-such-page "There is no page at this address."` | ❌ created by the task | ⬜ pending |
| 01-08-T1 | 08 | 3 | CAT-01, UI-01 | T-01-12, T-01-13 | Tiles with genre band; names only as text; "Other" for unknown genres | component, browser | `npm run test:ci`; `node scripts/render.mjs /games "RPG, Strategy"` | ❌ created by the task | ⬜ pending |
| 01-08-T2 | 08 | 3 | CAT-01, UI-01 | T-01-12 | Platform tags; unknown platforms left out | component, build | `npm run test:ci`; `npm run build` without budget warning | ❌ created by the task | ⬜ pending |
| 01-09-T1 | 09 | 3 | UI-01 | T-01-33 | Old code gone, app unchanged | unit, browser | `npm run test:ci`; `node scripts/render.mjs /games "Elden Ring"` | ✅ | ⬜ pending |
| 01-09-T2 | 09 | 3 | UI-01 | T-01-32 | Module and style rules hold; each rule catches its violation | script | `node --test scripts/check-architecture.test.mjs`; `node scripts/check-architecture.mjs` | ❌ W0 | ⬜ pending |
| 01-10-T1 | 10 | 4 | CAT-01, D-06 | T-01-09, T-01-11 | Failure shows the error, never an empty catalogue; reload works | component, browser | `npm run test:ci`; `SUPABASE_URL=http://127.0.0.1:59999` with `node scripts/render.mjs /games "Games can't be loaded"`; `node scripts/check-architecture.mjs` | ❌ created by the task | ⬜ pending |
| 01-10-T2 | 10 | 4 | CAT-02, D-14 | T-01-15, T-01-16 | Case, accents, apostrophes, first character; address with `replaceUrl`, no scrolling | unit, router harness | `npm run test:ci`; `node scripts/check-architecture.mjs` | ❌ created by the task | ⬜ pending |
| 01-10-T3 | 10 | 4 | CAT-04 | T-01-14 | "Or" within, "and" between groups; unknown address values ignored | unit, router harness, browser | `npm run test:ci`; `npm run build` without budget warning; `node scripts/render.mjs "/games?q=zelda&genre=adventure" "1 of 15 games"` | ❌ created by the task | ⬜ pending |
| 01-11-T1 | 11 | 4 | CAT-07, PRP-05 | T-01-17, T-01-18 | Fixed Wikidata address, `rel`, hidden for other providers | component | `npm run test:ci`; `node scripts/check-architecture.mjs` | ❌ created by the task | ⬜ pending |
| 01-11-T2 | 11 | 4 | CAT-07, D-06 | — | Loading, failure, unknown game, way back, titles | component, router harness | `npm run test:ci`; `npm run build` without budget warning | ❌ created by the task | ⬜ pending |
| 01-11-T3 | 11 | 4 | REL-01 | T-01-06, T-01-19, T-01-20 | Direct links, headers, 404 for missing files on nginx and Apache; no foreign host on any page | smoke | `bash scripts/smoke.sh http://localhost:8080`; the same on port 8081 | ❌ created by the task | ⬜ pending |
| 01-12-T1 | 12 | 5 | REL-01 | T-01-21, T-01-22 | Full local check on the merged state, then the user confirms project, host and release | checkpoint | none, blocking checkpoint | n/a | ⬜ pending |
| 01-12-T2 | 12 | 5 | REL-01 | T-01-21 to T-01-24 | Exactly one migration; insert refused and sign-up closed on the hosted project | CLI, smoke | `npx supabase migration list --remote`; `bash scripts/smoke.sh http://localhost:8080` with the hosted values | ✅ after W0 | ⬜ pending |
| 01-12-T3 | 12 | 5 | REL-01 | T-01-21, T-01-25 | No secret in the published files; https only | scan, smoke | secret scan of `dist/gametutor`; `bash scripts/smoke.sh "$PUBLIC_URL"` | ✅ after W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `skipLibCheck` in `tsconfig.json`, `supabase init` and the CLI dependency (01-01-T1)
- [ ] `scripts/render.mjs` (01-01-T2), used by every later plan
- [ ] `scripts/smoke.sh` (01-02-T1)
- [ ] `supabase/tests/database/games_access.test.sql` and `games_seed.test.sql` (01-02-T2)
- [ ] `paths` in `tsconfig.json`; `FakeGamesApi` and `EXAMPLE_GAMES` in `src/app/catalogue/data/games.testing.ts` (01-03-T1)
- [ ] `scripts/check-architecture.mjs` (01-09-T2)

There is no separate Wave 0 plan: each of these is created by the first task that needs it.

---

## Checks That Wait for a Merge

Plans of one wave may run in separate worktrees, so these checks see the joint result only after the merge.

| After wave | Check | Run by |
|------------|-------|--------|
| 2 and 3 | `npm run test:ci && npm run build` | the check after each merge |
| 3 | `node scripts/check-architecture.mjs` on the new components | first step of 01-10 and 01-11 |
| 2 and 3 | `bash scripts/smoke.sh http://localhost:8080` on the merged image | 01-11-T3 |
| 4 | full suite, smoke test on ports 8080 and 8081 | before the question to the user in 01-12-T1 |

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Look matches the approved design; long names wrap; no horizontal scrolling | UI-01 | Visual judgement | Open the catalogue and the Zelda page at 320px, 1280px and 200% zoom |
| Focus outline and Back restoring filters and scroll position | UI-01, CAT-07 | Browser behaviour | Use the keyboard only; open a tile from a filtered, scrolled list, then go back |
| Public address opens without an account from another network | REL-01 | Needs the real host | Open the address and a game's direct link on a phone without Wi-Fi |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [ ] Feedback latency < 120s (measure in 01-01 and 01-02; the first `supabase start` and image build take longer)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
