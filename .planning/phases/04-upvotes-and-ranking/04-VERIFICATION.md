---
phase: 04-upvotes-and-ranking
verified: 2026-12-29T16:54:56Z
status: passed
score: 6/6 requirements verified by automation
covered_files: [".planning/phases/04-upvotes-and-ranking/04-01-PLAN.md",".planning/phases/04-upvotes-and-ranking/04-01-SUMMARY.md",".planning/phases/04-upvotes-and-ranking/04-02-PLAN.md",".planning/phases/04-upvotes-and-ranking/04-02-SUMMARY.md",".planning/phases/04-upvotes-and-ranking/04-03-PLAN.md",".planning/phases/04-upvotes-and-ranking/04-03-SUMMARY.md","src/app/catalogue/model/filter-games.spec.ts","src/app/catalogue/model/filter-games.ts","src/app/catalogue/pages/catalogue-page/catalogue-page.component.html","src/app/catalogue/pages/catalogue-page/catalogue-page.component.spec.ts","src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts","src/app/core/database.types.ts","src/app/legal/pages/privacy-page/privacy-page.component.html","src/app/legal/pages/privacy-page/privacy-page.component.spec.ts","src/app/links/components/tutorials-section/tutorials-section.component.html","src/app/links/components/tutorials-section/tutorials-section.component.spec.ts","src/app/links/components/tutorials-section/tutorials-section.component.ts","src/app/links/data/link-counts.ts","src/app/links/data/links.api.spec.ts","src/app/links/data/links.api.ts","src/app/links/data/links.testing.ts","src/app/links/index.ts","src/app/links/model/link.ts","supabase/migrations/20261229170000_link_votes.sql","supabase/migrations/20261229170100_game_rankings.sql","supabase/tests/database/game_rankings.test.sql","supabase/tests/database/link_votes.test.sql","supabase/tests/database/members_access.test.sql","tests/browser/tutorials.test.mjs","tests/integration/restore.test.mjs","tests/integration/tutorials.test.mjs"]
covered_digest: "v4:sha256:9a035c10e8066383f201809d15b32a6282394781788c57e1f3c4d39f2889ad3d"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Walk through the voting, catalogue and keyboard checks in 04-UAT.md."
    expected: "The confirmed state, data visibility, sort and focus are clear in the local portal."
    why_human: "Visual judgement and acceptance of the member workflow."
---

# Phase 4 · Verification

| Requirements | Evidence |
|---|---|
| VOT-01 and VOT-02 | Database rights and uniqueness, HTTP withdrawal and concurrency, browser upvote and focus. |
| VOT-03 | Database sorts by votes then date. Browser confirms a voted older link moves above a newer one. |
| CAT-05 and CAT-06 | Database score checks include excluded content, the 30-day window and ties. Angular checks catalogue ordering and the browser verifies URL-backed sorting. |
| ACC-07 | Database deletes votes with the account and preserves the links with empty author attribution. |

Automated results: 279 database checks, 1,012 Angular tests, 37 architecture tests, 47 non-restore stack tests and six isolated restore tests passed. The production build and Docker smoke checks passed. The stack was rerun in two parts after fixing the test setup.

All four manual acceptance tests passed. See `04-UAT.md`.
