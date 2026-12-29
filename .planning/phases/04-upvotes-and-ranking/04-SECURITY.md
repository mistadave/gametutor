---
phase: "04"
slug: upvotes-and-ranking
status: verified
threats_open: 0
asvs_level: 1
---

# Phase 4 · Security checks

| Boundary | Enforcement | Evidence |
|---|---|---|
| Guests and suspended accounts cannot vote | Explicit RPC grants and an active account check at mutation time | `supabase/tests/database/link_votes.test.sql`, `supabase/tests/database/members_access.test.sql` |
| Members cannot vote on their own links or links outside the visible list | The write RPC checks ownership and approved game visibility while holding the target row lock | `supabase/tests/database/link_votes.test.sql` and migration inspection |
| Repeated votes and concurrent changes | Composite key and a desired-state RPC serialize changes per link | `tests/integration/tutorials.test.mjs` |
| Voter identities and removed links | Private table with no client grants or policies. Public RPCs return totals and the caller's own vote state. Ranking excludes removed links. | `supabase/tests/database/link_votes.test.sql`, `supabase/tests/database/game_rankings.test.sql` |
| Deletion of the voting account or link | Foreign keys cascade to votes. Original links survive their author's account deletion. | `supabase/tests/database/link_votes.test.sql` |
