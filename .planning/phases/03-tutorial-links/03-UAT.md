---
status: testing
phase: 03-tutorial-links
source: [03-VERIFICATION.md]
started: 2026-12-28T20:26:01Z
updated: 2026-12-28T23:21:30Z
---

## Current Test

number: 1
name: Als Besucher Links ansehen und filtern
expected: |
  Vorbereitung: `npm run demo` in deinem eigenen Terminal ausführen (zeigt Passwörter an) und http://localhost:8080 öffnen, ohne dich anzumelden.
  Auf den Kacheln von Elden Ring und Hollow Knight steht "2 links".
  In Elden Ring "Video" und "German" wählen: Es steht "No links found".
  Seite neu laden: Die Filter bleiben. "Clear filters": Beide Links sind wieder da.
awaiting: user response

## Tests

### 1. Als Besucher Links ansehen und filtern
expected: |
  Vorbereitung: `npm run demo` in deinem eigenen Terminal ausführen (zeigt Passwörter an) und http://localhost:8080 öffnen, ohne dich anzumelden.
  Auf den Kacheln von Elden Ring und Hollow Knight steht "2 links".
  In Elden Ring "Video" und "German" wählen: Es steht "No links found".
  Seite neu laden: Die Filter bleiben. "Clear filters": Beide Links sind wieder da.
result: [pending]

### 2. Als Mitglied Links hinzufügen, ändern und löschen
expected: |
  Als demo-member anmelden, ein Spiel öffnen, "Add link" drücken und die Adresse eines echten YouTube-Videos einfügen.
  Der Titel füllt sich von selbst aus und lässt sich ändern. Nach dem Hinzufügen steht der Link in der Liste.
  Dieselbe Adresse nochmals hinzufügen: Es heisst, sie sei schon vorhanden, und "Show the link" führt zum Link.
  Unter "My links" lässt sich der Link ändern und nach einer Rückfrage löschen.
  "Cheap game keys" zeigt dort die Begründung der Entfernung und hat keine Knöpfe.
result: [pending]

### 3. Als Admin einen Link entfernen und wiederherstellen
expected: |
  Als demo-admin anmelden und auf der Seite eines Spiels einen Link mit Begründung entfernen.
  Der Link verschwindet aus der Liste, und die Zahl auf der Kachel sinkt.
  Unter "Removed links" wiederherstellen: Link und Zahl sind wieder da.
result: [pending]

### 4. Als gesperrtes Mitglied nichts ändern können
expected: |
  Als demo-suspended anmelden, "My links" und danach Hollow Knight öffnen.
  Eine Zeile erklärt, warum du nichts ändern kannst. Knöpfe zum Hinzufügen, Ändern oder Löschen fehlen.
  Die Links bleiben sichtbar.
result: [pending]

### 5. Richtlinien und Datenschutzhinweis lesen
expected: |
  Abschnitte 3 und 6 auf http://localhost:8080/guidelines und Abschnitte 3 bis 9 auf http://localhost:8080/privacy lesen.
  Die Texte stimmen und sagen das, was du deinen Freunden versprechen willst.
result: [pending]

### 6. Schmales Fenster, 200 % Zoom und nur Tastatur
expected: |
  Kacheln, eine Spielseite, "Add link" und "My links" bei 320px Breite und bei 200 % Zoom ansehen: Nichts ragt heraus, nichts scrollt seitwärts.
  Dann nur mit der Tastatur einen Link hinzufügen, ändern und löschen, und als demo-admin einen entfernen und wiederherstellen.
  Du siehst immer, wo der Fokus steht. Nach dem Entfernen steht er auf "Tutorials", nach dem Wiederherstellen auf dem Titel des Links, nach dem Löschen auf "My links".
result: [pending]

### 7. Risiken, Verbote und Texte entscheiden
expected: |
  Ein Ja oder eine Änderung zu jedem Punkt:
  (1) Drei niedrige Risiken annehmen: keine Obergrenze für Links pro Mitglied; eine entfernte Seite kann mit geänderter Adresse zurückkommen, zum Beispiel mit "#x" am Ende; es wird nicht gespeichert, wer einen Link entfernt hat.
  (2) Die Verbote in der Tabelle "Prohibitions" in 03-VERIFICATION.md bestätigen.
  (3) Fehlermeldung ändern in "This address can't be used. Check it and try again.", wenn erst die Datenbank eine Adresse ablehnt (empfohlen). Heute steht dort "Enter a web address that starts with http:// or https://.".
  (4) Neue Texte im Löschdialog behalten, während gelöscht wird: "Close" und "The deletion is on its way and can't be stopped."
result: [pending]

## Summary

total: 7
passed: 0
issues: 0
pending: 7
skipped: 0
blocked: 0

## Gaps
