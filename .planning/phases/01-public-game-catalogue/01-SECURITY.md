---
phase: "01"
slug: "public-game-catalogue"
status: draft
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-27"
---

# Phase 01 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

Audited at commit `54322dd`, ASVS level 1, `block_on: high`. The register comes from the `<threat_model>` blocks of plans 01-01 to 01-11. T-01-21 to T-01-26 belong to plan 07-01 (Phase 7) and are not covered here.

**Result:** 28 threats, 25 closed, 3 open. The 3 open ones are low severity and do not block. Each is declared `accept`, its rationale holds in the code, and only the user's acceptance is missing.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| browser → Supabase Data API | Anyone holds the publishable key; requests are untrusted | Game rows; public once approved, proposed and rejected rows are not |
| Supabase Data API → browser | Answers can be missing, slow or broken | Game rows, error details |
| database → page and link address | Names, genres and the Wikidata identifier are shown or become part of a link; from Phase 5 on, members supply them | Text from the database |
| shared address → page | Anyone can craft a link with any path, slug or query parameters | Untrusted text |
| internet → static host | Anyone can request any path or embed the portal in another page | Public files, server configuration |
| repository → public image | Everything in the image is readable by anyone | Built app, publishable key |
| third-party hosts → browser | Anything loaded from another host sees the visitor and can change the page | Visitor's address, scripts, fonts |
| portal → wikidata.org | The visitor leaves the portal through a link | Portal origin as referrer |
| npm registry → build machine, package contents → repository | Third-party code and icon data enter the build | Code, path data |
| tool output → executor | Text printed by tools can contain instructions that nobody in the project gave | Untrusted text |
| later changes → app structure | Code of later phases can bypass the shared services and components | Source code |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-01-01 | Tampering | `public.games` through the Data API | high | mitigate | `revoke all`, then `grant select` (`supabase/migrations/20261227120000_games.sql:32-33`); `auto_expose_new_tables: false` (`supabase/config.jsonc:28`). Live: insert refused with 42501; GraphQL is not enabled | closed |
| T-01-02 | Information disclosure | Unapproved games | high | mitigate | Row level security on, policy `status = 'approved'` (migration `:31`, `:35-37`). Live: 15 rows, all approved; the query for other statuses returns none | closed |
| T-01-03 | Elevation of privilege | Secret keys or database password in repository or image | high | mitigate | Only the publishable key in `compose.yaml:16` and `public/config.json:3`; `.gitignore:45,48`; `.dockerignore:7-8`; prefix check in `scripts/smoke.sh:82-90`. Pattern search found no secret in tracked files, Git history or `dist/` | closed |
| T-01-04 | Spoofing | Self-made accounts on the backend | medium | mitigate | `supabase/config.jsonc:206,208`; `scripts/smoke.sh:134-139`. Live: sign-up refused (`signup_disabled`), anonymous sign-in refused (`anonymous_provider_disabled`) | closed |
| T-01-05 | Elevation of privilege | Database functions callable by everyone | medium | mitigate | `alter default privileges ... revoke execute on functions from public` (migration `:4`), together with `auto_expose_new_tables: false`. See note 1 | closed |
| T-01-06 | Information disclosure | Fonts, icons, scripts and favicon | medium | mitigate | Fonts bundled (`angular.json:43-45`), icons and favicon in the app, foreign-host check in `scripts/render.mjs:60-63`. Live: all four kinds of page on nginx and Apache, no foreign host | closed |
| T-01-07 | Tampering | Icon markup | medium | mitigate | `[attr.d]` binding (`src/app/shared/ui/icon/icon.component.ts:20`); all 24 paths in `icons.ts` hold path data only; no sanitizer bypass in `src/` | closed |
| T-01-08 | Tampering | Footer link opening another site | low | accept | Rationale holds: plain link without `target` (`src/app/app.component.html:15`). Not yet accepted by the user | open — below high threshold (non-blocking) |
| T-01-09 | Information disclosure | Technical error details on the page | low | mitigate | Fixed copy (`catalogue-page.component.html:5-9`, `game-page.component.html:21-25`); details only through `console.error` (`catalogue-page.component.ts:74-79`, `game-page.component.ts:48-53`) | closed |
| T-01-10 | Denial of service | Slow or paused backend blocks the page | medium | mitigate | One 10 second signal for settings and query, `.retry(false)` (`src/app/catalogue/data/games.api.ts:7-10,18-24`) | closed |
| T-01-11 | Denial of service | Repeated reloads by one visitor | low | accept | Rationale holds: the loading state replaces the button (`catalogue-page.component.html:2`, `game-page.component.html:18`). Not yet accepted by the user | open — below high threshold (non-blocking) |
| T-01-12 | Tampering | Game names and genres in the tile | medium | mitigate | Interpolation only (`game-tile.component.html:9,11`); colour and symbol from the fixed map with fallback (`src/app/catalogue/model/genres.ts:15-42`) | closed |
| T-01-13 | Denial of service | Very long name breaks the layout | low | mitigate | Limit of 200 characters (migration `:18`); `overflow-wrap: anywhere` in tile (`game-tile.component.scss:18`) and header (`game-header.component.scss:17`). See note 2 | closed |
| T-01-14 | Tampering | `genre` and `platform` parameters | medium | mitigate | `readFilter` keeps only values of the generated `Constants` lists (`src/app/catalogue/model/filter-games.ts:56-62`) | closed |
| T-01-15 | Tampering | `q` parameter as script injection | medium | mitigate | Bound as input value (`catalogue-page.component.html:19`, `input-field.component.ts:16`), compared with `includes` (`filter-games.ts:32`); no HTML binding, no pattern built from it | closed |
| T-01-16 | Information disclosure | Search text in the address | low | accept | Rationale holds: only the typed text is stored (`filter-games.ts:65-69`), without history entries (`catalogue-page.component.ts:87`); the referrer policy keeps it from other sites. Not yet accepted by the user | open — below high threshold (non-blocking) |
| T-01-17 | Tampering | Wikidata link | medium | mitigate | Fixed base and `encodeURIComponent` (`game-header.component.ts:28-31`); constraint `games_wikidata_id` (migration `:27`); no sanitizer bypass | closed |
| T-01-18 | Tampering | Opened tab controls the portal tab | low | mitigate | `rel="noopener noreferrer"` on the only link with `target="_blank"` (`game-header.component.html:15`) | closed |
| T-01-19 | Spoofing | Portal embedded in a foreign page | low | mitigate | `frame-ancestors 'none'` in `deploy/nginx/default.conf.template:9,16,25` and `public/.htaccess:18`; checked by `scripts/smoke.sh:52-61`. Live: sent by both hosts | closed |
| T-01-20 | Information disclosure | Server configuration readable over the web | low | mitigate | `deploy/nginx/default.conf.template:20`; Apache's own rule; `scripts/smoke.sh:110-115`. Live: 404 on nginx, 403 on Apache; other spellings reveal nothing either | closed |
| T-01-27 | Tampering | Instructions inside tool output | medium | mitigate | Quoted in `01-01-SUMMARY.md`, section "Note for coding agents in tool output"; the experimental stack is not in use. See note 3 | closed |
| T-01-28 | Tampering | A later migration weakens the access rules unnoticed | high | mitigate | pgTAP tests for both roles: hidden rows, refused insert, update and delete (`supabase/tests/database/games_access.test.sql:20-75`); refused insert in `scripts/smoke.sh:125-132`. See note 4 | closed |
| T-01-29 | Tampering | Slug from the address | low | mitigate | Exact comparison with the loaded games only (`game-page.component.ts:36-37`) | closed |
| T-01-30 | Spoofing | Misleading text in a crafted address | low | mitigate | Fixed text only (`src/app/not-found/not-found.component.ts:12-22`) | closed |
| T-01-31 | Tampering | Heading and text of the message box | low | mitigate | Interpolation only (`status-message.component.html:8,11,14,20`) | closed |
| T-01-32 | Tampering | Shared components that reach for data or the router themselves | low | mitigate | Rules R1 to R3 (`scripts/check-architecture.mjs:161-187`), run in `.github/workflows/ci.yml:29`. Run in this audit: 61 files, 0 problems. The pipeline itself has not run yet | closed |
| T-01-33 | Denial of service | Deleting a file that is still used | low | mitigate | 34 files removed in `e2ca96b`; search, tests, build and render check recorded in `01-09-SUMMARY.md`. Render check repeated in this audit | closed |
| T-01-SC | Tampering | npm installs | high | mitigate | Only the four approved direct packages were added, in one commit (`c5a0822`), locked at the approved versions; `supabase` pinned to `3.8.0`; all lock entries have a checksum and come from registry.npmjs.org; `npm ci` in `Dockerfile:8` and `ci.yml:28` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

### Notes on closed threats

None of these reopens a threat at ASVS level 1. They mark where a control is narrower than its wording.

1. **T-01-05:** The `revoke` covers `public` only. That new functions are not granted to `anon` and `authenticated` directly depends on `auto_expose_new_tables: false`, which is a local setting. The hosted project needs the same default; check it in Phase 7. No function exists yet.
2. **T-01-13:** The limit counts the name after `btrim`, so spaces around a name are not counted. Browsers collapse them, and nothing can write in this phase. Worth tightening before members propose games (Phase 5).
3. **T-01-27:** The quote in the summary is verified. Whether the user was also told directly cannot be seen in the files.
4. **T-01-28:** The pipeline does not run `npx supabase test db`, so a weakened rule is noticed only when somebody runs the tests or the smoke test. A CI step would close this gap. The last recorded run is 24 of 24 passed (`01-02-SUMMARY.md`); this audit did not repeat it.

### Unregistered flags

No summary has a "Threat Flags" section. One known limit has no threat ID:

| Source | Flag | Effect |
|--------|------|--------|
| `01-01-SUMMARY.md`, "Known limits" | The local Supabase stack listens on all network interfaces with the CLI's public default keys | Matters only on an untrusted network; does not block |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

No accepted risks. The files hold no record of an acceptance by the user, and the audit does not accept risks on the user's behalf.

**Proposed by the plans, waiting for the user.** On acceptance, move the row into the table above and set the threat to closed.

| Threat Ref | Proposed In | Rationale |
|------------|-------------|-----------|
| T-01-08 | 01-06-PLAN.md | Plain link in the same tab to wikidata.org, no `target`, so no opener exists |
| T-01-11 | 01-10-PLAN.md | The button is gone while a request runs; the platform limits requests, and the audience is a small group |
| T-01-16 | 01-10-PLAN.md | Intended so that views can be shared; it contains game names, no personal data |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-27 | 28 | 25 | 3 (0 blocking) | gsd-security-auditor |

Checks run in this audit, against local addresses only: `scripts/smoke.sh` on http://localhost:8080 and http://localhost:8081 (16 of 16 passed on each), read requests, one refused insert, one refused sign-up and one refused anonymous sign-in at 127.0.0.1:54321, and `scripts/check-architecture.mjs`. Not repeated: unit tests, build and pgTAP tests.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [ ] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [ ] `status: verified` set in frontmatter

**Approval:** pending
