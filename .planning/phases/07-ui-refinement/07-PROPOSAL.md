# Phase 7: UI-Refinement – schlanke Filterleiste auf der Spieleseite

**Ziel:** Die Spiele stehen im Vordergrund. Die ersten Kacheln beginnen auf dem Desktop bei rund 290 px statt 650 px.

## Vorschlag: eine Zeile mit Ausklappmenüs

```
Games
[🔍 Game name                 ] [Genre ▾] [Platform ▾] [Alphabetical ▾]
14 games

Mit aktiven Filtern:
[🔍 Game name                 ] [Genre (2) ▾] [Platform ▾] [Popular ▾]
5 games   [RPG ×] [Shooter ×]   [Clear filters]
```

- **Genre / Platform:** Ein Klick öffnet ein Feld mit den heutigen Filterknöpfen. Es bleibt für Mehrfachauswahl offen; Escape oder ein Klick daneben schliesst es.
- **Aktive Filter:** Sie stehen als entfernbare Knöpfe neben der Anzahl, damit nichts versteckt wirkt.
- **Beschriftungen:** «Search games» und «Sort by» sind nur noch für Screenreader da.
- **Mobil (unter 640 px):** Suche in voller Breite, darunter die drei Menüs, bei Bedarf umbrechend.
- **Admin:** «Visibility» wandert als kompakter Umschalter neben den Titel.

**Warum keine Seitenleiste:** Bei 72rem Inhaltsbreite kostet sie eine von drei Kachelspalten, und mobil bräuchte es trotzdem ein Ausklappmenü. Sie lohnt sich erst bei deutlich mehr Filtern.

## Umsetzung

1. Roadmap, Anforderungen und Status um Phase 7 ergänzen, UI-Vorgaben schreiben. Branch `feature/phase-07-ui-refinement`, ausgehend vom noch nicht gemergten Phase-99-Branch.
2. Neue Komponente `shared/ui/filter-menu`: Knopf mit Zähler und Ausklappfeld, per Tastatur bedienbar. Sie verwendet `app-filter-group`.
3. `input-field` und `select-field`: Option für eine visuell verborgene Beschriftung. Andere Formulare bleiben gleich.
4. `catalogue-page`: Filterleiste, aktive Filter und Admin-Umschalter einbauen. Filterlogik und Adressen (`?genre=rpg`) bleiben unverändert, geteilte Links funktionieren weiter.
5. Bestehende Tests anpassen, wenige neue: öffnen/schliessen, Mehrfachauswahl, Filter entfernen.
6. Im Browser bei 360, 768 und 1440 px sowie nur mit Tastatur prüfen. Danach Version 0.6.0, `CHANGELOG.md` und README-Abgleich.

## Bitte bestätigen

- Das ersetzt die Regel aus Phase 1, dass Filter auf kleinen Bildschirmen immer sichtbar sind. Genre-Filter brauchen neu einen Klick mehr.
- Die Linkfilter auf der Spielseite bleiben vorerst, wie sie sind. Sollen sie auch umgestellt werden?
- Gehören weitere UI-Punkte in Phase 7, oder nur diese Leiste?
