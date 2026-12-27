# Phase 1: Public Game Catalogue - Context

**Gathered:** 2026-12-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Visitors browse, search, filter and open the group's games at a public web address, without an account, in a consistent gaming-inspired design. Game data is real and stored in Supabase. Tutorial links, accounts and proposals belong to later phases.

**Superseded documents:** the user chose Wikidata instead of IGDB in this discussion. `.planning/research/*.md` and `.claude/CLAUDE.md` still describe IGDB, Twitch credentials, IGDB covers and an IGDB Edge Function. Where they conflict with this file, this file wins. Their Supabase and Angular guidance still applies, except that `ARCHITECTURE.md` recommends keeping NgModules; D-19 replaces that.

</domain>

<decisions>
## Implementation Decisions

### Hosting and operation
- **D-01:** The Angular build stays provider-independent: static files that run from a Docker image or directly at a web provider of the user's choice. No provider-specific features.
- **D-02:** Docker comes first. The whole portal must be testable locally with Docker (app image plus the local Supabase stack).
- **D-03:** Direct links such as `/games/xyz` open on reload in both variants: the Docker image carries the web server configuration, and a matching file for a web provider is included (e.g. `.htaccess` for Apache).
- **D-04:** The backend is the hosted Supabase cloud, not a self-hosted instance.
- **D-05:** The portal goes public as the last step of Phase 1, after local testing. The server or web provider and the domain are still open and are the user's to settle before that step. — **Reversibility:** costly — invite and recovery links from Phase 2 depend on the address
- **D-05 changed by the user on 2026-12-27:** the public release is no longer part of Phase 1. It is Phase 7, which the user starts at any time. Until then everything runs locally.
- **D-06:** Pausing of the free Supabase project is accepted: no keep-alive job, no paid plan. When the backend is unreachable, the portal shows an understandable message, not an empty page. The user restarts the project by hand.

### Game data
- **D-07:** Wikidata is the data source instead of IGDB. No Twitch account or API key is needed.
- **D-08:** The source is replaceable: each game stores its provider and its ID at that provider, not a Wikidata-only field, because IGDB may be added later as a second game list provider. — **Reversibility:** costly — changing the identity of games later needs a migration and affects duplicate checks in Phase 5
- **D-09:** The genre filter uses our own short list of about 10 to 15 genres (such as Action, RPG, Shooter, Strategy). Wikidata genres are mapped to it, and the mapping can be corrected per game.
- **D-10:** The catalogue starts with these 15 games: Call of Duty: Warzone, Counter-Strike 2, Fortnite, World of Warcraft, Elden Ring, Baldur's Gate 3, Civilization VI, Age of Empires IV, League of Legends, Minecraft, Stardew Valley, Factorio, The Legend of Zelda: Breath of the Wild, Hollow Knight, Rocket League. They replace the four mock games.

### Tiles, search and filters
- **D-11:** There are no cover images. Every game gets an automatically designed tile: large name, with colour and symbol by genre. No admin-supplied image address.
- **D-12:** A tile shows name, genre and platforms. The link count is added in Phase 3.
- **D-13:** Platform and genre filters are clickable buttons allowing several values: "or" within a group, "and" between genre and platform.
- **D-14:** Search text and filters are part of the address (e.g. `/games?genre=rpg`), so a filtered view can be shared and survives going back from a game page.

### Modularity (binding for all phases)
The user asked for an app that is as modular as possible, with reusable UI components. D-15 to D-20 are Claude's translation of that request into rules.

- **D-15:** Three layers under `src/app/`: `core/` (app-wide services such as the Supabase client and session), `shared/` (reusable UI components, pipes, helpers) and one folder per feature (catalogue, later account, links, proposals, moderation). Dependencies point one way: features use `shared` and `core`; `shared` and `core` never import a feature.
- **D-16:** Each feature is lazy-loaded where it has its own routes and keeps its pages, components, services and models together. Another feature may use only what its `index.ts` exports, for example the game page showing the link list in Phase 3.
- **D-17:** Shared UI components only display: data comes in through inputs, actions go out through outputs or content projection. They know no services, routes or Supabase. Pages load the data and pass it on.
- **D-18:** Colours, spacing, fonts and radii are design tokens (CSS custom properties) defined in one place. Components use the tokens, never fixed values.
- **D-19:** New components are standalone, with OnPush and signal inputs and outputs. The few existing NgModule components are converted in Phase 1, when they are reworked anyway. — **Reversibility:** costly — every later component follows this pattern
- **D-20:** Basic UI parts (button, filter button, tag, tile frame, input field, loading/empty/error message) start in `shared/ui/`. Anything else stays in its feature until a second feature needs it, then moves to `shared`. No component is built for a use that is not planned.

### Seed data (decided by the user during planning, 2026-12-27)
- **D-21:** Call of Duty: Warzone uses the Wikidata entry Q87416343 (the original 2020 game), shown as "Call of Duty: Warzone".
- **D-22:** Extra genres: Fortnite: Sandbox; World of Warcraft: RPG; Elden Ring: Action; Baldur's Gate 3: Strategy; Minecraft: Adventure; Stardew Valley: RPG; Factorio: Strategy; Zelda: Action, RPG; Hollow Knight: Action, Adventure; Rocket League: Racing. The other five games have none.
- **D-23:** Platform corrections to Wikidata: League of Legends is PC only; Age of Empires IV is PC, PlayStation and Xbox; Stardew Valley is on all five platform groups. The full reviewed table is in `01-RESEARCH.md` under "Seed Data".

### Claude's Discretion
- **Enforcing the import rules:** the project has no linter. The planner decides whether an automatic check of D-15 and D-16 is worth adding.
- **App shell (settled during planning):** `app.*` and `not-found/` form the shell. It is no feature and has no `index.ts`; it may import `core`, `shared` and the `index.ts` of features. `core`, `shared` and features never import from it. The automatic check covers this.
- **Platform grouping:** not discussed. Wikidata lists up to 27 platforms per game (Minecraft), too many for buttons. Suggested: map to a short list as for genres (e.g. PC, PlayStation, Xbox, Nintendo, Mobile).
- **Game page before links exist (Phase 3), and the form of its address:** the user chose not to discuss this. A readable name in the address is suggested.
- **Supabase region:** not discussed. Suggest a European region and confirm with the user when the project is created, as it is hard to change later.
- **Web server in the image and the way environment settings reach the build.**
- Colours, fonts and symbols are decided in `/gsd-ui-phase 1`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope
- `.planning/ROADMAP.md` (Phase 1) — goal and success criteria, updated for Wikidata
- `.planning/REQUIREMENTS.md` — UI-01, CAT-01, CAT-02, CAT-04, CAT-07, PRP-05, REL-01
- `.planning/PROJECT.md` — constraints and key decisions

### Technical guidance (ignore the IGDB parts)
- `.planning/research/STACK.md` — Supabase, CLI and Angular versions and practices
- `.planning/research/ARCHITECTURE.md` — components, schema and access rules
- `.planning/research/PITFALLS.md` — grants, RLS and key handling

No external specs or ADRs were referenced by the user.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/app/view/home/`, `src/app/view/game/`, `src/app/view/game-detail/`: existing list, tile and detail components to rework
- `src/app/shared/name-filter.pipe.ts`: name search, active from two characters; does not cover filters or address state
- `src/app/shared/button/`: empty generated stub, not exported; becomes the shared button (D-20)
- `src/app/page-not-found/`: exists, but its template is empty

### Established Patterns
- NgModules with `standalone: false` (replaced by D-19), lazy-loaded feature modules, SCSS per component, Karma/Jasmine tests
- Existing components are marked `ChangeDetectionStrategy.Eager`; new ones default to OnPush, so async data belongs in signals or `resource()`
- `angular.json` limits component styles to 2 kB (warning) and 4 kB (error), relevant for the new design

### Integration Points
- `src/app/view/game.service.ts`: synchronous, on mock data; becomes the async Supabase-backed service. `remove` has a `splice` bug
- `src/app/view/view-routing.module.ts`: `category` is declared after `:id` and is unreachable
- `src/app/view/game.ts`: `link` holds a website and `genre` is a single value; the model changes with D-08 and D-09
- `src/app/app.component.html`: toolbar still has the Angular logo and generic Twitter and YouTube links
- `src/environments/`: place for the Supabase address and publishable key

</code_context>

<specifics>
## Specific Ideas

**Wikidata check on 2026-12-27** (public query service, no key):
- All 15 starting games were found with genres and platforms.
- Labels are often stored only under the language code `mul`. Queries that read only `en` silently lose names and platforms.
- Genres are fine-grained and include themes ("dark fantasy video game", "science fiction video game"), hence D-09.
- The data needs review before it becomes seed data: Stardew Valley returned the same long platform list as Minecraft, which looks wrong.
- Entries also carry the IGDB identifier (property P5794), useful for the later IGDB provider. It can hold several values.
- The query service answered with `access-control-allow-origin: *`, so Phase 5 may not need an Edge Function just to search.

</specifics>

<deferred>
## Deferred Ideas

- IGDB as a second game list provider, which could also supply covers (needs a Twitch account with 2FA). Raised by the user for later.

</deferred>

---

*Phase: 1-Public Game Catalogue*
*Context gathered: 2026-12-27*
