---
phase: 05-game-proposals
status: draft
---

# Phase 5 · Game proposal interface

## Member page

“My proposals” uses the signed-in access gate and lists the member's proposals with “Pending”, “Approved” or “Rejected”, including the rejection reason. An approved entry links to its game. Active members and admins see a “Propose a game” search on the same page. A suspended member can review existing proposals. Reuse the existing page frame, shared search field, buttons, notices and status messages.

Search on form submission. A result presents the name, mapped genre and platforms, a Wikidata link, and either a “Propose” action or a status explaining the duplicate. Keep the search input on failure and announce newly returned results or the outcome. Distinguish initial, waiting, empty, unavailable and successful states. Use the existing empty metadata conventions from the catalogue, with an explicit “Other” genre and no invented platforms.

## Admin page

“Game proposals” uses the admin gate. Show pending proposals with their source and catalogue metadata. Provide “Approve” and “Reject”. Require a reason in the reject dialog. Keep the row and typed reason on failure. After a decision, move focus to the next available action or the heading. The review route and its database reads should be reusable by the combined queue planned for Phase 6.

Keep the current GameTutor tokens and responsive layout. Confirm keyboard operation, visible focus and wrapping on a 320 px viewport. Check 200% zoom when changes affect layout or dialogs.
