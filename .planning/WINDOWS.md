---
schema_version: 1
open_count: 1
waived_count: 0
fixed_count: 0
total_count: 1
last_updated: 2026-12-28T07:43:33.568Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 02 | unrun-verify | src/app/account/pages/new-password-page/new-password-page.component.ts |  | Plan 02-11 human check not run: interrupted joining and forgotten password with real links on port 8080 (rebuild the portal container first) | open |  | 2026-12-28T07:43:33.568Z |  |

````json
[
  {
    "id": 1,
    "kind": "unrun-verify",
    "phase": "02",
    "file": "src/app/account/pages/new-password-page/new-password-page.component.ts",
    "line": null,
    "description": "Plan 02-11 human check not run: interrupted joining and forgotten password with real links on port 8080 (rebuild the portal container first)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-28T07:43:33.568Z",
    "resolved_at": null,
    "milestone": null
  }
]
````
