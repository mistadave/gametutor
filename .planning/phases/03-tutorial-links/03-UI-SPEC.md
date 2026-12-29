---
phase: "3"
slug: tutorial-links
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-28"
---

# Phase 3 — UI Design Contract

> Visual and interaction contract for Tutorial Links: the link list on the game's page, adding, editing, deleting, filters, "My links", removal and restore by the admin, and the link count on tiles. It extends the approved contracts `01-UI-SPEC.md` and `02-UI-SPEC.md`. Nothing in them changes unless this file says so.

**Source markers:** `[D-xx]` decision in `03-CONTEXT.md`, `[LNK-xx]`, `[CAT-03]`, `[MOD-04]` requirement, `[P1]`, `[P2]` approved earlier contract or the code built from it, `[default]` chosen by the researcher and open to change. Unmarked values in layout and behaviour tables are defaults.

---

## Decisions made in this contract

The items left to discretion, and other choices the user may want to overrule. The user confirmed "Add link", "Add and edit" and "Edit and delete" on 2026-12-28; the others can still be changed.

| Topic | Choice | Reason |
|-------|--------|--------|
| "Add link" | One primary button beside the "Tutorials" heading on the game's page | It is where the link will appear |
| Add and edit | One dialog with one form | `app-dialog` exists; no new routes or access rules; a duplicate can be shown on the same page |
| "My links" | Header button for members (also suspended and admin), page `/my-links` | Same pattern as "Members" and "Your account" |
| Edit and delete | Only on "My links", not on the game's page | One place to manage; the game's page stays a reading list |
| People who cannot add | One muted line in place of the button, saying why and what to do | No dead button, no flicker while the sign-in is checked |
| Filter values | Only values that a link of this game has, plus values chosen in the address | Same rule as the catalogue [P1] |
| Removed links on "My links" | Mixed in by date, marked "Removed" with the reason | One list, one order |
| Restore | No question before it | It undoes nothing that cannot be done again |
| Admin removal | Reason required, at most 200 characters | Same as a suspension [P2] |
| Length limits | Address 2000, title 150, tag 30, reason 200 [default]; description 500 [D-04] | Fits real addresses and YouTube titles (100) |
| Same address | See "Rules for input" | Follows the suggestion in `03-CONTEXT.md` |
| Type and language in the form | Both start empty | A wrong preselection would be saved unnoticed |
| Tag input | One comma-separated field with buttons for tags in use | No custom combobox, works on every browser and by keyboard |
| Closing the add form | Keeps what was typed until the link is added or the page is left | Escape must not lose a written description |
| `npm run demo` | Also creates a few example links, one of them removed | Shows the states without typing |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (Angular 22; the shadcn gate applies to React only) [P1] |
| Preset | not applicable |
| Component library | none; own standalone components in `src/app/shared/ui/` [P1 D-19, D-20] |
| Icon library | `pixelarticons@2.4.2` (MIT), path data copied into `shared/ui/icon/icons.ts` [P1] |
| Font | Jersey 10 (headings) and Atkinson Hyperlegible (body), self-hosted [P1] |
| Theme | Dark only [P1] |

No new npm package. Visual language (square corners, 2px borders, hard shadow on buttons, two-step motion, 4px accent focus outline) is unchanged [P1].

---

## Shared Components

Enumerated by `ls -d src/app/shared/ui/*/` — 10 components — gametutor@0.2.0 — 2026-12-28.

The list is of the project's own components, not of a design-system package. It is not exhaustive. Same rules as before (standalone, OnPush, signal inputs and outputs, no services, routes or Supabase) [P1 D-17, D-19, D-20].

### Reused as is

| Component | Use in this phase |
|-----------|-------------------|
| `appButton` | All buttons; `primary`, `secondary`, `danger` |
| `appFilterButton` | Type and language filters |
| `app-dialog` | Add, edit, delete and remove |
| `app-notice` | Form errors, row errors, removal reason |
| `app-status-message` | Loading, empty, error and no-match states |
| `app-tag` | A link's tags, "Removed" |

### Changed or new

| Component | Change | Contract |
|-----------|--------|----------|
| `app-input-field` | extended | `type` also `'url'` |
| `app-icon` | extended | Six type symbols, see "Icons" |
| `app-filter-group` | moved from `catalogue/components/` to `shared/ui/` | Behaviour and looks unchanged; used by catalogue and links |
| `app-select-field` | new | Inputs `label`, `options` (`value`, `label`), `placeholder`, `required`, `error`; `value` model; works with `[formField]`; method `focus()`. Visible label above, native `<select>`, 44px high, surface, 2px border, square, `appearance: none` with a chevron drawn from two borders in CSS. The empty first option shows the placeholder. Error text and ARIA as in `app-input-field` |
| `app-text-area` | new | Inputs `label`, `rows`, `maxlength`, `hint`, `error`, `required`; `value` model; works with `[formField]`; method `focus()`. Native `<textarea>`, 4 rows, resizable vertically only, same fill, border, padding (`--space-sm`), hint and error as `app-input-field` |

Feature `links/`: the Tutorials section of the game's page, the link row, the filters, the link form dialog, the delete and remove dialogs and the "My links" page. The catalogue imports only from `links/index.ts` [P1 module rules]. Component styles stay under the 2 kB warning budget.

---

## Spacing Scale

Unchanged [P1]. No new tokens.

| Token | Value | Usage in this phase |
|-------|-------|---------------------|
| `--space-xs` | 4px | Gap between type symbol and text, between tags, label to field |
| `--space-sm` | 8px | Gap between link rows and between lines inside a row, between filter buttons |
| `--space-md` | 16px | Row padding, form fields, section parts, between the two filter groups, row actions |
| `--space-lg` | 24px | Dialog padding, page heading to list |
| `--space-xl` | 32px | Message box padding |
| `--space-2xl` | 48px | Game header to "Tutorials"; link list to "Removed links" |
| `--space-3xl` | 64px | Content to footer |

Exceptions: none beyond Phase 1 (line weights are not spacing; controls are at least 44px high).

---

## Typography

Unchanged: four sizes (14, 16, 32, 48px), two weights (400, 700), pixel font only at 32px and up [P1].

| Role | Size | Weight | Line Height | Used for in this phase |
|------|------|--------|-------------|------------------------|
| Label | 14px | 400 or 700 | 1.5 | Type, language, domain, byline, tags, tile link count, hints, errors (400); field and filter labels (700) |
| Body | 16px | 400 or 700 | 1.5 | Description, access line, result count (400); link title and buttons (700) |
| Heading | 32px pixel | 400 | 1.125 | "Tutorials", "Removed links", dialog titles, message headings |
| Display | 48px pixel | 400 | 1.0 | "My links" |

The link title is a heading element (`h3` on the game's page, `h2` on "My links") but set in the body font, 16px, 700. It overrides the global heading style.

Every text a member typed (title, description, tags, pseudonym, reason, address, domain) uses `overflow-wrap: anywhere` and is rendered as plain text, never as HTML [D-04].

---

## Color

No new colour [P1].

| Role | Token | Value | Usage |
|------|-------|-------|-------|
| Dominant (60%) | `--color-bg` | `#12101C` | Page background |
| Secondary (30%) | `--color-surface`, `--color-surface-raised` | `#1E1B2E`, `#2A2640` | Link rows, dialogs, fields, buttons; tags on raised |
| Accent (10%) | `--color-accent` | `#A78BFA` | Only the list below |
| Destructive | `--color-danger` | `#FF7A7A` | "Delete link" and "Remove link" inside their dialogs (border and text); invalid fields and alert notices [P2] |

**Accent reserved for** (the existing list; no new kind of use):
1. Pressed filter buttons, here type and language
2. Primary buttons, at most one per view or dialog: "Add link", "Save changes", "Reload links", "Browse games"
3. Focus outline, also on a link title that the page focuses itself
4. Border on hover of filter and secondary buttons
5. Offset shadow of a hovered or focused tile
6. Links in running text, always underlined: link titles, game names on "My links", "Sign in" and "Finish joining" in the access line
7. Border of the header button of the current page, here "My links"
8. Fill of a ticked checkbox, favicon

Contrast: all pairs used here were measured for Phases 1 and 2 (accent on surface 6.17, muted on surface 8.00, danger on surface 6.65).

---

## Icons

Type symbols, 24px, `aria-hidden`, always beside the type name [D-06]. All six exist in `pixelarticons@2.4.2` (checked 2026-12-28). Path data is copied into `icons.ts`.

| Type | Value | Symbol |
|------|-------|--------|
| Video | `video` | `video` |
| Article | `article` | `article` |
| Wiki | `wiki` | `book-open` |
| Forum | `forum` | `message` |
| Tool | `tool` | `tool-case` |
| Other | `other` | `link` |

`external-link` (existing) marks that a link title opens a new tab.

Type order everywhere: as in this table [D-01]. Language order: German (`de`), English (`en`), French (`fr`), Italian (`it`), Other (`other`) [D-02].

---

## Routes, Access and Header

| Address | Page title | Who | Others see |
|---------|------------|-----|------------|
| `/games/:slug?type=…&language=…` | {game name} · Gametutor (unchanged) | everyone | |
| `/my-links` | My links · Gametutor | any joined member, also suspended [D-15] | the existing access gate: "Sign in to continue" or "Finish joining first" [P2] |

- Header order: "Members" (admin), **"My links"** (member, suspended, admin), {pseudonym}, "Sign out". Not shown while joining, signed out, unknown or when account details are unavailable. It carries `aria-current="page"` on `/my-links`.
- Signing out on `/my-links` goes to `/games`, as on `/account`.

---

## Screens

### Focal points

| Screen | Focal point | Then |
|--------|-------------|------|
| Game page | The game header [P1] | "Add link", then the link titles |
| Add or edit dialog | The first field | The primary button |
| My links | `h1`, then the link titles | Row actions |
| Delete or remove dialog | The question | The two buttons |

### Game page: the Tutorials section

It replaces the placeholder "No tutorials yet / Adding tutorial links is not available yet." Back button and game header stay as they are.

```
Tutorials                                                   [Add link]
Type  [Video] [Wiki]          Language  [German] [English]
3 links   [Clear filters]
+---------------------------------------------------------------------+
| row                                                                 |
+---------------------------------------------------------------------+

Removed links                                               (admin only)
+---------------------------------------------------------------------+
```

1. `h2` "Tutorials" with "Add link" (primary) at the right; they wrap onto two lines when narrow.
2. In place of the button, for those who cannot add, a line below the heading (table below).
3. Filter groups "Type" and "Language". From 640px side by side, wrapping, so the list starts high up; below 640px stacked.
4. Result line: "3 links" / "1 link", or "1 of 3 links" while a filter is active, then "Clear filters" (secondary). `aria-live="polite"`.
5. The list (`ul`), newest first [D-07], 8px between rows.
6. "Removed links" (admin, only if there is at least one) [D-14].

| Account state | In the section |
|---------------|----------------|
| member, admin | "Add link" button |
| signed out | "Sign in to add a link." ("Sign in" is a link; signing in returns to this page [P2]) |
| joining (includes guidelines not accepted) | "Finish joining to add links." ("Finish joining" links to `/join`) |
| suspended | "You can't add links while your account is suspended." |
| unknown | nothing |
| details unavailable | "Adding links isn't possible because your account can't be loaded. Reload the page to try again." |

The button and the line are cosmetic; the database enforces the rule.

**States of the section** (the game header stays in all of them)

| State | Shows |
|-------|-------|
| Loading | "Loading links…" in place of filters, count and list. No button, no access line |
| Failed or 10 s timeout | Error box "Links can't be loaded" with "Reload links" (primary). No button, no access line |
| No visible links | Empty box, heading level 3, "No tutorials yet". No filters, no count |
| Filters match nothing | Result line, then box "No links found" with "Clear filters" (secondary, so "Add link" stays the one primary button) |
| Reading again after a change | The rows stay; no loading box |

Loading or reloading links must never put the whole page back into "Loading game…".

### Link row

A plain box as in the member list [P2]: surface, 2px border, padding 16px, gap 8px, full width, no shadow, no hover. Not a tile and not clickable as a whole.

```
| Elden Ring: all bosses in order [↗]                                |
| [▶] Video · English · youtube.com                                  |
| Description, up to three lines, at most --text-width wide…         |
| [Show more]                                                        |
| [boss] [guide]                                                     |
| Added by Pixel_Pete on 28 Dec 2026 · 0 upvotes                     |
| [Remove link]                                             (admin)  |
```

| Part | Contract |
|------|----------|
| Title | Link in a heading element (`tabindex="-1"` on the heading), opens in a new tab with `rel="noopener noreferrer"` [D-09]; `external-link` icon after it; accessible name ends "(opens in new tab)" |
| Meta line | Type symbol and name · language name · domain. Domain is the host name as the browser reads the address, without a leading "www." (international names stay in their `xn--` form, so look-alikes show) |
| Description | Only if present. Line breaks kept, clamped to 3 lines [D-05] |
| "Show more" / "Show less" | Secondary button, only when text is actually cut off (measured, also after the width changes). `aria-expanded`; hidden text adds " of the description of {title}" |
| Tags | `ul` of `app-tag`, hidden label "Tags". Not clickable. Omitted without tags |
| Byline | "Added by {pseudonym} on {date} · {n} upvotes" ("1 upvote"); muted. The current pseudonym [P2 D-04]; "former member" if there is none. Upvotes show 0 until Phase 4 [LNK-01]. Date as in the member list ("28 Dec 2026") |
| `lang` | Title and description carry `lang="de"`, `"en"`, `"fr"` or `"it"`; none for Other |

No preview image, favicon or other request to another site [D-06].

### Filters and address

- Toggle buttons with `aria-pressed`; several per group; "or" within a group, "and" between type and language [LNK-08, LNK-09]. Type buttons show the type symbol from 640px, as genre buttons do [P1].
- Address [D-08]: `/games/elden-ring?type=video&type=wiki&language=de`; order `type`, `language`; empty ones left out; unknown values ignored. Changes use `replaceUrl` and keep the scroll position.
- A filter change keeps the history state of the page, so "Back to games" still returns to the filtered catalogue.
- A filter change moves no focus, except: a released button that disappears, or "Clear filters", puts the focus on the "Tutorials" heading.
- "Removed links" is not filtered. Offered filter values and counts come from visible links only.

### Add a link (dialog)

Title "Add a link for {game name}". One `.form` column, fields in this order; `novalidate`, checked on submit [P2].

| # | Field | Component | Hint |
|---|-------|-----------|------|
| 1 | "Address" | input, `type="url"`, `plain` | "Starts with http:// or https://. For a YouTube video or playlist, your browser asks YouTube for the title." [D-16, decided by the user on 2026-12-28] |
| 2 | "Title" | input, `maxlength` 150 | status line below, see "YouTube title" |
| 3 | "Type" | select, placeholder "Choose a type" | |
| 4 | "Language" | select, placeholder "Choose a language" | |
| 5 | "Tags (optional)" | input, `plain` | "Up to 5, separated by commas, for example: boss, build" |
| 6 | "Description (optional)" | text area, `maxlength` 500 | "{n} of 500 characters. Plain text only." |

Below: error notice (if any), then "Add link" (primary, pending "Adding…") and "Close form" (secondary).

- Focus starts on "Address". The address has no `maxlength`, so a long paste is refused with a message, not cut silently.
- "Close form" and Escape close it. The typed values stay until the link is added or the page is left. A click on the backdrop does nothing [P2].
- **Success:** dialog closes, fields are emptied, the list is read again, filters that would hide the new link are cleared, focus goes to the new link's title, "Link added." is announced.
- **Refused because the right is gone** (suspended or signed out meanwhile): the session is checked again; the dialog closes and the focus goes to the "Tutorials" heading. If the right is still there, show the connection message.
- **No answer:** "That didn't work. The server is not responding. Check your connection and try again." Values stay. If the first try did arrive, the next one shows "already listed".

**Tags in use** [D-03]: below field 5 a labelled group "Tags in use" with up to 8 secondary buttons, most used first, taken from links of all games, not yet in the field, and starting with what is typed after the last comma. A click puts the tag in place of that fragment, adds ", ", returns the focus to the field and announces "Tag {tag} added." The group is hidden when it is empty, when 5 tags are entered, or when the tags cannot be loaded (no error).

**YouTube title** [D-10, D-16, LNK-03]
- Runs when "Address" holds a YouTube video address (`youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/live/`, `/embed/`) or a YouTube playlist address (`youtube.com/playlist?list=`) [D-16, decided by the user on 2026-12-28], 500 ms after the last change. Only while adding. An address with a video ID counts as the video, also with `&list=`. For channels and `music.youtube.com` the member types the title.
- The browser asks YouTube's oEmbed address for the plain video or playlist address built from the ID, without cookies and referrer; 5 s deadline.
- The title field stays usable. A `role="status"` line below it (present before text is put in) says:

| Case | Line | Title field |
|------|------|-------------|
| Running | "Getting the title from YouTube…" | unchanged |
| Answered | "Title filled in from YouTube. You can change it." | filled, only if it is empty or still holds an earlier fetched title; cut to 150 |
| Failed, timeout or no title | "YouTube didn't give a title. Type one yourself." | unchanged |
| Answer arrives but the member has typed a title | empty | unchanged: typed text is never overwritten |

- A new video or playlist address replaces a fetched title that was not edited. Any other change of the address clears such a title and the line. A late answer for an earlier address is ignored.
- Submitting does not wait for the answer.

**Already listed** [LNK-05]: checked by the database on submit. The "Address" field shows the error `This address is already listed for this game as "{title}".` and gets the focus; directly below it a secondary button "Show the link". It closes the dialog, clears filters that hide the link, reads the list again if needed, scrolls to the row and focuses its title. The typed values stay.

**Removed by the admin** [D-12]: the field error is "The admin removed this address from this game. Only the admin can restore it." The admin also gets "Show the link", which leads to the row under "Removed links".

### My links `/my-links`

1. `h1` "My links"
2. Suspended: the line "You can't edit or delete links while your account is suspended." [D-15]
3. One list of the member's own links of all games, newest first. No filters.

The row is the link row with: a line "Game: {game name}" (the name links to the game's page) above the meta line; byline "Added on {date} · {n} upvotes"; actions "Edit link" and "Delete link" (secondary), with hidden text ": {title}".

**Removed link** [D-13]: tag "Removed" beside the title; an alert `app-notice` (no role) "Removed by the admin on {date}. Reason: {reason}"; no actions [LNK-10].

| State | Shows |
|-------|-------|
| Loading | "Loading your links…" |
| Failed or 10 s timeout | Error box "Your links can't be loaded" with "Reload links"; after a reload the focus is on the `h1` |
| None | Box "No links yet" / "Open a game and add your first tutorial link." with primary "Browse games" |
| Suspended | Rows without actions, removed ones with their reason |

### Edit a link (dialog) [LNK-06]

Title "Edit link". The same form, filled with the saved values (tags joined with ", "), with these differences:

- In place of field 1: the label "Address", the full address as plain text that wraps, and the muted line "The address can't be changed. To change it, delete the link and add it again."
- No YouTube request.
- Focus starts on "Title".
- "Save changes" (primary, pending "Saving…") and "Discard changes" (secondary). Closing in any way discards.
- Success: dialog closes, "Changes saved." is announced, focus returns to the row's "Edit link" button.
- Removed or deleted meanwhile: alert notice "This link has been removed or deleted, so it can't be changed." The list is read again; after closing, focus goes to the `h1` if the button is gone.

### Delete question [LNK-07, D-11]

- Title "Delete this link?"
- Text: `"{title}" is deleted for good. Anyone can add the same address again.`
- "Delete link" (danger, pending "Deleting…"), "Keep link" (secondary, focused on opening)
- Success: row gone, `"{title}" deleted.` announced, focus to the `h1`.
- Removed by the admin meanwhile: "The admin has removed this link, so it can't be deleted."; the list is read again.

### Admin: remove and restore [MOD-04, D-14]

Every visible row on the game's page has "Remove link" (secondary, hidden text ": {title}") for the admin, also the admin's own.

**Remove dialog**
- Title "Remove this link?"
- Text: `"{title}" disappears for visitors. Its author sees your reason on "My links". The address can't be added to this game again until you restore the link.`
- Field "Reason" (required, `maxlength` 200), focused on opening
- "Remove link" (danger, pending "Removing…"), "Keep link" (secondary)
- Success: the row moves to "Removed links", `"{title}" removed.` is announced, focus to the "Tutorials" heading.

**"Removed links"**: `h2`, rows newest first, same content as a link row, plus an alert `app-notice` (no role) "Removed on {date}. Reason: {reason}" and one action "Restore link" (secondary, pending "Restoring…", hidden text ": {title}"). No question. Success: the row returns to the list by its date, `"{title}" restored.` is announced, filters that would hide it are cleared, focus to its title.

A failed action shows an alert notice (`role="alert"`) in its row or dialog; nothing changes until the server confirms [P2]. Removed links and reasons are dropped from the page as soon as the person is no longer the admin.

### Game tile: link count [CAT-03]

A line above the platform tags, pinned to the bottom with them: "No links yet", "1 link" or "{n} links"; label size, muted. Removed links are not counted.

- The count arrives with the games. If it is unknown, the line is left out; never a wrong zero.
- After adding, deleting, removing or restoring, the catalogue shows the new count when next opened, without a loading message and with the scroll position kept.
- The line is part of the tile link's accessible name. The game header gets no count.

### Legal pages

Both get version 2 and the date of the change. The guidelines version the app and database accept becomes 2 (`core/guidelines.ts`, new migration, `scripts/demo.mjs`); members who accepted version 1 are not asked again [P2].

| Page, section | New text |
|---------------|----------|
| Guidelines 3 | "Members can add links to helpful material about games, such as videos, articles, wikis, forum threads and tools. A link has to help with the game it is listed under. Its title should say what is there. Everyone can see your links, with your pseudonym. You can edit or delete your own links on "My links"." |
| Guidelines 6 | "The admin invites members, can remove an invite that was not used, creates recovery links, can remove links and can suspend an account. A removed link is hidden from visitors. Its author sees the reason on "My links" and cannot change or delete it, and its address cannot be added to that game again. The admin can restore it. A suspension comes with a reason, which you see when you are signed in. While suspended you can still sign in and browse, but you cannot add, change or delete links or change your pseudonym. Links you added before stay visible. The admin can lift a suspension." |
| Privacy 3, new list items | "the links you add: address, title, type, language, tags, description and when you added them" and "if the admin removes one of your links, the reason and the time" |
| Privacy 4, first item | "Your pseudonym and your links: everyone can see them. A link the admin removed, and the reason, are seen only by you and the admin." |
| Privacy 5, new paragraph | "When you enter the address of a YouTube video or playlist while adding a link, your browser asks YouTube, which belongs to Google, for its title. YouTube then sees your IP address, your browser's identification, the address of this portal and which video or playlist you asked about. This happens only while a link is being added, never when somebody views a page." [D-16, decided by the user on 2026-12-28] |
| Privacy 6, new item | "Links: to show them on the game's page and to keep a removed address from being added again." |
| Privacy 8, new item | "Links: a link you delete is removed from the database at once. A link the admin removed is kept, so that it can be restored." |
| Privacy 8, backups | "accounts and games" becomes "accounts, games and links" |
| Privacy 9, last paragraph | "You can edit or delete your own links on "My links", unless your account is suspended or the admin removed the link. What you added may remain after your account is deleted, shown as "former member". Your pseudonyms stay reserved, and the log of sign-in events and older backups may still hold your data." |

If the database stores more about a link than listed, the text names it too.

---

## Rules for input

The database enforces all of these; the page only explains them.

| Value | Rule | Message |
|-------|------|---------|
| Address | Required | "Enter the address of the link." |
| Address | `http` or `https` with a host, no user name or password [LNK-04] | "Enter a web address that starts with http:// or https://." |
| Address | At most 2000 characters; stored and opened as entered, surrounding spaces removed | "Use an address of at most 2000 characters." |
| Title | Required, 1 to 150 characters after trimming | "Enter a title." |
| Type | Required | "Choose a type." |
| Language | Required | "Choose a language." |
| Tags | At most 5 [D-03]; lower case; trimmed, inner spaces collapsed; empty and repeated ones dropped silently | "Use at most 5 tags." |
| Tag | At most 30 characters | "Each tag can have at most 30 characters." |
| Description | Optional, plain text, at most 500 characters [D-04] | cut by `maxlength`; the counter shows it |
| Removal reason | Required, at most 200 characters | "Enter a reason. The author will see it." |

**Same address** (per game; the same address for another game is allowed): ignore `http`/`https`, upper and lower case of the host, a leading `www.`, a default port, a trailing slash, and the parameters `utm_*`, `si`, `fbclid` and `gclid`. All other parameters and the fragment count. All YouTube forms of one video (`watch?v=`, `youtu.be/`, `shorts/`, `live/`, `embed/`, also `m.`) are the same address by video ID, with every other parameter ignored. All forms of one YouTube playlist (`/playlist?list=` on `youtube.com`, `www.` and `m.`) are the same address by playlist ID, with every other parameter ignored [D-16, decided by the user on 2026-12-28]. An address with a video ID is the video, also with `&list=`; `music.youtube.com` stays an address of its own.

---

## Interaction and Accessibility Contracts

- Everything is a native link, button or form control, so keyboard use needs no extra handling. Tab order follows the visual order. Enter submits a form [P2].
- Focus after actions is listed per action above. A dialog closed without a change returns the focus to the button that opened it [P2]. Focus is never left on `body`.
- Dialog components stay in the page while closed (`app-dialog` rule).
- Success lines go into a `role="status"` container that exists before the text is put in; they are written after the dialog has closed, because the page behind an open dialog is inert.
- Loading and empty boxes `role="status"`, error boxes and form errors `role="alert"` [P1, P2].
- Each list is a `ul`; each row an `li` with its heading, so links can be reached by heading.
- While a request runs: the button is `aria-disabled` with the pending label and repeat presses are ignored. An answer that arrives after its dialog was closed still updates the list.
- A field with an error has the danger border and an error text; never colour alone [P2].
- No horizontal scrolling at 320px or 200% zoom. Rows, result line, heading line, filter buttons, suggestion buttons and row actions wrap. Dialogs scroll inside. Controls are at least 44px high.
- Motion: none added [P1].

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA | "Add link" (opens the form and submits it) |
| Other buttons | "Save changes", "Close form", "Discard changes", "Edit link", "Delete link", "Keep link", "Remove link", "Restore link", "Show the link", "Show more", "Show less", "Clear filters", "Reload links", "Browse games"; header "My links" |
| Pending labels | "Adding…", "Saving…", "Deleting…", "Removing…", "Restoring…" |
| Headings | "Tutorials", "Removed links", "My links"; filter labels "Type", "Language" |
| Loading | "Loading links…" / "Loading your links…" |
| Empty state, game page | "No tutorials yet". Body for members and admin: "Add the first link for this game." For everyone else: "Nobody has added a link for this game yet." |
| Empty state, My links | "No links yet" / "Open a game and add your first tutorial link." |
| No match | "No links found" / "No link matches your filters." |
| Error state | "Links can't be loaded" / "Your links can't be loaded", body "The server is not responding. It may be paused after a quiet period. Try again in a few minutes. If it still fails, tell the group's admin." with "Reload links" |
| Error in a form, dialog or row | "That didn't work. The server is not responding. Check your connection and try again." |
| Destructive: delete own link | "Delete this link?" / `"{title}" is deleted for good. Anyone can add the same address again.` / "Delete link", "Keep link" |
| Destructive: admin removes | "Remove this link?" with a required reason / "Remove link", "Keep link" |
| Field, status and announcement texts | As given under "Screens" and "Rules for input" |

The copy promises no upvoting, reporting or email.

---

## Differences between earlier contracts and the code

The code is what was approved. One difference touches this phase: Phase 1 gives the main area 16px padding below 640px, while the code has that at the sides only (32px top and 64px bottom at all widths). Keep the code.

A deliberate change: Phase 1 keeps the filter group in the catalogue feature; it moves to `shared/ui/` because two features now use it.

From the Phase 1 UI review: the filter block on the catalogue pushed the content down, so the two filter groups here share a row from 640px. Hover, focus and keyboard behaviour were not checked in a browser then; check in a browser: focus after each dialog, adding with a stubbed YouTube answer, the duplicate path, filters in the address with "Back to games", and the game page and dialog at 320px.

---

## UI Considerations

Applicable state considerations resolved: 52 covered, 9 backstop, 0 unresolved (61 element and category pairs, grouped). The user confirmed the list of elements on 2026-12-28.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | Link list (E1) | ✅ covered | Box "No tutorials yet"; no filters, no count |
| empty | Filters (E2) | ✅ covered | Without visible links there are no filter groups; a group without values is left out |
| empty | Add and edit form, dialogs (E3, E6) | ✅ covered | Checked on submit: each empty required field shows its own error text, the first one gets the focus, nothing is sent |
| empty | YouTube title line (E4) | ✅ covered | The line is empty for any address that is neither a YouTube video nor a playlist, and while editing |
| empty | My links (E5) | ✅ covered | Box "No links yet" with "Browse games" |
| empty | Removed links (E7) | ✅ covered | The whole section is left out when there is none |
| empty | Tile count (E8) | ✅ covered | "No links yet" |
| loading | Link list, filters, removed links (E1, E2, E7) | ✅ covered | "Loading links…" replaces filters, count and both lists; the game header stays. Reading again after a change keeps the rows |
| loading | Form and dialogs (E3, E6) | ✅ covered | The button shows its pending label with `aria-disabled`; repeat presses are ignored; values stay |
| loading | YouTube title line (E4) | ✅ covered | "Getting the title from YouTube…"; the title field stays usable and submitting does not wait |
| loading | My links (E5) | ✅ covered | "Loading your links…" |
| loading | Tile count (E8) | ✅ covered | Arrives with the games; a refresh of the counts shows no loading message |
| loading | Header button (E9) | ✅ covered | Not shown until the account state is known |
| error | Link list, filters, removed links (E1, E2, E7) | ✅ covered | Links and removed links are one state: if either cannot be read, "Links can't be loaded" with "Reload links" shows, never an empty list. A failed restore shows a notice in its row |
| error | Form (E3) | ✅ covered | Field errors, already listed, removed by the admin, right gone and no answer each have their own text; values stay |
| error | YouTube title line (E4) | ✅ covered | Failure or 5 seconds without answer: "YouTube didn't give a title. Type one yourself." |
| error | My links (E5) | ✅ covered | Box "Your links can't be loaded" with "Reload links" |
| error | Dialogs (E6) | ✅ covered | Notice inside the dialog; the list changes only after the server confirms |
| error | Tile count (E8) | ✅ covered | An unknown count leaves the line out; never a wrong zero |
| error | Header button (E9) | ✅ covered | Not shown when the account details are unavailable |
| populated | Link list, removed links (E1, E7) | ✅ covered | Full-width rows, newest first, as in "Link row"; removed ones add date, reason and "Restore link" |
| populated | Filters (E2) | ✅ covered | Only values the links have, in the fixed order, with the result line |
| populated | My links (E5) | ✅ covered | All own links of all games, newest first, removed ones mixed in by date |
| populated | Tile count (E8) | ✅ covered | One muted line above the platform tags |
| partial | Link list, My links, removed links (E1, E5, E7) | ✅ covered | Without description or tags those lines are left out; without a pseudonym the byline says "former member" |
| partial | Filters (E2) | ✅ covered | A value chosen in the address that no link has stays visible and pressed; unknown values are ignored |
| partial | Form (E3) | ✅ covered | Closing the add form keeps what was typed; closing the edit form discards it; each saves in one step |
| partial | YouTube title line (E4) | ✅ covered | A title already typed is never overwritten; a late answer for an earlier address is ignored |
| partial | Dialogs (E6) | ✅ covered | One field at most, saved in one step, so nothing can be half saved |
| partial | Tile count (E8) | ✅ covered | Tiles with and without a known count keep the same height; the platform tags stay at the bottom |
| overflow | Link list, My links, removed links (E1, E5, E7) | ✅ covered | The page scrolls; no pagination for a small group; descriptions are cut at 3 lines with "Show more" |
| overflow | Filters, YouTube title line, tile count (E2, E4, E8) | ✅ covered | They wrap onto further lines |
| overflow, long-text | Form (E3) | 🧪 backstop | Visual check at 320px: the dialog with all fields filled to their limits, errors shown and 8 tag buttons scrolls inside and stays within the window |
| overflow, long-text | Header button (E9) | 🧪 backstop | Visual check at 320px and 200% zoom: admin header with "Members", "My links" and a 24-character pseudonym wraps without horizontal scrolling |
| zero-one-many | Link list, filters (E1, E2) | ✅ covered | "1 link", "3 links", "1 of 3 links"; zero has its own box |
| zero-one-many | My links, removed links (E5, E7) | ✅ covered | One and many rows look the same; zero shows a box or leaves the section out; no counts |
| zero-one-many | Tile count (E8) | ✅ covered | "No links yet", "1 link", "{n} links" |
| long-text | Filters, YouTube title line (E2, E4) | ✅ covered | Fixed short texts that wrap |
| long-text | Link list, My links, removed links (E1, E5, E7) | 🧪 backstop | Visual check at 320px: a 150-character title, a 30-character tag and a 200-character reason, all without spaces, wrap inside the row |
| long-text | Dialogs (E6) | 🧪 backstop | Visual check at 320px: a 150-character title without spaces in the question and a 200-character reason stay within the window |
| long-text | Tile count (E8) | 🧪 backstop | Visual check at 320px: a tile with a long game name, a four-digit count and wrapped tags shows everything |

Copy is defined in the Copywriting Contract and under "Screens"; this table only refers to it.

---

## Out of this phase

No upvote button or ranking, no report action, no filtering by tag, no preview images, no page with all removed links.

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not applicable (no shadcn) |
| third-party registries | none | not applicable |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS (one non-blocking note, resolved)
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved 2026-12-28
