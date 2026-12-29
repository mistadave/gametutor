## Deferred Items

- The throwaway stack of `tests/integration/restore.test.mjs` sometimes does not start
  status: open
  **What:** `supabase start` for `gametutor-restore-test` failed once inside the full run of plan 03-14 (and once in plan 03-01). About two minutes passed between "database system is ready" and the CLI stopping the containers. No leftover container, volume, network, folder or listener on 553xx or 8084 afterwards. The next run alone and the next full run passed. Cause unknown: the test keeps only the last three lines of the CLI's error.
  **Next step:** when it happens again, keep the whole error output of `start` in a file that is not printed (it may hold keys) and read which container was not healthy.
