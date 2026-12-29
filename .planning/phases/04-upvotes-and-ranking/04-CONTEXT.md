# Phase 4 · Upvotes and Ranking

**Gathered** 2026-12-29

**Status** Ready for planning

<domain>
## Phase Boundary

Members can add and withdraw an upvote on somebody else's tutorial link. Visitors see public tutorial links ranked by votes and can sort the game catalogue by name, total votes or recent activity. When an account is deleted, its votes are removed and its links remain attributed to “former member”.

</domain>

<decisions>
## Implementation Decisions

### Catalogue ranking

- **D-01:** “Trending” looks back over a rolling 30-day window. Each new link and each upvote in that window contributes one point. As implementation guidance, count current votes and visible links on approved games. Removing a vote or hiding a link removes its contribution. Use creation timestamps for window membership.
- **D-02:** The catalogue opens alphabetically as it does today. “Popular” and “Trending” are selectable. “Popular” counts current upvotes on visible links across all time. Reuse the existing catalogue URL state for the selected sort. Use the existing alphabetical ordering to break catalogue ties.

### Voting and membership

- **D-03:** Votes cast before a suspension continue to count. A suspended member cannot add or withdraw votes until reinstated.
- Enforce one current vote per member and link in the database. Only signed-in, active members can vote on eligible links, including admins acting as members. A member cannot vote on their own link.
- Public game pages rank links by current vote count, then by newest link first. Retain a stable final tie-breaker.
- Deleting an account removes that account's votes. Its published links retain existing visibility and the existing “former member” attribution.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md`, Phase 4 · Feature scope, dependencies and success criteria.
- `.planning/REQUIREMENTS.md`, VOT-01 to VOT-03, CAT-05, CAT-06 and ACC-07 · Acceptance requirements.
- `.planning/PROJECT.md` · Invitations, positive voting and phase boundaries.
- `.planning/phases/01-public-game-catalogue/01-CONTEXT.md` · Catalogue URL state, alphabetical ordering and module boundaries.
- `.planning/phases/02-members-by-invitation/02-CONTEXT.md` · Account states and write permissions.
- `.planning/phases/03-tutorial-links/03-CONTEXT.md` and `.planning/phases/03-tutorial-links/03-UI-SPEC.md` · Link presentation, filtering, author bylines and moderation.
- `supabase/migrations/20261228130000_links.sql` and `supabase/migrations/20261228160000_link_moderation.sql` · Link visibility, attribution and permission rules.
- `supabase/migrations/20261229160000_link_rate_limit.sql` and `supabase/migrations/20261229161000_link_moderation_audit.sql` · Current add-link and moderation behaviour.

</canonical_refs>

<code_context>
## Existing Code Insights

- `src/app/links/data/links.api.ts` maps link rows and currently supplies a vote count of zero. The shared link row already renders the count and “former member”.
- `src/app/links/components/tutorials-section/tutorials-section.component.ts` owns the game page's link list, account-aware actions and URL-backed link filters.
- `src/app/catalogue/pages/catalogue-page/catalogue-page.component.ts` derives its filters from the route query parameters. `src/app/catalogue/model/filter-games.ts` handles parsing and serialization. The catalogue consumes link statistics via the links feature's public entry point.
- Existing RPCs enforce mutation permissions and public visibility in the database. Account deletion already detaches a link from its original author.

</code_context>
