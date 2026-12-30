---
phase: "6"
slug: reports-and-admin-queue
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-30"
reviewed_at: "2026-12-30"
---

# Phase 6 UI design contract

Members report tutorial links on game pages. Admins resolve reports and game proposals from one queue and manage game visibility from the catalogue. The UI uses English copy.

## Confirmed layout

- The admin queue is one page with two sections, “Open reports” and “Pending game proposals”, and a combined count.
- Game visibility is managed in the catalogue, with an admin view for hidden games.

## Design System

| Property | Value |
|---|---|
| Tool | none |
| Preset | Not applicable |
| Component library | GameTutor's own Angular shared UI |
| Icons | Existing `app-icon` icons from `src/app/shared/ui/icon/icons.ts`. Actions use visible text. |
| Font | Self-hosted Jersey 10 for headings and Atkinson Hyperlegible for body text and controls |

Use `src/styles/tokens.scss` and the existing app shell. Reuse `appButton`, `app-dialog`, `app-select-field`, `app-text-area`, `app-notice`, `app-status-message`, `app-filter-group` and `app-game-tile` where their existing patterns fit. Keep square corners, the 2px borders, the 4px focus outline and the existing motion rules. Use `--control-height` (44px) for interactive controls. No new component package or decorative visual assets are required.

## Spacing Scale

| Token | Value | Use |
|---|---|---|
| `--space-xs` | 4px | Labels and inline indicators |
| `--space-sm` | 8px | Row metadata and wrapped button groups |
| `--space-md` | 16px | Row padding, form fields and row actions |
| `--space-lg` | 24px | Dialog padding and heading-to-list gap |
| `--space-xl` | 32px | Status message padding |
| `--space-2xl` | 48px | Gap between queue sections |
| `--space-3xl` | 64px | Content-to-footer spacing in the shell |

## Typography

| Role | Size | Weight | Line height | Use |
|---|---|---|---|---|
| Label | `--font-size-label` (14px) | 400 or 700 | 1.5 | Metadata, status text, field hints and labels |
| Body | `--font-size-body` (16px) | 400 or 700 | 1.5 | Row headings, counts, notes and buttons |
| Heading | `--font-size-heading` (32px) | 400 | 1.125 | Queue section and dialog headings |
| Display | `--font-size-display` (48px) | 400 | 1.0 | Page titles |

## Color

| Role | Token and value | Use |
|---|---|---|
| Dominant (60%) | `--color-bg` `#12101C` | Page background |
| Secondary (30%) | `--color-surface` `#1E1B2E`, `--color-surface-raised` `#2A2640` | Review rows, dialogs, fields and raised controls |
| Accent (10%) | `--color-accent` `#A78BFA` | Uses listed below |
| Destructive | `--color-danger` `#FF7A7A` | Remove, reject and hide confirmations, field errors and alert notices |

Reserve the accent for the existing focus outline, underlined links, active navigation and pressed filter controls, existing hover treatments, and the primary button in report, retry or recovery states. “Hidden” and queue counts use text in the standard foreground palette. Pair every semantic color with a text label.

## Report a tutorial link

Place a secondary “Report link” action in each public tutorial row's actions on the game page for eligible active members and admins. Give it an accessible name containing the link title. Follow the existing contribution access rules for signed-out, joining and suspended visitors, including accepted guidelines. An ineligible visitor sees no report action.

Use the shared dialog with the link title as context, a required native reason select and an optional note textarea. Start the reason at “Choose a reason”. Use this option order: “Broken link”, “Wrong game”, “Spam”, “Breaks guidelines”, “Other”. Use the existing form validation and status announcement patterns. Focus the reason on open and on missing-reason submission. Keep form values after a failed request, and ignore repeat submissions while pending. On successful submission close the dialog, return focus to the row action, and announce receipt. “Close report form” or Escape returns focus to the originating action. Reporting leaves the link visible until an admin acts.

## Admin queue

Use the admin access gate for `/admin/queue`. The admin header has one “Admin queue” entry in place of “Game proposals”. Keep existing `/admin/game-proposals` links working through the queue. Use the existing active navigation style.

After the H1 and combined count, show “Open reports” followed by “Pending game proposals”. Use semantic section headings and lists in one column. A report row shows the link title, game name, reason and optional note, with “Remove link” and “Dismiss report” actions. Preserve the existing proposal row metadata, Wikidata link, “Approve” and “Reject” actions and required rejection reason from Phase 5.

The combined count is open reports plus pending proposals. Render it once both section counts are known, with “0 items to review”, “1 item to review” or “{n} items to review”. With one section unavailable, keep the other usable, explain why the total is unavailable, and offer a section retry. Each section has its own loading and empty state. Use one polite announcement for a confirmed decision, including the updated count when known. The count and row update after confirmation. If removing a link resolves several reports, apply the server-confirmed result to all affected rows and the count.

“Remove link” opens the existing removal confirmation pattern with a required reason and Phase 3 wording about author visibility and restoration. “Dismiss report” confirms closure while leaving the link available. Use a neutral confirm control for dismissal. During a decision, make repeated submission of that decision unavailable and keep its row in place. On failure show the relevant error and retain the entered reason while the dialog is open. When another admin has already handled an item, refresh the affected section and explain the change. When the acted-on row disappears, focus the next available action in that section, or its heading if the section is empty. On cancel return focus to the initiating button.

Chat notifications for new reports or proposals are part of the phase requirement. The current project state leaves the destination open. The report submission and proposal submission confirmations reflect whether the item was recorded, independent of notification delivery.

## Game visibility in the catalogue

In the catalogue, give admins a “Visibility” control with “Public games” as the initial view and “Hidden games” as the other view. Use the catalogue's existing filter styling, search and tile layout. Keep the visibility control reachable while a view is empty or loading. Visitors and regular members browse the public view, and a direct link to a hidden game uses the existing “Game not found” state.

Keep the game tile's link to the game detail. On the game page give admins “Hide game” for public games and “Show game” for hidden games. Show a textual “Hidden from the public catalogue” status on hidden-game pages for admins. Confirm hiding with the name and its effect on public visibility. Showing a game again returns it to public browsing with its links intact. Use a secondary “Show game” action and announce its result. After a successful change, the admin can stay on the game page, with focus on the replacement visibility action. “Back to games” returns to the catalogue view the admin came from. Keep the current state after failure and offer a retry.

## Copywriting Contract

| Element | Copy |
|---|---|
| Report action, dialog and submit | “Report link” |
| Report fields and exit | “Reason”, “Choose a reason”, “Note (optional)”, “Close report form” |
| Report validation, progress and success | “Choose a reason.”, “Sending report…”, “Report sent.” |
| Report retry | “Your report couldn't be sent. Try again.” |
| Queue title and sections | “Admin queue”, “Open reports”, “Pending game proposals” |
| Queue loading | “Loading reports…”, “Loading game proposals…” |
| Queue empty sections | “There are no open reports.”, “There are no pending proposals.” |
| Queue load errors | “Reports couldn't be loaded.” with “Reload reports”, “Game proposals could not be loaded.” with “Reload proposals” |
| Queue partial result | “The total is unavailable until both lists load.” |
| Report removal | “Remove this link?”, “Reason”, “Remove link”, “Keep link”. Use the existing removal warning and reason validation. |
| Dismiss confirmation | “Dismiss this report?” and “The report will close. The link will stay available.” Buttons “Dismiss report” and “Keep report open”. |
| Decision status | “Removing…”, “Dismissing…”, “Link removed.”, “Report dismissed.” |
| Decision retry | “This change couldn't be saved. Try again.” |
| Stale queue item | “This item has already been handled. The queue has been updated.” |
| Proposal decisions | “Approve”, “Reject”, “Reject proposal”, “Rejection reason”, “The proposer can see this reason.” |
| Catalogue visibility | “Visibility”, “Public games”, “Hidden games” |
| Hidden view loading, empty and retry | “Loading hidden games…”, “There are no hidden games.”, “Hidden games couldn't be loaded.” with “Reload hidden games” |
| Hidden game status | “Hidden from the public catalogue” |
| Hide confirmation | “Hide this game?” and “{game} will disappear from the public catalogue. Its tutorial links will be kept.” Buttons “Hide game” and “Keep game visible”. |
| Show action | “Show game” |
| Visibility progress and outcomes | “Hiding game…”, “Showing game…”, “Game hidden.”, “Game is visible again.” |
| Visibility retry | “Game visibility couldn't be changed. Try again.” |

## Responsive and keyboard behavior

Use the existing native controls, focus styles and dialog containment. Keep one logical tab order across both sections. Render user-supplied names, reasons and notes as plain text and allow long words to wrap. Let action groups wrap and the page scroll vertically. Check the admin header, queue rows, catalogue views and dialogs at 320px and 200% zoom, including long titles, long notes, failed writes and focus after the last row disappears.

## Registry Safety

| Registry | Blocks | Safety gate |
|---|---|---|
| shadcn and third-party registries | None | Not applicable |

## UI Considerations

| Category | Element(s) | Status | Resolution / Reason |
|---|---|---|---|
| Empty, populated, zero-one-many | Tutorial rows, both queue lists, hidden games | ✅ covered | Tutorial rows expose one report action per eligible row. The two queue sections and the hidden-games view show their documented empty states. The combined total uses the specified zero, singular and plural copy. |
| Empty, partial | Report and moderation dialogs | ✅ covered | The report starts with a reason prompt and accepts an empty note. Remove and reject require a reason. Dismiss and hide show the consequence and the available exits before confirmation. |
| Loading | Report form, moderation dialogs, queue, catalogue, game visibility | ✅ covered | Each queue section and the hidden-games view show their own loading state. Pending writes disable repeat submission while preserving the current row, form and visibility state. |
| Error | Tutorial report, moderation, queue, catalogue, game visibility | ✅ covered | Failed writes retain the current state and any entered text while the dialog remains open. Each failed queue section and the hidden-games view offer their documented reload action. |
| Partial | Tutorial row, queue, catalogue | ✅ covered | An unavailable report action leaves the tutorial row usable. An unavailable queue section leaves the other section usable and suppresses the combined total. Catalogue controls stay available while a view loads or has no results. |
| Populated | Tutorial rows, queue sections, hidden games | ✅ covered | Eligible rows expose the report action. Each queue section shows its documented row metadata and actions. Hidden-game tiles link to the game details available to admins. |
| Overflow, long-text | Tutorial actions, navigation, queue, notes, catalogue, dialogs, game detail | ✅ covered | At 320px and 200% zoom, long titles and notes wrap, action groups stay reachable, and the page or dialog scrolls vertically as needed. |
| Focus after completion | Dialogs, queue and game visibility | ✅ covered | Closing a report form returns focus to its action. A resolved queue item moves focus to the next action or the empty section heading. A visibility change moves focus to the replacement action. |

## Checker Sign-Off

- [x] Dimension 1 Copywriting · FLAG. The existing proposal buttons “Approve” and “Reject” could name the proposal.
- [x] Dimension 2 Visuals · FLAG. The catalogue and detail sections leave the visual priority of the new controls implicit.
- [x] Dimension 3 Color · PASS
- [x] Dimension 4 Typography · PASS
- [x] Dimension 5 Spacing · PASS
- [x] Dimension 6 Registry Safety · PASS
- [x] Dimension 7 Inventory Provenance · PASS

**Approval** approved 2026-12-30
