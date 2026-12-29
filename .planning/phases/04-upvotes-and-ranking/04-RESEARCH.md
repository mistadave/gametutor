---
phase: 04-upvotes-and-ranking
---

# Phase 4 · Repository research

- The existing link API calls game_links, my_links and link_counts. Its mapper supplies zero votes today. Preserve the complete read contract while adding counts and enough viewer-specific state to render the vote control. Update generated database types from the local stack.
- The existing accounts table and RPCs distinguish active members, visitors, suspended members and admins. Store votes in a private table with a unique member/link key and cascading foreign keys. Author attribution already survives account deletion. A database operation should accept the desired state so retries produce the same result.
- Authorize the actor and lock the account and link during vote mutations so concurrent suspension or moderation produces a consistent result. The uniqueness constraint guarantees one vote per pair. Keep the public counts independent of voter identities.
- Count votes and recent links independently before combining by game to avoid counting one new link once per vote. Removed links do not contribute. Use database timestamps and a rolling 30-day interval. Preserve alphabetical input order on tied catalogue scores.
- The catalogue already uses URL-backed filters through readFilter and toQueryParams. Reuse the existing link statistics resource and its refresh and error behavior where appropriate. Preserve the current link-count API and the catalogue's behavior for visitors when ranking data is unavailable.

## Validation architecture

Use pgTAP and local HTTP integration to verify access rules, account/link deletion, duplicate requests and aggregates. Use the existing Jasmine component tests for state and error handling, router-backed sorting and focused controls. Add a browser test for voting then catalogue sorting. Verify the Docker build against the same local stack.
