---
phase: 04-upvotes-and-ranking
plan: 01
subsystem: links
requirements-completed: [VOT-01, VOT-02, VOT-03, ACC-07]
provides: [Private voting storage, signed-in vote mutation, public link counts and ordering]
key-files:
  created:
    - supabase/migrations/20261229170000_link_votes.sql
    - supabase/tests/database/link_votes.test.sql
  modified:
    - src/app/core/database.types.ts
    - src/app/links/data/links.api.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.ts
    - src/app/links/components/tutorials-section/tutorials-section.component.html
---

# Plan 04-01 · Vote on tutorial links

The game page exposes an “Upvote” toggle on eligible links. The database stores one current vote per member and link. It applies confirmed totals, vote ordering and account deletion independently of the browser. The list keeps the same keyboard focus when a confirmed vote changes its order.

The local database suite passed 279 assertions. The tutorial-links HTTP suite passed the concurrent duplicate vote and withdrawal test. The browser confirmed the ranking change and focus. The local coding harness began reading the schema but produced no edit after three intervals. Codex completed the implementation.
