---
status: testing
phase: 01-public-game-catalogue
source: [01-VERIFICATION.md]
started: 2026-12-27T19:38:32Z
updated: 2026-12-27T19:38:32Z
---

## Current Test

number: 1
name: Look and feel in your own browser
expected: |
  Open http://localhost:8080 in a wide window, at about 320px and at 200% zoom. Hover a tile, open a game, go through both pages with Tab. 15 tiles in the approved pixel-arcade look; hovering lifts a tile without covering its neighbours; the focus is always visible; nothing scrolls sideways.
awaiting: user response

## Tests

### 1. Look and feel in your own browser
expected: Open http://localhost:8080 in a wide window, at about 320px and at 200% zoom. Hover a tile, open a game, go through both pages with Tab. 15 tiles in the approved pixel-arcade look; hovering lifts a tile without covering its neighbours; the focus is always visible; nothing scrolls sideways.
result: [pending]

### 2. Screen reader announcements
expected: With NVDA or Windows Narrator: 'Loading games…', the result count and 'No games found' are read politely, and the error is read at once.
result: [pending]

### 3. Three must-not rules
expected: You agree that nothing is loaded from third-party hosts, a failed load is never shown as an empty catalogue or unknown game, and there are no invented tutorial links, ratings or counts. Evidence: table 'Prohibitions' in 01-VERIFICATION.md.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
