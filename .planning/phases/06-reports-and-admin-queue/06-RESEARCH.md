# Phase 6 · Reports and Admin Queue research

**Researched** 2026-12-30

**Domain** Link moderation, catalogue visibility and chat delivery

**Confidence** High for the repository contracts and medium for the deployment design.

## User Constraints

- Use the approved “Open reports” and “Pending game proposals” sections on one page with a combined count. Manage visibility in the catalogue, with an admin view for hidden games. [VERIFIED: .planning/phases/06-reports-and-admin-queue/06-UI-SPEC.md:13-18]
- Use the approved English copy, interaction states, keyboard behavior and component reuse. The UI specifies “Admin queue”, “Report link”, “Hide game” and “Show game”. [VERIFIED: .planning/phases/06-reports-and-admin-queue/06-UI-SPEC.md:52-119]
- Planning proceeds with the approved UI specification and roadmap. Discord is a planning assumption, and an operator will choose the destination. [VERIFIED: .planning/PROJECT.md:77-80]

## Summary

Start with a small end-to-end tracer. An authenticated eligible member submits a real report, an admin sees it in the queue, and a visitor still sees the reported link. Then complete atomic report resolution and fold in the existing proposal review, with game visibility and notification delivery as separately testable changes. This order demonstrates the phase purpose early and fits the local harness.

Keep approval and visibility independent. Extend the same public visibility rule to the direct games table and the existing security-definer tutorial and ranking functions. Deliver notification events from the two persisted write paths through a private outbox, with the destination configured by the operator. Treat the queue as authoritative if chat delivery is unavailable.

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Responsibility |
|---|---|---|---|
| Report submission | Database | Browser | Check actor and target, validate and commit. Browser handles form state and announcements. |
| Report and proposal review | Database | Browser | Authorize each read and decision. Browser combines independent sections and calculates the displayed total from confirmed section totals. |
| Visibility | Database | Browser | Enforce catalogue access and preserve game, link and vote identity. Browser exposes the admin view and controls. |
| Notifications | Server-side dispatcher | Database | Database records events on commit. Dispatcher owns recipient secret, delivery and retry. |
| Backup | Database and existing CLI | Operator | Carry moderation data and visibility through a restore. Define the replay behavior for notification transport state. |

## Project Constraints (from AGENTS.md)

Prefer the local agent for coding tasks. The active assistant owns planning, review, tests, acceptance, checkpoints and pure `.planning` or `.claude` changes. Read `.claude/agent_harness/SKILL.md`, use the absolute main-checkout `harness.sh` from the target checkout, and run `harness.sh check` before coding. Execute and await each GSD task with `harness.sh run <PLAN.md> <Tasknummer>` and `harness.sh wait <PLAN.md> <Tasknummer>`. If the harness cannot finish, inspect the existing diff and preserve usable changes before taking over. Review the full diff and verify the task after each harness run. [VERIFIED: AGENTS.md:3-9]

## Standard Stack

| Existing component | Pinned version or configuration | Use |
|---|---|---|
| Angular | `"node_modules/@angular/core"`, `"22.3.4"` | Standalone pages, signal-based state and shared UI. [VERIFIED: package-lock.json:1344-1348] |
| Supabase JavaScript client | `"node_modules/@supabase/supabase-js"`, `"2.121.0"` | Typed database calls in browser and server-only calls in notification transport. [VERIFIED: package-lock.json:4720-4724] |
| Supabase CLI and PostgreSQL | `"supabase": "3.8.0"`, `"major_version": 17` | Forward migrations, RLS, pgTAP and generated database types. [VERIFIED: package.json:42-47] [VERIFIED: supabase/config.jsonc:39-48] |
| Jasmine and Karma | `"5.1.0"`, `"6.4.2"` | Existing Angular unit runner. [VERIFIED: package-lock.json:6986-6989] [VERIFIED: package-lock.json:7058-7062] |

Use the installed packages, built-in `fetch`, Node test runner and existing CI. No package installations are proposed.

<phase_requirements>

## Phase Requirements

| ID | Requirement | Research support |
|---|---|---|
| MOD-02 | Member can report a link with a reason (broken, wrong game, spam, breaks guidelines, other) and an optional note | Private report table, guarded write, existing tutorial actions and shared form controls. |
| MOD-03 | Admin can see open reports and pending proposals in one place, with a count | Two admin reads, reused proposal review and independent section states. |
| MOD-05 | Admin can dismiss a report | Atomic terminal decision; removal through the existing moderation contract as required by roadmap. |
| MOD-06 | Admin is notified in a chat channel of a new report or proposal | Private committed events, server-only dispatcher, configurable routing and deterministic transport verification. |
| CAT-08 | Admin can hide a game from the public without losing its links | Independent visibility bit, consistent public projections and restore checks. |

[VERIFIED: .planning/REQUIREMENTS.md:25-31] [VERIFIED: .planning/REQUIREMENTS.md:59-67] [VERIFIED: .planning/ROADMAP.md:220-230]

</phase_requirements>

## Architecture Patterns

```text
Member game page → authenticated report write → private report and outbox event
Existing proposal handler → trusted proposal write → private proposal and outbox event
Admin queue → two admin projections → report or proposal decision → committed counts
Admin catalogue → visibility change → public game and tutorial projections
Committed events → server-only dispatcher → configured Discord channel
```

### Report lifecycle and access

Use forward-only migrations, private report rows and explicit grants on narrowly scoped RPCs. Follow the repository's `security definer set search_path = ''` pattern and explicit actor checks. Existing membership predicates use `joined_at is not null` and `suspended_at is null`. They do not test a specific guidelines version. Preserve old members' contribution access and apply the phase's eligibility rule consistently in UI and database. Use accepted guidelines for representative member fixtures. [VERIFIED: supabase/migrations/20261228100000_members.sql:14-24,53-61] [VERIFIED: supabase/migrations/20261228180000_guidelines_v2.sql:1-22]

Recommended report contract: server-derived reporter ID, link ID, five reason values shared with the UI, optional trimmed and length-bounded plain-text note, creation timestamp and a consistent open or terminal disposition. Accept a report only for a currently public, non-removed link. One open report per reporter and link makes concurrent duplicate submissions deterministic while allowing independent reports from other members. Use a small per-account submission allowance if needed to prevent one account from flooding the queue and notification channel. Existing link submission handling provides a checked concurrency pattern with `for no key update` on the account and a successful-submission ledger rather than a browser-only limit. The report allowance is a design recommendation, not a claim that the link quota already applies. [VERIFIED: supabase/migrations/20261229160000_link_rate_limit.sql:17-55]

Use a single transaction to remove a reported link and settle all of its open reports. Preserve `public.admin_remove_link(p_id uuid, p_reason text)` and its established `'invalid_reason'`, `'link_removed'`, `'no_such_link'` outcomes and existing author-facing reason. Invoke it through a report-specific operation that locks and checks the report target, or share a private database helper while preserving both public signatures. Ensure removal initiated from a game's existing UI also settles the reports, using a shared database settlement step or a trigger on the link's removed transition. Existing `log_link_moderation` audits a change in `removed_at`; do not duplicate its audit. Dismiss closes only the selected report. Keep repeat/stale decisions distinct from transport failure and reload the authoritative rows. Order locks consistently across report decisions, link removal and link deletion. [VERIFIED: supabase/migrations/20261228160000_link_moderation.sql:7-44] [VERIFIED: supabase/migrations/20261229161000_link_moderation_audit.sql:18-37]

Define account and link deletion behavior in the migration. Follow the proposal convention of retaining decisions with an optional actor reference on account deletion where retention is desired. For MVP, a report can cascade with its physically deleted target link, which avoids dead queue entries and keeps the existing owner deletion path working. Soft removal should settle open reports while keeping their history. Treat already settled reports as terminal when a moderator restores a link. [VERIFIED: supabase/migrations/20261229180000_game_proposals.sql:1-11] [VERIFIED: supabase/migrations/20261228150000_my_links.sql:48-62]

### Queue and tutorial UI seams

The existing route is `'admin/game-proposals'` with an admin gate and `ReviewProposalsPageComponent`. Reuse its review logic, metadata, rejection reason and session refresh by exposing an embeddable proposal section. Replace the existing navigation label and preserve old URLs through `/admin/queue` as documented in the approved UI. Keep proposal and report reads independent. Distinguish refreshed, busy and failed states per section. Use server-reported totals or exhaust a capped result set with pagination before claiming a total. The API sets `"max_rows": 1000`, so a returned array's length is not an unbounded count. Synchronize decisions with section state and publish one page-level polite announcement and deterministic focus placement. [VERIFIED: src/app/app.routes.ts:54-63] [VERIFIED: src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts:21-49,86-132] [VERIFIED: supabase/config.jsonc:9-28]

Reuse `TutorialsSectionComponent` for target state and report actions. It already derives `canAdd` from `['member', 'admin']`, and splits visible and removed rows. Keep the report authorization server-side. Use the shared select, textarea and dialog; keep report form values on failed requests and guard late responses when the target dialog changes. Reuse the Phase 3 removal form behavior. Its `RemoveLinkDialogComponent` currently accepts `TutorialLink` and directly calls `api.removeLink`; adapting the component or extracting its presentational form is safer than constructing fake links from the report projection. Use the existing signal-form validation and focus conventions. [VERIFIED: src/app/links/components/tutorials-section/tutorials-section.component.ts:74-116] [VERIFIED: src/app/links/components/remove-link-dialog/remove-link-dialog.component.ts:15-36,41-69,79-108]

### Game visibility

Use an independent non-null flag with a default that preserves visibility for existing approved games. Keep `public.game_status` as `'proposed', 'approved', 'rejected'`. This preserves proposal deduplication, pending review and member history. The current policy `"Anyone can read approved games"` uses `status = 'approved'`. Keep direct reads public-visible only and prefer dedicated admin hidden list/detail RPCs with actual authorization rather than globally sharing hidden rows with the ordinary catalogue cache. Exclude hidden games from public data even for an admin using the public view. [VERIFIED: supabase/migrations/20261227120000_games.sql:11-41] [VERIFIED: supabase/migrations/20261229180200_game_proposal_review.sql:1-32,56-68]

| Existing path | Required treatment |
|---|---|
| Direct `public.games` SELECT | Update policy, preserve default approved catalogue, and do not grant direct writes. [VERIFIED: supabase/migrations/20261227120000_games.sql:36-41] |
| `public.game_links(p_slug text)` | Apply public visibility in current effective definition. Admin-only hidden detail may read preserved tutorials via an explicit authorized path. Keep removed-link treatment and vote eligibility intact. [VERIFIED: supabase/migrations/20261229170000_link_votes.sql:40-59] |
| `public.link_counts()`, `public.link_tags()` and `public.game_link_rankings()` | Exclude hidden games from counts, tag suggestions and both rankings, including the rankings outer result. [VERIFIED: supabase/migrations/20261228130000_links.sql:97-117] [VERIFIED: supabase/migrations/20261229170100_game_rankings.sql:2-26] |
| `public.add_link`, `public.set_link_vote` and report submission | Check visibility in the authoritative write and coordinate with concurrent visibility changes. Preserve ordinary duplicate and permission behavior. [VERIFIED: supabase/migrations/20261229160000_link_rate_limit.sql:17-44] [VERIFIED: supabase/migrations/20261229170000_link_votes.sql:11-37] |
| `public.my_links()`, proposal history and lookup | Keep scoped ownership and duplicate reservations. Public navigation to a hidden target still follows the approved not-found behavior. [VERIFIED: supabase/migrations/20261229170000_link_votes.sql:61-75] [VERIFIED: supabase/migrations/20261229180200_game_proposal_review.sql:1-16] [VERIFIED: supabase/migrations/20261229180000_game_proposals.sql:45-64] |

`GamesApi.listGames` directly reads `.from('games')` with visitor retry. `GameStore` is currently shared across all pages, and `GamePageComponent` resolves the route slug from that resource. Keep the admin read and its obscured-state data separate or explicitly session-scoped. Clear it on account changes and guard late responses; avoid a stale admin detail after sign-out. Keep `Back to games` history behavior, which already uses `fromCatalogue` to preserve filters and scroll. Hide/show should be an explicit desired state, preserve links/votes and refresh catalogue, visibility controls, link counts and rankings as needed. [VERIFIED: src/app/catalogue/data/games.api.ts:18-38] [VERIFIED: src/app/catalogue/data/game.store.ts:3-19] [VERIFIED: src/app/catalogue/pages/game-page/game-page.component.ts:38-59,92-99]

### Chat delivery

Keep Discord as the documented default candidate and require the operator to configure an actual private moderator channel before real sends. Put minimal event data into a private outbox in the same transaction as each first accepted report or proposal. Use a unique event key to prevent new dispatches for repeat attempts. This covers the regular report RPC and the existing proposal flow regardless of browser or Edge response timing. Existing proposal insertion happens once in `public.submit_game_proposal` and its duplicate result has `submitted = false`; the handler already distinguishes success and conflict as `201` and `409`. Prefer trigger-on-insert or explicit enqueue in both canonical writes. No retrofit of already stored items. [VERIFIED: supabase/migrations/20261229180000_game_proposals.sql:45-64] [VERIFIED: supabase/functions/game-proposals/handler.ts:56-73]

Use an opt-in server-side dispatcher with a deploy-time Discord incoming-webhook secret. One small Node worker can run alongside either static web host using an operator service or a Compose profile and the project's existing client. Keep it outside the static bundle, its runtime config, and all normal browser access. Using a scheduled authenticated Edge worker is also viable when the deployment provisions the scheduler and its credentials, but the schedule must be exercised end-to-end if chosen. Do not make Discord HTTP calls or wait on results inside the transaction. Use a restricted RPC to claim a bounded batch, give each claim a lease, let expired claims recover, and acknowledge only the current claim. PostgreSQL documents `SKIP LOCKED` specifically as a way to avoid lock contention for queue-like tables. [CITED: https://www.postgresql.org/docs/17/sql-select.html#SQL-FOR-UPDATE-SHARE]

Use a fixed or strictly validated Discord HTTPS webhook destination from server config, prohibit redirects, and send a small fixed event label and an operator-configured portal queue link. Keep report notes/reasons, identities, webhook tokens and user-provided URLs out of chat and logs. Request explicit provider confirmation, disable mention parsing, use a bounded request timeout and respect the provider's retry interval on rate limiting. Retry transient failures with bounded backoff, and stop/review terminal destination or authentication errors so the runtime cannot repeatedly hit a broken integration. Claiming and unique event keys prevent duplicate deliveries during normal operation. A worker crash after acceptance and before acknowledgement can still produce a duplicate; record the at-least-once contract. Never claim or drop events when the destination is unconfigured. [CITED: https://docs.discord.com/developers/resources/webhook#execute-webhook] [CITED: https://docs.discord.com/developers/topics/rate-limits]

### Backup and disclosures

Existing backup selects `'auth,public,private'` and restore clears all portal tables and applies the dump in a transaction with `set session_replication_role = replica`. Persistent game visibility and report data can follow the same path. The restore test should prove that pre-phase dumps using defaults remain restorable and the new dump round-trips hidden games, related links and report state. Make notification restore behavior explicit. Recommend excluding transient delivery state from the dump so restore does not replay historical chat; report and proposal rows stay in the queue. If excluding the outbox, document that pending chat alerts from the old instance are not recovered and test that destination secrets and outbox contents stay out of the backup. Update existing in-app guidelines/privacy content where necessary to describe reporting and the minimal data sent to chat. Avoid resets and never configure a real destination in automated tests. [VERIFIED: scripts/backup.mjs:16-23,32-61] [VERIFIED: scripts/restore.mjs:15-29,53-77]

## Don't Hand-Roll

| Problem | Reuse |
|---|---|
| Authentication and admin authorization | Existing `AccessGateComponent`, `SessionService` and SQL actor checks. |
| Focus management, fields, dialog semantics and status copy | Project shared dialog/forms/status controls and prior removal/rejection implementations. |
| Database transport and types | Existing Supabase client and the README workflow `npx supabase gen types --lang=typescript > src/app/core/database.types.ts`. |
| Proposal and moderation state changes | Existing RPCs and audit trigger; extend contracts where needed through forward migrations. |
| Test fixtures | Existing account/stack helpers, browser harness and proposal fixture around the shipped handler. |

[VERIFIED: README.md:98-107] [VERIFIED: tests/integration/proposal-fixture.mjs:14-40,48-74]

## Common Pitfalls

- **Incorrect total after stale writes or error.** A failed section is unknown rather than empty. Render each independently and only show the exact combined total once both counts are known. For a multi-report removal or stale decision, use the server-confirmed result/refetch before presenting the revised count.
- **Partial catalogue filtering.** A table policy alone cannot constrain all security-definer read/write functions. Update the latest effective definitions listed above and add regression checks to the same database suite.
- **Broad API grants.** `members_access.test.sql` checks exact callable function allowlists. Update only with intended new authenticated RPC names. The current anon allowlist is exactly `'public.game_link_rankings', 'public.game_links', 'public.link_counts'`. Add service-worker access and denial tests separately. [VERIFIED: supabase/tests/database/members_access.test.sql:43-62]
- **Duplicated moderation rules or leaked privileged state.** Use an admin-verified projection, do not copy write rules into a browser request sequence, and clear private views on session changes.
- **Reminder replay after restore.** Keep a test that restores historical data without an unintended external notification. A fake transport exercises new events and failure recovery without sending any user data.
- **Cross-feature imports.** The architecture checker requires feature index boundaries, UI tokens and shared field/button patterns. Reuse these rules when extracting the proposal section or moving shared link-form behavior. [VERIFIED: scripts/check-architecture.mjs:1-16]

## Assumptions Log and Open Questions

| Decision | Handling |
|---|---|
| Discord provider and actual channel | [ASSUMED] Discord follows the project default; confirm with operator when configuring delivery. No channel, credential or live message is required for implementation and automated tests. |
| Report note bound, duplicate and retention policy | Adopt a small fixed bound, one open row per reporter/link, soft-removal settlement and physical-target cascade as reversible MVP options. The roadmap specifies reason choices and an optional note without these limits. |
| Dispatch scheduling | Choose a concrete automatic server-side runner in the plan and include activation, outage and rollback documentation. An authenticated scheduler is a deployment requirement if the implementation chooses an Edge worker. |

## Environment Availability

Observed Node `v22.23.2`, npm `10.9.8`, Docker client `29.10.2`, and installed Supabase CLI `3.8.0`. `docker info --format '{{.ServerVersion}}'` returned `permission denied while trying to connect to the docker API at unix:///var/run/docker.sock` in this sandbox. Database and stack checks require execution in the normal Docker-capable checkout or existing CI jobs. No live Discord or Wikidata calls are required for automated checks. The CI configuration uses Node 26 and invokes `npx supabase test db` and `npm run test:stack`. [VERIFIED: .github/workflows/ci.yml:17-34,36-69]

## Validation Architecture

| Layer | Command and fixture |
|---|---|
| Angular unit and architecture | `npm run test:ci -- --include="src/app/links/**/*.spec.ts"` for report UI tracer, targeted admin/catalogue equivalents as paths settle, then `node scripts/check-architecture.mjs` and `npm run build`. |
| Database | `npx supabase test db <phase-6-sql-test-path>`, then `npx supabase test db` against the local forward-migrated database. CLI `test db --help` verified positional test paths. |
| Integration and browser | `node --test --test-concurrency=1 tests/integration/restore.test.mjs` and add report/admin browser and integration cases to the existing `npm run test:stack` glob. Reuse `openBrowser`, authenticated session fixtures and the proposal handler fixture. |
| Notification unit | `node --test <notification-unit-test-path>` with fake fetch and clock/timers where needed. Include that command in a CI job, or place the test in the existing stack glob. |

| Req | Automated evidence | Manual or deployment evidence |
|---|---|---|
| MOD-02 | Role and target pgTAP coverage, five reasons, blank/oversized notes, duplicate concurrent submission and tutorial browser action with real persistence. | Keyboard report flow, reason focus, announcement, retry keeps input. |
| MOD-03 | Admin gate and direct RPC denial to members; report and proposal independent loading/error paths, one known section, zero/one/many counts, stale item, approval and rejection. Browser tests legacy route continuity. | Queue with real data and 320px/200% zoom focus and layout checks as specified. |
| MOD-05 | Dismiss keeps link public; link removal with required reason settles all open reports; single race winner and unchanged audit/author flow. | Next row or section heading focus and polite announcement. |
| MOD-06 | Both canonical writes enqueue exactly once, duplicate and rolled-back writes enqueue nothing, masked payload, worker off/unconfigured, terminal and transient errors, retry delay, claim/lease exclusion, no restore replay. | Operator activates the worker in chosen environment. Any live Discord message requires explicit authorization. |
| CAT-08 | Admin-only transition, roles and direct slug, public RPC matrix, hidden write guard, preserved links/votes after restore or re-show, compatibility with prior backup and proposal history. | Catalogue visibility filter, game detail controls, keyboard return to chosen catalogue view. |

Add phase-owned SQL tests and browser scenarios where the existing suite cannot observe the new behavior. Existing harnesses already provide Angular tests, pgTAP, integration helpers and browser drivers. Run targeted first, then full architecture, build, unit, database and stack verification with standard smoke checks in both hosting variants where affected. [VERIFIED: package.json:4-16] [VERIFIED: .planning/ROADMAP.md:190-217]

## Security Domain

Cover authentication and session checks on server writes, role-based access on reads, reason/note validation, safe text rendering, outbound destination handling, secret isolation and moderation integrity. Use existing grant checks and new denial tests with normal anon/member/admin sessions. Treat report text and member identities as private data. Give the dispatcher only the service-facing functions needed for claiming and acknowledging events, keep its key separate from the publishable portal configuration, and test that build artifacts and logs do not contain credentials. Use built-in TLS and established libraries.

| Concern | Required control |
|---|---|
| Unauthorized report/decision, stale actor or status | Database checks on every protected operation, role fixtures, and atomic transition tests. |
| Private report exposure | Private schema and explicit grants, scoped queue projections and plain text binding. |
| Inconsistent moderation or hidden-game visibility | Shared removal path, row locks with documented ordering, and DB regression coverage on every public projection. |
| Outbound destination and credential disclosure | Strict server-side config, secret redaction, minimal notification payload and isolated fake transport. |
| Duplicate or lost work | Transactional event creation, stable event identity, bounded retry and explicit restore behavior. |

## Primary external sources

- Discord incoming-webhook endpoint, confirmation and allowed mentions. [Discord webhook documentation](https://docs.discord.com/developers/resources/webhook#execute-webhook)
- Discord rate-limit response and retry guidance. [Discord rate limits](https://docs.discord.com/developers/topics/rate-limits)
- PostgreSQL 17 queue-row lock semantics. [PostgreSQL SELECT locking clauses](https://www.postgresql.org/docs/17/sql-select.html#SQL-FOR-UPDATE-SHARE)
