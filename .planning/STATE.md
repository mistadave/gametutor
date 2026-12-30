---
gsd_state_version: "1.0"
current_phase: 99
current_phase_name: Public Release
status: planned
stopped_at: Phase 7 complete, Phase 99 (public release) deferred by the user
last_updated: "2026-12-30T11:15:55.817Z"
last_activity: 2026-12-30
last_activity_desc: Phase 7 complete, accepted by the user
state_head: e9e28dcc0b9125f55a3a9a64d84a595f21f68b1c
progress:
  total_phases: 8
  completed_phases: 7
  total_plans: 58
  completed_plans: 57
  percent: 88
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-30)

**Core value:** For any game in the catalogue, a visitor quickly finds the tutorial links the group considers most useful.
**Current focus:** Phase 99 — Public Release, waits until the user starts it

## Current Position

Phase: 99 — Public Release (deferred)
Plan: Not started
Status: Deferred until the user is ready to publish
Last activity: 2026-12-30 — Phase 7 complete, accepted by the user

Progress: [█████████░] 88%

## Performance Metrics

**Velocity:**
- Total plans completed: 57
- Average duration: -
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01 | 11 | - | - |
| 02 | 14 | - | - |
| 03 | 14 | - | - |
| 04 | 3 | - | - |
| 05 | 6 | - | - |
| 6 | 8 | - | - |
| 7 | 1 | - | - |

**Recent Trend:**
- Last 5 plans: -
- Trend: -

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 01 P01 | 8 min | 2 tasks | 15 files |
| Phase 01 P02 | 6 min | 2 tasks | 9 files |
| Phase 01 P03 | 4 min | 2 tasks | 14 files |
| Phase 01 P04 | 4 min | 2 tasks | 12 files |
| Phase 01 P05 | 2 min | 2 tasks | 13 files |
| Phase 01 P06 | 4 min | 2 tasks | 4 files |
| Phase 01 P07 | 4 min | 2 tasks | 9 files |
| Phase 01 P08 | 5 min | 2 tasks | 15 files |
| Phase 01 P09 | 7min | 2 tasks | 37 files |
| Phase 01 P10 | 13 min active (5h 16min wall clock) | 3 tasks | 14 files |
| Phase 01 P11 | 8 min | 3 tasks | 13 files |
| Phase 02 P01 | 4min | 1 tasks | 21 files |
| Phase 02 P02 | 6 min | 3 tasks | 8 files |
| Phase 02 P04 | 6min | 2 tasks | 9 files |
| Phase 02 P07 | 5 min | 2 tasks | 7 files |
| Phase 02 P08 | 9 min | 2 tasks | 25 files |
| Phase 02 P09 | 5 min | 2 tasks | 12 files |
| Phase 02 P10 | 8 min | 2 tasks | 9 files |
| Phase 02 P11 | 8 min | 2 tasks | 18 files |
| Phase 02 P12 | 11 min | 2 tasks | 22 files |
| Phase 02 P13 | 13 min | 3 tasks | 20 files |
| Phase 02 P14 | 16 min | 2 tasks | 8 files |
| Phase 03 P01 | 2h 8min | 2 tasks | 6 files |
| Phase 03 P02 | 1h 17min | 2 tasks | 14 files |
| Phase 03 P03 | 22 min | 2 tasks | 14 files |
| Phase 03 P04 | 8 min | 2 tasks | 13 files |
| Phase 03 P05 | 11min | 2 tasks | 14 files |
| Phase 03 P06 | 9min | 2 tasks | 14 files |
| Phase 03 P08 | 10 min | 2 tasks | 16 files |
| Phase 03 P07 | 10min | 2 tasks | 12 files |
| Phase 03 P09 | 9min | 2 tasks | 12 files |
| Phase 03 P10 | 10min | 2 tasks | 11 files |
| Phase 03 P11 | 16 min | 2 tasks | 13 files |
| Phase 03 P13 | 7 min | 1 tasks | 14 files |
| Phase 03 P12 | 10min | 1 tasks | 14 files |
| Phase 03 P14 | 12 min | 2 tasks | 10 files |
| Phase 06 P01 | 5min | 3 tasks | 20 files |
| Phase 06 P02 | 7 min | 2 tasks | 10 files |
| Phase 6 P03 | 4 min | 3 tasks | 14 files |
| Phase 06 P04 | 4min | 2 tasks | 5 files |
| Phase 06 P05 | 8min | 2 tasks | 19 files |
| Phase 06 P06 | 4 min | 2 tasks | 4 files |
| Phase 06 P07 | 5 min | 2 tasks | 6 files |
| Phase 06 P08 | 8min | 2 tasks | 8 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Roadmap]: The public release is its own phase since 2026-12-27, numbered 99 since 2026-12-30; the user starts it when ready to publish. Invite links for real friends need it, because they need a public address
- [Roadmap]: The starting games carry their IGDB ID, cover and link, so IGDB is credited from Phase 1 (PRP-05) and duplicate checks work in Phase 5
- [Roadmap]: Guidelines, privacy notice and a tested backup come in Phase 2, before real members are invited
- [Roadmap]: Proposals come before the admin queue, because the queue and the notifications cover both reports and proposals
- [Phase 1]: Wikidata replaces IGDB as game data source; each game stores its provider and ID. This supersedes the earlier roadmap note on IGDB IDs and covers
- [Phase 01]: render.mjs fails on a network log without page requests, and searches the visible body text only
- [Phase 01]: npm caret ranges kept for supabase-js and fontsource; the lock file pins the approved versions
- [Phase 01]: Game names need a non-whitespace character; the unpushed games migration was edited in place
- [Phase 01]: The image takes SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY at start; only compose.yaml has local defaults
- [Phase 01]: Game names that differ only in case count as equal and are ordered by slug
- [Phase 01]: The generated database.types.ts is committed as the CLI prints it, without a formatter
- [Phase 01]: Components take colours, spacing, fonts and lengths only from src/styles/tokens.scss; static files live in public/ only
- [Phase 01]: Global base styles set box-sizing border-box and no body margin; app-icon carries aria-hidden on its host
- [Phase 01]: Route titles hold the page name only; AppTitleStrategy adds the app name, and a route without a title leaves the document title to its page
- [Phase 01]: Plan 06: the shell owns the only main element; pages render inside it and add no frame of their own
- [Phase 01]: Plan 06: focus moves to main only when the path without query changes, never on the first load; its outline is drawn inside the edge
- [Phase 01]: A disabled primary button drops its accent fill, because muted text on accent would be unreadable
- [Phase 01]: app-status-message carries its role on the host element and draws no heading element when the heading is empty
- [Phase 01]: Plan 08: genre and platform labels, colours, symbols and order are described once as a Record over the database enum, ordered by Constants
- [Phase 01]: Plan 08: the tile frame only paints the band; the content of [tileBand] sets its own layout and text colour
- [Phase 01]: node scripts/check-architecture.mjs guards D-15 to D-20 (rules R1 to R6), locally and in CI; a folder under src/app other than core, shared and not-found counts as a feature
- [Phase 01]: Plan 10: the address of /games (q, genre, platform) is the only place of filter state; values pass only if the generated Constants contain them
- [Phase 01]: Plan 10: Clear filters moves the focus to the search field; the genre filter counts an unknown genre as Other, as the tile does
- [Phase 01]: Plan 11: the game page asks for loading before failure, because a reloading resource still reports the old error
- [Phase 01]: Plan 11: both hosting variants (nginx image, Apache with public/.htaccess) must pass the same scripts/smoke.sh
- [Phase 02]: /join sets its own title; removing the token is a navigation that would reset a route title
- [Phase 02]: Members write only through security definer functions; the admin link comes from npm run admin on the local stack
- [Phase 02]: A function postgres creates is executable by nobody until granted (games migration), so the database test of callable functions catches only granted ones; hosted rights are not covered by it
- [Phase 02]: A dump counts as ours by its pg_dump headings, not by rows; backups go below the --workdir folder
- [Phase 02]: 02-06: a dead link continues with an existing session whose account exists; account errors carry no cause
- [Phase 02]: 02-07: A rejected catalogue request clears the refused session if it is still current and retries within the same deadline.
- [Phase 02]: 02-08: Sign-in returns to the last eligible portal route from router memory.
- [Phase 02]: 02-09: The access gate leaves the requested route in place and creates the child only after the session qualifies.
- [Phase 02]: 02-10: Link generation checks the caller through the admin list RPC before invoking privileged Auth operations.
- [Phase 02]: A sign-out starts a link page over, so nobody stays on a form that can no longer save
- [Phase 02]: Somebody who has not finished joining is sent from /new-password to /join
- [Phase 02]: 02-12: app-dialog reports every close; a created link is held by one signal of the page and is gone once the dialog closes
- [Phase 02]: Member data stay in a resource of the members page; dates are formatted without DatePipe to keep the initial bundle small
- [Phase 02]: 02-14: a backup empties the tokens of open links, which would otherwise let the holder of the file use them
- [Phase 02]: 02-14: CI job stack-tests runs the integration and browser tests; not yet run on GitHub
- [Phase 03]: 03-01: task 2 showed no gap in the applied migration; 20261228130000_links.sql is the only migration of the plan
- [Phase 03]: After every local model run, check supabase/migrations for edits: in 03-01 it changed an applied migration and tried to open link_tags to visitors
- [Phase 03]: 03-02: gameLinks shares the call() wrapper of addLink, so a read rejects with a LinksError only and gives up after ten seconds
- [Phase 03]: A step of the local model gets one attempt and 5 more agent steps after its first own check (user rule); read the diff, because a spec step's check also passes without new tests
- [Phase 03]: A link added after its form was closed is read and announced, but does not move the focus
- [Phase 03]: A title of spaces only counts as missing in the add form already, ahead of plan 03-05
- [Phase 03]: The link row measures its description only while closed and observes it anew after closing, else a row widened while open would keep 'Show more'
- [Phase 03]: lang stands on a span around a link's title, so the English hint '(opens in new tab)' is not marked with the material's language
- [Phase 03]: 03-05: a late answer about an address that was changed meanwhile shows nothing
- [Phase 03]: 03-05: the address check of the form is a short pattern; the database decides
- [Phase 03]: A fetched YouTube title that was not edited is emptied as soon as the address means another video or playlist
- [Phase 03]: A title the member typed empties the YouTube line, also when YouTube gave no title
- [Phase 03]: The limit of 5 tags counts the tags up to the last comma, so the fifth one can still be completed
- [Phase 03]: my_links has no filter on the status of the game: an author sees every own link
- [Phase 03]: My links asks for the session again when the database refuses the read, as the member page does
- [Phase 03]: 03-07: a link that the filters would hide clears both groups of filters
- [Phase 03]: 03-07: filters are also cleared when the answer for an added link arrives after the form was closed; the focus stays
- [Phase 03]: A page puts its buttons and notices between the tags of app-link-row; their layout belongs to that page
- [Phase 03]: The edit form holds no address value, so it asks YouTube nothing and sends no address
- [Phase 03]: The refused output of the link dialogs says notAllowed only when the right is really gone
- [Phase 03]: Removed links are derived from the loaded list only while the account state is admin; a change to admin starts one more read instead of being a parameter of the resource
- [Phase 03]: A restored link moves back into the list at once, without a new read; who removed a link is not stored
- [Phase 03]: [03-13] The privacy notice names the game of a link and the fingerprint of its address besides the texts of the UI-SPEC
- [Phase 03]: 03-12: LinkCounts.refresh changes the params of the resource, because a reload during a running read would be dropped
- [Phase 03]: 03-12: the counts are read each time the catalogue opens and with Reload games; pages that change links do not refresh them
- [Phase 03]: 03-14: a second demo run removes the example link again when the admin restored it, as it also puts the accounts back
- [Phase 03]: 03-14: the README says there is no upvoting yet and promises no date
- [Phase 06]: report_link answers reported or already_reported with the report id; one open report per member and link
- [Phase 06]: Report eligibility is joined, not suspended and guidelines accepted in any version; no per-account report limit
- [Phase 06]: A removal settles the open reports of a link in a trigger on removed_at, so the queue and the game page behave alike
- [Phase 06]: Open reports reports its total before decided; the queue page announces confirmed decisions (plan 06-03)
- [Phase 6]: [06-03] Each queue section emits its total (null while unknown) before its decision; the queue page sums and announces
- [Phase 6]: [06-03] After a proposal decision the focus goes to the first action of the next row, not to Approve
- [Phase 06]: A hidden game (games.is_hidden) is left out of every public read and refuses contributions with the existing messages; contributions lock the game before the link
- [Phase 06]: Hidden games are read only through admin functions that return the game id; own links, proposals and reports still work for a hidden game
- [Phase 06]: 06-05: the catalogue view of the admin is the query parameter view=hidden; hidden tiles show no link count and there is no Sort by there
- [Phase 06]: 06-05: on a hidden game nobody adds, votes or reports; the admin keeps Remove link and Restore link
- [Phase 06]: Notification outbox: one event per new report or proposal by AFTER INSERT trigger; only the service role claims (1-20, 5-minute lease) and finishes; no attempt limit in the database
- [Phase 06]: A webhook refused with 401, 403 or 404 stops the notification worker claiming until restart, so waiting events are kept
- [Phase 06]: Notification retries grow from 30 s to 1 h and give up after 50 attempts
- [Phase 06]: Backups leave out the rows of private.admin_notifications; a restore sends nothing again
- [Phase 06]: Guidelines are version 3 since 2026-12-30 (user decision); existing members are not asked again

### Roadmap Evolution

- Phase 7 added: Public Release (plan 01-12 moved there as 07-01, with REL-01)
- Phase 7 renumbered to 99 on 2026-12-30: the user is not ready to publish yet. Records of finished phases still say Phase 7 and 07-01; new phases continue with 7
- Phase 7 added on 2026-12-30: UI Refinement (slim filter bar on the games page)

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 6]: Live Discord delivery is untested, deferred until the user sets up a webhook; waiting notifications are all sent at the first start
- [Phase 99]: Server or web provider and domain for the public portal are open; test only locally with the local Supabase instance until the user starts Phase 99
- [Phase 99]: 99-01-PLAN.md was written before Phase 2 and must take over the README checklist "Settings of the hosted project" (email hook, password-guessing limits); backup and restore must reach the hosted database, and risk T-02-18 is judged again then
- [Phase 99]: The user must create the Supabase project (region is hard to change later)
- [Phase 5]: The MVP uses standalone video games. Explicit DLC, expansion, compilation, bundle and mod classifications are excluded.

### Quick Tasks Completed

| # | Description | Date | Directory |
|---|-------------|------|-----------|
| 261230-tst | Reduce the unit tests from 1026 to 433 | 2026-12-30 | [261230-tst-reduce-unit-tests](./quick/261230-tst-reduce-unit-tests/) |

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| *(none)* | | | | |

## Session Continuity

Last session: 2026-12-30T11:16:00Z
Stopped at: Phase 7 complete, Phase 99 (public release) deferred by the user
Resume file: None
