---
status: testing
phase: 02-members-by-invitation
source: [02-VERIFICATION.md]
started: 2026-12-28T09:03:20Z
updated: 2026-12-28T09:21:54Z
---

## Current Test

number: 4
name: Two tabs, long name and long reason
expected: |
  Sign in at http://localhost:8080/sign-in as demo-admin@example.com (password from `npm run demo`; a new run sets a new one). Open http://localhost:8080/games in a second tab, press 'Sign out' there and look at the first tab. Sign in again, set the pseudonym on the account page to demo-admin-wwwwwwwwwwwww (24 characters) and look at the header at 320px and at 200% zoom; change it back to demo-admin afterwards. Under 'Members' reinstate demo-suspended, suspend it again with 200 letters without a space, and sign in as demo-suspended@example.com in a private window. `npm run demo` puts the reason back. Both tabs show the same. The header wraps into rows, nothing scrolls sideways, the wordmark stays visible, the reason breaks inside its box
awaiting: user response

## Tests

### 1. Read the guidelines and the privacy notice
expected: Read http://localhost:8080/guidelines and http://localhost:8080/privacy completely. No account is needed. The wording fits the group; nothing is missing, wrong or promised too much. Changes are welcome before the first real invite (D-08)
result: pass

### 2. Your own admin account by the README
expected: Follow 'Create the admin' in the README with your own address: `npm run admin -- <your address>`, open the printed link, join. Under 'Members' invite a second address of yours, join with it in a private window, then suspend and reinstate that member. The demo accounts stay; you then have a second admin next to demo-admin. Every step works as described, without help. The suspended member can browse and reads the reason
result: pass

### 3. Must-not rules and the demo link
expected: Confirm the must-not rules of the plans (judgement tier), listed in the table 'Prohibitions'. One point needs a decision: `npm run demo` prints a demo invite link and the demo password, while plan 02-01 allows a printed link only in the one line of the admin command. You agree that the rules hold, and you accept the printed demo link for the local example.com accounts (or ask to remove it)
result: pass

### 4. Two tabs, long name and long reason
expected: Sign in at http://localhost:8080/sign-in as demo-admin@example.com (password from `npm run demo`; a new run sets a new one). Open http://localhost:8080/games in a second tab, press 'Sign out' there and look at the first tab. Sign in again, set the pseudonym on the account page to demo-admin-wwwwwwwwwwwww (24 characters) and look at the header at 320px and at 200% zoom; change it back to demo-admin afterwards. Under 'Members' reinstate demo-suspended, suspend it again with 200 letters without a space, and sign in as demo-suspended@example.com in a private window. `npm run demo` puts the reason back. Both tabs show the same. The header wraps into rows, nothing scrolls sideways, the wordmark stays visible, the reason breaks inside its box
result: [pending]

### 5. Interrupted joining and forgotten password
expected: In a second browser or browser profile (not a private window, its sign-in would be lost on closing) open the invite link that `npm run demo` printed (or 'New invite link' at demo-invited@example.com). Accept, reload, close the browser, open http://localhost:8080 again, choose 'Finish joining' and finish. Then as demo-admin create a recovery link for demo-member, open it in a private window, continue, reload, and set a new password. `npm run demo` resets that password. Each time the form is there again with the right email address, and at the end you are signed in. The old password is refused
result: [pending]

### 6. Invite dialog with a long address at 320px
expected: Signed in as demo-admin at 320px width, create an invite under 'Members' for demo-wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww@example.com (60 characters). Remove that invite afterwards. The title wraps, the dialog stays within the window and scrolls inside, both buttons can be reached
result: skipped
reason: "Accepted by the user on 2026-12-28 on the strength of the automated measurement in headless Chrome (02-VERIFICATION.md, truth 19)"

### 7. Member rows and suspending with the keyboard
expected: As demo-admin at 320px width look at the member rows (to see the longest values, give demo-member the pseudonym demo-member-wwwwwwwwwwww on its account page, and change it back afterwards) and at the suspend dialog of demo-member while typing a reason of 200 characters. Suspend and reinstate demo-member with the keyboard only. Keep demo-member signed in in a private window and reload there after each step. Everything wraps inside its box, nothing scrolls sideways, and the focus is always visible and never lost. The suspended member still sees the games, and the notice with the reason comes and goes
result: [pending]

## Summary

total: 7
passed: 3
issues: 0
pending: 3
skipped: 1
blocked: 0

## Gaps
