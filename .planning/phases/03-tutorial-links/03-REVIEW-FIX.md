---
phase: 03-tutorial-links
fixed_at: 2026-12-28T20:12:00Z
review_path: .planning/phases/03-tutorial-links/03-REVIEW.md
iteration: 1
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 3: Code Review Fix Report

**Fixed at:** 2026-12-28T20:12:00Z
**Source review:** `03-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 7
- Fixed: 7
- Skipped: 0
- Not in scope: the second part of IN-02 (the text of the `invalid` message)

Each new test was run before its fix and failed, except where noted.

## Fixed Issues

### WR-01: A late "added" answer empties and closes a form that was reopened and edited meanwhile

**Commit:** 55ae6a2
**Applied fix:** `add()` empties and closes the form only if it still holds the object that was sent.
`added` is reported either way.
**Test:** two specs in `link-form-dialog.component.spec.ts`, with and without closing in between.

### WR-02: "Keep link" stays offered while the deletion is already running, and the link is deleted anyway

**Commit:** 369fdb9
**Applied fix:** while the deletion runs, the second button reads "Close" and a `role="status"` line
says "The deletion is on its way and can't be stopped." The line is in the page before it has a text,
so a screen reader reads it. The remove dialog is unchanged, as a removal can be restored.
**New texts:** the label and the sentence above. 03-UI-SPEC.md does not list them yet.
**Test:** `delete-link-dialog.component.spec.ts`. Three existing specs that left the running question
with "Keep link" now use "Close".

### WR-03: "Edit link" right after saving opens the old values, and saving them reverts the change

**Commit:** b847826
**Applied fix:** as proposed: no edit form while the list is older than the last change or is being
read; "Edit link" is `aria-disabled` meanwhile.
**Test:** `my-links-page.component.spec.ts`. An existing spec made its second change through "Edit
link" during a running read; it now deletes a link there.

### IN-01: A late refusal for one link marks the link of the open dialog as gone

**Commit:** b83547a
**Applied fix:** `refused` of the three dialogs carries the id of the link. Both pages mark a link as
gone only if the refusal is about the open dialog's link, or if the whole right is gone. This differs
from the proposed "set `goneId` to that id", which would let a late answer overwrite the mark that
the open dialog's own refusal had set.
**Test:** one spec each for edit and delete on "My links" and for removal in the tutorials section.

### IN-02: The browser checks the trimmed address but sends the untrimmed one

**Commit:** d4941b6
**Applied fix:** the form sends `url.trim()`; the refusal is still compared with the field value.
**Not done:** the wording of "Enter a web address that starts with http:// or https://." stays. It is
given by 03-UI-SPEC.md, and the user decides.
**Test:** `link-form-dialog.component.spec.ts`. A read-only query confirmed that the database trim
keeps a trailing U+FEFF.

### IN-03: `restore` can print FAIL after it has replaced everything

**Commit:** ac4a926
**Applied fix:** before the confirmation, `restore.mjs` stops if `private.links` is missing: "the
database lacks tables of this version, apply the migrations first (npx supabase db push). Nothing was
changed."
**Test:** a new step in `tests/integration/restore.test.mjs`, on its throwaway stack, with a backup
without the links section. Against the unchanged script it replaced the data and then printed
`FAIL: Command failed`.

### IN-04: The test for two members "at the same moment" does not make them overlap

**Commit:** de59f9e
**Applied fix:** the first member's `add_link` stays in an open `psql` transaction (`openSql()` in
`helpers.mjs`). The test waits until the database reports the second call as blocked by that backend,
commits, and expects `listed`.
**Test:** on a throwaway stack with its own project id, `add_link` was replaced by "look up first,
then insert". The new test failed; the old one passed in one of five runs. The stack was removed.

## Verification

All in the isolated worktree (`node_modules` linked from the main checkout), on commit `de59f9e`,
20:09 to 20:12 UTC. The database is the shared local stack, used under its lock.

| Check | Result |
|-------|--------|
| `npm run test:ci` | 1004 of 1004 pass |
| `npm run build` | initial total 332.99 kB |
| `check-architecture.mjs` | 197 files, 0 problems |
| `npm run test:stack` | 49 pass, 0 fail |

Not run: `supabase test db` (no change to the database), `smoke.sh`, CI (needs a push). WR-01 to
WR-03 and IN-01 are about the timing of answers; they are covered by component tests and were not
tried by hand in a browser.

## Note

- Found while fixing, not in the review, fixed afterwards by the orchestrator: if a member pressed
  "Save changes" and typed on, also after discarding and opening the same link again, the late answer
  closed the form and what was typed was lost. `save()` now closes the form only if nothing was typed
  since. Three specs in `link-form-dialog.component.spec.ts`; two of them failed before the fix.
- These fixes belong to phase 3 and the unreleased 0.3.0, so no version or `CHANGELOG.md` entry was
  made.

---

_Fixed: 2026-12-28T20:12:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
