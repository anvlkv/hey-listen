---
slug: 003-timeline
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 003 — Die Frage in den Kontext der Zeitleiste einordnen

**Kurz gesagt:** Die Zeitleiste enthält die gesamte Aufzeichnung. Das **Analysefenster** ist der Teil davon, den jeder Analysator auswertet; hier wird also aus einer vagen Frage („Wo ändert sich etwas?“) eine konkrete Frage („Was passiert zwischen 52,0 und 83,2 Sekunden?“).

![Die Zeitleiste mit ihrem Fenster und der Kanalschiene](../assets/003-timeline.png)

## Das Analysefenster einstellen

1. Ziehen Sie den Mauszeiger über die Wellenform, um ein neues Analysefenster auszuwählen – so wie Sie Text auswählen.
2. Ziehen Sie an einer der Kanten, um die Größe anzupassen.
3. Oder geben Sie genaue Zahlen ein: Über die Bleistift-Schaltfläche neben der Anzeige lassen sich *Start*, *Ende* und *Dauer* öffnen. Mit den Pfeilen daneben können Sie zwischen den zuletzt geöffneten Fenstern hin- und herwechseln.
4. Öffene Analysen erneut ausführen – wenn Sie das Fenster verschieben, werden alle geöffneten Analysen für den neuen Bereich erneut ausgeführt. Die Diagramme werden entsprechend angepasst, anstatt eine veraltete Ansicht anzuzeigen.
5. **Auf das Fenster zoomen** rahmt die Auswahl ein; **Gesamte Quelle anzeigen** zeigt alles an.

![Die numerischen Fensterfelder für ein Fenster, das Sie bereits kennen](../assets/003-window.png)

Bei den beiden letztgenannten handelt es sich um unterschiedliche Werkzeuge: Das eine verändert das, was man *sieht*, das andere das, was man *misst*. In der Anzeige oberhalb der Wellenform werden stets sowohl die Fensterdauer als auch die Quelldauer angegeben, sodass die beiden niemals verwechselt werden können.

## Die Fahrspuren beachten

Bei Mehrkanal-Audio erhält jeder Kanal eine eigene Spur, wobei eine Leiste die Spur auswählt, die Sie gerade anhören und analysieren möchten, sowie einen Mono-Downmix. Die ausgewählte Spur wird hervorgehoben.

Ein Filtergraph kann mehrere Ausgangskanäle erzeugen (jeweils einen `Output`-Knoten). Während der Filter angewendet wird, bleiben die Quellspuren als Hintergrund erhalten, und jede Ausgabe wird in der gefilterten Farbe darüber gezeichnet, wobei pro Ausgabe eine Spurzeile – `Output 1`, `Output 2`, … in der Spur – verwendet wird. Jeder Zweig ist sichtbar, analysierbar und nebeneinander abspielbar. Welchen *Quell*-Kanal der Graph ausliest, ist Sache des Graphen selbst und wird durch die `Ch` (`-1` Downmixes) des `Input`-Knotens festgelegt.

## Erweitert – das Menü, das Einrasten und der Zoom

Klicken Sie mit der rechten Maustaste auf die Wellenform, um die Schnellaktionen aufzurufen: *Fenster hier beginnen*, *Fenster hier enden*, *Hier eine Anmerkung hinzufügen*, *Fenster: gesamte Quelle*, *Auf Fenster zoomen*, *Alles anpassen* und *An Raster und Markierungen ausrichten*.

![Das Rechtsklick-Menü der Zeitleiste](../assets/003-menu.png)

**Das Einrasten** ist standardmäßig deaktiviert. Aktivieren Sie diese Funktion, wenn ein Griffpunkt auf dem Linealraster oder einer Markierung statt unter Ihrem Mauszeiger liegen soll; deaktivieren Sie sie, wenn Sie genau den Frame erreichen möchten, zu dem Sie gezogen haben.

**Zoomen und Scrollen.** Scrollen Sie über die Wellenform, um zu zoomen, und verwenden Sie die Leiste am unteren Rand, um bei vergrößerter Ansicht die Ansicht zu verschieben. Das Zoomen und das Analysefenster sind voneinander unabhängig – beim Zoomen wird ein Werkzeug niemals erneut ausgeführt.

| Schlüssel | Ist |
| --- | --- |
| `←` / `→` | Den Abspielkopf verschieben (1 % des sichtbaren Bereichs); `Shift` für zehn Schritte |
| `Alt+←` / `Alt+→` | Den Abspielkopf um ein Sample-Frame verschieben |
| `Home` / `End` | Abspielposition zum Anfang/Ende der Quelle |
| `[` / `]` | Fang- und Endpunkt des Fensters auf die Abspielposition setzen |
| `PageUp` / `PageDown` | Vorheriges / nächstes Analysefenster |
| `Z` | Die Ansicht auf das Analysefenster vergrößern |
| `0` | Die gesamte Quelle einfügen |
| `=` / `-` | Vergrößern / Verkleinern |

Die Zeitleiste zeigt an, was eine Tastenbewegung bewirkt hat – den Zeitpunkt und das Zeitfenster –, sodass Sie ein Zeitfenster festlegen können, ohne auf die Zahlen achten zu müssen. Die Tasten für „Wiedergabe“ und „Wiederholen“ finden Sie unter [„Anhören und per Tastatur steuern“](008_preview.md).

## Mit einem Makler

Da das Fenster bei jedem Aufruf als Argument dient, formuliert ein Agent die Frage ausdrücklich wie folgt:

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` akzeptiert auch `start`/`end` für einen Aufruf. Standardmäßig werden diese Werte in das Projekt zurückgeschrieben (sodass das Fenster auf dem Bildschirm entsprechend angepasst wird); übergeben Sie `transient: true`, um einen Bereich zu messen, ohne das Projektfenster zu ändern. `get_state.window` gibt den aktuellen Wert an.

## Über die Befehlszeile

Fenster sind die Arbeitseinheiten der CLI. Ein Span oder eine Liste davon:

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Eine Fensterdatei enthält pro Zeile ein `start,end[,tool,tool…]`, mit `#` Kommentaren, sodass ein Batch-Lauf alle möglichen Spannen in einem Durchgang auswerten kann. `compare` folgt dem gleichen Prinzip für jede Seite (`--a-start`, `--b-start`, …) sowie `--overlap`, das beide Seiten auf ihren Schnittpunkt in der absoluten Zeit beschneidet.

Weiter: [Den Klang gestalten](004_graphs.md)
