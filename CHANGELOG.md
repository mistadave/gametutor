# Changelog

All notable changes to Gametutor. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
the versions follow [Semantic Versioning](https://semver.org). Until the public release (1.0.0) the
version stays at 0.x.

## [Unreleased]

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
