---
status: complete
phase: 04-upvotes-and-ranking
source: [04-VERIFICATION.md]
started: 2026-12-29T16:54:56Z
updated: 2026-12-29T22:20:19Z
---

## Current Test

[testing complete]

## Tests

### 1. Als Mitglied einen Upvote setzen und zurücknehmen
expected: |
  Melde dich als demo-member an und öffne Hollow Knight. Beim Link "Guide des charmes" eines anderen Mitglieds ist "Upvote" verfügbar. Beim eigenen Link "Hollow Knight wiki" fehlt die Schaltfläche.
  Setze einen Upvote und nimm ihn mit derselben Schaltfläche wieder zurück. Der Zähler steigt und fällt jeweils um eins. Der Schalter zeigt den aktuellen Zustand. Beim Umsortieren bleibt der Fokus auf demselben Link.
result: pass

### 2. Katalog sortieren und die Auswahl behalten
expected: |
  Öffne den Katalog ohne Sortierparameter. "Alphabetical" ist ausgewählt. Wähle "Popular" und danach "Trending". Lade den Katalog neu und prüfe, ob Sortierung und Filter bleiben. Wähle wieder "Alphabetical".
result: pass

### 3. Besucher und gesperrtes Mitglied
expected: |
  Öffne Hollow Knight abgemeldet und danach als demo-suspended. Beide sehen Upvote-Zähler und die Tutorials. Beide haben keine Upvote-Schaltfläche.
result: pass

### 4. Schmale Ansicht und Tastatur
expected: |
  Prüfe die Spielseite und den Katalog bei 320 px sowie bei 200 % Zoom. Bediene die Sortierung und einen Upvote nur mit der Tastatur. Der Fokus bleibt sichtbar und die Seite scrollt nicht seitwärts.
result: pass

## Summary

total: 4
passed: 4
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps
