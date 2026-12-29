---
phase: 05-game-proposals
verified: 2026-12-29T22:56:58Z
status: human_needed
score: 4/4 requirements verified by automation
covered_files: [".planning/phases/05-game-proposals/05-01-PLAN.md", ".planning/phases/05-game-proposals/05-01-SUMMARY.md", ".planning/phases/05-game-proposals/05-02-PLAN.md", ".planning/phases/05-game-proposals/05-02-SUMMARY.md", ".planning/phases/05-game-proposals/05-03-PLAN.md", ".planning/phases/05-game-proposals/05-03-SUMMARY.md", ".planning/phases/05-game-proposals/05-04-PLAN.md", ".planning/phases/05-game-proposals/05-04-SUMMARY.md", ".planning/phases/05-game-proposals/05-05-PLAN.md", ".planning/phases/05-game-proposals/05-05-SUMMARY.md", ".planning/phases/05-game-proposals/05-06-PLAN.md", ".planning/phases/05-game-proposals/05-06-SUMMARY.md", ".planning/phases/05-game-proposals/05-RESEARCH.md", ".planning/phases/05-game-proposals/05-REVIEW.md", ".planning/phases/05-game-proposals/05-SECURITY.md", ".planning/phases/05-game-proposals/05-UI-REVIEW.md", ".planning/phases/05-game-proposals/05-UI-SPEC.md", ".planning/phases/05-game-proposals/05-VALIDATION.md", "src/app/app-header.component.html", "src/app/app-header.component.scss", "src/app/app-header.component.spec.ts", "src/app/app.component.ts", "src/app/app.routes.ts", "src/app/catalogue/data/game.store.ts", "src/app/catalogue/index.ts", "src/app/catalogue/model/genres.ts", "src/app/catalogue/model/platforms.ts", "src/app/core/database.types.ts", "src/app/legal/pages/privacy-page/privacy-page.component.html", "src/app/legal/pages/privacy-page/privacy-page.component.spec.ts", "src/app/proposals/data/proposals.api.spec.ts", "src/app/proposals/data/proposals.api.ts", "src/app/proposals/index.ts", "src/app/proposals/model/proposal.ts", "src/app/proposals/pages/my-proposals-page/my-proposals-page.component.html", "src/app/proposals/pages/my-proposals-page/my-proposals-page.component.scss", "src/app/proposals/pages/my-proposals-page/my-proposals-page.component.spec.ts", "src/app/proposals/pages/my-proposals-page/my-proposals-page.component.ts", "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.html", "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.scss", "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.spec.ts", "src/app/proposals/pages/review-proposals-page/review-proposals-page.component.ts", "supabase/functions/game-proposals/deno.json", "supabase/functions/game-proposals/handler.ts", "supabase/functions/game-proposals/index.ts", "supabase/functions/game-proposals/wikidata.test.ts", "supabase/functions/game-proposals/wikidata.ts", "supabase/migrations/20261229180000_game_proposals.sql", "supabase/migrations/20261229180100_game_proposal_lookup.sql", "supabase/migrations/20261229180200_game_proposal_review.sql", "supabase/tests/database/game_proposal_lookup.test.sql", "supabase/tests/database/game_proposal_review.test.sql", "supabase/tests/database/game_proposals.test.sql", "supabase/tests/database/members_access.test.sql", "tests/browser/game-proposals.test.mjs", "tests/integration/game-proposals.test.mjs", "tests/integration/proposal-fixture.mjs", "tests/integration/restore.test.mjs"]
covered_digest: "v4:sha256:90b1a6b59381a46888d562dded47be6827e450d1db6c6bc9d3f6767839c97949"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Try a live Wikidata search from My proposals."
    expected: "Minecraft is already in the catalogue. Portal 2 has a proposal action if its ID is still available. Game metadata and the Wikidata link are clear."
    why_human: "Product acceptance of live search results and source presentation."
  - test: "Review proposals with a keyboard at 200% zoom."
    expected: "Search, result actions, review, the rejection dialog and the decision status remain usable. Focus is visible and returns to the review heading after a decision."
    why_human: "Visual acceptance of focus, wrapping and dialogue readability in the user's browser."
---

# Phase 5 · Verification

| Requirement | Evidence |
|---|---|
| PRP-01 | Wikidata metadata fixtures and live Edge lookup. Chrome submits the QID and the local database records it as pending. |
| PRP-02 | Tests cover all duplicate states, redirects and concurrent submissions. The UI explains reserved IDs. |
| PRP-03 | Database tests cover roles, only-pending decisions, reason validation and approved-only visibility. Chrome exercises approval and rejection. |
| PRP-04 | The member browser sees its own history and rejection reason. Database tests cover isolation and suspended owners. |

The production build, architecture check, local container rebuild and public-route smoke checks passed. All 1,026 Angular tests, 317 pgTAP checks, four Wikidata fixture cases and 56 stack tests passed. The stack count includes seven isolated restore tests.

Live lookups returned Minecraft as approved and Portal 2 as available. Both proposal routes and keyboard search with populated fixture results fit at 320 px. The manual acceptance steps are in `05-UAT.md`.
