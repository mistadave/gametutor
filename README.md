# Gametutor

[![CI](https://github.com/mistadave/gametutor/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/mistadave/gametutor/actions/workflows/ci.yml)


A game tutorial portal for a small group of friends. Games are shown as tiles, and every game has its
own page with links to tutorials. Members add and upvote the links under their pseudonym; anyone can
browse them and filter them by type and language. Members can propose a missing game and report a bad
link. The admin decides about both in one queue and can hide a game. Accounts are by invitation only.
What changed in each version is in [CHANGELOG.md](CHANGELOG.md).

The frontend is Angular 22. Supabase holds the database, the accounts and the access rules. There is
no hosted version yet: everything below runs on your own machine.

## Try it locally in Docker

You need Docker and Node 22 or newer.

1. Get the packages, start the backend, then the portal:

```bash
npm ci
npx supabase start
docker compose up --build --detach --wait
```

The first start downloads the images and takes a while. The portal is then at http://localhost:8080,
with 15 games, no accounts and no links.

2. Create accounts to try it with:

```bash
npm run demo
```

This makes an admin, a member, a suspended member and an open invite, all at `example.com`, and prints
their addresses, one password for all and the invite link. The password is new with every run.

It also adds a few example links to Elden Ring and Hollow Knight, of several types and languages.
One of them the admin has removed with a reason, and one belongs to the suspended member. They lead to
`example.com`, so there is no real tutorial behind them.

3. Sign in at http://localhost:8080/sign-in.
   - As the member, open a game, add a link and filter the links. Under "My links" you find your own
     ones, where you can change and delete them, and read why one was removed.
   - As the admin, remove a link on the page of its game with a reason, and restore it under "Removed
     links" further down. Open "Members" to invite, suspend and reinstate. No email is ever sent, so
     you can invite made-up addresses too. Open an invite link in a private window, otherwise you are
     still signed in as the admin.

For your own account instead of the demo ones, see [Create the admin](#create-the-admin).

Stop both. The games, links and accounts are kept for the next start:

```bash
docker compose down
npx supabase stop
```

### If something does not work

| What you see | What helps |
|--------------|------------|
| Creating a link says that the server is not responding, often after a restart of the computer | `npx supabase stop`, then `npx supabase start` |
| The portal shows an old version | `docker compose up --build --detach --wait` again |
| "Games can't be loaded" | `npx supabase status` shows whether the backend runs |
| A port is in use | The portal needs 8080 and Supabase 54321 to 54329 |
| You want to start over | `npx supabase db reset` deletes **all** local data, also every account. Run `npm run backup` first to keep it |

### From another device

The browser talks to the backend itself, so the backend address must be one the browser can reach. The default, `http://127.0.0.1:54321`, only works on this machine. The portal itself also answers on this machine only. To open it from another device, publish it with `PORTAL_BIND=0.0.0.0`, give this machine's LAN address and open the portal under the same address:

```bash
PORTAL_BIND=0.0.0.0 SUPABASE_URL=http://<LAN address>:54321 docker compose up --build --detach --wait
```

## Develop

The backend stays in Docker, and the frontend runs with a server that reloads the page after every
change:

```bash
npx supabase start
npm start
```

Open http://localhost:4200. It uses the same database as the portal on port 8080, so the demo accounts
work here too. Printed links begin with `http://localhost:8080`: replace that with
`http://localhost:4200`.

| You changed | Then |
|-------------|------|
| `src/` | Nothing, the page reloads |
| `supabase/functions/` | `docker restart supabase_edge_runtime_gametutor` |
| `supabase/config.jsonc`, or added a function | `npx supabase stop`, then `npx supabase start` (keeps the data) |
| The database | See below |

A change to the database is a new file in `supabase/migrations/`; files that are already there stay
as they are. This keeps the data:

```bash
npx supabase migration new <name>
# write the SQL into the new file, then apply it
npx supabase db push
npx supabase test db
npx supabase gen types --lang=typescript > src/app/core/database.types.ts
```

The code is split into features (`src/app/catalogue`, `links`, `proposals`, `reports`, `account`,
`members`, `legal`), shared interface parts (`src/app/shared`) and `src/app/core`. This command checks the rules between them:

```bash
node scripts/check-architecture.mjs
```

### Versions

The version follows [Semantic Versioning](https://semver.org) and is `0.x` until the public release,
which will be 1.0.0. New features raise the middle number, fixes alone the last one. Every version has
an entry in [CHANGELOG.md](CHANGELOG.md), committed together with the new number:

```bash
npm version minor --no-git-tag-version   # or patch
```

## Create the admin

Accounts are by invitation, and only the admin invites. There is one admin: you. No screen makes
one, a command does. It works on the local stack only.

1. Start the portal as described in [Try it locally in Docker](#try-it-locally-in-docker).

2. Make your link, with your own address:

```bash
npm run admin -- you@example.com
```

3. Open the printed link, accept the invitation, choose a password and a pseudonym and accept the
   user guidelines. You are signed in, and "Members" in the header is where you invite others.

The link works once and for 24 hours. No email is sent. It opens the portal on port 8080; for
`ng serve` replace its beginning with `http://localhost:4200`.

- **Forgotten password:** run the same command again. It prints a link that sets a new password.
- **Mistyped address:** that made an admin invite for the wrong address, marked "Admin" under
  "Members" → "Open invites". Run the command again with the right one, join, then remove the wrong
  entry there.
- **An existing member:** for an address whose account is not an admin, the command stops and changes
  nothing. To make that person a second admin on purpose, add `--promote`:
  `npm run admin -- friend@example.com --promote`. No command or screen takes the role away again.

## Notifications to a chat channel

A separate worker tells the admin about new link reports and game proposals in a Discord channel. It
is optional, and the admin queue (`/admin/queue`) works without it. A message holds a fixed text and
the address of the queue, nothing a member wrote.

Use a private channel for the moderators and create an incoming webhook for it. The worker reads these
settings:

| Setting | What it is |
|---------|------------|
| `NOTIFY_SUPABASE_URL` | The backend as the worker reaches it. With Docker and the local stack: `http://host.docker.internal:54321`. `http` works for this machine only, any other backend needs `https` |
| `SUPABASE_SERVICE_ROLE_KEY` | The secret key of the backend (`sb_secret_...`). It opens all data |
| `DISCORD_WEBHOOK_URL` | `https://discord.com/api/webhooks/<id>/<token>`. Whoever has it can post to the channel |
| `GAMETUTOR_PORTAL_URL` | The address the admin opens the portal at, without a path |
| `NOTIFICATION_POLL_INTERVAL_SECONDS` | Optional, 30 by default, from 5 to 3600 |

The key and the webhook are secrets. Keep them on the machine of the worker only: in its environment,
or in the `.env` file next to `compose.yaml` that only your own user can read. The portal container
does not get them, and they never belong in `config.json` or a build.

With the migrations applied and the settings in place:

```bash
docker compose --profile admin-notifications up --build --detach admin-notifications
docker compose --profile admin-notifications logs --follow admin-notifications
```

Stop it with the command below. This also is the way back: the portal, the queue and the waiting
notifications stay as they are, and messages that were sent are not sent again.

```bash
docker compose --profile admin-notifications stop admin-notifications
```

With the portal on a web host, run the worker on any other machine, with Docker as above or with
Node 22. Without Docker the backend is given as `SUPABASE_URL` instead of `NOTIFY_SUPABASE_URL`: run
`npm ci`, then `npm run notify:admin -- --loop` under a service manager. Without `--loop` it sends one
batch of at most 10 messages, for a scheduler.

How delivery behaves:

- While Discord or the database is not reachable, notifications wait and go out at a later poll. The
  time between attempts grows to an hour; after 50 attempts, about two days, one is given up.
- When Discord asks for a pause, the loop sends nothing until it is over.
- When Discord refuses the webhook (deleted or wrong), that notification is marked as failed and the
  worker claims nothing more. Correct `DISCORD_WEBHOOK_URL` and run the `up` command again; with
  `npm run`, restart the process.
- A failed notification is not sent again. Its report or proposal is still in the queue.
- A message can arrive twice, when the worker stops after Discord took it and before that was recorded.

## Tests

```bash
# pages and logic of the portal, in headless Chrome
npm run test:ci

# what the invite function accepts
node --test supabase/functions/invite-member/logic.test.ts

# access rules, pseudonyms and the starting games, in the database
npx supabase test db

# tutorial links, reports, game proposals, hidden games, invite links, the invite function, the admin
# and demo accounts, notifications, backup and restore, and in a real browser: joining, signing in,
# inviting, handling tutorial links, the admin queue and hiding a game
npm run build
npm run test:stack
```

- The unit tests and the tests of `test:stack` in a browser need Chrome or Chromium (`CHROME_BIN`).
- `test db` needs the local stack running (`npx supabase start`).
- `test:stack` needs the running stack, Docker and a build. It adds accounts at `example.com` to your
  local database and deletes them again. Its restore test starts a second, temporary stack on the
  ports 56320 to 56329 and 8084, and leaves your data alone.

The end-to-end check of the running portal (the check for secret keys reads the build in `dist/`):

```bash
npm run build
bash scripts/smoke.sh http://localhost:8080
```

### By hand: reports, the admin queue and hidden games

What the tests do not judge. Make the demo accounts (`npm run demo`) and use the keyboard only (Tab,
Shift+Tab, Enter, Space, the arrow keys and Escape). Go through the list once in a window 320 pixels
wide and once at 200% zoom, with a long link title and a long note, for example one word of 80
letters.

- [ ] Member: "Report link" on a tutorial row opens the form with the focus on "Reason". Sending
      without a reason says "Choose a reason." and keeps the focus there.
- [ ] Member: Escape and "Close report form" give the focus back to "Report link".
- [ ] Member: with the browser offline (developer tools, "Network"), sending keeps reason and note and
      says "Your report couldn't be sent. Try again."
- [ ] Member: online again, the form says "Sending report…" and cannot be sent twice. After success
      it closes, "Report sent." is announced and the focus is back on "Report link".
- [ ] Admin: "Admin queue" shows "Open reports", "Pending game proposals" and the total of both.
- [ ] Admin: with the request `admin_open_link_reports` blocked in the developer tools, the proposals
      still work, the total is said to be unavailable, and "Reload reports" brings the list back after
      unblocking. The same the other way round with `admin_pending_game_proposals`.
- [ ] Admin: "Dismiss report", "Remove link" (needs a reason), "Approve" and "Reject" (needs a reason)
      announce the result once, update the total and move the focus to the next action, after the last
      row to the heading of the section. Cancelling gives the focus back to the button.
- [ ] Admin: long titles and notes wrap, and nothing scrolls sideways.
- [ ] Admin: "Hide game" asks first; "Keep game visible" and Escape give the focus back. After hiding,
      "Hidden from the public catalogue" is shown, "Game hidden." is announced and the focus is on
      "Show game". "Back to games" returns to the view you came from.
- [ ] Admin: under "Visibility", "Hidden games" lists the game; "Show game" brings it back with its
      links and upvotes.
- [ ] Visitor: the address of a hidden game says "Game not found".
- [ ] Only with your own webhook, it sends real messages: a new report and a new proposal appear in
      the channel with a link to the queue. Starting the worker also sends everything that still waits.

## Put the portal on a web server

The portal is static files plus the Supabase project that holds the games. Either way below needs the address of that project and its publishable key (`sb_publishable_...`). Both are public. Never put a secret key or the database password anywhere near the portal.

### Web host

For an ordinary web host with Apache. The portal must be at the root of a domain with HTTPS (not in a subfolder), and the host must allow rewrite rules in `.htaccess` files.

1. Build: `npm ci && npm run build`
2. In `dist/gametutor/config.json`, replace the three values with your own: the two of the backend, and `privacyContact`, the contact shown in the privacy notice (no quotes, no backslashes, no `$`). Until it is set, the notice shows a placeholder. Every build writes the local values and an empty contact back.
3. Upload everything in `dist/gametutor/`, including `.htaccess`. Its name starts with a dot, so many file programs hide it. Without it, links such as `/games/elden-ring` do not open.

To try the Apache rules on your own machine, with the local stack running:

```bash
npm run build
docker compose --profile webhost up --detach --wait webhost
bash scripts/smoke.sh http://localhost:8081
docker compose --profile webhost rm --stop --force webhost
```

### Docker server

The server needs Docker and a copy of this repository. `compose.yaml` takes three variables. `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` name the backend; without them it points at a local stack. `PRIVACY_CONTACT` is the contact shown in the privacy notice (no quotes, no backslashes, no `$`); until it is set, the notice shows a placeholder. All three can go into a `.env` file next to `compose.yaml`. Git ignores that file, so it is the place for the contact.

```bash
SUPABASE_URL=https://<project>.supabase.co \
SUPABASE_PUBLISHABLE_KEY=<publishable key> \
docker compose up --build --detach --wait
```

The container serves plain HTTP on port 8080, published on `127.0.0.1` only. Put a reverse proxy with HTTPS on the same server in front of it. Leave `PORTAL_BIND` unset here: `0.0.0.0` would open port 8080 to the internet, and a `ufw` rule does not close a port that Docker publishes.

### Check the result

From any machine with a copy of this repository, Node 22 and Chrome or Chromium (`CHROME_BIN`):

```bash
bash scripts/smoke.sh https://<your domain>
```

Every line must say `PASS`. It checks direct links, response headers, the backend address, that visitors can read but not add games, that sign-up is closed, and that the pages for the games, the guidelines, the privacy notice, signing in, joining, members and "My links" show what a visitor should see. Before the check for secret keys it needs a build (`npm ci && npm run build`).

## Settings of the hosted project

**Not tried yet:** no hosted project exists. This list comes from the documentation and from the
local settings in `supabase/config.jsonc`, which do not reach a hosted project by themselves. Do all
of it before the first real invite.

- [ ] 1. Sign-up off, anonymous sign-ins off.
- [ ] 2. Expiry of the email one-time code: 86400 seconds (24 hours).
- [ ] 3. Minimum password length 10; "Secure password change" off.
- [ ] 4. "Send Email" hook on, as the Postgres function `private.refuse_email`. Without it anybody can
      break an open invite or recovery link.
- [ ] 5. Asymmetric signing keys for the tokens (the invite function needs them).
- [ ] 6. Deploy the functions `invite-member` and `game-proposals`.
- [ ] 7. Check two things there again:
      - A request for a password reset of a known address is refused, and a link that was open for
        this address still works afterwards. Use a test address. The request:
        ```bash
        curl -i "https://<project>.supabase.co/auth/v1/recover" \
          -H "apikey: <publishable key>" -H 'Content-Type: application/json' \
          --data '{"email":"<test address>"}'
        ```
        The answer must say "This portal sends no email".
      - Visitors can call three functions only, which read the links, count and rank them. This query,
        in the SQL editor, must return exactly `game_link_rankings`, `game_links` and `link_counts`,
        all in `public`:
        ```sql
        select n.nspname, p.proname
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute')
        order by 1, 2;
        ```
- [ ] 8. Limits per IP address for sign-in, link and code requests are on. The local server enforces none.
- [ ] 9. The commands `admin`, `backup` and `restore` know only the local stack. They have to be
      extended before the release (Phase 99).

## Back up and restore

With the local stack running:

```bash
# save games, links and accounts to backups/<date and time>.sql
npm run backup

# replace games, links and accounts with those of a file
npm run restore -- backups/<date and time>.sql
```

A backup holds the games, the tutorial links and the accounts: email addresses, password hashes,
pseudonyms, the admin role and suspensions with their reasons. The links are saved with their authors,
removed ones too, with the reasons of their removal. Hidden games stay hidden, with their links and
votes, and the game proposals and link reports are saved with their decisions and notes. Sessions and
invite or recovery links are not in it, and neither is the database structure, which comes from
`supabase/migrations/`. So restore with the same or a newer version of this repository. A backup of an
older version has only what that version knew: one from before reports and hidden games brings back
every game as public and no reports.

Chat notifications that are still waiting are not saved either, and a restore drops those of the
running portal, so nothing is sent to the channel again or later. The reports and proposals themselves
are restored: what is still open is in the admin queue (`/admin/queue`).

The file is not encrypted. It can be read only by your own user and is ignored by Git and Docker.
Copy it to a private place outside this computer, and never send it by chat or email.

A restore **replaces** all games, links and accounts: what was added after the backup is gone. It asks
you to type `restore` first. Afterwards everybody signs in again with the password of that time, and
open invite and recovery links no longer work. A file that is cut off or not a backup changes nothing.

Both commands work on the local stack only. Backing up a hosted database comes with the release.

To check that a backup really restores, on a second, temporary stack that leaves your data alone
(needs the ports 56320 to 56329 and 8084):

```bash
node --test tests/integration/restore.test.mjs
```

## Angular Tutorial

* [Best Practice Organize](https://medium.com/dev-jam/5-tips-best-practices-to-organize-your-angular-project-e900db08702e)
* [Managing Local Storage](https://blog.briebug.com/blog/managing-local-storage-in-angular)

## Upgrade npm packages

For simple upgrade management of npm packages, install npm-check-updates.

```bash
npm install -g npm-check-updates
```

Commands to use with npm-check-updates

```bash
# list packages versions
ncu

# interactive update
ncu -i
```
