# Roadmap: Gametutor

## Overview

Gametutor starts as a small Angular app on mock data. Phase 1 builds a real game catalogue that runs locally and in Docker, in the gaming-inspired look that every later page reuses. Phase 2 lets friends join by personal invite, with the guidelines, privacy notice and backup in place before the first real member arrives. Phases 3 and 4 build the core value: members add tutorial links, and upvotes bring the best ones to the top. Phase 5 lets members propose missing games from Wikidata. Phase 6 gives members a way to report bad links, and the admin one place to handle reports and proposals. Phase 7 makes the games page slimmer. Phase 99 publishes the portal. It needs only Phase 1 and is deferred until the user is ready to publish, hence the number 99; real invites (Phase 2) work for friends only once it is done.

Each phase delivers something people can use, from database to screen. Permissions are enforced in the database in the same phase as the feature they protect. Admin tools ship with the feature they serve: link removal comes with links, proposal approval with proposals.

The app is modular in every phase. Phase 1 creates the shared UI components and design tokens; later phases reuse and extend them, and each adds its feature as a self-contained module. The rules are D-15 to D-20 in `.planning/phases/01-public-game-catalogue/01-CONTEXT.md` and bind the plans of all phases.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Public Game Catalogue** - Anyone can browse, search and filter real games, in the new gaming design (completed 2026-12-27)
- [x] **Phase 2: Members by Invitation** - Friends join through a personal invite and sign in under a pseudonym (completed 2026-12-28)
- [x] **Phase 3: Tutorial Links** - Members add and manage links, visitors filter them, the admin can remove them (completed 2026-12-29)
- [x] **Phase 4: Upvotes and Ranking** - The most useful links and most active games come first (completed 2026-12-29)
- [x] **Phase 5: Game Proposals** - Members propose missing games from Wikidata and the admin decides (completed 2026-12-30)
- [x] **Phase 6: Reports and Admin Queue** - Members report bad links and the admin handles everything open in one place (completed 2026-12-30)
- [x] **Phase 7: UI Refinement** - Search, filters and sorting take one line, so the games come first (completed 2026-12-30)
- [ ] **Phase 99: Public Release** - The portal opens at a public address; deferred until the user is ready to publish

## Phase Details

### Phase 1: Public Game Catalogue
**Goal:** As a visitor, I want to browse, search and open the group's games online, so that I can find the game I need help with.
**Mode:** mvp
**Depends on**: Nothing (first phase)
**Requirements**: UI-01, CAT-01, CAT-02, CAT-04, CAT-07, PRP-05
**Success Criteria** (what must be TRUE):
  1. Visitor can open the portal from its Docker image, without an account, and see the approved games as designed tiles with name, genre and platforms
  2. Visitor can narrow the tiles by name, platform and genre
  3. Visitor can open a game's page showing its name, platforms and genre, and the same page opens again on reload or from a shared direct link
  4. Every page, including the not-found page, has the same gaming-inspired look, matching the design the user approved for this phase
  5. Visitor sees Wikidata credited as the data source and can follow a link from a game's page to that game on Wikidata
  6. Buttons, filter buttons, tiles, tags, input fields and loading, empty and error messages each exist once as a shared component, and every page uses these instead of its own copy
**Plans:** 11/11 plans complete

Plans:
**Wave 1**
- [x] 01-01-PLAN.md — Walking skeleton: the 15 real games from the Supabase database in the browser

**Wave 2** *(after Wave 1, four plans in parallel)*
- [x] 01-02-PLAN.md — Docker image, smoke test, and proof that strangers can only read approved games
- [x] 01-03-PLAN.md — An address for every game; typed and tested game data
- [x] 01-04-PLAN.md — Colours, fonts and symbols of the approved gaming look
- [x] 01-05-PLAN.md — App without modules, page titles, not-found page

**Wave 3** *(after Wave 2, four plans in parallel)*
- [x] 01-06-PLAN.md — Header and footer with the Wikidata credit, keyboard navigation
- [x] 01-07-PLAN.md — Shared button and message box, designed not-found page
- [x] 01-08-PLAN.md — Designed tiles with genre colour, symbol and platform tags
- [x] 01-09-PLAN.md — Old app removed, module rules checked automatically

**Wave 4** *(after Wave 3, two plans in parallel)*
- [x] 01-10-PLAN.md — Loading and failure messages, search, genre and platform filters, kept in the address
- [x] 01-11-PLAN.md — Game page with Wikidata link; direct links on an Apache web host and in Docker

**UI hint**: yes

### Phase 2: Members by Invitation
**Goal:** As a friend of the group, I want to join through a personal invite, so that I can take part under my own pseudonym.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: ACC-01, ACC-02, ACC-03, ACC-04, ACC-05, ACC-06, MOD-01, REL-02, REL-03
**Success Criteria** (what must be TRUE):
  1. Admin can create an invite link for an email address and copy it; the invitee opens it, sets a password and an unused pseudonym, and is signed in. Without an invite nobody can get an account
  2. Member is still signed in after closing and reopening the browser, can sign out, and can set a new password through a recovery link the admin created
  3. Visitor can read the user guidelines and the privacy notice without an account, and a new member is asked to accept the guidelines before contributing
  4. Admin can see the member list and suspend or reinstate a member; a suspended member can still browse and sees that they cannot contribute
  5. Admin can restore a backup and find the games and member accounts as they were, with members able to sign in
**Plans:** 14/14 plans complete

Plans:
**Wave 1**
- [x] 02-01-PLAN.md — Tracer: a command creates the admin's link and the join page accepts it

**Wave 2** *(after Wave 1)*
- [x] 02-02-PLAN.md — Access rules, pseudonyms and links tested against strangers; check for secret keys

**Wave 3** *(after Wave 2)*
- [x] 02-03-PLAN.md — User guidelines and privacy notice for everyone, with a contact setting

**Wave 4** *(after Wave 3, two plans without shared files)*
- [x] 02-04-PLAN.md — Backup and restore commands, proven up to a member signing in again
- [x] 02-05-PLAN.md — Shared form parts: text field, checkbox, button states, messages, time limit

**Wave 5** *(after Wave 4, two plans without shared files)*
- [x] 02-06-PLAN.md — The invitee joins with password, pseudonym and accepted guidelines
- [x] 02-07-PLAN.md — The portal knows who is signed in; a rejected sign-in never hides the games

**Wave 6** *(after Wave 5)*
- [x] 02-08-PLAN.md — Sign-in, staying signed in, sign-out; header and suspended notice

**Wave 7** *(after Wave 6, two plans without shared files)*
- [x] 02-09-PLAN.md — Account page with pseudonym change; protected addresses explain themselves
- [x] 02-10-PLAN.md — Links, member list, suspension and removal for the admin only, in database and Edge Function

**Wave 8** *(after Wave 7)*
- [x] 02-11-PLAN.md — Interrupted joining, and a new password through a recovery link

**Wave 9** *(after Waves 7 and 8)*
- [x] 02-12-PLAN.md — The admin invites a friend in the app and copies the link

**Wave 10** *(after Wave 9)*
- [x] 02-13-PLAN.md — Member list: renew, recover, remove invites, suspend and reinstate

**Wave 11** *(after Waves 4 and 10)*
- [x] 02-14-PLAN.md — Automatic checks, instructions for the admin, full run in both hosting variants

**UI hint**: yes

### Phase 3: Tutorial Links
**Goal:** As a member, I want to add and manage tutorial links for a game, so that everyone can find useful material about it.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: LNK-01, LNK-02, LNK-03, LNK-04, LNK-05, LNK-06, LNK-07, LNK-08, LNK-09, LNK-10, CAT-03, MOD-04
**Success Criteria** (what must be TRUE):
  1. Member can add a link with URL, title, type and language, plus optional tags and description; a YouTube title is filled in and can be changed. Visitors then see the link with all its details and the member's pseudonym, and the game's tile counts it
  2. An address that is not http or https is rejected, and a URL already listed for that game leads to the existing link. Visitors, suspended members and members who have not accepted the guidelines cannot add links
  3. Visitor can filter a game's links by type and by language
  4. Member can see all their own links on "My links", edit everything except the URL, and delete them; they cannot change anyone else's links
  5. Admin can remove any link with a reason and restore it; a removed link disappears for visitors, and its author sees the reason on "My links"
**Plans:** 14/14 plans complete

Plans:
**Wave 1**
- [x] 03-01-PLAN.md — Tracer, first half: links in the database; the rules, tested against strangers

**Wave 2** *(after Wave 1)*
- [x] 03-02-PLAN.md — Tracer, second half: a member's link stands on the game's page for every visitor

**Wave 3** *(after Wave 2, two plans without shared files)*
- [x] 03-03-PLAN.md — A member adds a link in a dialog; everybody else reads why they cannot
- [x] 03-04-PLAN.md — The complete link row; a stale sign-in never hides the links

**Wave 4** *(after Wave 3)*
- [x] 03-05-PLAN.md — The complete form: tags, description, clear errors, and the way to a link that is already listed

**Wave 5** *(after Wave 4)*
- [x] 03-06-PLAN.md — YouTube titles of videos and playlists fill themselves in; tags in use are suggested

**Wave 6** *(after Wave 5, two plans without shared files)*
- [x] 03-07-PLAN.md — Filters by type and language, kept in the address
- [x] 03-08-PLAN.md — "My links": all own links on one page; only the author can change them

**Wave 7** *(after Wave 6)*
- [x] 03-09-PLAN.md — "My links" names game and removal reason, and is one click away in the header

**Wave 8** *(after Wave 7)*
- [x] 03-10-PLAN.md — Edit and delete own links

**Wave 9** *(after Wave 8)*
- [x] 03-11-PLAN.md — The admin removes links with a reason and restores them

**Wave 10** *(after Wave 9, two plans without shared files)*
- [x] 03-12-PLAN.md — Link count on every tile
- [x] 03-13-PLAN.md — Guidelines and privacy notice in version 2

**Wave 11** *(after Wave 10)*
- [x] 03-14-PLAN.md — Links in demo data, backup and restore; version 0.3.0, full run in both hosting variants

**UI hint**: yes

### Phase 4: Upvotes and Ranking
**Goal:** As a member, I want to upvote the links that helped me, so that the most useful ones come first for everyone.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: VOT-01, VOT-02, VOT-03, CAT-05, CAT-06, ACC-07
**Success Criteria** (what must be TRUE):
  1. Member can upvote a link once and take the upvote back, and everyone sees the new count; members cannot upvote their own links
  2. Visitor sees a game's links sorted by upvotes, with the newest first on ties
  3. Visitor can sort games by popular (total upvotes on their links) and by trending (recent upvotes and new links)
  4. After a member's account is deleted, their links are still listed as posted by "former member", and their upvotes no longer count
**Plans:** 3/3 plans complete
**Wave 1**
- [x] 04-01-PLAN.md · Cast and withdraw a vote from a game page

**Wave 2**
- [x] 04-02-PLAN.md · Sort the catalogue by Popular and Trending

**Wave 3**
- [x] 04-03-PLAN.md · Verify lifecycle, backup and browser behavior
**UI hint**: yes

### Phase 5: Game Proposals
**Goal:** As a member, I want to find a missing game and propose it, so that the group can collect tutorials for it.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: PRP-01, PRP-02, PRP-03, PRP-04
**Success Criteria** (what must be TRUE):
  1. Member can search Wikidata for a missing game and propose it; name, genre and platforms are taken over without typing
  2. Member sees in the search results when a game is already in the catalogue, already proposed or previously rejected, and cannot propose it again
  3. Admin can approve a proposal, and only then does the game appear in the public catalogue, or reject it, which requires a reason
  4. Member can see the status of each of their proposals, including the reason for a rejection
**Plans:** 6/6 plans complete
**Wave 1**
- [x] 05-01-PLAN.md · Store a pending proposal and reserve its Wikidata ID

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 05-02-PLAN.md · Search Wikidata and submit trusted metadata

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 05-03-PLAN.md · Let a member find a game and submit it from the portal

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 05-04-PLAN.md · Decide proposals and expose member history in the database

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 05-05-PLAN.md · Show proposal history and give admins a review screen

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 05-06-PLAN.md · Verify the proposal lifecycle and local backups
**UI hint**: yes

### Phase 6: Reports and Admin Queue
**Goal:** As a member, I want to report bad links to the admin, so that the portal stays useful and follows our guidelines.
**Mode:** mvp
**Depends on**: Phase 3, Phase 5
**Requirements**: MOD-02, MOD-03, MOD-05, MOD-06, CAT-08
**Success Criteria** (what must be TRUE):
  1. Member can report a link by choosing a reason (broken, wrong game, spam, breaks guidelines, other) and adding an optional note
  2. Admin sees open reports and pending proposals in one place, with a count that goes down as they are handled
  3. Admin can settle a report from there by removing the link with a reason or by dismissing the report
  4. Admin gets a message in the chosen chat channel when a new report or proposal comes in
  5. Admin can hide a game, which removes it from the public catalogue, and make it visible again with all its links intact
**Plans:** 8/8 plans complete
**Wave 1**
- [x] 06-01-PLAN.md · Prove the member-to-admin report flow

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 06-02-PLAN.md · Resolve reports and verify paginated report access

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 06-03-PLAN.md · Combine reports and proposals in the admin queue
- [x] 06-04-PLAN.md · Enforce game visibility in the database

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 06-05-PLAN.md · Manage hidden games from the catalogue
- [x] 06-06-PLAN.md · Record notification events with reports and proposals

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 06-07-PLAN.md · Deliver queued notifications through the optional Discord worker

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 06-08-PLAN.md · Verify backups, disclosures and full-stack acceptance

**UI hint**: yes

### Phase 7: UI Refinement
**Goal:** As a visitor, I want search, filters and sorting to take little room, so that I see the games at once.
**Mode:** mvp
**Depends on**: Phase 6
**Requirements**: UI-02
**Success Criteria** (what must be TRUE):
  1. Search, genre, platform and sort stand in one line on a wide screen, and the first tiles start in the upper third of a 919px high window
  2. Chosen filters are visible without opening a menu, and each can be removed on its own
  3. Everything works with the keyboard and at 360px width, and shared addresses with filters still work
**Plans:** 1/1 plans executed

Plans:
- [x] 07-01-PLAN.md — Slim filter bar on the games page

**UI hint**: yes

### Phase 99: Public Release
**Goal:** As a visitor, I want to open the portal at a public web address, so that I can use it from anywhere without an account.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: REL-01
**Success Criteria** (what must be TRUE):
  1. Anyone can open the portal at a public https address, without an account, and see the approved games
  2. A direct link to a game opens at the public address, also after a reload
  3. Nobody can change games or create an account through the public address or its backend, and the published files contain no secret key
**Plans:** 0/1 plans executed

Plans:
- [ ] 99-01-PLAN.md — Public release: hosted Supabase project and public address

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7. New phases continue with 8 and come before it. Phase 99 is deferred and runs only when the user decides

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Public Game Catalogue | 11/11 | Complete    | 2026-12-27 |
| 2. Members by Invitation | 14/14 | Complete    | 2026-12-28 |
| 3. Tutorial Links | 14/14 | Complete    | 2026-12-29 |
| 4. Upvotes and Ranking | 3/3 | Complete    | 2026-12-29 |
| 5. Game Proposals | 6/6 | Complete    | 2026-12-30 |
| 6. Reports and Admin Queue | 8/8 | Complete    | 2026-12-30 |
| 7. UI Refinement | 1/1 | Complete    | 2026-12-30 |
| 99. Public Release | 0/1 | Not started | - |
