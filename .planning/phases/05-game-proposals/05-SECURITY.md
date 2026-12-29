---
phase: "05"
slug: game-proposals
status: verified
threats_open: 0
asvs_level: 1
register_authored_at_plan_time: false
---

# Phase 5 · Security checks

| Boundary | Enforcement | Evidence |
|---|---|---|
| Unverified callers or forged proposal fields | The Edge handler verifies the session and joined account before lookup. Submission accepts the QID and uses metadata fetched by the server. The database write is service-only and checks the live account under a lock. | Proposal HTTP and pgTAP tests |
| Private records and reserved IDs | Explicit grants protect proposal metadata. The active-member lookup exposes only QID and state. History filters by the authenticated owner. | Lookup, review and RPC allowlist pgTAP tests |
| Concurrent submission or review | The provider ID is unique across all states. Review locks the game row and returns a conflict for a concurrent or earlier decision. | Concurrent HTTP submission and duplicate-decision tests |
| External lookups | Requests target the fixed Wikidata Action API, reject HTTP redirects, use a deadline and bound search and batch size. No account details are sent to Wikidata. | Wikidata fixtures and handler inspection |
| Published catalogue | Existing RLS and ranking predicates include only approved rows. | Review pgTAP and portal lifecycle tests |

The phase plans lacked a formal threat register. The checks above were reconstructed from the implemented boundaries. The audit covered the local stack and source changes.
