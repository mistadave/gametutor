# Walking Skeleton — Gametutor

**Phase:** 1
**Generated:** 2026-12-27
**Built by:** `01-01-PLAN.md` (database to browser), then in parallel `01-02-PLAN.md` (Docker image) and `01-03-PLAN.md` (direct link to a game)

## Capability Proven End-to-End

A visitor without an account opens the portal from its Docker image, sees the names of the 15 real games stored in Supabase, and opens one of them through a direct link.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Framework | Angular 22.3, standalone components, OnPush, signals and `resource()`; zone.js stays | Existing codebase; D-19. The skeleton still starts through the old NgModule shell, plan 01-05 replaces it |
| Data layer | Supabase Postgres 17, hand-written SQL migrations, access through grants and row level security | The browser talks to the database API directly, so the database is the security boundary |
| Game identity | Own `id`, plus unique `(provider, provider_id)` and a readable `slug` | Wikidata can be joined by IGDB later without a new identity (D-08) |
| Production data | The starting games are part of the first migration, not a seed file | Local and hosted databases get the same rows exactly once |
| Client access | One `SupabaseService` in `core/`, created on first use; one data service per feature; types generated from the schema | supabase-js stays out of the start bundle, and a dead backend shows a message instead of a blank page |
| Failure rule | One 10 second deadline for configuration and query together, no automatic retries, errors are thrown | supabase-js defaults take up to 39 seconds to report a dead backend and never throw |
| Auth | None in Phase 1; sign-up is switched off locally and on the hosted project | Accounts arrive in Phase 2, by invitation only |
| Configuration | `config.json`, read by the browser at run time | One build for Docker and for any web host (D-01) |
| Deployment target | Static files: an nginx image (`gametutor`, port 8080), or any web host through `.htaccess` | Provider-independent (D-01, D-03); the public address is chosen in plan 07-01 (D-05) |
| Directory layout | `src/app/core`, `src/app/shared/ui`, one folder per feature with an `index.ts` as its only public entry | D-15 to D-17 and D-20, checked by `scripts/check-architecture.mjs` from plan 01-09 on |
| Styling | CSS custom properties in `src/styles/tokens.scss`; components hold no literal values | D-18 |
| Tests | pgTAP for access rules and seed, Karma/Jasmine for the app, `scripts/render.mjs` for the built app in a real browser, `scripts/smoke.sh <base-address>` for a running portal | The render check needs no fixed port, so plans can run in parallel; the same smoke test runs against the local image and the public address |

## Stack Touched in Phase 1

- [ ] Project scaffold: existing Angular project, build, test runner; Supabase CLI as pinned dev dependency
- [ ] Routing: `/games` and `/games/:slug`, lazy loaded
- [ ] Database: a real read by the visitor; the write is the data migration with the 15 games, because no one may write through the app before Phase 2
- [ ] UI: game names link to the game page, which is filled from the database
- [ ] Deployment: `npx supabase start`, then `docker compose up --build --detach --wait`, documented in `README.md`

## Out of Scope (Deferred to Later Slices)

- Design, tiles, search and filters, full game page, proper messages: plans 01-04 to 01-11
- Hosted Supabase project and public address: plan 07-01
- Accounts, invites, guidelines, backup: Phase 2
- Link counts on tiles and tutorial links: Phase 3
- Wikidata search at run time and a mapping from Wikidata IDs to our genres: Phase 5
- IGDB as a second provider, and covers: v2 (CAT-09)
- Keep-alive job for the free Supabase project: rejected (D-06)

## Subsequent Slice Plan

Each later phase adds one vertical slice without changing the decisions above:

- Phase 2: friends join through a personal invite and sign in under a pseudonym
- Phase 3: members add and manage tutorial links
- Phase 4: members upvote links, the best ones come first
- Phase 5: members propose missing games from Wikidata
- Phase 6: members report bad links, the admin handles everything open in one place
