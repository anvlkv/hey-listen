---
slug: 003-timeline
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 003 — Formulieren Sie die Frage anhand der Zeitleiste

**Kurz gesagt.** Die Zeitleiste enthält die gesamte Aufzeichnung. Das **Analysefenster** ist der Teil davon, den jeder Analysator auswertet; hier wird also aus einer vagen Frage („Wo ändert sich etwas?“) eine konkrete Frage („Was geschieht zwischen 52,0 und 83,2 Sekunden?“).

![Die Zeitleiste mit ihrem Fenster und der Kanalleiste](../assets/003-timeline.png)

## Legen Sie das Analysefenster fest

1. Ziehen Sie den Mauszeiger über die Wellenform, um ein neues Analysefenster auszuwählen, so wie Sie Text auswählen würden.
2. Ziehen Sie an einem der Ränder, um die Größe anzupassen.
3. Oder geben Sie genaue Zahlen ein: Über die Bleistift-Schaltfläche neben der Anzeige lassen sich *Start*, *Ende* und *Dauer* aufrufen. Mit den Pfeilen daneben können Sie zwischen den zuletzt angezeigten Fenstern hin- und herwechseln.
4. Führen Sie die geöffneten Analysen erneut aus – wenn Sie das Fenster verschieben, werden alle geöffneten Analysatoren für den neuen Bereich erneut ausgeführt. Die Diagramme passen sich entsprechend an, anstatt eine veraltete Ansicht anzuzeigen.
5. **„Auf das Fenster zoomen“** rahmt die Auswahl ein; **„Gesamte Quelle anzeigen“** zeigt alles an.

![Die numerischen Fensterfelder für ein Fenster, das Sie bereits kennen](../assets/003-window.png)

Bei den beiden letztgenannten handelt es sich um unterschiedliche Werkzeuge: Das eine verändert das, was Sie *sehen*, das andere verändert das, was Sie *messen*. Die Anzeige oberhalb der Wellenform gibt stets sowohl das Fenster als auch die Quelldauer an, sodass die beiden niemals verwechselt werden können.

## Lesen Sie die Spuren

Bei Mehrkanal-Audio erhält jeder Kanal eine eigene Spur, mit einer Leiste, über die Sie die Spur auswählen, die Sie anhören und analysieren möchten, sowie einem Mono-Downmix. Die ausgewählte Spur ist hervorgehoben.

Ein Filtergraphen kann mehrere Ausgabekanäle erzeugen (jeweils einen `Output`-Knoten). Während der Filter angewendet wird, bleiben die Quellspuren als Hintergrund erhalten, und jede Ausgabe wird in der gefilterten Farbe darüber gezeichnet, wobei pro Ausgabe eine Spurzeile – `Output 1`, `Output 2`, … – in der Schiene angezeigt wird. Jeder Zweig ist sichtbar, analysierbar und nebeneinander abspielbar. Welchen *Quell*-Kanal der Graph ausliest, ist Sache des Graphen selbst und wird durch die `Ch` (`-1` Downmixes) seines `Input`-Knotens festgelegt.

## Fortgeschritten – das Menü, das Ausrichten und der Zoom

Klicken Sie mit der rechten Maustaste auf die Wellenform, um die Schnellaktionen aufzurufen: *Fenster hier beginnen*, *Fenster hier enden*, *Hier eine Anmerkung hinzufügen*, *Fenster: gesamte Quelle*, *Auf Fenster zoomen*, *Alles anpassen* und *An Raster und Markierungen ausrichten*.

![Das Rechtsklick-Menü der Zeitleiste](../assets/003-menu.png)

**Das Einrasten** ist standardmäßig deaktiviert. Aktivieren Sie diese Funktion, wenn ein Griff auf dem Linealraster oder einer Markierung statt unter Ihrem Mauszeiger liegen soll; deaktivieren Sie sie, wenn Sie genau den Frame auswählen möchten, zu dem Sie gezogen haben.

**Zoomen und Scrollen.** Scrollen Sie über die Wellenform, um zu zoomen, und verwenden Sie die Leiste am unteren Rand, um im vergrößerten Zustand die Ansicht zu verschieben. Das Zoomen und das Analysefenster sind voneinander unabhängig – durch das Zoomen wird ein Tool niemals erneut ausgeführt.

| Schlüssel | Gilt |
| --- | --- |
| `←` / `→` | Verschieben Sie den Abspielkopf (1 % des sichtbaren Bereichs); `Shift` für zehn Schritte |
| `Alt+←` / `Alt+→` | Verschieben Sie den Abspielkopf um einen Sample-Frame |
| `Home` / `End` | Abspielposition am Anfang/Ende der Quelle |
| `[` / `]` | Legen Sie den Beginn und das Ende des Fensters auf die Wiedergabemarkierung fest |
| `PageUp` / `PageDown` | Vorheriges / nächstes Analysefenster |
| `Z` | Vergrößern Sie die Ansicht auf das Analysefenster |
| `0` | Passen Sie den gesamten Quelltext an |
| `=` / `-` | Vergrößern / Verkleinern |

Die Zeitleiste zeigt an, was eine Tastaturaktion bewirkt hat – den Zeitpunkt und das Fenster –, sodass Sie ein Fenster festlegen können, ohne auf die Zahlen achten zu müssen. Die Tasten zum Abspielen und zur Wiederholung finden Sie unter [Anhören und per Tastatur steuern](008_preview.md).

## Mit einem Agenten

Das Fenster ist ein Argument bei jedem Aufruf, daher formuliert ein Agent die Frage explizit:

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` akzeptiert auch `start`/`end` für einen Aufruf. Standardmäßig werden diese Werte in das Projekt zurückgeschrieben (sodass das Fenster auf dem Bildschirm entsprechend angepasst wird); übergeben Sie `transient: true`, um einen Bereich zu messen, ohne das Fenster des Projekts zu ändern. `get_state.window` gibt den aktuellen Wert zurück.

## Über die Befehlszeile

Fenster sind die Arbeitseinheiten der CLI. Ein Abschnitt oder eine Liste davon:

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Eine Fensterdatei besteht aus einem `start,end[,tool,tool…]` pro Zeile mit `#`-Kommentaren, sodass ein Batch jeden in Frage kommenden Bereich in einem Durchlauf messen kann. `compare` folgt dem gleichen Prinzip für jede Seite (`--a-start`, `--b-start`, …) sowie `--overlap`, das beide Seiten auf ihren Schnittpunkt in der absoluten Zeit beschneidet.

Weiter: [Den Klang gestalten](004_graphs.md)
