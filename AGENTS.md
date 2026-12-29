# GameTutor

## Lokaler Coding-Agent

Nutze für die Umsetzung von Coding-Aufgaben bevorzugt den lokalen Agenten in `.claude/agent_harness`. Der aktive Assistent führt Planung, Reviews, Tests und Abnahme. Bei GSD-Plänen bleiben Checkpoints und reine Änderungen an `.planning` oder `.claude` beim aktiven Assistenten.

Lies vor dem ersten Einsatz `.claude/agent_harness/SKILL.md`. Verwende das `harness.sh` des Haupt-Checkouts über seinen absoluten Pfad und rufe es aus dem Checkout auf, in dem die Änderung entstehen soll. Prüfe vor jeder Coding-Aufgabe die Verfügbarkeit mit `harness.sh check`. Starte einen GSD-Task mit `harness.sh run <PLAN.md> <Tasknummer>` und begleite ihn mit `harness.sh wait <PLAN.md> <Tasknummer>`. Für eine einzelne Coding-Aufgabe ohne GSD-Plan kann `orchestrator.py` eine Markdown-Aufgabenbeschreibung verarbeiten.

Ist das Harness nicht verfügbar oder kann es die Aufgabe nach dem vorgesehenen Ablauf nicht abschliessen, übernimmt der aktive Assistent die Coding-Aufgabe. In einer Codex-Sitzung übernimmt Codex, in einer Claude-Sitzung Claude. Prüfe vor der Übernahme den vorhandenen Diff und erhalte brauchbare Änderungen. Prüfe nach jedem Harness-Lauf den vollständigen Diff und verifiziere das Ergebnis anhand der Aufgabe.
