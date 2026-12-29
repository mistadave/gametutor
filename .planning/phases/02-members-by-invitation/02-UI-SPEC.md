---
phase: "2"
slug: members-by-invitation
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-27"
---

# Phase 2 — UI Design Contract

> Visual and interaction contract for Members by Invitation: joining by invite link, sign-in and recovery, account page, suspended notice, admin member list, guidelines and privacy notice. It extends the approved Phase 1 look (`01-UI-SPEC.md`). Nothing in that contract changes unless this file says so.

**Source markers:** `[D-xx]` decision in `02-CONTEXT.md`, `[P1]` approved Phase 1 contract (`[P1 D-xx]` a binding Phase 1 decision), `[default]` chosen by the researcher and open to change. Unmarked values in layout and behaviour tables are defaults.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (Angular 22; the shadcn gate applies to React only) [P1] |
| Preset | not applicable |
| Component library | none; own standalone components in `src/app/shared/ui/` [P1 D-19, D-20] |
| Icon library | `pixelarticons@2.4.2` path data in `shared/ui/icon/icons.ts` [P1]. **No new icon in this phase** |
| Font | Jersey 10 (headings) and Atkinson Hyperlegible (body), self-hosted [P1] |
| Theme | Dark only [P1] |

No third-party design system, so there is no component inventory section. No new npm package is needed for the interface.

Visual language (square corners, 2px borders, hard shadow, two-step motion, 4px focus outline, no gradients or blur) is unchanged [P1].

---

## Spacing Scale

Unchanged from Phase 1.

| Token | Value | Usage in this phase |
|-------|-------|---------------------|
| `--space-xs` | 4px | Label to field, field to hint and error |
| `--space-sm` | 8px | Gap between header buttons and between tags, header block padding |
| `--space-md` | 16px | Gap between form fields, notice and member row padding, dialog button gap |
| `--space-lg` | 24px | Dialog padding, gap between page heading and content, footer padding |
| `--space-xl` | 32px | Gap between sections on the account and legal pages |
| `--space-2xl` | 48px | Gap between "Invite someone", "Open invites" and "Members" |
| `--space-3xl` | 64px | Content to footer |

Exceptions: none beyond Phase 1 (line weights are not spacing; controls are at least 44px high).

### New tokens (in `src/styles/tokens.scss`)

| Token | Value | Why it is new |
|-------|-------|---------------|
| `--form-width` | 24rem | Widest a form column gets (sign-in, join, account, invite) |
| `--text-width` | 40rem | Readable line length of the guidelines and privacy pages |
| `--dialog-width` | 32rem | Widest a dialog gets; never wider than the window minus 32px |
| `--color-backdrop` | `rgb(0 0 0 / 0.85)` | Dims the page behind a dialog; the browser default is invisible on a dark page |

---

## Typography

Unchanged from Phase 1: four sizes (14, 16, 32, 48px), two weights (400, 700), pixel font only at 32px and up.

| Role | Size | Weight | Line Height | Used for in this phase |
|------|------|--------|-------------|------------------------|
| Label | 14px | 400 or 700 | 1.5 | Field labels (700); hints, field errors, row dates, footer (400) |
| Body | 16px | 400 or 700 | 1.5 | Text, inputs, buttons (700), notice heading (700), name in a member row (700) |
| Heading | 32px pixel | 400 | 1.125 | `h2`: dialog titles, sections on members and legal pages |
| Display | 48px pixel | 400 | 1.0 | `h1` of every page |

`h1`, `h2`, dialog titles, email addresses, pseudonyms and suspension reasons use `overflow-wrap: anywhere`. Nothing is truncated [P1].

---

## Color

| Role | Token | Value | Usage |
|------|-------|-------|-------|
| Dominant (60%) | `--color-bg` | `#12101C` | Page background, read-only input fill |
| Secondary (30%) | `--color-surface`, `--color-surface-raised` | `#1E1B2E`, `#2A2640` | Header, footer, inputs, buttons, notices, member rows, dialogs; tags on raised |
| Accent (10%) | `--color-accent` | `#A78BFA` | Only the list below |
| Destructive | `--color-danger` | `#FF7A7A` | See "Danger is used for" |

**Accent reserved for** (the Phase 1 list, extended):
1. Pressed filter buttons [P1]
2. Primary buttons, at most one per view or dialog: "Accept invitation", "Join Gametutor", "Sign in", "Continue to new password", "Save new password", "Save pseudonym", "Create invite link", "Copy link", "Sign out and continue", and the Phase 1 primary buttons
3. Focus outline [P1]
4. Border on hover of filter and secondary buttons [P1]
5. Offset shadow of a hovered or focused tile [P1]
6. Links in running text (footer, legal pages, join page), always underlined
7. Favicon [P1]
8. **New:** border of the header button for the current page (`aria-current="page"`)
9. **New:** fill of a ticked checkbox

**Danger is used for:** border and icon of the error message box [P1]; and new in this phase: border of an invalid field, field error text, border and icon of an alert notice, border and text of the "Suspend member" and "Remove invite" buttons in their dialogs. Never as a large fill.

### Contrast (WCAG 2.x, computed with a script on 2026-12-27)

No new text colour is introduced. New pairs that are used:

| Pair | Ratio | Requirement |
|------|-------|-------------|
| danger text on bg / surface / raised | 7.45 / 6.65 / 5.74 | 4.5 |
| danger border of a field or notice on bg / surface | 7.45 / 6.65 | 3.0 |
| accent border of the current header button on surface | 6.17 | 3.0 |
| on-accent tick `#12101C` on accent fill | 6.91 | 3.0 |
| muted text on bg (read-only field) | 8.96 | 4.5 |
| muted text on raised (pending button on hover) | 6.90 | 4.5 |
| dialog border `#7A739E` against the backdrop over bg | 4.71 | 3.0 |
| dialog border against the backdrop over light text / accent behind it | 3.51 / 4.06 | 3.0 |

Danger against the normal border colour is only 1.74, so an invalid field is never marked by the border alone: it always has an error text below it.

---

## Shared Components

Provenance: read from the project's own `src/app/shared/ui/`, not from a design-system package. The list is not exhaustive.

In `src/app/shared/ui/`; same rules as Phase 1 (standalone, OnPush, signal inputs and outputs, no services, routes or Supabase) [P1 D-17, D-19, D-20].

### Reused as is

| Component | Use in this phase |
|-----------|-------------------|
| `app-status-message` | Loading, error and empty states; link problems; "already signed in"; no access. For link and access problems use `kind="empty"` with `icon="warning-diamond"`, so only real failures are `role="alert"` |
| `app-tag` | "Invite open", "Invite expired", "Active", "Suspended", "Admin", "You" |
| `app-icon` | `warning-diamond` in alert notices; `gamepad` wordmark; `arrow-left` as before |

### Extended (existing behaviour and defaults stay)

| Component | Additions |
|-----------|-----------|
| Button (`appButton`) | `variant: 'danger'`: surface fill, danger border and text, raised fill on hover. `[aria-disabled="true"]`: look of the disabled button, stays focusable (used while a request runs). `[aria-current="page"]`: accent border and pushed in, so the state does not rest on colour alone |
| `app-input-field` | `type` also `'email'` and `'password'`; inputs `autocomplete`, `name`, `required`, `readonly`, `maxlength`, `plain` (sets `autocapitalize="none"` and `spellcheck="false"`), `hint`, `error`; method `focus()` |

Input field rules:
- Order: label, field, hint (muted 14px), error (danger 14px).
- `error` set: danger border, `aria-invalid="true"`, error text shown. Hint and error are both linked with `aria-describedby`.
- `required` fields get `aria-required="true"` (no native browser bubble; forms use `novalidate`). All fields in this phase are required, so there are no asterisks.
- Read-only: bg fill, muted text, still focusable and selectable.

### New

| Component | Selector | Inputs / outputs | Appearance and behaviour | Why shared |
|-----------|----------|------------------|--------------------------|------------|
| Checkbox | `app-checkbox` | `label`, `checked`, `error`; output `checkedChange`; method `focus()` | Native `input type="checkbox"`, 24px (`--icon-sm`), square, 2px border; ticked: accent fill and dark tick drawn in CSS. Label beside it; the whole row is at least 44px high and clickable. Error below, linked like the input field | Form control; raw inputs are not allowed outside `shared/ui/` |
| Notice | `app-notice` | `kind: 'info' \| 'alert'`, `heading` (optional); projected text and actions | Compact left-aligned box, surface, 2px border, padding 16px. `alert`: danger border and 24px `warning-diamond`. Heading is bold body text, not a heading element. The component sets no role; the user of it chooses | Used by shell, account and members |
| Dialog | `app-dialog` | `heading`, `open`; output `closed`; projected content and actions | Native `<dialog>` opened with `showModal()`, surface, 2px border, hard shadow, padding 24px, `--dialog-width`, backdrop `--color-backdrop`. `aria-labelledby` the `h2`. Escape closes; a click on the backdrop does not. Actions in a row, wrapping | Members now; link removal (Phase 3) and rejecting a proposal (Phase 5) need it |

Forms are real `<form>` elements with `type="submit"` buttons, so Enter submits and password managers can save.

Global styles (not components): `.form` (column, gap 16px, `max-width: var(--form-width)`, buttons `align-self: flex-start`) and `.prose` (`max-width: var(--text-width)`, spacing of headings, paragraphs and lists).

Feature folders: `account/` (sign-in, join, new password, account), `members/` (admin list, rows, link dialog), `legal/` (guidelines, privacy). Session, account status and runtime settings live in `core/`. The header is a shell file directly in `src/app/` (for example `app-header.component.ts`), so the architecture check counts it as shell and the style budget of 2 kB per component holds.

---

## Routes and Access

| Address | Page title (`… · Gametutor`) | Who | Others see |
|---------|------------------------------|-----|------------|
| `/sign-in` | Sign in | signed out | "You are already signed in" |
| `/join#token_hash=…` | Accept invitation, then Create your account | invitee | see "Join page" |
| `/new-password#token_hash=…` | Set a new password | holder of a recovery link | see "New password page" |
| `/account` | Your account | any signed-in member, also suspended | "Sign in to continue" |
| `/admin/members` | Members | admin | visitor: "Sign in to continue"; anyone else: "You can't open this page" |
| `/guidelines` | User guidelines | everyone | |
| `/privacy` | Privacy notice | everyone | |

- The one-time token travels in the address fragment [default], is never shown, logged or stored elsewhere, and is removed from the address bar (`replaceUrl`) once it has been used successfully.
- Protected pages do not redirect. They show a message in place, with `h1`:
  - "Sign in to continue" / "You need to be signed in to see this page." / primary "Sign in" (returns to this page afterwards).
  - "You can't open this page" / "Only the admin can open this page." / primary "Back to games". No member data is requested or rendered for them.
- While the session or role is still unknown, a protected page shows the loading message "Checking your sign-in…". It never shows the refusal first and the content later.

---

## Session and Header

### Account states

| State | Meaning | Header actions (in this order) |
|-------|---------|--------------------------------|
| unknown | A stored session exists and is being checked | none; the space is reserved, empty, `aria-busy="true"` |
| signed out | No session | "Sign in" |
| joining | Session without pseudonym or accepted guidelines | "Finish joining" (to `/join`), "Sign out" |
| member | Complete, active account | {pseudonym} (to `/account`), "Sign out" |
| suspended | Complete, suspended account | as member, plus the suspended notice |
| admin | Member with the admin role | "Members", {pseudonym}, "Sign out" |
| details unavailable | Session, but the account could not be loaded | "Account", "Sign out". No admin link, no notice, no claim about the status |

**No flicker**
- Without a stored session the header shows "Sign in" at once, with no waiting and no request.
- With a stored session it never shows "Sign in" while checking, and "Members" appears only after the admin role is confirmed.
- If the check ends without a valid session, the state becomes signed out. An expired or rejected session never makes a public page fail.

A signed-in account in state "joining" (also an admin account created by command that has no pseudonym yet) uses the public pages like a visitor until it finishes on `/join`.

### Header layout

- Secondary buttons (`a appButton`, `button appButton`), in a `<nav aria-label="Account">`, aligned right, gap 8px.
- Header height becomes a **minimum** of 64px (`--header-height`), padding-block 8px. This changes the Phase 1 fixed height.
- From 640px: one row, wordmark left, actions right.
- Below 640px: the header wraps. Signed out, "Sign in" sits beside the wordmark. Signed in, the actions take a second full-width row (right aligned) and may wrap further. In state unknown the second row is already reserved (44px). No menu button, no horizontal scrolling at 320px.
- The pseudonym button has the accessible name "Your account: {pseudonym}" and wraps if long.

### Footer

`<nav aria-label="Legal">` with "User guidelines" and "Privacy notice" (underlined links, each at least 44px high, side by side, wrapping), above the unchanged line "Game data from Wikidata (CC0)." [P1].

### Shell notices

Between header and main, content width, only when needed:

- **Suspended notice** (state suspended, every page): `app-notice kind="alert"`, heading "Your account is suspended", text "You can still browse, but you can't contribute." and on its own line "Reason: {reason}" [D-05]. Not dismissible. Wrapped in `<aside aria-label="Account notice">`, not `role="alert"`, so it is not announced again on every page. The reason is plain text, never HTML, line breaks collapsed.
- **One-time message** after joining or saving a new password: `app-notice kind="info"` inside an always-present `role="status"` container; removed at the next navigation.
- A visually hidden line in the same `role="status"` container announces "You are signed in as {pseudonym}." and "You are signed out."

The account status is read on app start, at sign-in and when `/account` opens. So a suspension or reinstatement shows at the latest on the next load; the database enforces it at once.

### Sign out

One click, no confirmation. Ends the session in this browser only [default], also when the server cannot be reached. Public pages stay where they are; `/account` and `/admin/members` go to `/games`. Focus moves to main.

### Stay signed in

The session persists across browser restarts [ACC-04]. There is no "remember me" checkbox. Sign-in or sign-out in another tab updates the header.

---

## Screens

### Focal points

| Screen | Focal point | Then |
|--------|-------------|------|
| Join step 1, new password step 1 | The primary button in the centred box | Heading, explanation |
| Join step 2, sign-in, new password step 2 | `h1`, then the form column with its one primary button | Help text below |
| Account | The pseudonym form | Email, guidelines link |
| Members | "Invite someone" with "Create invite link" | Open invites, member rows |
| Guidelines, privacy | `h1` and section headings | Text |
| Link dialog | The link field and "Copy link" | Warnings |

All form pages: one column of `--form-width`, centred in main, same layout on narrow and wide screens. Heading left aligned with the column.

### Sign-in `/sign-in`

1. `h1` "Sign in"
2. Alert notice (only after a failed attempt), `role="alert"`
3. "Email" (`type="email"`, `autocomplete="username"`, `plain`)
4. "Password" (`type="password"`, `autocomplete="current-password"`), checkbox "Show password"
5. Primary "Sign in"
6. Muted text: "Forgot your password? Ask the admin for a recovery link. The portal sends no email."
7. Muted text: "Accounts are by invitation only."

- Wrong password, unknown email, and an invite not yet completed give the identical message and timing on screen: "Email or password is wrong." The password field is cleared and focused; the email stays.
- Suspended members sign in normally [D-05].
- Success: go back to the page the person came from (only an address inside the portal), else `/games`. A "joining" account goes to `/join`.
- Already signed in: status message "You are already signed in" / "Signed in as {pseudonym}." / "Back to games".

### Join page `/join` (accept invitation)

| Situation | Shows |
|-----------|-------|
| Token, signed out | Step 1 |
| Token, signed in as a complete account | "Sign out to use this link". The token is **not** used |
| Token, "joining" session | Step 1. If the link turns out not to work, step 2 for the session that exists |
| No token, "joining" session | Step 2 (interrupted joining) |
| No token, complete account | "You are already signed in" / "Back to games" |
| No token, signed out | "This link is incomplete" |

**Step 1** (centred box)
- `h1` "You're invited"
- "Accept the invitation to create your account. An invite link works once and is valid for 24 hours." [D-02]
- Primary "Accept invitation"
- Opening the page does nothing with the token. Only the click uses it, so chat previews cannot consume it.
- While checking: button shows "Checking link…" with `aria-disabled`; repeat clicks are ignored.

**Link problems** (replace step 1; status message, `h1`, `icon="warning-diamond"`)

| Case | Copy |
|------|------|
| Expired, already used, replaced or invalid (one message; the causes need not be told apart) | "This invite link no longer works" / "It may have expired, been used already or been replaced by a newer one. Ask the admin for a new link." / "Back to games" |
| No token in the address | "This link is incomplete" / "Open the link exactly as the admin sent it." / "Back to games" |
| Signed in as someone else | "Sign out to use this link" / "You are signed in as {pseudonym}." / primary "Sign out and continue" (then step 1, token kept), secondary "Back to games" |
| Server not reachable or timeout after the click | Alert notice above the button: "The server is not responding. Check your connection and try again." Button reads "Accept invitation" again. If the retry says the link no longer works, show that message |

**Step 2** (title "Create your account · Gametutor", focus moves to the `h1`)
1. `h1` "Create your account"
2. "Email" (read-only, the invited address, `autocomplete="username"`, so password managers save the right login)
3. "Pseudonym" (`autocomplete="nickname"`, `plain`, `maxlength` 24). Hint: "3 to 24 characters: letters, digits, _ and -. Everyone can see this name."
4. "Password" (`autocomplete="new-password"`). Hint: "At least 10 characters."
5. Checkbox "Show password"
6. Checkbox "I accept the user guidelines" (never pre-ticked) [D-03], below it the link "Read the user guidelines (opens in new tab)", outside the label, `target="_blank"`, `rel="noopener"`, so typed input is not lost
7. Small link "Privacy notice (opens in new tab)"
8. Primary "Join Gametutor" (pending: "Joining…")

- Success: `/games` with the one-time message "Welcome, {pseudonym}. You are signed in."
- **Interrupted joining:** reload, closing the browser or navigating away in the same browser leads back to step 2 (header "Finish joining"). In another browser the used link does not work; the admin creates a new one with one click [D-02], and that link must lead the invitee to a working step 1 and 2.
- **Partial failure:** if something is saved and something fails (for example the password is set but the pseudonym is taken), the form keeps all values and pressing "Join Gametutor" again succeeds once the problem is fixed. A password that is already set must not cause an error on retry.
- If the link signs in an account that has already finished joining, go to `/games` signed in instead of showing step 2.

### New password page `/new-password`

Same pattern and layout as the join page.

| Situation | Shows |
|-----------|-------|
| Token, signed out | Step 1: `h1` "Set a new password", "A recovery link works once and expires within 24 hours.", primary "Continue to new password" (pending "Checking link…") |
| Token, signed in | "Sign out to use this link" as on the join page. Token not used |
| Recovery link used, password not yet saved (reload) | Step 2 |
| No token, otherwise | Signed out: "This link is incomplete". Signed in: "You need a recovery link" / "Ask the admin for one." / "Back to games" |

Step 2: `h1` "Choose a new password" (focused), read-only "Email" (`autocomplete="username"`), "New password" (`autocomplete="new-password"`, hint "At least 10 characters."), "Show password", primary "Save new password" (pending "Saving…"). Success: `/games` with "Your password is saved. You are signed in."

Link problems use the same cases as the join page, with "recovery link" in place of "invite link": "This recovery link no longer works" / "It may have expired, been used already or been replaced by a newer one. Ask the admin for a new link."

If the link belongs to an account that has not finished joining, show join step 2 instead.

### Account `/account`

1. `h1` "Your account"
2. Pseudonym form: "Pseudonym" (prefilled, `autocomplete="nickname"`, `plain`), hint "3 to 24 characters: letters, digits, _ and -. Your old pseudonym stays reserved for you.", primary "Save pseudonym" [D-04]
3. "Email" as label and plain text, with "Only you and the admin can see it."
4. Link "User guidelines"

- Success: "Pseudonym saved." in a `role="status"` line under the button; header updates at once. Focus stays on the button.
- Suspended [D-11]: the field is read-only and the button is replaced by the text "You can't change your pseudonym while your account is suspended." The suspended notice above gives the reason.
- Loading: "Loading your account…". Failure: error box "Your account can't be loaded" with "Reload account".
- There is no change-password form: passwords are changed through a recovery link only.

### Pseudonym and password rules [default]

| Rule | Value |
|------|-------|
| Pseudonym length | 3 to 24, surrounding spaces removed |
| Characters [D-10] | A–Z, a–z, 0–9, `_`, `-`, and the German and French letters ä ö ü ß à â æ ç é è ê ë î ï ô œ ù û ÿ in both cases; starts with a letter or digit. No spaces or other alphabets, which rules out look-alike letters such as Cyrillic. Input is normalised (Unicode NFC) before it is checked |
| Uniqueness | Ignores case, accents and umlauts (`ü` counts as `u`, `ß` as `ss`, `æ` as `ae`, `œ` as `oe`), `_` and `-`; `0` counts as `o`, and `1`, `i`, `l` count as the same |
| Reserved | admin, administrator, moderator, gametutor |
| Old pseudonyms | Stay reserved for their former owner for good, so nobody can pose as them |
| Password | At least 10 characters and at most 72 bytes in UTF-8 (the backend limit, so letters like ä count twice), no composition rules. The backend minimum must be set to the same value |

The database enforces these rules; the page only explains them.

### Members `/admin/members` (admin)

Top to bottom, full content width:

1. `h1` "Members"
2. Section `h2` "Invite someone": "Email" (`type="email"`, `autocomplete="off"`, `plain`), hint "No email is sent. You copy the link and send it yourself.", primary "Create invite link" [D-01]
3. Section `h2` "Open invites" (accounts that have not finished joining), newest first
4. Section `h2` "Members", by pseudonym A–Z, ignoring case

Open invites are listed separately from members [default]. Each section is a `ul`; each row is a `li` in a surface box with a 2px border, gap 8px between rows. A row is **not** a tile: no shadow, no hover.

```
From 640px:
| {pseudonym}  [Admin][You]      [Active]     Joined 28 Dec 2026     [Create recovery link] [Suspend member] |
| {email}                                                                                                   |
| Suspended: Reason: {reason}  (suspended rows only, full width)                                            |

Below 640px (stacked):
| {pseudonym}            |
| {email}                |
| [Suspended]            |
| Joined 28 Dec 2026     |
| Reason: {reason}       |
| [Create recovery link] |
| [Reinstate member]     |
```

| Row | Name line | Tags | Date line | Actions |
|-----|-----------|------|-----------|---------|
| Open invite, within 24 hours | email | "Invite open" | "Link valid until {date, time}" | "New invite link", "Remove invite" |
| Open invite, older | email | "Invite expired" | "Link expired {date, time}" | "New invite link", "Remove invite" |
| Active member | pseudonym, email below | "Active" | "Joined {date}" | "Create recovery link", "Suspend member" |
| Suspended member | pseudonym, email below | "Suspended" | "Suspended {date}" and the reason | "Create recovery link", "Reinstate member" |
| Admin (own row) | pseudonym, email below | "Admin", "You", "Active" | "Joined {date}" | none. No suspend, also refused by the database [default] |

- Each row button has an accessible name with the person ("Suspend member Pixel_Pete", "New invite link for name@example.com", "Remove invite for name@example.com"), through visually hidden text.
- Dates: `<time datetime>`, shown as "28 Dec 2026" or "28 Dec 2026, 14:30" in the browser's time zone.
- "New invite link" acts at once, without confirmation [D-02]. "Create recovery link" also acts at once; the warning is in the dialog.
- While a row action runs, its button shows "Creating link…", "Suspending…", "Reinstating…" or "Removing…" with `aria-disabled`.
- Creating an invite for an address with an open invite renews it (no error). For an address that already has a member: field error "This address already has an account. Use "Create recovery link" in the member list."
- After success the email field is cleared and the lists are read again.
- A failed action shows an alert notice (`role="alert"`) in the row, dialog or form where it happened; nothing in the list changes until the server confirms.

**States**

| State | Shows |
|-------|-------|
| Loading | "Loading members…" in place of both lists; the invite form is usable |
| Failed or 10 s timeout | Error box "Members can't be loaded" with "Reload members" |
| No open invites | Muted line "No open invites. Create a link above to invite someone." |
| Only the admin in "Members" | The admin row, then "Nobody else has joined yet. Create an invite link above and send it to a friend." |

#### Link dialog (invite, renewed invite, recovery)

| Part | Invite | Recovery |
|------|--------|----------|
| Title | "Invite link for {email}" | "Recovery link for {pseudonym}" |
| Text | "Copy it now. It is shown only once. It works once and is valid for 24 hours." | "Copy it now. It is shown only once. It works once and expires within 24 hours." |
| Warning | "Send it only to this person: anyone who has it can use it." | same |
| If an earlier link existed or may exist | "Use the newest link. An earlier one may no longer work." | same |

- Read-only field "Link" (selects all its text on focus), primary "Copy link", secondary "Close link".
- Focus starts on "Copy link".
- Copied: "Link copied." in a `role="status"` line inside the dialog; the button stays usable.
- **Clipboard unavailable or refused** (for example the portal is opened over plain http on a local network): alert notice "Copying didn't work. Select the link and copy it by hand.", the field is focused with its text selected.
- After closing, the link exists nowhere in the interface: not in the list, the address or storage. A lost link is replaced with one click.
- A link is built for the portal address in use. The address decides the page: an account that has not finished joining gets a `/join` link, a finished one a `/new-password` link, whatever kind of token the backend uses.

#### Suspend dialog

- Title "Suspend {pseudonym}?"
- "They can still sign in and browse, but cannot contribute. They will see the reason you enter." [D-05]
- Field "Reason" (required, `maxlength` 200), focused on opening
- "Suspend member" (danger), "Keep member active" (secondary). Enter in the field suspends only with a non-empty reason.

#### Reinstate dialog

- Title "Reinstate {pseudonym}?"
- "They can contribute again. The notice and its reason are removed."
- Primary "Reinstate member", secondary "Keep suspension" (focused on opening)

#### Remove invite dialog [D-12]

- Title "Remove the invite for {email}?"
- "The link stops working. You can invite this address again later."
- "Remove invite" (danger), secondary "Keep invite" (focused on opening)
- Only for accounts that have not finished joining; the database refuses it for members. If the person finished joining in the meantime, the row shows "This person has already joined. Reload the members." and nothing is removed.
- Afterwards the row is gone, "Invite for {email} removed." is announced in the `role="status"` container, and focus goes to the "Open invites" heading. Someone who was in the middle of joining sees "This invite link no longer works" on their next step.

### Guidelines `/guidelines` and privacy notice `/privacy`

Static, public, readable without the backend. `.prose` column, left aligned within main.

`h1`, then muted "Version 1 · Last updated {date}", a short introduction, then numbered `h2` sections; lists as `ul`; no `h3`, no table of contents, no accordions.

**User guidelines** (`h1` "User guidelines") [D-08]
1. What Gametutor is for
2. Your account and pseudonym (by invitation, one person per account, no posing as others)
3. What you can add (links to helpful material about games; these features arrive later)
4. What is not allowed (illegal content, pirated or cheat sources, spam and advertising, insults, other people's personal data)
5. Links to other sites (the linked sites are responsible for their content)
6. What the admin can do (remove content, suspend an account with a reason the member sees)
7. If you disagree (talk to the admin)
8. Changes to these guidelines

**Privacy notice** (`h1` "Privacy notice") [D-08, D-09]
1. Who is responsible and how to reach them (contact setting)
2. What is stored when you only browse (server logs; no account needed)
3. What is stored about members (email address, password only as a hash, pseudonym and old pseudonyms, date and version of accepted guidelines, suspension with reason, sign-in records)
4. Who can see it (pseudonym: everyone; email: you and the admin)
5. Storage in your browser (the sign-in; no tracking or advertising cookies, no analytics, no external fonts)
6. Why it is stored
7. Services that process the data (the database and hosting providers, named before the release)
8. How long it is kept, including backups
9. Your rights (see, correct, delete: ask the admin; what you added may remain as "former member")
10. Changes to this notice

The texts are drafted during execution, in plain short English, checked against what is built, and reviewed by the user before the first real invite [D-08]. They are not legal advice.

**Contact setting** [D-09]: a runtime setting read from `config.json` (for example `privacyContact`), empty in the repository. When empty or unreadable, section 1 shows "[Contact not set yet]" inside an alert notice, so it cannot be missed. No personal data in code or repository.

**Guidelines version** [default]: acceptance is stored with version and date. A later version does not prompt anyone in this phase.

---

## Interaction and Accessibility Contracts

### Forms
- Validate on submit, not while typing. After a field had an error, check it again as it changes.
- On a failed submit, focus the first invalid field. A server error for a field (taken pseudonym) appears as that field's error and focuses it. An error for the whole form appears in an alert notice above the submit button.
- While a request runs: submit button `aria-disabled` with the pending label, further submits ignored, fields keep their values. After 10 seconds without answer, show the connection message and allow a retry.
- "Show password" switches the field between `password` and `text`; it starts unticked and does not move focus.
- Never clear the email or pseudonym after an error. Paste is allowed in password fields.

### Focus
| Event | Focus goes to |
|-------|---------------|
| Path change | main [P1]; no autofocus on form pages |
| Step 1 to step 2 on the same path | the new `h1` (`tabindex="-1"`) |
| Link problem replaces step 1 | its `h1` |
| Dialog opens | as listed per dialog |
| Dialog closes (also with Escape) | the button that opened it; if that button is gone, the name of that person's row, or the "Open invites" / "Members" heading |
| Link dialog after "Create invite link" closes | the email field |

### Announcements
- Loading and empty boxes `role="status"`, error boxes `role="alert"` [P1].
- Form and row errors `role="alert"`; field errors are read through `aria-describedby` when the field takes focus.
- Success lines ("Link copied.", "Pseudonym saved.", sign-in and sign-out, row results such as "{pseudonym} is suspended.") go into `role="status"` containers that exist before the text is put in.

### Targets and widths
- Buttons, inputs, checkbox rows and footer links are at least 44px high. Links inside sentences are exempt.
- No horizontal scrolling at 320px or at 200% zoom. Dialogs scroll inside when taller than the window.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA (phase) | "Create invite link" (admin), "Accept invitation" then "Join Gametutor" (invitee) |
| Header | "Sign in", "Finish joining", "Members", "Account", "Sign out", "Sign out and continue" |
| Other buttons | "Continue to new password", "Save new password", "Save pseudonym", "New invite link", "Remove invite", "Keep invite", "Create recovery link", "Suspend member", "Reinstate member", "Keep member active", "Keep suspension", "Copy link", "Close link", "Reload members", "Reload account", "Back to games" |
| Empty state heading and body | Open invites: "No open invites. Create a link above to invite someone." Members: "Nobody else has joined yet. Create an invite link above and send it to a friend." |
| Error state (server) | "Members can't be loaded" / "Your account can't be loaded", body "The server is not responding. It may be paused after a quiet period. Try again in a few minutes. If it still fails, tell the group's admin." with the reload button |
| Error in a form or row | "That didn't work. The server is not responding. Check your connection and try again." |
| Sign-in failed | "Email or password is wrong." |
| Too many attempts | "Too many attempts. Wait a few minutes and try again." |
| Email field | "Enter your email address." (sign-in) / "Enter a valid email address, like name@example.com." |
| Password field | "Enter your password." / "Use at least 10 characters." / "Use at most 72 characters. Letters like ä or é count twice." / "This password is too easy to guess. Choose another one." (only if the backend says so) |
| Pseudonym field | "Enter a pseudonym." / "Use 3 to 24 characters." / "Use only letters (also ä, ö, ü or é), digits, _ and -, starting with a letter or digit." / "That pseudonym is taken or too close to another one. Choose a different one." |
| Guidelines checkbox | "Accept the user guidelines to join." |
| Reason field | "Enter a reason. The member will see it." |
| Destructive confirmation | Suspend member: "Suspend {pseudonym}?" with required reason. Reinstate member (removes the reason): "Reinstate {pseudonym}?". Remove invite: "Remove the invite for {email}?". Renewing a link and signing out need no confirmation |

No copy promises or mentions an email from the portal. No dark patterns: nothing is pre-ticked, refusing is as visible as accepting, and there is no pressure or countdown.

---

## UI Considerations

Applicable state considerations resolved: 42 covered, 6 backstop, 0 unresolved (48 element and category pairs, grouped).

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| loading | Header (E1) | ✅ covered | With a stored session the action area is reserved and empty until the state is known; without one "Sign in" shows at once |
| error | Header (E1) | ✅ covered | If the account cannot be loaded it shows "Account" and "Sign out" and claims nothing about role or status |
| overflow, long-text | Header (E1) | 🧪 backstop | Visual check at 320px and at 200% zoom: admin header with a 24-character pseudonym wraps into rows, no horizontal scrolling, wordmark visible |
| empty | Sign-in, join, new password, account, invite and dialog forms (E2, E3, E4, E5, E8, E9) | ✅ covered | Validation on submit shows the field's own error text and focuses the first invalid field; nothing is sent |
| loading | The same forms (E2, E3, E4, E5, E8, E9) | ✅ covered | The submit button shows its pending label with `aria-disabled`, further submits are ignored, values stay; the account page first shows "Loading your account…" |
| error | Sign-in form (E2) | ✅ covered | Wrong password, unknown email and unfinished invite give the same message; too many attempts and connection failure have their own |
| error | Join and new password pages (E3, E4) | ✅ covered | A link that is expired, used, replaced or invalid shows one message; an address without token and a server failure have their own; a server failure allows a retry |
| error | Account, invite and dialog forms (E5, E8, E9) | ✅ covered | Errors appear where the action happened; the list changes only after the server confirms; refused clipboard access selects the link for copying by hand |
| partial | Join and new password pages (E3, E4) | ✅ covered | Interrupted joining returns to step 2; if only part was saved, sending again succeeds and an already set password causes no error |
| partial | Sign-in, account, invite and dialog forms (E2, E5, E8, E9) | ✅ covered | Each form saves one thing in one step, so nothing can be half saved; email and pseudonym input is never cleared after an error |
| long-text | Form fields (E2, E3, E4, E5, E8) | ✅ covered | Long input scrolls inside the field; `maxlength` 24 for pseudonyms; errors and hints wrap |
| long-text | Dialogs (E9) | 🧪 backstop | Visual check at 320px: a dialog with a 60-character email address in its title and a 200-character reason wraps, scrolls inside and stays within the window |
| overflow, long-text | Suspended notice (E6) | 🧪 backstop | Visual check at 320px: a 200-character reason without spaces wraps inside the notice |
| empty | Members and open invites (E7) | ✅ covered | "No open invites. …" and "Nobody else has joined yet. …" as in the Copywriting Contract |
| loading | Members and open invites (E7) | ✅ covered | "Loading members…" replaces both lists while the invite form stays usable |
| error | Members and open invites (E7) | ✅ covered | Failure or 10 seconds without answer shows "Members can't be loaded" with "Reload members", never an empty list |
| populated | Members and open invites (E7) | ✅ covered | Open invites newest first, members by pseudonym, each row with its tags, date and actions |
| partial | Members and open invites (E7) | ✅ covered | Someone who has not finished joining has no pseudonym and appears only under "Open invites" with the email address |
| zero-one-many | Members and open invites (E7) | ✅ covered | Zero invites and only the admin have their own text; one and many rows look the same; no counts are shown |
| overflow | Members and open invites (E7) | ✅ covered | The page scrolls; rows stack below 640px; no pagination for a small group |
| long-text | Members and open invites (E7) | 🧪 backstop | Visual check at 320px: a 60-character email address and a 24-character pseudonym wrap inside their row |
| loading, error | Guidelines and privacy pages (E10) | ✅ covered | Static text that needs no backend; if the contact setting is empty or unreadable, "[Contact not set yet]" shows in an alert notice |
| overflow, long-text | Guidelines and privacy pages (E10) | ✅ covered | Text column of `--text-width`, headings wrap, the page scrolls; footer links wrap |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not applicable (no shadcn) |
| third-party registries | none | not applicable |

---

## Open Technical Points (behaviour above holds either way)

For phase research; none of these changes what the user sees.

| Unknown | Contract |
|---------|----------|
| Whether expired, used and replaced links can be told apart | One combined message |
| Whether a new link invalidates the earlier one | It should. The copy only promises "Use the newest link" |
| Whether recovery links share the 24 hour setting | Copy says "within 24 hours"; the setting must not exceed it |
| Whether a second invite is possible after a used one | The button and the `/join` page stay the same; the token type is an implementation detail |
| Whether the real expiry time can be read | Show creation time plus the configured 24 hours |

Existing tests of the shell expect one header link and the footer text alone; they need updating with the header and footer.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS (flag cleared by the provenance line)

**Approval:** 2026-12-27
