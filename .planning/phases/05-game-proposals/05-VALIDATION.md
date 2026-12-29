---
phase: "5"
slug: game-proposals
status: draft
nyquist_compliant: false
wave_0_complete: false
---

# Phase 5 · Validation strategy

| Requirement | Evidence |
|---|---|
| PRP-01 | Edge fixtures exercise search, redirects, eligibility and enum mapping. Browser submits a QID and sees a pending proposal without entering catalogue metadata. |
| PRP-02 | pgTAP and HTTP tests cover approved, pending and rejected IDs, including two concurrent submissions and a redirect to an existing QID. |
| PRP-03 | pgTAP checks role boundaries, state transitions, required rejection reasons and catalogue RLS. Browser walks approval and rejection. |
| PRP-04 | pgTAP proves owner-only reads and a browser shows the correct status and reason to the proposer. |
| Backup and catalogue regression | Existing catalogue, ranking, backup/restore and public-route tests still pass. Restore an earlier backup without proposal metadata. |

After each change run the matching database, edge or Angular check. Use local fixture responses for the required suite. Before acceptance build the local portal, run the stack suite and smoke test, then manually try a real Wikidata search and the keyboard/mobile workflow.
