---
slug: 006-annotations
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 006 — Behalten Sie bei, was Sie finden

**Kurz gesagt.** Eine **Anmerkung** ist Ihre Notiz, die einem Moment oder einem Abschnitt zugeordnet ist. Sie bewahrt das, was Sie gesehen haben – die Zahlen und Einstellungen –, sodass eine spätere Änderung der Analyse Ihre Belege nicht überschreiben kann. Die in einem Tonhöhen- oder Melodieresultat erkannten Noten sind **Notensegmente**, keine Anmerkungen; diese sind die Ausgabe des Analysators, nicht Ihre eigene Notiz.

![Eine ausgewählte Anmerkung, eingezeichnet in der Leiste und auf der Zeitachse](../assets/006-annotations.png)

## Markieren Sie einen Moment

1. Fügen Sie eines hinzu: das **+** in der Spalte „Anmerkungen“, **Hier eine Anmerkung hinzufügen** beim Rechtsklick auf die Zeitleiste, das **+** in der Symbolleiste der Zeitleiste (am Abspielkopf) oder denselben Befehl beim Rechtsklick auf ein Diagramm.
2. Verfassen Sie den Text in Markdown. Die **erste Zeile wird zum Titel**, damit die Übersicht übersichtlich bleibt.
3. Klicken Sie auf **Speichern** (oder `Cmd/Ctrl+Enter`). Das Verfassen einer Notiz verschiebt weder das Fenster noch den Abspielkopf; Sie zeichnen auf, was Sie sehen, und ändern es nicht.
4. Klicken Sie auf den Titel einer Anmerkung, um diese **auszuwählen**. Sie wird in der Leiste, auf der Anmerkungsspur der Zeitleiste und in jedem zeitbasierten Diagramm hervorgehoben, sodass ein bestimmter Moment überall auffindbar ist.

![Eine vorhandene Anmerkung an Ort und Stelle bearbeiten](../assets/006-editor.png)

Jede Karte enthält die Informationen, an die die Note angehängt ist: das Werkzeug (oder die *Zeitleiste*) sowie den Zeitpunkt oder den Zeitraum. Eine Anmerkung mit einem Bereich kann mit einem Klick als Fenster analysiert werden.

## Fortgeschritten – eingefrorene Werte, Bereiche und der Verlauf

- **Eingefrorene Werte.** Eine Diagrammanmerkung speichert den Messwert und die Einstellungen, die ihn erzeugt haben. Ändern Sie die FFT oder führen Sie die Analyse später erneut durch – die Karte behält Ihren Momentaufnahme bei; wenn der Live-Wert abweicht, wird er durchgestrichen neben dem eingefrorenen Wert angezeigt, sodass Abweichungen sichtbar werden und nicht unbemerkt bleiben.
- **Bereiche.** Ziehen Sie den Mauszeiger über die Anmerkungsspur der Zeitleiste oder die Spur eines Diagramms, um einen Bereich zu markieren. Die Ränder lassen sich verschieben; **Analysieren** verwendet diesen Bereich dann als Fenster.
- Mit **Analysieren** verschieben Sie das Analysefenster auf die Anmerkung, wann immer Sie dies wünschen; das Durchblättern der Leiste führt niemals zu einer Neugestaltung der Analyse.
- **„Diagramm öffnen“** ruft das Tool auf, aus dem die Anmerkung stammt.
- Mit **„In eigenem Fenster öffnen“** bleibt während der Bearbeitung eine lange Notiz neben den Diagrammen sichtbar.
- **Nächster** / **Vorheriger** Schritt: Durchlaufen Sie die Noten in zeitlicher Reihenfolge.
- Wenn Sie die Leiste ausblenden, zählt die Symbolleiste weiter; mit **Löschen** wird die Note überall gleichzeitig entfernt.

| Schlüssel | Gilt |
| --- | --- |
| `N` | Fügen Sie eine Anmerkung am Abspielkopf hinzu |
| `Cmd/Ctrl+Shift+A` | Die Spalte „Anmerkungen“ ein- oder ausblenden |
| `Cmd/Ctrl+Enter` | Analysieren Sie die ausgewählte Anmerkung |
| `E` | Bearbeiten Sie die ausgewählte Anmerkung |
| `Cmd/Ctrl+Backspace` | Löschen Sie die ausgewählte Anmerkung |

## Mit einem Agenten

Anmerkungen sind der Teil eines Projekts, den ein Agent als **den des Benutzers** behandeln sollte; daher werden sie als Datensätze und nicht als Chat geschrieben:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

Auf der Bridge erstellt eine neue Anmerkung eine Momentaufnahme des Live-Diagramms, sobald dieses geöffnet ist. Im Headless-Modus schreibt `save_project` die von Ihnen übergebenen Anmerkungen; auf diese Weise hinterlässt ein Skript ein Projekt mit den beigefügten Ergebnissen.

`create_annotation`, `update_annotation`, `delete_annotation` und `set_selected_annotation` sind nur in der App verfügbar; das Lesen (`list_annotations`, `get_annotation`) und das Schreiben ganzer Projekte funktionieren auch im Headless-Modus.

## Über die Befehlszeile

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` nimmt ein JSON-Array aus Anmerkungsobjekten entgegen – dieselbe Struktur, die `--json` ausgibt – und `--to` schreibt eine geänderte Kopie, anstatt direkt an Ort und Stelle zu bearbeiten, was in einem Skript die sichere Vorgehensweise ist. Die festgelegten Werte einer Anmerkung bleiben erhalten, sodass eine in der App erstellte Notiz allein anhand der Datei lesbar bleibt.

Weiter: [Zwei Projekte vergleichen](007_compare.md)
