---
slug: 009-projects
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 009 — Daten beibehalten, rückgängig machen und exportieren

**Kurz gesagt.** Ein Projekt besteht aus einem Fenster, einer Quelle, einem Arbeitsbereich und einer `.heyl`-Datei, in der all dies gespeichert wird. Bearbeitungsschritte lassen sich rückgängig machen; bei Exporten werden die Daten in einer Form ausgegeben, die weiterhin erkennen lässt, woher sie stammen.

![Die Symbolleiste: der Name des Projekts und die Markierung für nicht gespeicherte Änderungen](../assets/009-project.png)

## Speichern und einen Schritt zurückgehen

1. **Speichern** (`Cmd/Ctrl+S`) speichert das Projekt; **Speichern unter…** (`Shift+Cmd/Ctrl+S`) erstellt eine Kopie. Der Name in der Symbolleiste wird mit einem Punkt versehen, solange noch ungespeicherte Änderungen vorliegen.
2. **Projekt öffnen…** (`Cmd/Ctrl+O`), **Zuletzt geöffnete Projekte** oder öffnen Sie die Datei über Ihr Betriebssystem. **Neues Projekt** (`Cmd/Ctrl+N`) beginnt leer; **Neues Fenster** (`Shift+Cmd/Ctrl+N`) startet ein zweites, unabhängiges Projekt.
3. Die Pfeile neben dem Projektnamen führen zum vorherigen bzw. nächsten Projekt im selben Ordner (`Alt+Cmd/Ctrl+←/→`).
4. Mit **Rückgängig** (`Cmd/Ctrl+Z`) und **Wiederherstellen** (`Shift+Cmd/Ctrl+Z`) können Sie die Bearbeitungsschritte des Projekts durchgehen. Innerhalb eines Textfeldes gilt stattdessen die eigene Rückgängig-Funktion des Feldes.

Eine `.heyl`-Datei enthält die Quelle (mit ihrem Speichermodus), die Filter- und Synth-Graphen, die gemeinsamen Parameter und die werkzeugspezifischen Optionen, das Analysefenster, Ihre Anmerkungen, die Workbench-Registerkarten sowie alle gespeicherten Vergleiche – einschließlich des Referenzaudios, das für diese Vergleiche benötigt wird.

## Exportieren Sie die Daten

**Eine Analyse.** Das Popover **„Exportieren“** auf jeder Analysator-Registerkarte sowie die entsprechenden Aktionen im Menü dieser Registerkarte:

![Das Exportmenü pro Registerkarte](../assets/009-export-menu.png)

- **Daten → JSON…** – ein selbstbeschreibender Umschlag: Was wurde ausgeführt, in welchem Fenster und mit welchen Einstellungen?
- **Daten → CSV…** – eine breite Matrix mit einem Metadaten-Sidecar (die Kontrollkästchen steuern dies).
- **Diagramm → PNG…** – das Diagramm genau so, wie es gezeichnet wurde, mit seinem Design und seiner Zoomstufe.
- **CSV kopieren** – dieselbe Matrix in die Zwischenablage.
- **Exportieren Sie alle geöffneten Analysen…** – eine Datei pro geöffnetem Tool in einen Ordner.

**Die Audioaufnahme des Fensters.** Die Registerkarte „**Export**“ der Aktivitäten schreibt das Analysefenster als Datei.

![Die Audio-Exportleiste](../assets/009-export.png)

Wählen Sie **Format** (WAV, FLAC, AIFF), **Tiefe** (jede vom Format unterstützte Tiefe) und **Kanäle** (alle, einen Mono-Downmix oder einen Kanal – mit angewendetem Filter, den Ausgängen des Graphen). **„Filtergraph anwenden“** verarbeitet den Export durch Ihren Filter, unabhängig vom Filterumschalter der Zeitleiste. Der Export verändert weder die Quelle noch den Umschalter noch das Fenster, und Ihr zuletzt verwendetes Format sowie die Bittiefe werden gespeichert.

Der Datenexport funktioniert auch ohne geöffnetes Fenster; für das Diagrammbild und die Audiodatei ist die App erforderlich.

## Fortgeschrittene Funktionen – Versionen, Links und zwei Fenster

- **Ältere Dateien** lassen sich normal öffnen und werden beim Öffnen aktualisiert; in der Symbolleiste wird `upgraded from vN` angezeigt, bis Sie speichern – wodurch die aktuelle Version geschrieben wird.
- **Ein fehlender Link** öffnet das Projekt mit einer leeren Zeitleiste und einem Dialogfeld, um die Datei erneut zu suchen; beim Speichern eines nicht auflösbaren Links wird angeboten, die noch im Speicher befindliche Audiodatei einzubetten.
- **Zwei Projekte gleichzeitig** sind vollständig unabhängig voneinander: Sie verfügen über eigene Quellen, Fenster, Registerkarten und Popouts. Ein ausgeblendetes Tool gehört zu dem Projekt, aus dem es ausgeblendet wurde.
- **Das Ersetzen der Quelle** startet einen neuen Rückgängig-Verlauf, da die alten Bearbeitungen zu Audio gehören, das nicht mehr vorhanden ist.
- Beim Schließen eines Projekts mit ungespeicherten Änderungen werden Sie zunächst gefragt.

| Schlüssel | Gilt |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Speichern / Speichern unter |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Projekt öffnen / Neues Projekt |
| `Shift+Cmd/Ctrl+N` | Neues Fenster |
| `Alt+Cmd/Ctrl+←` / `→` | Vorheriges / nächstes Projekt im Ordner |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | Rückgängig / Wiederherstellen |

## Mit einem Agenten

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

Ein interaktives **Speichern** bewahrt die geöffneten Registerkarten und gespeicherten Vergleiche. Ein headless `save_project` schreibt das, was Sie übergeben: die Quelle und ihren Speicherort, die Konfiguration, die Anmerkungen und die wiederherzustellenden Registerkarten – ohne Fenster gibt es kein Layout, das geschrieben werden könnte.

## Über die Befehlszeile

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

Die CLI schreibt in denselben Container, aus dem die App liest, und `migrate` aktualisiert eine Datei an Ort und Stelle (inkrementell, atomar und mit einer Sicherungskopie, sofern nicht `--no-backup`). Ein Batch-Prozess kann daher Projekte erstellen, diese analysieren und sie einer Person zum Öffnen übergeben.

Weiter: [Das Erscheinungsbild ändern, aktualisieren, das Protokoll lesen](010_appearance_and_log.md)
