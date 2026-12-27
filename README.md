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

The browser talks to the backend itself, so the backend address must be one the browser can reach. The default, `http://127.0.0.1:54321`, only works on this machine. To open the portal from another device, give this machine's LAN address and open the portal under the same address:

```bash
SUPABASE_URL=http://<LAN address>:54321 docker compose up --build --detach --wait
```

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
