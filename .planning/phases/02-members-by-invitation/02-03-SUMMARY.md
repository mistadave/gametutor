---
phase: 02-members-by-invitation
plan: 03
subsystem: ui
tags: [angular, privacy-notice, user-guidelines, runtime-config, nginx, footer]

requires:
  - phase: 02-members-by-invitation
    provides: Members schema (what is stored), --form-width token
provides:
  - /guidelines and /privacy, readable without account and backend
  - Footer navigation "Legal" on every page
  - AppConfigService (config.json without the backend client)
  - app-notice, GUIDELINES_VERSION, .prose, tokens --text-width, --dialog-width, --color-backdrop
  - Setting privacyContact, variable PRIVACY_CONTACT
affects: [02-05, 02-06, 02-09, 02-14]

commits: 5
plan_head_before: d49d8e940a03dca2df8b84645ddc8ab1746feffe
plan_head_after: b7e75a9008cf92725db98c5420921268cfd4b284

actuals:
  tokens: 10104
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - Running text pages use the global .prose class as host class, no component style
    - Settings are read through AppConfigService; only SupabaseService checks address and key

key-files:
  created:
    - src/app/core/app-config.ts
    - src/app/core/guidelines.ts
    - src/app/shared/ui/notice/
    - src/app/legal/
  modified:
    - src/app/core/supabase.service.ts
    - src/app/app.routes.ts
    - src/app/app.component.html
    - src/app/app.component.scss
    - src/styles.scss
    - src/styles/tokens.scss
    - public/config.json
    - deploy/nginx/default.conf.template
    - Dockerfile
    - compose.yaml
    - scripts/smoke.sh
    - README.md

key-decisions:
  - "The privacy notice states two facts beyond the plan's list: the web log usually holds browser identification and referring page, and the login service's event log names the email address and is not cleared when an account is deleted"
  - "The notice says the portal itself sets no cookies, not that no cookie ever reaches the browser: a hosted provider is not chosen yet"

requirements-completed: []

duration: 5min
completed: 2026-12-27
status: complete
---

# Phase 2 Plan 03: Guidelines, privacy notice and contact setting Summary

**Anyone can read `/guidelines` and `/privacy` without account or backend, every page links to both, and the privacy contact is a runtime setting that shows a marked placeholder while empty.**

## Performance

- **Duration:** about 5 min from the first edit (reading not included)
- **Completed:** 2026-12-27T21:36Z
- **Tasks:** 3
- **Commits:** 5

## Task Commits

1. **Task 1: privacy notice** - `b6bc3b1` (test), `d476139` (feat)
2. **Task 2: guidelines and footer** - `d0b43eb` (test), `d7cb101` (feat)
3. **Task 3: contact setting** - `b7e75a9` (feat)

## TDD record

- **Task 1 RED:** exit 1, 16 failed, 183 passed. All failures in the new tests. `RED_EVIDENCE_OK` for `AppConfigService`, `NoticeComponent` and `PrivacyPageComponent` targets.
- **Task 2 RED:** exit 1, 5 failed. `RED_EVIDENCE_OK` for the guidelines page and the footer targets.
- **GREEN:** 199 of 199, then 204 of 204. No refactor commit.
- The existing `SupabaseService` spec passes unchanged. Of the existing shell tests only the footer test changed.

## Verification

| Check | Result |
|-------|--------|
| `npm run test:ci` | 204 of 204 pass |
| `node scripts/check-architecture.mjs` | 81 files, 0 problems |
| `npm run build` | pass, initial 297.39 kB, no budget warning |
| `render.mjs /privacy "[Contact not set yet]"` | PASS |
| `SUPABASE_URL=http://127.0.0.1:9 render.mjs /privacy "Your rights"` | PASS |
| `render.mjs /guidelines "What Gametutor is for"` | PASS |
| `render.mjs /games "Privacy notice"` | PASS |
| One-off: both pages in a 320px frame | no horizontal scrolling, footer links 44px high; screenshots looked at |
| One-off stand-in for nginx: `smoke.sh` | 19 of 19 PASS |
| One-off stand-in with `PRIVACY_CONTACT="Ask in the group chat"` | PASS, the contact reaches the page |
| `docker compose up` and `smoke.sh` on 8080 (nginx) | not run here, orchestrator runs it after the merge |
| `smoke.sh` on 8081 (Apache) | not run here, orchestrator runs it after the merge |
| Contact given at start of the container; `docker run` without `PRIVACY_CONTACT` | not run here, orchestrator runs them after the merge |

The stand-in was a script outside the repository: it served the build, answered `/config.json` with the text of the nginx template after substitution and sent the three protective headers. It does not test nginx, its environment substitution or the image.

No migration changed, so no database push.

## Open human check

Read `/guidelines` and `/privacy` completely before the first real invite (D-08): does the wording fit the group, is anything missing, wrong or promised too much?

## Deviations from Plan

**1. [Rule 2 - accuracy] More facts in the privacy notice than the plan's list**
- Role, and the times an account was invited, joined and last signed in (schema and login service).
- The web log sentence adds "as web servers usually do, your browser's identification and the page you came from": nginx logs both by default.
- The event log names the email address (seen in the key names of `auth.audit_log_entries` on the local stack; no values read) and is said not to be cleared automatically.

**2. The title test of `/privacy` went into `app.component.spec.ts` already in Task 1**, with the route.

Otherwise as written.

## Notes for later plans

- **02-14, compare the notice with the finished build.** It already describes what later plans build: sign-out removing the browser entry and the sign-in record, changing the pseudonym on the account page, removing an invite, and backups without sign-ins and event log. The "password pending" browser mark is not mentioned yet. That sessions vanish on sign-out and that the event log is never cleared was not tested here.
- **Release (Phase 7):** name the two providers in section 7, set `privacyContact`, and check whether the hosted backend sets a technical cookie of its own.
- `app-notice` sets no role and no margins for projected content: a projected `<p>` keeps the browser's margins unless a page style such as `.prose` removes them (matters for the suspended notice of 02-05).
- `AppConfig` now lives in `@core/app-config`; a spec that stubs the settings stubs `AppConfigService`.
- The first link in the footer is no longer Wikidata.
- A new guidelines text needs a new `GUIDELINES_VERSION` and a migration: `join_portal` accepts only 1.
- `smoke.sh`: the two new render lines follow `render /games`.

## Known Stubs

None. The contact placeholder is intended (D-09).

## Next Phase Readiness

The join page (02-06) can link to both texts. `.planning/STATE.md`, `ROADMAP.md` and `REQUIREMENTS.md` are left to the orchestrator. MOD-01 and REL-02 stay unmarked until 02-14, which shares them.

## Self-Check: PASSED

The created files exist and the five commits are ancestors of HEAD.
