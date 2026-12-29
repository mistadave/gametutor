---
phase: "5"
slug: game-proposals
status: validated
nyquist_compliant: true
wave_0_complete: true
---

# Phase 5 · Validation strategy

| Requirement | Evidence |
|---|---|
| PRP-01 | Edge fixtures exercise search, redirects, eligibility and enum mapping. Browser submits a QID and sees a pending proposal without entering catalogue metadata. |
| PRP-02 | pgTAP and HTTP tests cover approved, pending and rejected IDs, including two concurrent submissions and a redirect to an existing QID. |
| PRP-03 | pgTAP checks role boundaries, state transitions, required rejection reasons and catalogue RLS. Browser walks approval and rejection. |
| PRP-04 | pgTAP proves owner-only reads and a browser shows the correct status and reason to the proposer. |
| Backup and catalogue regression | Existing catalogue, ranking, backup/restore and public-route tests still pass. Restore an earlier backup without proposal metadata. |

## Test infrastructure

Karma and Headless Chrome run the Angular specs. Node runs the Wikidata fixtures and the local stack suites. Supabase uses pgTAP for permissions and state transitions. Backup and restore run against an isolated Supabase project.

| Plan | Executed checks |
|---|---|
| 05-01 | pgTAP proposal storage, grants, slug collision and three duplicate states |
| 05-02 | Wikidata fixtures, pgTAP duplicate projection, real lookup through the Edge Runtime |
| 05-03 | Angular API and page specs, browser submission to a pending local row |
| 05-04 | pgTAP review, rankings, privacy and suspended owner history |
| 05-05 | Angular history and review specs, browser decisions and focus |
| 05-06 | Browser and HTTP lifecycle, isolated restore suite, build, architecture and Docker smoke checks |

Manual acceptance covers live Wikidata search through the interface and the full review with keyboard navigation and 200% zoom.

## Validation Audit 2026-12-29

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
