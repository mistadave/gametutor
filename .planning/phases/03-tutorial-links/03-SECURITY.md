---
phase: "03"
slug: "tutorial-links"
status: draft
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-28"
---

# Phase 03 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

Audited at commit `0436518`, ASVS level 1, `block_on: high`. The register comes from the `<threat_model>` blocks of plans 03-01 to 03-14 (69 rows, 56 IDs; T-03-SC stands in every plan). Line numbers refer to the audited commit. A code review ran in the same checkout at the same time; it committed only `03-REVIEW.md` (`394a021`), no source file. Tests were read, not run.

**Result:** 56 threats, 54 closed, 1 accepted, 1 open and non-blocking. T-03-12 still lacks a before-and-after count.

Short names: *links.sql* = `supabase/migrations/20261228130000_links.sql`; *my_links.sql* = `…150000_my_links.sql`; *moderation.sql* = `…160000_link_moderation.sql`; *v2.sql* = `…180000_guidelines_v2.sql`; *pg* = `supabase/tests/database/links_access.test.sql`; *access.test.sql* = `…/members_access.test.sql`; *browser.test* = `tests/browser/tutorials.test.mjs`; *stack / restore / demo.test* = `tests/integration/{tutorials,restore,demo}.test.mjs`. Paths that start with `data/`, `model/`, `components/` or one of the next four, and spec names without a folder, are under `src/app/links/` (*row* = `components/link-row/`, *form* = `components/link-form-dialog/`, *section* = `components/tutorials-section/`, *page* = `pages/my-links-page/`). "Live" = read from the local database.

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-03-01 | Tampering | `javascript:` or `data:` address stored | high | mitigate | closed | links.sql:63-64; pg:109-129. Live: constraint `links_url` present |
| T-03-02 | Elevation of privilege | Visitor, unfinished or suspended person adds | high | mitigate | closed | links.sql:135-137,163-165; pg:81-91. Live: `add_link` for `authenticated` only |
| T-03-03 | Elevation of privilege | Suspended while the call runs | medium | mitigate | closed | links.sql:134-137 (`for share`) against the row update in `20261228110000_member_admin.sql:31`. No test, see note 4 |
| T-03-04 | Information disclosure | Author's user id or email reaches visitors | high | mitigate | closed | links.sql:80-81,84-95; pg:62-67,300-302; stack.test:48-58 |
| T-03-05 | Information disclosure | Links of games that are not approved | medium | mitigate | closed | links.sql:91,102-103,112-114,138; pg:317,327,343. See notes 3 and 4 |
| T-03-06 | Tampering | One address added twice at the same moment | medium | mitigate | closed | links.sql:75,143-149; stack.test:61-74 |
| T-03-07 | Information disclosure | Title of a removed link through adding it again | medium | mitigate | closed | links.sql:151; pg:225-228 |
| T-03-08 | Elevation of privilege | Functions callable by default, or foreign search path | high | mitigate | closed | links.sql:157-165, my_links.sql:66-71, moderation.sql:42-44; access.test.sql:45-61. Live: every function has an empty `search_path` |
| T-03-09 | Tampering | SQL injection through a parameter | medium | mitigate | closed | No dynamic SQL in links.sql, my_links.sql, moderation.sql, v2.sql; `data/links.api.ts` sends named parameters only |
| T-03-10 | Denial of service | Masses of links through the API | low | mitigate | closed | `20261229160000_link_rate_limit.sql` permits 10 successful member submissions in a rolling hour and exempts admins. Database and HTTP tests cover the boundary. |
| T-03-11 | Tampering | Removed address comes back with a meaningless parameter | low | accept | accepted | The user kept the current matching rules so parameters and fragments that identify different content can still be submitted. See AR-03-02 and U-03-1. |
| T-03-12 | Tampering | Tests leave rows in the developer's database | low | mitigate | open (non-blocking) | First half present: `tests/integration/helpers.mjs:67-73` deletes links before accounts. Second half missing in the code: no script or test compares the number of links before and after; it is only a verify command in the plans (`03-01-PLAN.md:231`) |
| T-03-13 | Tampering | Stored markup in title, description, tag, pseudonym | high | mitigate | closed | Interpolation only, no HTML binding or sanitizer bypass in `src/app`; row spec:226,303 |
| T-03-14 | Spoofing | Address that looks like a known site | medium | mitigate | closed | `model/link.ts:45-52`, `row/link-row.component.html:17`; `model/link.spec.ts:26`; user names refused: links.sql:64, pg:116-117 |
| T-03-15 | Tampering | Opened page steers the portal's tab | medium | mitigate | closed | `row/link-row.component.html:12`; row spec:95 |
| T-03-16 | Information disclosure | Visitors visible to other sites through images | medium | mitigate | closed | No image or favicon in the row, symbols are path data; row spec:234; `scripts/render.mjs:47-50`, `scripts/smoke.sh:156` |
| T-03-17 | Denial of service | Unreadable address breaks the list | medium | mitigate | closed | `model/link.ts:45-52`; `model/link.spec.ts:28-31` |
| T-03-18 | Denial of service | Stale sign-in hides the links | low | mitigate | closed | `src/app/core/refused-session.ts:10-14`, `data/links.api.ts:86,98`; `src/app/core/refused-session.spec.ts:20`, `links.api.spec.ts:229,249` |
| T-03-19 | Information disclosure | Database error text on page or console | medium | mitigate | closed | `data/links.api.ts:18-22,188`; `links.api.spec.ts:369`; form spec:448 |
| T-03-20 | Elevation of privilege | Form still open after the right is gone | low | mitigate | closed | links.sql:135-137; `form/link-form-dialog.component.ts:325-330`; form spec:416 |
| T-03-21 | Tampering | Double press creates two links | low | mitigate | closed | `form/link-form-dialog.component.ts:262`; links.sql:75,143; form spec:291 |
| T-03-22 | Tampering | Markup in the listed title inside the error | medium | mitigate | closed | `src/app/shared/ui/input-field/input-field.component.ts:41` (interpolation); form spec:460 |
| T-03-23 | Information disclosure | Title request tells YouTube too much | medium | mitigate | closed | `data/youtube.api.ts:21-24`, `model/youtube.ts`, `form/link-form-dialog.component.ts:197-200`; `youtube.api.spec.ts:34`, form spec:686,843; privacy notice `src/app/legal/pages/privacy-page/privacy-page.component.html:103-106` |
| T-03-24 | Tampering | Foreign answer with markup, wrong type, overlong | medium | mitigate | closed | `data/youtube.api.ts:31`, links.sql:66; `youtube.api.spec.ts:52,76`; pg:251 |
| T-03-25 | Tampering | Late answer replaces another title | low | mitigate | closed | `form/link-form-dialog.component.ts:241,253`; form spec:651 |
| T-03-26 | Information disclosure | Tags reveal removed links or hidden games | medium | mitigate | closed | links.sql:108-117; pg:343,668 |
| T-03-27 | Elevation of privilege | Visitors call `link_tags` | low | mitigate | closed | links.sql:158-160,164; pg:351. Live: `authenticated` only |
| T-03-28 | Tampering | Made-up values in the address | medium | mitigate | closed | `model/filter-links.ts:38-42`; `filter-links.spec.ts:62` |
| T-03-29 | Repudiation | Shared address hides links unnoticed | low | mitigate | closed | `section/tutorials-section.component.html:48-50`; section spec:955 |
| T-03-30 | Elevation of privilege | Editing or deleting another's link | high | mitigate | closed | my_links.sql:39-44,56-61; pg:488-497 |
| T-03-31 | Tampering | Author deletes a removed link to add it again | high | mitigate | closed | my_links.sql:39,56; pg:480 |
| T-03-32 | Elevation of privilege | Suspended member edits or deletes | medium | mitigate | closed | my_links.sql:30-32,53-55; pg:513 |
| T-03-33 | Information disclosure | `my_links` returns others' links or reasons | high | mitigate | closed | my_links.sql:17,66-71; pg:374,393,397 |
| T-03-34 | Information disclosure | Own links stay in memory after sign-out | medium | mitigate | closed | `page/my-links-page.component.ts:51-54`, `src/app/access-gate.component.ts:55`; page spec:153, `src/app/access-gate.component.spec.ts:61` |
| T-03-35 | Tampering | Wrong link deleted for good | medium | mitigate | closed | `components/delete-link-dialog/delete-link-dialog.component.ts:23,32`; its spec:85 |
| T-03-36 | Tampering | Address swapped later | medium | mitigate | closed | my_links.sql:22-23 (no address parameter); pg:446 |
| T-03-37 | Elevation of privilege | Non-admin removes or restores | high | mitigate | closed | moderation.sql:11,31; pg:587-606 |
| T-03-38 | Information disclosure | Removed links or reasons reach others | high | mitigate | closed | links.sql:93,102,112,151; my_links.sql:17; pg:653-684; browser.test:286,306 |
| T-03-39 | Information disclosure | Removed rows stay after the admin signed out | medium | mitigate | closed | `section/tutorials-section.component.ts:99`; section spec:819 |
| T-03-40 | Repudiation | Second removal overwrites reason and date | low | mitigate | closed | moderation.sql:18-19; pg:642 |
| T-03-41 | Repudiation | Not stored who removed a link | low | mitigate | closed | `20261229161000_link_moderation_audit.sql` records successful removals and restorations with the acting admin's identity and pseudonym. |
| T-03-42 | Tampering | Markup in the reason shown to the author | medium | mitigate | closed | `row/link-row.component.html:34`; row spec:303 |
| T-03-43 | Information disclosure | Counts reveal removed links or hidden games | medium | mitigate | closed | links.sql:98-105; pg:327,335,677 |
| T-03-44 | Elevation of privilege | More functions open to visitors than meant | high | mitigate | closed | links.sql:163; access.test.sql:45-50. Live: `anon` can call `game_links` and `link_counts` only |
| T-03-45 | Denial of service | Restore loses links or refuses older backups | medium | mitigate | closed | restore.test:154-156,214-220,241-243; `scripts/restore.mjs:27` (required tables unchanged) |
| T-03-46 | Information disclosure | Reasons and authors in a readable backup | medium | mitigate | closed | `scripts/backup.mjs:38`; `.gitignore:51`; `.dockerignore:9`; restore.test:172-173 |
| T-03-47 | Tampering | Demo data reach a real portal or sites | low | mitigate | closed | `scripts/demo.mjs:44,68`; demo.test:44-58 |
| T-03-48 | Information disclosure | Notice leaves out what is stored or who receives it | medium | mitigate | closed | `src/app/legal/pages/privacy-page/privacy-page.component.html:52-57,74-77,103-106`, compared with the 13 columns of `private.links`; its spec:62,75,99 |
| T-03-49 | Repudiation | App and database disagree on the version | medium | mitigate | closed | `src/app/core/guidelines.ts:2`, v2.sql:13, `scripts/demo.mjs:60`; access.test.sql:130,134,149; `tests/browser/join.test.mjs:23`. Live: function asks for 2. See note 6 |
| T-03-50 | Elevation of privilege | Redefining `join_portal` widens its rights | high | mitigate | closed | v2.sql:5-6; access.test.sql:60. Live: `authenticated` only, definer, empty `search_path` |
| T-03-51 | Information disclosure | Secret key in the published build | high | mitigate | closed | `scripts/check-secrets.sh`; `.github/workflows/ci.yml:32`; `scripts/smoke.sh:165`. Run today against the present build: PASS |
| T-03-52 | Denial of service | Old container runs and nobody can join | low | mitigate | closed | Running container: image built after `c426f19`, holds the link calls and sends version 2. See note 5 |
| T-03-53 | Denial of service | Slow or failed counts block the catalogue | low | mitigate | closed | `data/link-counts.ts:13-16`, `data/links.api.ts:179`; `link-counts.spec.ts:41`, `src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts:154` |
| T-03-54 | Repudiation | Failed read looks like a game without links | low | mitigate | closed | `section/tutorials-section.component.html:90-97`; section spec:94; timeout `links.api.spec.ts:341` |
| T-03-55 | Information disclosure | Form says more about a removed link | low | mitigate | closed | `form/link-form-dialog.component.ts:136`; form spec:347 |
| T-03-SC | Tampering | npm packages | high | mitigate | closed | `git diff d3c706a..0436518` of `package.json` and `package-lock.json`: version number only; no other dependency file changed |

## What the user would accept

| ID | Severity | What you would accept |
|---|---|---|
| T-03-10 | low | A member can add links without limit; the admin suspends them and removes the links one by one |
| T-03-11 | low | A member can bring a removed page back by changing the address so that it opens the same page |
| T-03-41 | low | Nobody can tell later which admin removed a link |

## Accepted Risks Log

None of these is recorded as a decision of the user in `03-CONTEXT.md`.

| Risk ID | Threat Ref | Rationale of the plan | Accepted By | Date |
|---------|------------|-----------------------|-------------|------|
| AR-03-01 | T-03-10 | The user requested a rolling hourly limit with an admin exemption | superseded by mitigation | 2026-12-29 |
| AR-03-02 | T-03-11 | Preserve parameters and fragments that may identify different content | accepted by the user | 2026-12-29 |
| AR-03-03 | T-03-41 | The user requested a private moderation audit table | superseded by mitigation | 2026-12-29 |

What the audit found about the rationales:

- **AR-03-01:** the hourly limit applies across games. Deleting a link does not free its slot early. One answer holds at most 1000 rows (`supabase/config.jsonc:20`).
- **AR-03-02:** it limits decision D-12 ("a URL that the admin removed cannot be added to the same game again"), and the gap is wider than a parameter (U-03-1).
- **AR-03-03:** nothing limits the number of admins, and the local database holds two now.

## Threats that no plan has

Not counted above. Both are rated low by the auditor.

| ID | Category | Severity | Threat | Evidence |
|----|----------|----------|--------|----------|
| U-03-1 | Tampering | low | A removed address can be added again in a spelling that opens the same page: any `#fragment`, a dot after the host, a percent-encoded character, `//` or `/./` in the path. For YouTube also `youtube.com.`, `//watch`, an encoded video id and `/v/ID` | Live: `private.url_key` gives another key for each of these. `#fragment` is meant to count (links.sql:5-6, pg:204-211) |
| U-03-2 | Spoofing | low | Title, description, tags and removal reason take invisible and direction-changing characters (for example U+202E), so the shown text can read differently from what is stored | links.sql:66-70,76-77 check length (and commas in tags) only. The domain stands in its own line |

## Notes

1. No summary has a "Threat Flags" section.
2. **Carried over from Phase 2 (02-SECURITY note 1):** the local stack still listens on all network interfaces (54321 and 54322). That database now also holds links.
3. **T-03-05:** `my_links` does not ask for an approved game: authors also see their own links of a game that has left the catalogue, with its name. Meant so (pg:374). Nobody else gets them.
4. **Missing tests:** none for the lock of T-03-03; none for `add_link` on a game that is not approved (T-03-05). The second was tried by hand in a rolled-back transaction: refused with `no_such_game`. The test of T-03-06 does not force its two calls to overlap (stack.test:68, also 03-REVIEW IN-04); the unique constraint decides either way.
5. **T-03-52:** the container was inspected, the smoke test was not run again.
6. **T-03-49:** the pgTAP change is in `00caf98`, not in the same commit as the constant and the migration (`4007549`). At the audited commit all agree.
7. **T-03-35:** the declared mitigation is there, but 03-REVIEW WR-02 reports that "Keep link" stays offered while the deletion is already running. Worth fixing with that finding.

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-28 | 56 | 52 | 4 (0 blocking) | gsd-security-auditor |

**Approval:** pending (three accepted risks await the user)
