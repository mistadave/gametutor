# Phase 6 — UI Review

**Audited:** 2026-12-30
**Baseline:** 06-UI-SPEC.md
**Screenshots:** captured with headless Chromium against http://localhost:8080 at 320x640, 640x400 at 2x (equivalent to 200% zoom of 1280x800) and 1440x900. Stored outside the repo in `/tmp/claude-1000/s/729660377196/scratchpad/ui/shots/`.
**Interaction captures:** off (the chrome-devtools capture was not requested). The interaction states below were driven by a DevTools-protocol script.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Spec strings match; report rows show unlabelled values |
| 2. Visuals | 2/4 | Queue rows are flat: no surface, weak titles, no way to open the reported link |
| 3. Color | 3/4 | Queue rows lack the specified surface colour |
| 4. Typography | 2/4 | Queue row headings use the pixel font at 16px and are hard to read |
| 5. Spacing | 3/4 | 48px between the page title and the count; large error box inside dialogs |
| 6. Experience Design | 2/4 | A failed removal leaves the focused button out of view |

**Overall: 15/24**

No horizontal scrolling and no clipped page text was found in any captured state: `scrollWidth` equalled `clientWidth` for the page and for every open dialog at all three sizes. The only element wider than its box was the one-line "Reason" input, which scrolls as inputs do.

---

## Top 3 Priority Fixes

1. **Pixel font at 16px in queue rows** (`open-reports.component.scss:33-35`, `review-proposals-page.component.scss:20-22`). The global `h1`-`h6` rule gives these `h3` elements Jersey 10, and only the size is overridden. `tokens.scss` reserves that font for 32px and larger. The admin can barely read which link or game a row is about. Add `font-family: var(--font-body); font-weight: 700;`, as `link-row.component.scss:31` sets the body font for link titles.
2. **Failed decision pushes the dialog actions out of view** (`open-reports.component.html:58-60`, `:71`; `review-proposals-page.component.html:56-58`). The centred `app-status-message` (48px icon, 32px padding) is inserted above the buttons. At 320px the remove dialog grows to 757px in a 604px box, and at 200% to 537px in 364px. Focus stays on "Remove link", which is no longer visible, and the dialog does not scroll to it. Use the compact `app-notice kind="alert" role="alert"`, as the report and hide dialogs do, and check that the focused button is in view.
3. **A report cannot be checked from the queue** (`open-reports.component.html:19-24`). There is no link to the reported URL or to the game page, so "Broken link" or "Wrong game" cannot be verified where the decision is made. The spec does not require this; it is a usability gap. Add the URL as an external link and link the game name (this needs the read function to return them).

---

## Detailed Findings

### 1. Copywriting (3/4)
- The report, queue, dismiss, hide and visibility strings seen on screen match the contract.
- WARNING: `open-reports.component.html:20-23` prints game name, reason and note as bare paragraphs. A row shows "Other" or "Spam" alone, with nothing saying it is the reason. Prefix "Game:", "Reason:" and "Note:".
- WARNING: two reports of one link produce identical rows and identical accessible names ("Dismiss report: <title>"). No date or reporter tells them apart.
- Minor: `review-proposals-page.component.html:61` says "Cancel", where the other dialogs name the outcome ("Keep link", "Keep report open").

### 2. Visuals (2/4)
- WARNING: title, game, reason and note have the same visual weight, and the title looks smaller than the body text under it (see fix 1). A long note dominates the row.
- WARNING: no access to the reported link or its game (fix 3).
- WARNING: on a hidden game the status and "Show game" sit below the whole header card (`game-page.component.html`, `.visibility`). With a long name at 320px or at 200% they are well below the first screen, so the page does not at first read as hidden.
- The catalogue's Visibility control, the hidden tiles and the empty, error and partial states read clearly.

### 3. Color (3/4)
- WARNING: the spec assigns `--color-surface` to review rows. `open-reports.component.scss:26-31` and `review-proposals-page.component.scss` set a border only, so rows sit on the page background.
- Minor: "Approve" is a primary (accent) button (`review-proposals-page.component.html:26`), outside the accent uses the spec lists; it carries over from Phase 5.
- Destructive controls use the danger colour with a text label. No hardcoded colours were seen in the files read.

### 4. Typography (2/4)
- BLOCKER-level defect for legibility: `h3` row headings in Jersey 10 at `--font-size-body` (fix 1), in both queue sections at every size.
- Other sizes and weights follow the four declared roles.

### 5. Spacing (3/4)
- WARNING: `admin-queue-page.component.ts:27` applies `--space-2xl` (48px) between all children, so the count is detached from the H1. The spec reserves 48px for the gap between queue sections. Group the H1, count and announcement.
- WARNING: the dialog error box (fix 2) uses the 32px status-message padding inside an already padded dialog.
- Minor: queue row actions use `--space-sm` while dialog actions use `--space-md`.

### 6. Experience Design (2/4)
- WARNING (high): the focused button is out of view after a failed removal (fix 2).
- WARNING: "Report sent." goes only to a visually hidden region (`tutorials-section.component.html:114`, `.ts:250`). The dialog closes and a sighted member sees no change, so may report again. Show a visible notice.
- WARNING: the dismiss dialog opens with focus on "Dismiss report" (the confirming action), so Enter twice from the row dismisses. The hide dialog focuses "Keep game visible". Put `autofocus` on "Keep report open" (`open-reports.component.html`, dismiss branch).
- Minor: while a proposal decision is pending, "Approve" and "Reject proposal" only turn disabled and show no progress text.
- Verified working: focus on the reason field on open; focus return after Escape, "Keep report open", "Cancel" and a sent report; focus to the next row and then to the "Open reports" heading after dismissals; focus on the replacement button after hide and show; entered values kept after a failed report and removal; a member gets "Game not found" for a hidden game; partial queue and hidden-view load errors offer a reload.

Registry audit: skipped, the project has no shadcn.

## Not checked
- Loading states, "Load more", the stale-item message and suspended or joining visitors (no screenshots).
- A confirmed "Remove link", "Approve" or "Reject" was not inspected on screen.
- A failed proposal decision and a failed hide inside its dialog (code only).
- Real browser zoom, touch devices, screen readers, Firefox and WebKit. 200% was emulated by viewport and device scale factor.

## Files Audited
- `06-UI-SPEC.md`, `src/styles/tokens.scss`, `src/styles/_mixins.scss`, `src/styles.scss`
- `reports/pages/admin-queue-page`, `reports/components/open-reports`
- `proposals/pages/review-proposals-page`
- `links/components/report-link-dialog`, `links/components/tutorials-section`
- `catalogue/pages/game-page`, `catalogue/pages/catalogue-page`
- `app-header.component`, `shared/ui` (dialog, button, status-message, notice, filter-group, select-field)

The eight SUMMARY.md files were read; they list the 320px and 200% checks as open. The legal page templates were not reviewed.

## Follow-up of 2026-12-30

Fixed in 090d372 and checked with the same screenshots: body font and surface colour of the queue rows, the compact error box in the queue dialogs, the gap between title and count, and the first focus on "Keep report open".

At 200% with a title of about 90 characters the remove dialog still scrolls to its buttons after a failure; the error itself is in view.

Open, for the user: links from a report to the reported address and its game, a visible "Report sent." besides the announcement, labels for game, reason and note, and "Hidden from the public catalogue" higher on the game page. The scores above are those of the audit, before the fixes.
