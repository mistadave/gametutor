# Requirements: Gametutor

**Defined:** 2026-12-27
**Core Value:** For any game in the catalogue, a visitor quickly finds the tutorial links the group considers most useful.

"Visitor" is anyone without an account. "Member" is a signed-in, active account. "Admin" is a member with the admin role.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Accounts

- [x] **ACC-01**: Admin can create a personal invite link for an email address and copy it to send by chat
- [x] **ACC-02**: Invitee can accept the invite by setting a password and a unique pseudonym; there is no other way to get an account
- [x] **ACC-03**: Invitee must accept the user guidelines before first contributing
- [x] **ACC-04**: Member can sign in, stay signed in across browser sessions, and sign out
- [x] **ACC-05**: Admin can create a password recovery link for a member, who can then set a new password
- [x] **ACC-06**: Admin can see the member list and suspend or reinstate a member; a suspended member can read but not contribute
- [x] **ACC-07**: When a member's account is deleted, their links remain, shown as "former member", and their upvotes are removed

### Catalogue

- [x] **CAT-01**: Visitor can see all approved games as designed tiles with name, genre and platforms
- [x] **CAT-02**: Visitor can search games by name
- [x] **CAT-03**: Visitor can see on each tile how many links the game has
- [x] **CAT-04**: Visitor can filter games by platform and genre
- [x] **CAT-05**: Visitor can sort games by popular (total upvotes on the game's links)
- [x] **CAT-06**: Visitor can sort games by trending (recent upvotes and new links on the game)
- [x] **CAT-07**: Visitor can open a game's page showing its name, platforms and genre
- [x] **CAT-08**: Admin can hide a game from the public without losing its links

### Links

- [x] **LNK-01**: Visitor can see a game's links with title, domain, type, language, tags, description, pseudonym and upvote count
- [x] **LNK-02**: Member can add a link to a game with URL, title, type and language, plus optional tags and short description
- [x] **LNK-03**: Member gets the title filled in automatically when adding a YouTube link, and can change it
- [x] **LNK-04**: Member can only submit http or https URLs; anything else is rejected
- [x] **LNK-05**: Member adding a URL already listed for that game is shown the existing link instead of creating a duplicate
- [x] **LNK-06**: Member can edit their own link, except its URL
- [x] **LNK-07**: Member can delete their own link
- [x] **LNK-08**: Visitor can filter a game's links by type
- [x] **LNK-09**: Visitor can filter a game's links by language
- [x] **LNK-10**: Member can see all their own links on a "My links" page, including the reason when the admin removed one

### Voting

- [x] **VOT-01**: Member can upvote a link once; their own links cannot be upvoted
- [x] **VOT-02**: Member can take back their upvote
- [x] **VOT-03**: Visitor sees a game's links sorted by upvotes, newest first on ties

### Proposals

- [x] **PRP-01**: Member can search Wikidata for a missing game and propose it, taking over name, genre and platforms
- [x] **PRP-02**: Member sees when a game is already in the catalogue, already proposed or previously rejected, and cannot propose it again
- [x] **PRP-03**: Admin can approve a proposal, which makes the game public, or reject it with a required reason
- [x] **PRP-04**: Member can see the status of their own proposals, including the rejection reason
- [x] **PRP-05**: Visitor sees Wikidata credited as the data source, with a link to the game on Wikidata

### Moderation

- [x] **MOD-01**: Visitor can read the user guidelines
- [x] **MOD-02**: Member can report a link with a reason (broken, wrong game, spam, breaks guidelines, other) and an optional note
- [x] **MOD-03**: Admin can see open reports and pending proposals in one place, with a count
- [x] **MOD-04**: Admin can remove any link with a reason, and restore it
- [x] **MOD-05**: Admin can dismiss a report
- [x] **MOD-06**: Admin is notified in a chat channel of a new report or proposal

### Design

- [x] **UI-01**: Visitor sees a consistent gaming-inspired visual design on every page
- [x] **UI-02**: Visitor searches, filters and sorts the games in one slim bar above the tiles

### Release

- [ ] **REL-01**: Visitor can use the portal at a public web address, including opening direct links to a game page
- [x] **REL-02**: Visitor can read a privacy notice describing what is stored about members
- [x] **REL-03**: Admin can restore the portal's data from a backup

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Community

- **COM-01**: Member can comment on a link
- **COM-02**: Visitor can see the most recently added links on the home page

### Accounts

- **ACC-08**: Member can reset their password themselves by email (needs an email provider)

### Catalogue

- **CAT-09**: IGDB is available as a second game list provider (needs a Twitch account; could supply covers)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Downvotes | Upvotes plus reporting cover ranking and bad links with a friendlier tone |
| Open registration or access request form | Invitation keeps spam out and needs no email service |
| Bulk import of a game catalogue | Only games the group wants, so upkeep stays low |
| Showing who upvoted a link | Votes stay private |
| Hiding links automatically after reports | In a small group one or two people could hide anything; the admin decides |
| Hosting own articles, files or videos | The portal links to content; hosting adds storage and copyright duties |
| Cover images | Wikidata has none; tiles are designed instead |
| Commercial use | The audience is a private group |
| German or multilingual interface | The interface stays English; links carry their own language |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| ACC-01 | Phase 2 | Complete |
| ACC-02 | Phase 2 | Complete |
| ACC-03 | Phase 2 | Complete |
| ACC-04 | Phase 2 | Complete |
| ACC-05 | Phase 2 | Complete |
| ACC-06 | Phase 2 | Complete |
| ACC-07 | Phase 4 | Complete |
| CAT-01 | Phase 1 | Complete |
| CAT-02 | Phase 1 | Complete |
| CAT-03 | Phase 3 | Complete |
| CAT-04 | Phase 1 | Complete |
| CAT-05 | Phase 4 | Complete |
| CAT-06 | Phase 4 | Complete |
| CAT-07 | Phase 1 | Complete |
| CAT-08 | Phase 6 | Complete |
| LNK-01 | Phase 3 | Complete |
| LNK-02 | Phase 3 | Complete |
| LNK-03 | Phase 3 | Complete |
| LNK-04 | Phase 3 | Complete |
| LNK-05 | Phase 3 | Complete |
| LNK-06 | Phase 3 | Complete |
| LNK-07 | Phase 3 | Complete |
| LNK-08 | Phase 3 | Complete |
| LNK-09 | Phase 3 | Complete |
| LNK-10 | Phase 3 | Complete |
| VOT-01 | Phase 4 | Complete |
| VOT-02 | Phase 4 | Complete |
| VOT-03 | Phase 4 | Complete |
| PRP-01 | Phase 5 | Complete |
| PRP-02 | Phase 5 | Complete |
| PRP-03 | Phase 5 | Complete |
| PRP-04 | Phase 5 | Complete |
| PRP-05 | Phase 1 | Complete |
| MOD-01 | Phase 2 | Complete |
| MOD-02 | Phase 6 | Complete |
| MOD-03 | Phase 6 | Complete |
| MOD-04 | Phase 3 | Complete |
| MOD-05 | Phase 6 | Complete |
| MOD-06 | Phase 6 | Complete |
| UI-01 | Phase 1 | Complete |
| UI-02 | Phase 7 | Complete |
| REL-01 | Phase 99 | Pending |
| REL-02 | Phase 2 | Complete |
| REL-03 | Phase 2 | Complete |

**Coverage:**
- v1 requirements: 44 total
- Mapped to phases: 44
- Unmapped: 0

---
*Requirements defined: 2026-12-27*
*Last updated: 2026-12-27 after Phase 1 discussion*
