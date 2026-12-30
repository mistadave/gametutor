# Phase 6 · Pattern map

Mapped 2026-12-30 against tracked GameTutor source. New filenames below describe the planned surfaces.

## File classification

| Target | Role and data flow | Closest existing pattern |
|---|---|---|
| Reports migration and database tests | Guarded writes and admin reads | `supabase/migrations/20261229180000_game_proposals.sql:1-11,27-33`, `supabase/migrations/20261229180200_game_proposal_review.sql:19-74` |
| Report form and tutorial row actions | Angular component and form submission | `src/app/links/components/remove-link-dialog/remove-link-dialog.component.ts:21-108`, `src/app/links/components/tutorials-section/tutorials-section.component.html:59-75,144-150` |
| Report RPC client and queue page | Typed transport, independent list reads and decisions | `src/app/links/data/links.api.ts`, `src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts:21-49,86-132` |
| Admin routes and navigation | Router and session-based shell | `src/app/app.routes.ts:45-64`, `src/app/app-header.component.html:17-26` |
| Game visibility migration | Catalogue projection and admin write | `supabase/migrations/20261229180200_game_proposal_review.sql:19-74`, `supabase/migrations/20261229170100_game_rankings.sql:2-26` |
| Catalogue and game-detail visibility controls | Signal resources, URL and history state | `src/app/catalogue/data/games.api.ts:18-38`, `src/app/catalogue/data/game.store.ts:3-19`, `src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts:72-100,115-155`, `src/app/catalogue/pages/game-page/game-page.component.ts:38-99` |
| Notification event persistence and worker | Transactional event and server-side dispatch | `supabase/migrations/20261229180000_game_proposals.sql:45-64,70-73`, `supabase/migrations/20261229161000_link_moderation_audit.sql:18-37` |
| Backup, restore and stack coverage | Data dump, transactional restore and real browser tests | `scripts/backup.mjs:32-61`, `scripts/restore.mjs:15-29,53-77`, `tests/integration/restore.test.mjs:295-324`, `tests/browser/tutorials.test.mjs:230-301` |

## Pattern assignments

### Reports and moderation

Use the private proposal table's RLS, explicit grant revocation and actor retention through `on delete set null`. For admin reads, mirror `admin_pending_game_proposals()` and its `if not (select private.is_admin())` guard. For a decision, mirror `admin_review_game_proposal` locking the actor and target, comparing the current status and issuing a distinct stale state before writing. Use `security definer set search_path = ''` and schema-qualified relations. Grant execute only to each intended API role.

Keep `admin_remove_link` and its expected-state update `where id = p_id and removed_at is null` from `supabase/migrations/20261228160000_link_moderation.sql:7-26`. Settle reports transactionally with the same removal for any entry point. Reuse the existing moderation audit trigger and keep its status history. Test access with `set local role authenticated` and `set local request.jwt.claims` from `supabase/tests/database/game_proposal_review.test.sql:22-66`. Update the exact function grants assertion in `supabase/tests/database/members_access.test.sql:44-75` for intended calls.

### Report submission and admin queue

Project the report button into the existing `app-link-row` actions beside the other per-link buttons. The wrapper's `canAdd` and separate visible/removed arrays in `tutorials-section.component.ts:92-109` show where to apply state and eligibility. Use an accessible name with the link title. The shared dialog stays mounted while closed and emits `closed` on every close, including Escape and programmatic close, as specified in `src/app/shared/ui/dialog/dialog.component.ts:14-24,32-46`. The removal dialog shows how to place a required field first, focus it on invalid submission and handle an asynchronous result after close. Reuse the field controls in `src/app/shared/ui/select-field/select-field.component.ts:13-45` and `src/app/shared/ui/text-area/text-area.component.ts:14-44`.

Keep one resource per queue section and use the existing proposal projection and review actions. The proposal page keeps the pending row on failure, aborts stale requests, refreshes `GameStore` on approval and focuses the next action or the heading. Retain those behaviors when embedding it in the queue. Use an authoritative count for each section, since API responses have a 1,000-row cap in `supabase/config.jsonc:20`. Use the admin access gate from the existing review route and preserve legacy URLs through the new route.

### Game visibility

`GamesApi.listGames` uses a public table query and visitor fallback. Keep the shared `GameStore` public and scope hidden catalogue and detail reads to the current admin session. Follow the catalogue's URL-backed filter/resource patterns and the game page's `fromCatalogue` history state for the return link. For the database seam, check the direct `games` policy and latest effective read/write definitions listed in the phase research. Preserve proposal reservation and owner-history contracts.

### Notification and restore

Use successful persisted report and proposal rows as the event sources. The existing moderation trigger shows how to observe a committed state transition in the same transaction. Proposal submission returns `submitted = false` for a duplicate and inserts the private row only for a new proposal. No existing outbox dispatcher matches this flow. Follow the research for server-only configuration, delivery, leases, retries and fake tests. Existing backup selects the `auth,public,private` schemas and restore clears public/private tables with triggers suppressed. Use the existing backup exclusion pattern for transient delivery data and extend the prior-version restore test pattern to cover preserved reports, hidden games, links and votes.

## Shared test patterns

- Add database grant and state coverage in the pgTAP suites. Apply forward migrations and regenerate public types by the README procedure.
- Use `openBrowser` and the existing signed-in role fixtures. `tests/browser/tutorials.test.mjs:230-301` exercises real member/admin actions and visitor visibility. `tests/browser/game-proposals.test.mjs` covers the existing proposal review flow.
- `tests/integration/proposal-fixture.mjs:14-74` exercises the deployed handler path through local fixtures. Place new stack suites under the glob already invoked by `package.json:15` and `.github/workflows/ci.yml:69`.
