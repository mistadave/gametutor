---
phase: 01-public-game-catalogue
fixed_at: 2026-12-27T19:28:55Z
review_path: .planning/phases/01-public-game-catalogue/01-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 1: Code Review Fix Report

**Fixed at:** 2026-12-27T19:28:55Z
**Source review:** .planning/phases/01-public-game-catalogue/01-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 7 (5 warnings, 2 info)
- Fixed: 7
- Skipped: 0

## Fixed Issues

### WR-01: Compose publishes the plain HTTP port on all interfaces

**Files modified:** `compose.yaml`, `README.md`
**Commit:** 1ec79eb
**Applied fix:** `portal` (8080) and `webhost` (8081) publish on `${PORTAL_BIND:-127.0.0.1}`. The LAN example in the README sets `PORTAL_BIND=0.0.0.0`, and the Docker server section says to leave it unset. The default differs from the reviewer's suggestion (`0.0.0.0`) by decision.

### WR-02: The portal does not come back after a server restart

**Files modified:** `compose.yaml`
**Commit:** 75b8b49
**Applied fix:** `restart: unless-stopped` for `portal` only. A real reboot was not tried; `docker inspect` shows the policy on the running container.

### WR-03: CI runs neither the access rule tests nor the tests of the architecture check

**Files modified:** `.github/workflows/ci.yml`
**Commit:** 9e926c0
**Applied fix:** The existing job also runs `node --test scripts/check-architecture.test.mjs`. A new parallel job `database-tests` runs `npm ci`, `npx supabase db start` (database only) and `npx supabase test db`, with no secrets.

### WR-04: Keyboard focus is lost when the activated button removes itself

**Files modified:** `catalogue-page.component.{html,ts,spec.ts}`, `game-page.component.{html,ts,spec.ts}` in `src/app/catalogue/pages/`
**Commit:** ab32064
**Status:** fixed: requires human verification (keyboard and screen reader in a real browser)
**Applied fix:**
- "Reload games" moves the focus to the heading "Games".
- "Reload game" moves it to "Back to games". If the reload ends in "Game not found", the link of that name takes it over.
- Releasing a filter that no game has moves it to the search field, as "Clear filters" does.

Five new tests failed before the change. A sixth, that a direct visit leaves the focus alone, passed before and after.

### WR-05: The genre and platform arrays accept NULL elements

**Files modified:** `supabase/migrations/20261227120000_games.sql`, `supabase/tests/database/games_access.test.sql`
**Commit:** 5e2439f
**Applied fix:** Constraint `games_no_null_elements`, added to the existing migration (it has only run locally). Both new pgTAP tests failed before the change. Then `supabase db reset` and `supabase db push --yes` (output: `Target: local stack`, up to date). The generated types are unchanged.

### IN-01: The architecture check reports the wrong line for a repeated raw control

**Files modified:** `scripts/check-architecture.mjs`, `scripts/check-architecture.test.mjs`
**Commit:** 45cdaf0
**Applied fix:** The line comes from `match.index`. The new test failed before the change.

### IN-02: nginx and Apache answer a missing `.json` file differently

**Files modified:** `deploy/nginx/default.conf.template`, `scripts/smoke.sh`
**Commit:** 9bb1822
**Applied fix:** `json` added to the nginx extension list; the smoke test checks for a 404. The check failed on the old nginx container (200) and passes on both hosts now.

## Verification

All in the main checkout, branch `gsd/project-init`, Node 22.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 178 of 178 pass |
| `npm run build` | pass |
| `node scripts/check-architecture.mjs` | 61 files, 0 problems |
| `node --test scripts/check-architecture.test.mjs` | 37 of 37 pass |
| `npx supabase test db` | 26 of 26 pass |
| `rhysd/actionlint` | pass |
| `smoke.sh` on 8080 and 8081, after rebuild | all lines PASS |

- The `database-tests` steps were run locally on a throwaway copy of the project (own project ID and ports, removed afterwards): database start and tests passed. The workflow itself has not run on GitHub, because nothing was pushed.
- The first forced recreate of the containers failed once with Docker Desktop's `ports are not available` for `127.0.0.1:8081`. Starting again worked, and so did a second forced recreate.

---

_Fixed: 2026-12-27T19:28:55Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
