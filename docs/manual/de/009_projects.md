---
slug: 009-projects
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 009 — Daten behalten, rückgängig machen und extrahieren

**Kurz gesagt:** Ein Projekt besteht aus einem Fenster, einer Quelle und einem Arbeitsbereich, und eine `.heyl`-Datei speichert all das. Mit „Rückgängig“ kann man Bearbeitungsschritte rückgängig machen; beim Export werden die Daten in einem Format ausgegeben, das weiterhin angibt, woher sie stammen.

![Die Symbolleiste: der Name des Projekts und die Markierung „Nicht gespeichert“](../assets/009-project.png)

## Speichern und einen Schritt zurückgehen

1. **Speichern** (`Cmd/Ctrl+S`) speichert das Projekt; **Speichern unter…** (`Shift+Cmd/Ctrl+S`) speichert eine Kopie. Der Name in der Symbolleiste ist mit einem Punkt gekennzeichnet, solange noch nicht gespeicherte Änderungen vorliegen.
2. **Projekt öffnen…** (`Cmd/Ctrl+O`), **Zuletzt geöffnete Projekte** oder öffnen Sie die Datei über Ihr Betriebssystem. **Neues Projekt** (`Cmd/Ctrl+N`) startet mit einer leeren Arbeitsfläche; **Neues Fenster** (`Shift+Cmd/Ctrl+N`) startet ein zweites, unabhängiges Projekt.
3. Mit den Pfeilen neben dem Projektnamen gelangt man zum vorherigen bzw. nächsten Projekt im selben Ordner (`Alt+Cmd/Ctrl+←/→`).
4. Mit **Rückgängig** (`Cmd/Ctrl+Z`) und **Wiederherstellen** (`Shift+Cmd/Ctrl+Z`) können Sie die Bearbeitungsschritte im Projekt durchgehen. In einem Textfeld gilt stattdessen die eigene Rückgängig-Funktion des Feldes.

Eine `.heyl`-Datei enthält die Quelle (mit ihrem Speichermodus), die Filter- und Synthesizer-Grafiken, die gemeinsamen Parameter und die Optionen für die einzelnen Werkzeuge, das Analysefenster, Ihre Anmerkungen, die Workbench-Registerkarten sowie alle gespeicherten Vergleiche – einschließlich des Referenzaudios, das für diese Vergleiche benötigt wird.

## Die Daten extrahieren

**Eine Analyse.** Das Popover „**Exportieren**“ auf jeder Registerkarte eines Analysators sowie die entsprechenden Aktionen im Menü dieser Registerkarte:

![Das Exportmenü pro Registerkarte](../assets/009-export-menu.png)

- **Daten → JSON…** – ein selbstbeschreibendes Format: Was wurde ausgeführt, in welchem Fenster und mit welchen Einstellungen.
- **Daten → CSV…** — eine breite Matrix mit einer Metadaten-Beilage (die Auswahlbox steuert dies).
- **Diagramm → PNG…** — das Diagramm genau so, wie es gezeichnet wurde, mit seinem Design und seiner Zoomstufe.
- **CSV kopieren** — dieselbe Matrix in die Zwischenablage.
- **Alle geöffneten Analysen exportieren…** – eine Datei pro geöffnetem Tool in einen Ordner.

**Die Audiodaten des Fensters.** Auf der Registerkarte „**Export**“ der Aktivität wird das Analysefenster als Datei gespeichert.

![Die Audio-Exportleiste](../assets/009-export.png)

Wählen Sie **Format** (WAV, FLAC, AIFF), **Bittiefe** (alle vom Format unterstützten Bittiefen) und **Kanäle** (alle, einen Mono-Downmix oder einen Kanal – bei angewendetem Filter die Ausgänge des Diagramms). Mit **Filtergrafik anwenden** wird der Export unabhängig vom Filterschalter der Zeitleiste durch Ihren Filter verarbeitet. Der Export verändert weder die Quelle noch den Schalter noch das Fenster, und Ihr zuletzt verwendetes Format und Ihre zuletzt gewählte Bittiefe werden gespeichert.

Der Datenexport funktioniert auch ohne Fenster; für die Diagrammdarstellung und den Ton wird die App benötigt.

## Erweitert – Versionen, Links und zwei Fenster

- **Ältere Dateien** lassen sich normal öffnen und werden beim Öffnen aktualisiert; in der Symbolleiste wird `upgraded from vN` angezeigt, bis Sie die Datei speichern – dabei wird die aktuelle Version geschrieben.
- **Ein fehlender Link** öffnet das Projekt mit einer leeren Zeitleiste und einem Dialogfeld, in dem die Datei erneut ausgewählt werden kann; beim Speichern eines nicht auflösbaren Links wird angeboten, die Audiodatei, die sich noch im Arbeitsspeicher befindet, einzubetten.
- **Zwei Projekte gleichzeitig** sind völlig unabhängig voneinander: Sie verfügen jeweils über eigene Quelldateien, Fenster, Registerkarten und Popouts. Ein ausgeblendetes Werkzeug gehört zu dem Projekt, aus dem es ausgeblendet wurde.
- **Das Ersetzen der Quelle** führt zu einem neuen Rückgängig-Verlauf, da die alten Bearbeitungen zu Audio gehören, das nicht mehr vorhanden ist.
- Bevor ein Projekt mit nicht gespeicherten Änderungen geschlossen wird, erscheint zunächst eine Abfrage.

| Schlüssel | Ist |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Speichern / Speichern unter |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Projekt öffnen / Neues Projekt |
| `Shift+Cmd/Ctrl+N` | Neues Fenster |
| `Alt+Cmd/Ctrl+←` / `→` | Vorheriges / nächstes Projekt im Ordner |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | Rückgängig / Wiederherstellen |

## Mit einem Makler

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

Ein interaktives **Speichern** bewahrt die geöffneten Registerkarten und gespeicherten Vergleiche. Ein „headless“ `save_project` schreibt das, was Sie übergeben: die Quelle und ihren Speicherort, die Konfiguration, die Anmerkungen und die wiederherzustellenden Registerkarten – ohne Fenster gibt es kein Layout, das geschrieben werden könnte.

## Über die Befehlszeile

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

Die CLI schreibt in denselben Container, aus dem die App liest, und `migrate` aktualisiert eine Datei an Ort und Stelle (inkrementell, atomar, mit einer Sicherungskopie, sofern nicht `--no-backup`). Ein Batch kann daher Projekte erstellen, diese analysieren und sie an eine Person zur Öffnung weiterleiten.

Weiter: [Darstellung ändern, aktualisieren, Protokoll lesen](010_appearance_and_log.md)
