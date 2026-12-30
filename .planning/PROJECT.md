# Gametutor

## What This Is

A community-driven game tutorial portal. Games are shown as tiles; clicking a game shows links to useful material about it, such as YouTube videos and blog posts. Members add and upvote these links under their pseudonym. They can propose missing games from Wikidata, and an admin reviews those proposals. It is built for friends and a small group: anyone can browse, but accounts are by invitation only.

## Core Value

For any game in the catalogue, a visitor quickly finds the tutorial links the group considers most useful.

## Requirements

### Validated

- ✓ The whole interface has a gaming-inspired visual design — Phase 1
- ✓ Games are displayed as designed tiles with name, genre and platforms — Phase 1
- ✓ Anyone can browse games without an account — Phase 1 (links follow in Phase 3)
- ✓ Games can be filtered by name, platform and genre, and the filtered view can be shared as a link — Phase 1
- ✓ A game has its own page with platforms, genre and a link to Wikidata — Phase 1
- ✓ Unknown addresses show a not-found page — Phase 1
- ✓ Accounts are available only through a personal invite link created by the admin — Phase 2
- ✓ Members sign in under a unique pseudonym, which they can change — Phase 2
- ✓ User guidelines and a privacy notice are published, and every member accepts the guidelines — Phase 2
- ✓ The admin can suspend and reinstate members and create recovery links — Phase 2
- ✓ Games and accounts can be backed up and restored on the local stack — Phase 2
- ✓ Members propose missing games using Wikidata and can see their proposal status and rejection reasons — Phase 5
- ✓ The admin approves a game into the public catalogue or rejects it with a reason — Phase 5
- ✓ A game's page lists its real tutorial links, best-voted first — Phases 3 and 4
- ✓ Anyone can browse links without an account — Phase 3
- ✓ Everything a member adds shows their pseudonym; anonymous posting is impossible — Phase 3
- ✓ Members can add a link with URL, title, type, tags, short description and language — Phase 3
- ✓ Links can be filtered by type and language — Phase 3
- ✓ Members can edit and delete their own links — Phase 3
- ✓ Members can upvote links — Phase 4
- ✓ Games can be sorted by popular and trending — Phase 4
- ✓ Members can report broken or unsuitable links to the admin — Phase 6
- ✓ The admin can remove links that violate the user guidelines, and hide games — Phases 3 and 6
- ✓ The admin can be notified in a Discord channel of new reports and proposals (optional; live delivery untested) — Phase 6

### Active

- [ ] The portal is reachable at a public web address (Phase 99, at a time the user picks)

Full list with IDs: `.planning/REQUIREMENTS.md`

### Out of Scope

- Comments — deferred to v2; games, links, upvotes and moderation come first
- Downvotes — upvotes plus reporting cover ranking and bad links with a friendlier tone
- Open self-registration or an access request form — the audience is a small group, and invitation keeps spam out
- Importing a complete game catalogue — only games the group wants are added, which keeps maintenance low
- Commercial use — the audience is a private group

## Context

**Existing code (brownfield, not mapped with `/gsd-map-codebase`):**
- Small Angular 22 app using NgModules (`standalone: false`), lazy-loaded `games` and `edit` routes, Karma/Jasmine tests, recently migrated to `@angular/build`
- `GameService` returns four hard-coded games from `mock-games.ts`; there is no backend
- The detail page generates placeholder links; `IGameLink` already has `url`, `rating` and `tags`
- `AuthService` and `EditModule` are empty stubs; the `edit` route carries an `admin` role in its data but has no guard
- `GameService.remove` calls `splice(index)` without a count, so it removes every game from that index onward
- The `category` route is declared after `:id`, so it is unreachable

**Game catalogue research (2026-12-27):**
- Wikidata: structured data is CC0, so storing and reuse are allowed. Images are licensed separately and are not reliably available as covers
- IGDB: free for non-commercial use under the Twitch Developer Service Agreement; needs a Twitch account with 2FA and a registered app; 4 requests per second; no direct browser requests; provides cover art
- RAWG: free non-commercial plan with 20,000 requests per month; requires an active link to RAWG on every page using its data
- TheGamesDB: terms could not be read

**Data source changed (2026-12-27, Phase 1 discussion):** Wikidata replaces IGDB, because it needs no account. The research files still describe IGDB; those parts apply only if IGDB is added later as a second provider.

**Research outcome (2026-12-27, see `.planning/research/SUMMARY.md`):**
- The IGDB FAQ permits, and prefers, storing its data in our own database. A 24-hour caching clause in the Twitch Developer Services Agreement is not reconciled with this by any official text; we rely on the FAQ
- IGDB attribution is required. Covers are linked from IGDB, not copied, because re-hosting rights are unconfirmed
- Supabase's built-in email only reaches project team members, so invite and recovery links are created by the admin and sent by chat
- Free Supabase projects pause after 7 days of low activity and have no automatic backups

**Open questions:**
- Which server or web provider runs the public portal, and under which domain (Docker first; needed at the end of Phase 1)

## Constraints

- **Tech stack**: Angular 22 frontend — existing codebase
- **Backend**: Supabase for database, login and access rules — no server of our own to run
- **Hosting**: The Angular build runs from a Docker image or at any web provider — no provider-specific features
- **Security**: Member and admin permissions are enforced in the database, not only in the UI — the frontend talks to Supabase directly
- **Modularity**: Features are self-contained modules and the interface is built from reusable components — applies to every phase; rules are D-15 to D-20 in `.planning/phases/01-public-game-catalogue/01-CONTEXT.md`
- **Game data**: Wikidata, with the provider stored per game — IGDB may be added later; its terms and server-side credentials apply only then
- **Simplicity (KISS)**: Build the simplest thing that meets the requirement. No abstraction, option, dependency or test tool without a present need. Not a reason to cut database access rules, protection of accounts and links, or tested backups — requested by the user; applies to all phases
- **Versioning**: Every finished phase and every fix outside a phase updates the version by Semantic Versioning, in `package.json` and `package-lock.json` (`npm version <major|minor|patch> --no-git-tag-version`), and adds an entry to `CHANGELOG.md` in the same commit. Until the public release the version stays at 0.x: MINOR for a finished phase, new features or breaking changes, PATCH for fixes only (Phase 1 is 0.1.0, Phase 2 is 0.2.0). The public release (Phase 99) is 1.0.0; from then on MAJOR is for a change that breaks an existing installation or needs manual steps on update. Check that the README still fits — requested by the user; applies to all phases

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Build for friends / a small group | Reliable for real use, without the abuse handling a public site needs | — Pending |
| Public reading, accounts by invitation only | Easy to share, keeps spam out, needs no email service | ✓ Good (Phase 2) |
| Upvotes plus reporting, no downvotes | Ranks good links and flags bad ones to the admin | ✓ Good (Phases 4 and 6) |
| Members propose games, admin approves | Keeps the catalogue relevant and free of duplicates | ✓ Good (Phase 5) |
| Wikidata as game data source instead of IGDB | Needs no account, and its data is CC0; has no covers, so tiles are designed. IGDB possible later as a second provider | ✓ Good (Phase 1) |
| Docker image first, provider-independent build | Everything can be tested locally, and the host stays the user's choice | ✓ Good (Phase 1) |
| Accept pauses of the free Supabase project | No cost or extra job; the portal shows a clear message | — Pending |
| Supabase as backend | Database, login and access rules as a ready service | ✓ Good locally (Phase 2), hosted untried |
| Gaming-inspired visual design | Requested by the user; style details are settled in the UI design contract (`/gsd-ui-phase`) | ✓ Good (Phase 1) |
| Modular app with reusable UI components | Requested by the user; later phases build on the same parts instead of repeating them | ✓ Good (Phase 1) |
| Public release as its own Phase 99 | The user tests locally for now and publishes at a time of their choice; invites to real friends need it | — Pending |
| Interface in English | Matches the existing app; links carry their own language | — Pending |
| Vertical MVP phases | Each phase delivers something usable | — Pending |
| Chat notifications are optional and stay unconfigured for now | The admin queue works without them; the user sets up a webhook later if wanted | ✓ Decided (Phase 6) |
| Comments deferred to v2 | Finish the core loop first | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-30 after Phase 6*
