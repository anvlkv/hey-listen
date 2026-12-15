---
slug: 006-annotations
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 006 — Behalte, was du findest

**Kurz gesagt:** Eine **Anmerkung** ist Ihre Notiz, die einem Moment oder einem Zeitabschnitt zugeordnet ist. Sie speichert das, was Sie gesehen haben – die Zahlen und Einstellungen –, sodass eine spätere Änderung der Analyse Ihre Nachweise nicht überschreiben kann. Die in einem Tonhöhen- oder Melodieresultat erkannten Noten sind **Notensegmente**, keine Anmerkungen; diese sind die Ausgabe des Analysators, nicht Ihre eigene Notiz.

![Eine ausgewählte Anmerkung, die in der Leiste und auf der Zeitachse eingezeichnet ist](../assets/006-annotations.png)

## Einen Moment festhalten

1. Fügen Sie eines hinzu: das **+** in der Spalte „Anmerkungen“, **Hier eine Anmerkung hinzufügen** im Kontextmenü der Zeitleiste, das **+** in der Symbolleiste der Zeitleiste (am Abspielkopf) oder denselben Befehl im Kontextmenü eines Diagramms.
2. Schreibe es in Markdown. Die **erste Zeile wird zum Titel**, damit der Text übersichtlich bleibt.
3. Drücken Sie **Speichern** (oder `Cmd/Ctrl+Enter`). Das Verfassen einer Notiz verschiebt weder das Fenster noch den Abspielkopf; Sie zeichnen auf, was Sie sehen, ohne es zu verändern.
4. Klicken Sie auf den Titel einer Anmerkung, um sie **auszuwählen**. Sie wird in der Leiste, auf der Anmerkungsspur der Zeitleiste und in jedem zeitbasierten Diagramm hervorgehoben, sodass ein bestimmter Zeitpunkt überall leicht zu finden ist.

![Eine vorhandene Anmerkung direkt bearbeiten](../assets/006-editor.png)

Jede Karte enthält die Informationen zu dem Element, an das die Notiz angehängt ist: das Werkzeug (oder die *Zeitleiste*) sowie den Zeitpunkt oder den Zeitraum. Eine Anmerkung mit einem Bereich kann mit einem Klick als Fenster analysiert werden.

## Fortgeschritten – fixierte Werte, Bereiche und der Pfad

- **Eingefrorene Werte.** Eine Diagrammanmerkung speichert den Messwert und die Einstellungen, mit denen er ermittelt wurde. Ändern Sie die FFT oder führen Sie die Berechnung später erneut durch – die Karte behält Ihren Momentaufnahme-Wert bei; wenn der Live-Wert davon abweicht, wird er durchgestrichen neben dem eingefrorenen Wert angezeigt, sodass Abweichungen sichtbar werden und nicht unbemerkt bleiben.
- **Bereiche.** Ziehen Sie den Mauszeiger über die Anmerkungsspur der Zeitleiste oder die Spur eines Diagramms, um einen Bereich zu markieren. Die Ränder lassen sich verschieben; **Analyze** verwendet diesen Bereich dann als Fenster.
- Mit **Analysieren** wird das Analysefenster auf die Anmerkung verschoben, sobald Sie dies wünschen; beim Durchblättern der Leiste wird der Analysebereich nie neu ausgerichtet.
- **„Diagramm öffnen“** blendet das Tool ein, aus dem die Anmerkung stammt.
- Mit der Option **„In eigenem Fenster öffnen“** bleibt während der Bearbeitung eine lange Notiz neben den Diagrammen angezeigt.
- **Nächster** / **Vorheriger** Schritt: Blättern Sie die Notizen in chronologischer Reihenfolge durch.
- Wenn Sie die Leiste ausblenden, zählt die Symbolleiste mit; mit **Löschen** wird die Notiz überall gleichzeitig entfernt.

| Schlüssel | Ist |
| --- | --- |
| `N` | Eine Anmerkung an der Abspielposition einfügen |
| `Cmd/Ctrl+Shift+A` | Die Leiste „Anmerkungen“ ein- oder ausblenden |
| `Cmd/Ctrl+Enter` | Die ausgewählte Anmerkung analysieren |
| `E` | Die ausgewählte Anmerkung bearbeiten |
| `Cmd/Ctrl+Backspace` | Die ausgewählte Anmerkung löschen |

## Mit einem Makler

Anmerkungen sind der Teil eines Projekts, den ein Agent als **den des Benutzers** betrachten sollte; daher werden sie als Datensätze und nicht als Chat verfasst:

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

Auf der Bridge erstellt eine neue Anmerkung einen Schnappschuss der Live-Karte, sobald diese geöffnet ist. Im Headless-Modus schreibt `save_project` die von Ihnen übergebenen Anmerkungen – auf diese Weise hinterlässt ein Skript seine Ergebnisse im Projekt.

`create_annotation`, `update_annotation`, `delete_annotation` und `set_selected_annotation` sind ausschließlich in der App verfügbar; das Lesen (`list_annotations`, `get_annotation`) und das Schreiben ganzer Projekte funktionieren im Headless-Modus.

## Über die Befehlszeile

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` nimmt ein JSON-Array aus Annotationsobjekten entgegen – mit derselben Struktur, die `--json` ausgibt – und `--to` schreibt eine geänderte Kopie, anstatt die Daten direkt zu bearbeiten, was in einem Skript die sichere Vorgehensweise ist. Die festgelegten Werte einer Anmerkung bleiben erhalten, sodass eine in der App erstellte Notiz auch allein aus der Datei heraus lesbar bleibt.

Weiter: [Zwei Projekte vergleichen](007_compare.md)
