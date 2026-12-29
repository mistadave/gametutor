---
status: complete
completed: 2026-12-30
---

# Quick task 261230-tst: reduce the unit tests

| | Before | After |
|---|---|---|
| Unit tests | 1026 | 433 |
| Lines covered | 97.4% | 92.6% |
| Statements covered | 95.4% | 89.4% |
| Branches covered | 88.2% | 77.0% |

- About 5600 lines of spec files removed; no app code changed.
- The specs of `tile-frame` and `tag` checked only looks and are gone.
- The 317 database tests and 56 stack tests are unchanged and pass.
- A failing test was reported at the start, but no failure could be reproduced locally.
