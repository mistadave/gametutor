---
phase: 03-tutorial-links
reviewed: 2026-12-28T19:57:57Z
depth: standard
files_reviewed: 93
files_reviewed_list:
  - scripts/backup.mjs
  - scripts/demo.mjs
  - scripts/restore.mjs
  - scripts/smoke.sh
  - src/app/access-gate.component.spec.ts
  - src/app/app-header.component.html
  - src/app/app-header.component.spec.ts
  - src/app/app.component.spec.ts
  - src/app/app.component.ts
  - src/app/app.routes.ts
  - src/app/catalogue/components/game-tile/game-tile.component.html
  - src/app/catalogue/components/game-tile/game-tile.component.scss
  - src/app/catalogue/components/game-tile/game-tile.component.spec.ts
  - src/app/catalogue/components/game-tile/game-tile.component.ts
  - src/app/catalogue/data/games.api.ts
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts
  - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
  - src/app/catalogue/pages/game-page/game-page.component.html
  - src/app/catalogue/pages/game-page/game-page.component.scss
  - src/app/catalogue/pages/game-page/game-page.component.spec.ts
  - src/app/catalogue/pages/game-page/game-page.component.ts
  - src/app/core/guidelines.ts
  - src/app/core/refused-session.spec.ts
  - src/app/core/refused-session.ts
  - src/app/legal/pages/guidelines-page/guidelines-page.component.html
  - src/app/legal/pages/guidelines-page/guidelines-page.component.spec.ts
  - src/app/legal/pages/privacy-page/privacy-page.component.html
  - src/app/legal/pages/privacy-page/privacy-page.component.spec.ts
  - src/app/links/components/delete-link-dialog/delete-link-dialog.component.spec.ts
  - src/app/links/components/delete-link-dialog/delete-link-dialog.component.ts
  - src/app/links/components/link-form-dialog/link-form-dialog.component.html
  - src/app/links/components/link-form-dialog/link-form-dialog.component.scss
  - src/app/links/components/link-form-dialog/link-form-dialog.component.spec.ts
  - src/app/links/components/link-form-dialog/link-form-dialog.component.ts
  - src/app/links/components/link-row/link-row.component.html
  - src/app/links/components/link-row/link-row.component.scss
  - src/app/links/components/link-row/link-row.component.spec.ts
  - src/app/links/components/link-row/link-row.component.ts
  - src/app/links/components/remove-link-dialog/remove-link-dialog.component.spec.ts
  - src/app/links/components/remove-link-dialog/remove-link-dialog.component.ts
  - src/app/links/components/tutorials-section/tutorials-section.component.html
  - src/app/links/components/tutorials-section/tutorials-section.component.scss
  - src/app/links/components/tutorials-section/tutorials-section.component.spec.ts
  - src/app/links/components/tutorials-section/tutorials-section.component.ts
  - src/app/links/data/link-counts.spec.ts
  - src/app/links/data/link-counts.ts
  - src/app/links/data/links.api.spec.ts
  - src/app/links/data/links.api.ts
  - src/app/links/data/links.testing.ts
  - src/app/links/data/youtube.api.spec.ts
  - src/app/links/data/youtube.api.ts
  - src/app/links/index.ts
  - src/app/links/model/address.spec.ts
  - src/app/links/model/address.ts
  - src/app/links/model/filter-links.spec.ts
  - src/app/links/model/filter-links.ts
  - src/app/links/model/link.spec.ts
  - src/app/links/model/link.ts
  - src/app/links/model/tags.spec.ts
  - src/app/links/model/tags.ts
  - src/app/links/model/youtube.spec.ts
  - src/app/links/model/youtube.ts
  - src/app/links/pages/my-links-page/my-links-page.component.html
  - src/app/links/pages/my-links-page/my-links-page.component.scss
  - src/app/links/pages/my-links-page/my-links-page.component.spec.ts
  - src/app/links/pages/my-links-page/my-links-page.component.ts
  - src/app/shared/ui/filter-group/filter-group.component.spec.ts
  - src/app/shared/ui/filter-group/filter-group.component.ts
  - src/app/shared/ui/icon/icon.component.spec.ts
  - src/app/shared/ui/icon/icons.ts
  - src/app/shared/ui/input-field/input-field.component.ts
  - src/app/shared/ui/select-field/select-field.component.scss
  - src/app/shared/ui/select-field/select-field.component.spec.ts
  - src/app/shared/ui/select-field/select-field.component.ts
  - src/app/shared/ui/text-area/text-area.component.scss
  - src/app/shared/ui/text-area/text-area.component.spec.ts
  - src/app/shared/ui/text-area/text-area.component.ts
  - supabase/migrations/20261228130000_links.sql
  - supabase/migrations/20261228150000_my_links.sql
  - supabase/migrations/20261228160000_link_moderation.sql
  - supabase/migrations/20261228180000_guidelines_v2.sql
  - supabase/tests/database/links_access.test.sql
  - supabase/tests/database/members_access.test.sql
  - supabase/tests/database/members_pseudonym.test.sql
  - tests/browser/my-links.test.mjs
  - tests/browser/tutorials.test.mjs
  - tests/integration/demo.test.mjs
  - tests/integration/helpers.mjs
  - tests/integration/invite.test.mjs
  - tests/integration/links.test.mjs
  - tests/integration/restore.test.mjs
  - tests/integration/tutorials.test.mjs
findings:
  critical: 0
  warning: 3
  info: 4
  total: 7
  necessity: 0
status: issues_found
---

# Phase 3: Code Review Report

**Reviewed:** 2026-12-28T19:57:57Z
**Depth:** standard
**Files Reviewed:** 93
**Status:** issues_found

## Summary

I found no way past the database rules. In the four migrations every function has an empty
`search_path`, rights are revoked and granted by name, the author writes name id, author and "not
removed" in the statement that changes the row, and removed links and reasons reach only the author
and the admin. The YouTube request carries only the rebuilt video or playlist address, without
cookies or referrer, and is made only while the add form is open.

The three warnings are in the state of the dialogs: a late answer that wipes what was typed since, a
button that says "Keep link" while the deletion is already on its way, and an edit form that can open
with the values from before the last save.

How far this goes: no build and no test suite was run (another agent works in the checkout). One
read-only, rolled-back query checked how the database treats special spaces in addresses. The spec
files of the two small dialogs, the link row, the small models and the shared fields, and the style
sheets, were only scanned for skipped or focused tests, not read line by line.

## Warnings

### WR-01: A late "added" answer empties and closes a form that was reopened and edited meanwhile

**File:** `src/app/links/components/link-form-dialog/link-form-dialog.component.ts:261-295`

**Issue:** `add()` checks on a refusal that the address is still the one that was sent (`refuse()`),
and `save()` checks that the form still belongs to the same link. The success path of `add()` checks
nothing: it calls `linkForm().reset(EMPTY)` and `open.set(false)`.

Scenario: a member presses "Add link" while the server is slow (up to 10 seconds), presses "Close
form", opens "Add link" again and types the next link over the old values (the fields stay editable,
the button says "Adding…"). The answer for the first link arrives: everything typed is erased, the
dialog closes by itself and the focus jumps to the first link. The same happens without closing, to
anything changed while "Adding…" is shown. The spec covers an answer after closing, not after
reopening.

**Fix:** Reset and close only if the form still holds what was sent. Each change makes a new object,
so identity is enough:
```ts
const sent = this.data();
const { url, title, type, language, tags, description } = sent;
// ...
if (result.outcome === 'added') {
  const unchanged = this.data() === sent;
  if (unchanged) this.linkForm().reset(EMPTY);
  this.added.emit({ id: result.id });
  if (unchanged) this.open.set(false);
}
```
The section then announces "Link added." when the member closes the form, as it does now.

### WR-02: "Keep link" stays offered while the deletion is already running, and the link is deleted anyway

**File:** `src/app/links/components/delete-link-dialog/delete-link-dialog.component.ts:27-32,54-63`

**Issue:** After "Delete link" the request cannot be stopped, but the second button keeps the label
"Keep link" and only closes the dialog. Scenario: the answer is slow, the member sees "Deleting…",
changes their mind and presses "Keep link" (or Escape). The dialog closes as if the link were kept;
a moment later the page says it was deleted. The deletion is permanent (D-11).

**Fix:** While `pending()`, do not promise to keep it, for example:
```html
<button appButton type="button" autofocus (click)="open.set(false)">
  {{ pending() ? 'Close' : 'Keep link' }}
</button>
```
and add one line such as "The deletion is on its way and can't be stopped." The remove dialog has the
same label, but a removal can be restored.

### WR-03: "Edit link" right after saving opens the old values, and saving them reverts the change

**File:** `src/app/links/pages/my-links-page/my-links-page.component.ts:93-106`

**Issue:** `saved()` only marks the list as stale. While it is read again, the rows still hold the old
`OwnLink` objects and their buttons work. `closed()` even puts the focus back on the same "Edit link".

Scenario: the member corrects the title, saves, and opens "Edit link" again before the list has
arrived (one round trip, longer on a slow server) to add a tag. The form shows the old title, and
"Save changes" sends all five values, so the title correction is silently undone.

**Fix:** Do not open the form on a list that is known to be old, and show that with `aria-disabled` on
the button:
```ts
protected edit(link: OwnLink): void {
  if (this.stale() || this.links.isLoading()) return;
  this.opening();
  this.editing.set(link);
}
```

## Info

### IN-01: A late refusal for one link marks the link of the open dialog as gone

**File:** `src/app/links/pages/my-links-page/my-links-page.component.ts:118-124`,
`src/app/links/components/tutorials-section/tutorials-section.component.ts:226-231`

**Issue:** The dialogs emit `refused` also for a link they no longer show, without saying which one,
and the page takes the link of the dialog that is open now. Scenario: save link A, close, open the
form of link B; A answers `linkRemoved`. When B's dialog closes, the focus goes to the heading instead
of B's button, although B is still there.

**Fix:** Let `refused` carry the id of the link and set `goneId` to that id.

### IN-02: The browser checks the trimmed address but sends the untrimmed one

**File:** `src/app/links/components/link-form-dialog/link-form-dialog.component.ts:266-275`,
`src/app/links/model/address.ts:7-12`

**Issue:** `addressProblem()` uses `address.trim()`, which also strips U+FEFF. The database trim
(`\s`) does not (checked on the local database; non-breaking spaces are treated the same on both
sides). A pasted address with a trailing U+FEFF passes both checks and is stored with it: the link
leads to a wrong page and does not count as the same address. The YouTube title still fills in, so
nothing looks wrong. Also, what only the database refuses (port 70000, `%` in the host) is answered
with "Enter a web address that starts with http:// or https://." although it does.

**Fix:** Send `url: url.trim()` (keep `refuse(url, ...)` comparing with the field value), and word the
`invalid` message as "This address can't be used. Check it and try again."

### IN-03: `restore` can print FAIL after it has replaced everything

**File:** `scripts/restore.mjs:67-72`

**Issue:** The new count of `private.links` runs after the restore has committed. Scenario: the
repository is updated but the migrations are not applied, and a backup of the earlier version is
restored. The data is replaced, then the query fails on the missing table and the command reports
`FAIL: Command failed: ...`, which reads as if nothing had happened.

**Fix:** Check before the confirmation that `to_regclass('private.links')` exists and stop with "apply
the migrations first".

### IN-04: The test for two members "at the same moment" does not make them overlap

**File:** `tests/integration/tutorials.test.mjs:61-74`

**Issue:** `Promise.all` of two HTTP calls does not guarantee two open transactions. If they run one
after the other, the test passes without exercising the wait on the unique constraint. A change that
breaks only the concurrent case (for example "look up first, then insert" with a fallback for the
sequential case) would pass most runs.

**Fix:** Hold one insert of the address open in a `psql` transaction, call `add_link`, check that it
has no answer yet, then commit and expect `listed`.

---

_Reviewed: 2026-12-28T19:57:57Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
