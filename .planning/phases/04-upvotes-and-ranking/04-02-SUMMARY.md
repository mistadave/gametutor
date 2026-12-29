---
phase: 04-upvotes-and-ranking
plan: 02
subsystem: catalogue
requirements-completed: [CAT-05, CAT-06]
provides: [Popular and Trending scores, shareable catalogue sorting]
key-files:
  created:
    - supabase/migrations/20261229170100_game_rankings.sql
    - supabase/tests/database/game_rankings.test.sql
  modified:
    - src/app/catalogue/model/filter-games.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts
    - src/app/catalogue/pages/catalogue-page/catalogue-page.component.html
---

# Plan 04-02 · Rank the game catalogue

The catalogue opens alphabetically and retains the chosen “Popular” or “Trending” sort in the address. Scores include visible links on approved games. A score read failure keeps the catalogue usable and offers a retry.

Database checks passed for zero scores, the 30-day cutoff, moderation and counting each recent link once. The browser verified that a ranking URL selects the matching sort and that changing it updates the address.
