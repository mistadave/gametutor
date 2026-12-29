---
phase: "4"
slug: upvotes-and-ranking
status: draft
nyquist_compliant: false
wave_0_complete: false
---

# Phase 4 · Validation strategy

| Requirement | Check | Runner |
|---|---|---|
| VOT-01, VOT-02 | One vote per member and link. Withdrawal, retries, concurrent submissions, visitors, own links, suspended accounts and removed links. | pgTAP and local HTTP integration |
| VOT-03 | Counts and descending sort. Newest first on tied counts. Stable order after a vote and visible focus. | pgTAP, Jasmine, browser |
| CAT-05 | Sort by total votes on visible links. Zero-score games and ties preserve alphabetical order. | pgTAP, Jasmine |
| CAT-06 | New links and votes contribute independently. Check the 30-day cutoff and URL persistence. | pgTAP, Jasmine, browser |
| ACC-07 | Account deletion clears its votes and link attribution remains «former member». | pgTAP, Jasmine |
| REL-03 regression | A local backup and restore preserves current votes and supports backups created before voting. | HTTP stack integration |

Run the tests for the touched layer per plan. Before acceptance run the full frontend and local stack suites, then verify the portal with the existing smoke script. Manually check the game row and catalogue at 320 px width, 200% zoom and with keyboard navigation.
