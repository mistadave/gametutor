---
phase: 07-ui-refinement
plan: "01"
status: complete
requirements-completed: [UI-02]
completed: 2026-12-30
---

# Summary 07-01: Slim filter bar on the games page

Search, genre, platform and sort stand in one bar. The first tiles start at 304px instead of 647px
(window 1647 x 919). New shared component `filter-menu`; `hideLabel` on filter group, input and select field.

## Checks

- 465 unit tests, build, architecture check and 37 script tests pass
- Browser tests: all pass, except that 4 of 6 in `tutorials.test.mjs` fail on this machine, because Baldur's
  Gate 3 is hidden in the local database. A temporary copy that uses Factorio passes 6 of 6
- Not run: `tests/integration`, as database and scripts are unchanged
- Looked at in Chrome at 1647, 768, 640, 375 and 360px, as visitor, and as admin at 1647 and 375px
- Keyboard: open with Enter, choose with Space, close with Escape or by tabbing out

## Deviations

- The placeholder of the search reads "Search games" instead of "Game name", as the label is no longer visible
- At 360px or with chosen filters the sort field can wrap into a third line

The user accepted the look on 2026-12-30.
