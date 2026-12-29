---
phase: 03-tutorial-links
plan: 13
subsystem: legal
tags: [guidelines, privacy, supabase, migration, pgtap, youtube]

requires:
  - phase: 03-tutorial-links
    provides: private.links with its functions (plans 01, 08, 11) and the YouTube title in the add form (plan 05)
  - phase: 02-accounts-by-invitation
    provides: public.join_portal, both legal pages, GUIDELINES_VERSION
provides:
  - public.join_portal accepting version 2 of the guidelines
  - user guidelines and privacy notice in version 2, speaking of links
affects: [03-12 (join tests on the shared stack), 03-14 final check (rebuild of the portal container, README, CHANGELOG)]

actuals:
  tokens: 37152
  basis: touched
  tasks: 1
  commits: 2
plan_head_before: 1846841707e0b11fd875651f4a00046633fa8409
plan_head_after: 4007549f8013a58025fd7435570ea9657ff6f1f0
commits: 2

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - supabase/migrations/20261228180000_guidelines_v2.sql
  modified:
    - src/app/core/guidelines.ts
    - src/app/legal/pages/guidelines-page/guidelines-page.component.html
    - src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts
    - src/app/legal/pages/privacy-page/privacy-page.component.html
    - src/app/legal/pages/privacy-page/privacy-page.component.spec.ts
    - supabase/tests/database/members_access.test.sql
    - supabase/tests/database/members_pseudonym.test.sql
    - scripts/demo.mjs
    - tests/integration/helpers.mjs
    - tests/integration/invite.test.mjs
    - tests/integration/links.test.mjs
    - tests/integration/demo.test.mjs
    - tests/integration/restore.test.mjs

key-decisions:
  - "The privacy notice names, besides the texts of the UI-SPEC, the game a link is listed under and the fingerprint of its address (url_key)"

requirements-completed: [LNK-02, LNK-03, MOD-04]

coverage:
  - id: D1
    description: "A new member accepts version 2; versions 1, 3 and none are refused and store nothing; whoever accepted 1 is not asked again"
    requirement: LNK-02
    verification:
      - kind: integration
        ref: "supabase/tests/database/members_access.test.sql"
        status: pass
      - kind: integration
        ref: "npm run test:stack (48 tests, joining with version 2)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The guidelines say what a link is for, that it is public under the pseudonym, and what the admin can do with it"
    requirement: LNK-03
    verification:
      - kind: unit
        ref: "src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts"
        status: pass
      - kind: automated_ui
        ref: "node scripts/render.mjs /guidelines"
        status: pass
    human_judgment: false
  - id: D3
    description: "The privacy notice names what is stored about a link, who sees it, how long it is kept, and when the browser asks YouTube (D-10, D-16)"
    requirement: MOD-04
    verification:
      - kind: unit
        ref: "src/app/legal/pages/privacy-page/privacy-page.component.spec.ts"
        status: pass
      - kind: automated_ui
        ref: "node scripts/render.mjs /privacy"
        status: pass
    human_judgment: true
    rationale: "The specs show that the sentences are there, not that they are complete, true and understandable to a member. One list item is not from the UI-SPEC."

duration: 7min
completed: 2026-12-28
status: complete
---

# Phase 3 Plan 13: Guidelines and privacy notice in version 2 Summary

**Both legal pages now describe links, including the question to YouTube for a title, and `join_portal` accepts version 2 of the guidelines.**

## Performance

- **Duration:** about 7 min
- **Completed:** 2026-12-28T19:33Z
- **Tasks:** 1
- **Files modified:** 14

## Task Commits

1. **Task 1 (RED):** `00caf98` (test) - 5 database tests and 9 page specs failed
2. **Task 1 (GREEN):** `4007549` (feat) - migration, constant, texts, scripts and integration tests

The database tests and page specs are in the RED commit; app, migration, scripts and integration tests change together in the GREEN commit.

## Migration on the local stack

`npx supabase db push --dry-run`:

```
Target: local stack (127.0.0.1:54322)
DRY RUN: migrations will *not* be pushed to the database.
Would push these migrations:
 • 20261228180000_guidelines_v2.sql
```

`npx supabase db push --yes`:

```
Target: local stack (127.0.0.1:54322)
Applying migration 20261228180000_guidelines_v2.sql...
```

The generated types are unchanged (`diff` against `gen types --lang=typescript` is empty). The rights of `join_portal` are the same before and after: execute for `authenticated` only, `security definer`, empty `search_path`. Compared with the first definition, only the number and `or replace` differ.

## Checks

All `<automated>` commands of the plan passed: no pending migration, no line with the old version in `tests` or `scripts`, database lint and 251 database tests, 977 unit tests, architecture check (0 problems), both pages rendered in the build, 48 stack tests.

## The privacy notice against `private.links`

| Column | In section 3 |
|--------|--------------|
| `author_id` | "the links you add" |
| `url`, `title`, `type`, `language`, `tags`, `description`, `created_at` | named in the first new item |
| `removed_at`, `removal_reason` | "the reason and the time" |
| `game_id`, `url_key` | were missing from the UI-SPEC text; own item added |
| `id` | internal number of the row, says nothing about a person |

Added item: "for each of these links, the game it is listed under and a fingerprint of a simplified form of its address, by which the same address is recognised again". The UI-SPEC asks for this ("If the database stores more about a link than listed, the text names it too").

The other statements were compared with the code: the edit form asks YouTube nothing (its address is empty), a member's deletion removes the row, and the backup includes the `private` schema.

## Deviations from Plan

None - plan executed as written. No local model was used (user decision for this phase).

## Known Stubs

None.

## Next Phase Readiness

- The portal container on port 8080 still sends version 1, so joining there is refused until plan 03-14 rebuilds it.
- The local stack is shared: a checkout without commit `4007549` (the worktree of plan 03-12) now fails in every test that joins, with `guidelines_not_accepted`. It passes again once it has this commit.
- Not checked: the two pages by eye, at 320px or otherwise.

---
*Phase: 03-tutorial-links*
*Completed: 2026-12-28*

## Self-Check: PASSED

Both commits and the migration file were found; the coverage block classifies without errors.
