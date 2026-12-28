---
schema_version: 1
open_count: 3
waived_count: 0
fixed_count: 0
total_count: 3
last_updated: 2026-12-28T08:08:14.575Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 02 | unrun-verify | src/app/account/pages/new-password-page/new-password-page.component.ts |  | Plan 02-11 human check not run: interrupted joining and forgotten password with real links on port 8080 (rebuild the portal container first) | open |  | 2026-12-28T07:43:33.568Z |  |
| 2 | 02 | unrun-verify | src/app/members/components/link-dialog/link-dialog.component.html |  | Plan 02-12 human check not run: look of the link dialog at 320px with a 60-character address (only sizes were measured) | open |  | 2026-12-28T07:54:17.163Z |  |
| 3 | 02 | unrun-verify | src/app/members/pages/members-page/members-page.component.html |  | Plan 02-13 human check not run: look and keyboard feel of rows and suspend dialog at 320px, and the suspension seen by the member in a private window | open |  | 2026-12-28T08:08:14.575Z |  |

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
  },
  {
    "id": 2,
    "kind": "unrun-verify",
    "phase": "02",
    "file": "src/app/members/components/link-dialog/link-dialog.component.html",
    "line": null,
    "description": "Plan 02-12 human check not run: look of the link dialog at 320px with a 60-character address (only sizes were measured)",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-28T07:54:17.163Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 3,
    "kind": "unrun-verify",
    "phase": "02",
    "file": "src/app/members/pages/members-page/members-page.component.html",
    "line": null,
    "description": "Plan 02-13 human check not run: look and keyboard feel of rows and suspend dialog at 320px, and the suspension seen by the member in a private window",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-28T08:08:14.575Z",
    "resolved_at": null,
    "milestone": null
  }
]
````
