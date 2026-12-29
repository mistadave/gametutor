---
phase: 04-upvotes-and-ranking
status: draft
---

# Phase 4 · Voting and ranking interface

## Game page

Keep the existing link row, filters and byline. Add an “Upvote” control to the row actions for eligible links on the public game page. Show the count in the existing byline. Use a pressed toggle with the accessible name “Upvote” and aria-pressed reflecting the current vote. Provide visible focus and keep it on that link's control when the result changes the order of the list.

Visitors and members who cannot vote see the count. Unavailable controls have no interactive placeholder. “My links” shows counts without voting controls. Removed links remain in their existing sections and have no voting control.

While a request is pending, prevent duplicate activation of the same link and retain the last confirmed vote state. If the request fails, keep the previous state and show a retryable, announced error near the affected link. Reuse the existing button, status-message and focus patterns.

## Catalogue

Use the shared select field with label “Sort by” and choices “Alphabetical”, “Popular” and “Trending”. Retain the existing layout, search and filters. Keep sorting in the address and omit the default alphabetic choice. Clear filters affects search and filter choices while preserving the selected sort.

On an initial ranked read, indicate loading. A failure shows a retryable ranking message while keeping the game list usable in alphabetical order. If cached scores are available, keep the existing order during a refresh and distinguish any failure from a confirmed ranking. Use existing tokens, mobile layouts and keyboard conventions.
