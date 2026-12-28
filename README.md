# Gametutor

[![CI](https://github.com/mistadave/gametutor/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/mistadave/gametutor/actions/workflows/ci.yml)


This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 22.3.2.


## Run the whole portal locally

You need Docker and Node 22. The smoke test also needs Chrome or Chromium, named by `CHROME_BIN`.

```bash
npm ci
npx supabase start
docker compose up --build --detach --wait
```

The portal is at http://localhost:8080. The first start downloads the images and takes a while.

Check it from end to end (the check for secret keys reads the build in `dist/`):

```bash
npm run build
bash scripts/smoke.sh http://localhost:8080
```

Stop both:

```bash
docker compose down
npx supabase stop
```

The browser talks to the backend itself, so the backend address must be one the browser can reach. The default, `http://127.0.0.1:54321`, only works on this machine. The portal itself also answers on this machine only. To open it from another device, publish it with `PORTAL_BIND=0.0.0.0`, give this machine's LAN address and open the portal under the same address:

```bash
PORTAL_BIND=0.0.0.0 SUPABASE_URL=http://<LAN address>:54321 docker compose up --build --detach --wait
```

## Create the admin

Accounts are by invitation, and only the admin invites. There is one admin: you. No screen makes
one, a command does. It works on the local stack only.

1. Start the portal:

```bash
npx supabase start
docker compose up --build --detach --wait
```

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

## Tests

```bash
# pages and logic of the portal, in headless Chrome
npm run test:ci

# what the invite function accepts
node --test supabase/functions/invite-member/logic.test.ts

# access rules, pseudonyms and the starting games, in the database
npx supabase test db

# links, the invite function, backup and restore, and joining, signing in and inviting in a real browser
npm run build
npm run test:stack
```

- The unit tests and the tests of `test:stack` in a browser need Chrome or Chromium (`CHROME_BIN`).
- `test db` needs the local stack running (`npx supabase start`).
- `test:stack` needs the running stack, Docker and a build. It adds accounts at `example.com` to your
  local database and deletes them again. Its restore test starts a second, temporary stack on the
  ports 55320 to 55329 and 8084, and leaves your data alone.

The stack does not notice every change by itself:

```bash
# after a change to supabase/config.jsonc, or a new function (this keeps the data)
npx supabase stop
npx supabase start

# after a change to the code of a function
docker restart supabase_edge_runtime_gametutor
```

After a restart of the computer the container that runs the invite function stays down, and every
invite answers 503 ("server not responding"). `npx supabase stop` and then `start` brings it back.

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

Every line must say `PASS`. It checks direct links, response headers, the backend address, that visitors can read but not add games, that sign-up is closed, and that the pages for the games, the guidelines, the privacy notice, signing in, joining and members show what a visitor should see. Before the check for secret keys it needs a build (`npm ci && npm run build`).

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
- [ ] 6. Deploy the function `invite-member`.
- [ ] 7. Check two things there again:
      - A request for a password reset of a known address is refused, and a link that was open for
        this address still works afterwards. Use a test address. The request:
        ```bash
        curl -i "https://<project>.supabase.co/auth/v1/recover" \
          -H "apikey: <publishable key>" -H 'Content-Type: application/json' \
          --data '{"email":"<test address>"}'
        ```
        The answer must say "This portal sends no email".
      - Visitors can call no function. This query, in the SQL editor, must return no row:
        ```sql
        select n.nspname, p.proname
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute');
        ```
- [ ] 8. Limits per IP address for sign-in, link and code requests are on. The local server enforces none.
- [ ] 9. The commands `admin`, `backup` and `restore` know only the local stack. They have to be
      extended before the release (Phase 7).

## Database

With the local stack running:

```bash
# rebuild the local database from the migrations
# deletes all local data, also every account: run "npm run backup" first
npx supabase db reset

# check the access rules and the starting games
npx supabase test db

# regenerate the TypeScript types after a migration changed
npx supabase gen types --lang=typescript > src/app/core/database.types.ts
```

## Back up and restore

With the local stack running:

```bash
# save games and accounts to backups/<date and time>.sql
npm run backup

# replace games and accounts with those of a file
npm run restore -- backups/<date and time>.sql
```

A backup holds the games and the accounts: email addresses, password hashes, pseudonyms, the admin
role and suspensions with their reasons. Sessions and invite or recovery links are not in it, and
neither is the database structure, which comes from `supabase/migrations/`. So restore with the same
or a newer version of this repository.

The file is not encrypted. It can be read only by your own user and is ignored by Git and Docker.
Copy it to a private place outside this computer, and never send it by chat or email.

A restore **replaces** all games and accounts: what was added after the backup is gone. It asks you
to type `restore` first. Afterwards everybody signs in again with the password of that time, and
open links no longer work. A file that is cut off or not a backup changes nothing.

Both commands work on the local stack only. Backing up a hosted database comes with the release.

To check that a backup really restores, on a second, temporary stack that leaves your data alone
(needs the ports 55320 to 55329 and 8084):

```bash
node --test tests/integration/restore.test.mjs
```

## Angular Tutorial

* [Best Practice Organize](https://medium.com/dev-jam/5-tips-best-practices-to-organize-your-angular-project-e900db08702e)
* [Managing Local Storage](https://blog.briebug.com/blog/managing-local-storage-in-angular)

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.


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
