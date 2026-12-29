---
phase: 04-upvotes-and-ranking
plan: 03
subsystem: verification
requirements-completed: [VOT-01, VOT-02, VOT-03, CAT-05, CAT-06, ACC-07]
provides: [Browser coverage, restore coverage, current privacy notice]
key-files:
  modified:
    - tests/integration/tutorials.test.mjs
    - tests/integration/restore.test.mjs
    - tests/browser/tutorials.test.mjs
    - src/app/legal/pages/privacy-page/privacy-page.component.html
    - src/app/legal/pages/privacy-page/privacy-page.component.spec.ts
---

# Plan 04-03 · Verify the end-to-end behaviour

The HTTP and browser tests cover a duplicate vote, withdrawal, ranking and focus after a row moves. A local backup and restore preserves votes. A copy formatted like a backup created before voting restores links without votes. The privacy notice describes individual votes, public counts and deletion.

All 47 non-restore stack tests and the six isolated restore tests passed on separate final runs. The isolated Supabase stack could not start on its previous port range during the first run. The restore fixture passed using the tested 563xx range. All 279 database checks, 1,012 Angular tests and 37 architecture tests passed. The production build and Docker smoke test passed.

Manual acceptance remains open in 04-UAT.md.
