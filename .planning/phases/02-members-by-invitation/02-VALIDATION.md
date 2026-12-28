---
phase: "2"
slug: "members-by-invitation"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-27"
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: "Validation Architecture" in `02-RESEARCH.md`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Karma/Jasmine (Angular), pgTAP (database), `node --test` (function logic, integration against the local stack, and headless Chrome on the built app; new) |
| **Config file** | `karma.conf.js`, `supabase/config.jsonc`; none needed for `node --test` |
| **Quick run command** | `npm run test:ci` or `npx supabase test db`, whichever matches the change |
| **Full suite command** | `node scripts/check-architecture.mjs && npm run build && bash scripts/check-secrets.sh && npm run test:ci && npx supabase test db && npm run test:stack` plus `node --test supabase/functions/invite-member/logic.test.ts` and `bash scripts/smoke.sh` on 8080 and 8081 |
| **Estimated runtime** | 1 min 52 s for everything, measured 2026-12-28 (see "Full Run") |

---

## Sampling Rate

- **After every task commit:** quick run for the touched layer
- **After every plan wave:** architecture check, build, check for secret keys (from 02-02 on), unit, pgTAP, `npm run test:stack`
- **Before `/gsd-verify-work`:** full suite green, smoke on 8080 and 8081

---

## Per-Task Verification Map

Every task has at least one automated check. The command named here is the one that shows the requirement; the plan lists all of them.

Tests in a real browser cover three main paths only (D-14): joining (`join.test.mjs`), signing in and staying signed in (`session.test.mjs`), creating an invite and copying its link (`invite.test.mjs`). Each rule is tested in the layer that enforces it.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-T1 | 02-01 | 1 | ACC-02, ACC-03 | T-02-03, T-02-05, T-02-08, T-02-10 | A link is used only by a click, once; the token leaves the address bar | browser | `node --test tests/browser/join.test.mjs` | ✅ | ✅ green |
| 02-02-T1 | 02-02 | 2 | ACC-02, ACC-03 | T-02-02, T-02-04, T-02-06, T-02-10 | Nobody becomes admin or joins without accepted guidelines; look-alike pseudonyms refused | pgTAP | `npx supabase test db` | ✅ | ✅ green |
| 02-02-T2 | 02-02 | 2 | ACC-02, ACC-05 | T-02-01, T-02-03, T-02-07, T-02-36, T-02-37 | No account without an invite; public endpoints cannot break a link; links end after 24 hours; a new password ends the old one | integration | `node --test tests/integration/links.test.mjs` | ✅ | ✅ green |
| 02-02-T3 | 02-02 | 2 | ACC-05 | T-02-05, T-02-56 | A secret key in build or repository makes the check fail, without showing it | command | `npm run build && bash scripts/check-secrets.sh` | ✅ | ✅ green |
| 02-03-T1 | 02-03 | 3 | REL-02 | T-02-11, T-02-12, T-02-14 | Placeholder shows while the contact is empty; markup shown as text | unit, render | `npm run build && node scripts/render.mjs /privacy "[Contact not set yet]"` | ✅ | ✅ green |
| 02-03-T2 | 02-03 | 3 | MOD-01 | N/A | N/A | unit, render | `npm run test:ci` | ✅ | ✅ green |
| 02-03-T3 | 02-03 | 3 | MOD-01, REL-02 | T-02-11, T-02-13 | Contact setting stays empty in the repository; config.json stays valid | smoke | `bash scripts/smoke.sh http://localhost:8080` | ✅ | ✅ green |
| 02-04-T1 | 02-04 | 4 | REL-03 | T-02-15, T-02-18 | Backup file readable by its owner only, ignored by Git; a wrong file is refused | command | `npm run backup` and the checks in the plan | ✅ | ✅ green |
| 02-04-T2 | 02-04 | 4 | REL-03 | T-02-16, T-02-17, T-02-19 | A broken backup file changes nothing; old sessions and links stay dead | integration on a throwaway stack | `node --test tests/integration/restore.test.mjs` | ✅ | ✅ green |
| 02-05-T1 | 02-05 | 4 | ACC-02 | T-02-57 | Markup in a label or error is shown as text | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-05-T2 | 02-05 | 4 | ACC-02 | T-02-58 | A call without an answer ends after 10 seconds | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-06-T1 | 02-06 | 5 | ACC-02, ACC-03 | T-02-20, T-02-21, T-02-22, T-02-23 | No joining without the tick; no password or token in texts or console | unit, browser | `node --test tests/browser/join.test.mjs` | ✅ | ✅ green |
| 02-06-T2 | 02-06 | 5 | ACC-02 | T-02-22 | A link that fails says so and shows no token | unit, render | `npm run build && node scripts/render.mjs /join "This link is incomplete"` | ✅ | ✅ green |
| 02-07-T1 | 02-07 | 5 | ACC-04 | T-02-27, T-02-29 | Sign-out ends the stored session, also offline | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-07-T2 | 02-07 | 5 | ACC-04 | T-02-30 | A rejected sign-in never hides the games; a page loads nothing from a foreign host | unit, render | `npm run build && node scripts/render.mjs /games "Elden Ring"` | ✅ | ✅ green |
| 02-08-T1 | 02-08 | 6 | ACC-04, ACC-06 | T-02-27, T-02-28 | Admin link only after the database confirmed the role; the reason is shown as text | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-08-T2 | 02-08 | 6 | ACC-04 | T-02-25, T-02-26 | One message for wrong password, unknown address and open invite; the target after sign-in never comes from the address | unit, browser | `node --test tests/browser/session.test.mjs` | ✅ | ✅ green |
| 02-09-T1 | 02-09 | 7 | ACC-06 | T-02-34 | Protected content is not created before access is confirmed | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-09-T2 | 02-09 | 7 | ACC-02, ACC-06 | T-02-32, T-02-33 | A suspended member cannot rename; old names stay reserved | unit; rules in pgTAP (02-02-T1) | `npm run test:ci` | ✅ | ✅ green |
| 02-10-T1 | 02-10 | 7 | ACC-06 | T-02-41, T-02-43 | Suspension takes effect at once with a running session; only the admin lists accounts | pgTAP | `npx supabase test db` | ✅ | ✅ green |
| 02-10-T2 | 02-10 | 7 | ACC-01, ACC-05 | T-02-40, T-02-42 | Only the admin gets a link; member, visitor and forged token are refused; removal never deletes a member; only the newest link works | unit, integration | `node --test tests/integration/invite.test.mjs` | ✅ | ✅ green |
| 02-11-T1 | 02-11 | 8 | ACC-02 | T-02-39 | A signed-in person does not use up or fall into a foreign link | unit, browser | `npm run test:ci` | ✅ | ✅ green |
| 02-11-T2 | 02-11 | 8 | ACC-05 | T-02-35, T-02-38 | Only the person with the link sees the form; the mark holds no token | unit, render | `npm run test:ci` | ✅ | ✅ green |
| 02-12-T1 | 02-12 | 9 | ACC-01 | N/A | N/A | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-12-T2 | 02-12 | 9 | ACC-01, ACC-05 | T-02-44, T-02-45 | The link is gone after the dialog closes and points to the portal in use | unit, browser | `node --test tests/browser/invite.test.mjs` | ✅ | ✅ green |
| 02-13-T1 | 02-13 | 10 | ACC-06 | T-02-47, T-02-48 | Member data end with the page; markup shown as text | unit | `npm run test:ci` | ✅ | ✅ green |
| 02-13-T2 | 02-13 | 10 | ACC-01, ACC-05 | T-02-49, T-02-51 | Members cannot be removed as an invite | unit; rules in pgTAP (02-10-T1) | `npm run test:ci` | ✅ | ✅ green |
| 02-13-T3 | 02-13 | 10 | ACC-06 | T-02-50, T-02-51 | The admin cannot suspend themselves | unit; rules in pgTAP (02-10-T1) | `npm run test:ci` | ✅ | ✅ green |
| 02-14-T1 | 02-14 | 11 | all | T-02-52, T-02-53, T-02-55 | CI prints no keys; hosted settings are written down | static check | node check of `.github/workflows/ci.yml` in the plan | ✅ | ✅ green |
| 02-14-T2 | 02-14 | 11 | all | T-02-54 | Privacy notice equals what is stored | full suite, smoke | `npm run test:stack` and `bash scripts/smoke.sh http://localhost:8080` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Full Run

2026-12-28, 08:21:30 to 08:23:22 UTC, on commit `c01cac8` plus the two text corrections committed
afterwards unchanged as `0a16966`; no file changed during the run. The first five suites ran side by
side, the stack tests one after another.

| Suite | Result | Run time |
|-------|--------|----------|
| `check-architecture.mjs` and its tests | 151 files, 0 problems; 37 pass | 1.8 s |
| `node --test supabase/functions/invite-member/logic.test.ts` | 4 pass | 0.1 s |
| `npx supabase test db` | 5 files, 150 assertions, pass | 2.2 s |
| `npm run build` and `check-secrets.sh` | initial total 328.82 kB, no secret key | 6.3 s |
| `npm run test:ci` | 583 of 583 pass | 19.4 s |
| `npm run test:stack` | 31 pass, 0 fail | 53.8 s |
| `docker compose up --build --detach --wait` | healthy | 14.7 s |
| `smoke.sh` on 8080 | 23 PASS, 0 FAIL | 10.3 s |
| Apache variant up | healthy | 3.0 s |
| `smoke.sh` on 8081 | 23 PASS, 0 FAIL | 10.6 s |
| Contact setting in `public/config.json` | empty | under 0.1 s |

Accounts and pseudonym claims: 0 before and 0 after.

The steps of the CI job `stack-tests` were replayed in a copy of the repository, on a fresh stack
with its own project id and ports and without the excluded services: `npm ci` 10 s, start 20 s,
build 8 s, `test:stack` 31 pass in 63 s; no key, token or link in the output.

## Open: cannot be shown here

- The first CI run on GitHub (needs a push).
- The settings of a hosted project (none exists before Phase 7).
- The user's review of the guidelines and the privacy notice (D-08).
- The human checks under "Manual-Only Verifications".

---

## Wave 0 Requirements

- [x] `supabase/tests/database/members_access.test.sql`, `members_pseudonym.test.sql` (02-02), `members_admin.test.sql` (02-10)
- [x] `tests/integration/helpers.mjs` and `scripts/browser.mjs` (02-01), script `test:stack` (02-02), then the integration and browser tests above
- [x] `scripts/check-secrets.sh` in CI and smoke test (02-02)
- [x] `supabase/functions/invite-member/logic.test.ts` (02-10)
- [x] Karma fakes: `account.testing.ts` (02-06), `session.testing.ts` (02-07), `members.testing.ts` (02-12)
- [x] CI job with auth and edge runtime (02-14)
- [x] `backups/` and `supabase/functions/.env` ignored by git and Docker (02-04)

There is no separate Wave 0 plan: each file is created by the task that needs it first, together with the code it checks.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Interrupted joining and a forgotten password with real links | ACC-02, ACC-05 | Main paths only in the browser tests (D-14) | Check in 02-11, task 2 |
| Signing out in one tab reaches the other | ACC-04 | Needs two tabs of a real browser | Check in 02-08, task 2 |
| What a suspended member sees while the admin suspends and reinstates | ACC-06 | Two people at the same time | Check in 02-13, task 3 |
| Look at 320px and at 200% zoom | ACC-01 to ACC-06 | Visual judgement (6 backstop items in the UI-SPEC) | Header, dialogs, notice, member rows |
| First admin, first invite, suspend and reinstate by the README | ACC-01, ACC-06 | Only the user creates their own account | Follow "Create the admin" in the README |
| Hosted settings (hook, expiry, signing keys, function) | ACC-01, ACC-05 | No hosted project exists before Phase 7 | Checklist "Settings of the hosted project" in the README |
| First run of the CI job | all | Needs a push, which the user decides | Open the pull request and look at the job `stack-tests` |
| Guidelines and privacy texts | MOD-01, REL-02 | The user reviews the wording (D-08) | Read both pages |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

## Validation Audit 2026-12-28

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Every task and requirement has a green automated check. Full run at `6163ca6`, after the review fixes: unit 601, database 160, stack 40, function logic 4, architecture check and smoke test on 8080 passed.

**Approval:** 2026-12-28
