---
status: testing
phase: 03-tutorial-links
source: [03-VERIFICATION.md]
started: 2026-12-28T20:26:01Z
updated: 2026-12-28T20:26:01Z
---

## Current Test

number: 1
name: Walk through as visitor, member, admin and suspended member
expected: |
  (a) Elden Ring and Hollow Knight show 2 links each; 'Video' with 'German' says 'No links found', and the filters survive the reload. (b) The title fills in; the second try says the address is already listed and offers 'Show the link'; edit and delete work; the removed link shows its reason and has no buttons. (c) The link leaves the list and the tile number drops; restoring brings both back. (d) A line says why nothing can be changed, there are no buttons, and the links stay visible. You find the feature right for your friends.
awaiting: user response

## Tests

### 1. Walk through as visitor, member, admin and suspended member
steps: Walk through the feature once. Preparation: `docker compose up --build --detach --wait` (the container on 8080 is older than the review fixes), then `npm run demo`, and open http://localhost:8080. (a) As a visitor: note the numbers on the tiles, open Elden Ring, press 'Video' and 'German', reload, press 'Clear filters'. (b) As demo-member: 'Add link' with a real YouTube video, change the title, add; add the same address again; under 'My links' edit that link, delete it, and look at 'Cheap game keys'. (c) As demo-admin: on the page of a game remove a link with a reason, then restore it under 'Removed links'. (d) As demo-suspended: open 'My links' and a game.
expected: (a) Elden Ring and Hollow Knight show 2 links each; 'Video' with 'German' says 'No links found', and the filters survive the reload. (b) The title fills in; the second try says the address is already listed and offers 'Show the link'; edit and delete work; the removed link shows its reason and has no buttons. (c) The link leaves the list and the tile number drops; restoring brings both back. (d) A line says why nothing can be changed, there are no buttons, and the links stay visible. You find the feature right for your friends.
result: [pending]

### 2. Read the new parts of the guidelines and the privacy notice
steps: Read sections 3 and 6 of http://localhost:8080/guidelines and sections 3 to 9 of http://localhost:8080/privacy (same container as above)
expected: The texts are true and say what you want to promise your friends
result: [pending]

### 3. Narrow width, 200% zoom and keyboard only
steps: Look and keyboard, in one pass. With the demo data, set the window to 320px width, then to 200% zoom. Look at the header as demo-admin, the tiles, a game page, the 'Add link' dialog and 'My links'. Then, with the keyboard only: add a link, edit it, delete it, remove another one and restore it.
expected: Everything wraps inside its box, nothing scrolls sideways, dialogs stay in the window, and the focus is always visible: after removing it is on 'Tutorials', after restoring on the title of the link, after deleting on 'My links'
result: [pending]

### 4. Decide on three risks, the must-not rules and two texts
steps: Decide four things. (1) Accept the low risks T-03-10 (a member can add links without limit), T-03-11 (a removed page can come back under a changed address, also with '#x' after it, a dot after 'youtube.com' or the old '/v/' form) and T-03-41 (who removed a link is not stored). (2) Confirm the must-not rules in the table 'Prohibitions' below. (3) Keep 'Enter a web address that starts with http:// or https://.' also for addresses that start so and that only the database refuses, or ask for other words. (4) Keep the new texts of the delete question while it runs: 'Close' and 'The deletion is on its way and can't be stopped.'
expected: A yes or a change for each of the four
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
