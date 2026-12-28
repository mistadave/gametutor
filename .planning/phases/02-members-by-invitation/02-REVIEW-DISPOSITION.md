---
phase: 02-members-by-invitation
source: 02-REVIEW.md
open: 0
---

# Phase 2: Review disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| WR-01 | warning | fixed | d6d117d |
| WR-02 | warning | fixed | 98da11e |
| WR-03 | warning | fixed | 313097f |
| WR-04 | warning | fixed | 1f0d73b |
| IN-01 | info | fixed | 6260a21 |
| IN-02 | info | fixed | 960eaad |
| IN-03 | info | deferred | needs a shared browser with an unfinished join; step 2 shows the email address |
| IN-04 | info | deferred | a wrong label only, "New invite link" works in this state |
| IN-05 | info | fixed | b3197df |
| IN-06 | info | fixed | aab0bb2 |
| IN-07 | info | deferred | affects only test runs in which Chrome crashes |

IN-05 without its Ctrl+C part: an interrupted backup can leave a `.partial` file, which holds open links.

Details: 02-REVIEW-FIX.md
