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

Check it from end to end:

```bash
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

Every line must say `PASS`. It checks direct links, response headers, the backend address, that visitors can read but not add games, and that sign-up is closed.

## Database

With the local stack running:

```bash
# rebuild the local database from the migrations (deletes local data)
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
