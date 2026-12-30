# Changelog

All notable changes to Gametutor. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
the versions follow [Semantic Versioning](https://semver.org). Until the public release (1.0.0) the
version stays at 0.x.

## [Unreleased]

## [0.6.0] - 2026-12-30

A slimmer games page.

### Changed

- Search, genre, platform and sorting stand in one line above the games. Genre and platform open as menus, on
  every screen size.
- The chosen genres and platforms stand beside the number of games, and each can be removed on its own.
- The admin switches between public and hidden games beside the heading.

## [0.5.0] - 2026-12-30

Reports, the admin queue and hidden games.

### Added

- Members can report a tutorial link with a reason and an optional note. The link stays listed until the
  admin decides.
- The admin queue shows open reports and pending game proposals on one page. The admin dismisses a report or
  removes its link, which settles all reports of that link.
- The admin can hide a game and show it again. Its links and votes are kept.
- An optional worker (`npm run notify:admin` or the Compose profile `admin-notifications`) tells a Discord
  channel about new reports and proposals. It is off until it is configured (see README).

### Changed

- `/admin/game-proposals` leads to the admin queue at `/admin/queue`.
- The guidelines and the privacy notice describe reports, hidden games and the chat notice.
- The guidelines are version 3, and new members accept that one. Existing members are not asked again.
- `npm run backup` includes reports and hidden games, but no waiting notifications.
- To update an installation, apply the Supabase migrations and rebuild the portal.

## [0.4.0] - 2026-12-30

Upvotes, rankings and game proposals.

### Added

- Members can upvote tutorial links from other members and withdraw their votes.
- The catalogue can sort games by Popular or Trending.
- Members can search Wikidata for missing games, submit proposals and track their status.
- Admins can approve a proposal to add the game to the public catalogue or reject it with a reason the proposer can see.

### Changed

- Tutorial links are sorted by upvotes, with newer links first when votes are tied.
- To update an installation, apply the Supabase migrations and rebuild the portal.

## [0.3.0] - 2026-12-28

Tutorial links.

### Added

- A game's page lists its tutorial links, newest first, with title, website, type, language, tags,
  description and the pseudonym of the member who added it. Anyone can read them and filter them by
  type and language; the filters are kept in the address.
- Members add links with up to five tags and a description. The title of a YouTube video or playlist is
  filled in; for it, the member's browser asks YouTube while the link is added. An address that the game
  has already leads to the existing link.
- "My links" lists a member's own links, to change everything but the address, or to delete them.
- The admin removes a link with a reason and restores it.
- Each game tile shows the number of its links.
- `npm run demo` also makes example links, and `npm run backup` and `npm run restore` include all links.

### Changed

- The user guidelines and the privacy notice are in version 2 and speak of links. Who has joined before
  is not asked to accept them again.
- To update an installation, apply the migrations (`npx supabase db push`) and rebuild the portal. An
  older build cannot let anybody join the updated database.

### Security

- The rules of links are enforced in the database: only members who have joined and are not suspended
  add, change or delete links, and only their own. Only `http` and `https` addresses are accepted.
- Removed links and their reasons are hidden from everybody but their author and the admin. A removed
  address cannot be added to the same game again.

## [0.2.0] - 2026-12-28

Members by invitation.

### Added

- The admin invites people under "Members": the portal makes a link, valid for 24 hours and once, to
  send by chat. No email is sent. Open invites can be renewed or removed.
- Joining with a password, a pseudonym and accepted user guidelines, signing in and out, and an account
  page to change the pseudonym.
- Recovery links from the admin for a forgotten password.
- Suspending a member with a reason that they see, and reinstating them.
- Pages with the user guidelines and the privacy notice. `PRIVACY_CONTACT` sets the contact shown.
- `npm run admin` creates the admin, `npm run backup` and `npm run restore` save and restore games and
  accounts, and `npm run demo` creates accounts to try the portal with. All work on the local stack only.
- Instructions for running and developing the portal locally in Docker, and this changelog.

### Changed

- The version is 0.x until the public release. `package.json` said 1.0.0 before, which was never released.

### Security

- Who may do what is decided in the database, not only in the interface. Sign-up is closed.
- The portal takes no session from the address of a page, so a foreign link cannot switch the account.
- An account can hold at most ten pseudonyms.
- Backups hold no working invite or recovery links.

## [0.1.0] - 2026-12-27

Public game catalogue.

### Added

- 15 games as tiles with genre and platforms, from a Supabase database instead of sample data in the code.
- Search by name and filters for genre and platform, kept in the address so that a view can be shared.
- A page for every game under its own address, with a link to its source at Wikidata.
- The pixel-arcade design with shared components, own fonts, and messages for loading, empty and failed pages.
- A Docker image, support for ordinary Apache web hosts, and a smoke test for a running portal.

### Removed

- The old demo application and its sample data.
