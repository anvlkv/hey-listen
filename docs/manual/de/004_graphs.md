---
slug: 004-graphs
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 004 — Den Klang gestalten

**Kurz gesagt:** Zwei Grafikeditoren verändern das Audiosignal: **Filter** verarbeitet das Quellsignal, bevor es von einem Analysator erfasst wird, und **Synth** erzeugt ein eigenes Quellsignal. Beide bestehen aus denselben Knoten und verwenden dasselbe Textformat.

![Eine Filterkette: Eingang, Klangformung, Raum und ein Limiter](../assets/004-filter.png)

## Eine Kette bilden

1. Öffnen Sie **Graphs** in der Aktivitätsleiste und wählen Sie **Filter** oder **Synth** aus.
2. Knoten hinzufügen: Durchsuche die Palette, klicke dann auf den gewünschten Knoten oder ziehe ihn auf die Arbeitsfläche. Wenn du einen Knoten **auf eine Verbindung** ablegst, wird er zwischen den beiden Knoten eingefügt.
3. Verbinden Sie Knoten, indem Sie sie von einem beschrifteten Anschluss zu einem anderen ziehen. Inkompatible Anschlüsse werden abgelehnt und nicht verbunden.
4. Passen Sie die Parameter eines Knotens auf dessen Karte an. Über das Kontextmenü können Sie den Knoten zurücksetzen.
5. Drücken Sie **Layout**, wenn die Grafik verschoben wurde; die Zeichenfläche passt sich dann automatisch an das Ergebnis an.

![Die Palette, in der jeder Knotentyp durchsuchbar ist](../assets/004-palette.png)

Um das gefilterte Signal anzuhören und zu messen, aktivieren Sie die Option **Filter** in der Symbolleiste der Zeitachse. Solange diese Option aktiviert ist, lesen alle Analysatoren, die Vorschau und die Wellenform das verarbeitete Signal aus; durch den Vergleich der beiden Wellenformen können Sie überprüfen, wie sich die Filterung ausgewirkt hat.

Bei einem Synthesizer ist das Diagramm lediglich die Anleitung: Öffnen Sie **Quellen**, wählen Sie **Synth (Diagramm)**, legen Sie die **Länge** fest und klicken Sie auf **Render**. Siehe [Eine Quelle öffnen, aufnehmen oder synthetisieren](002_sources.md).

## Ein Subsystem verschachteln

Ein Graph kann einen anderen Graph verschachteln. Der verschachtelte Knoten wird als Miniaturansicht angezeigt; öffne ihn in einem eigenen Tab, um ihn zu bearbeiten – der übergeordnete Graph wird dabei automatisch aktualisiert. Verwende ein Subsystem, wenn eine Kette in einer anderen enthalten ist – beispielsweise ein Reverb-Send, eine Drum-Stimme oder eine gemeinsam genutzte Tone-Stage –, anstatt die entsprechenden Knoten in jedes Patch zu kopieren.

![Ein verschachteltes Teilsystem mit einem Snoop-Tap](../assets/004-subsystem.png)

## Erweitert – Ausgaben, Tabellen und DOT

- **Mehrere Ausgänge.** Verbinden Sie jeden Zweig mit einem eigenen `Output`-Knoten. Jeder Ausgang ist ein eigener Kanal, der als eigene Spur dargestellt wird, sodass ein Filter beispielsweise drei Bänder nebeneinander anzeigen kann. Die `Input`-Knoten des Graphen legen den *Quell*-Kanal fest, den jeder Zweig ausliest.
- **Snoop.** Fügen Sie einen `snoop`-Knoten hinzu, um ein Signal abzuzweigen und dessen Pegel in Echtzeit zu beobachten, während Sie die Grafik anpassen.
- **Tabellen.** Tabellenknoten (Wavetables, Notensequenzen) werden mit ihren Zeilen im Diagramm angezeigt und können in einem eigenen Reiter bearbeitet oder importiert werden.
- **Ein eigenes Fenster.** Klicken Sie mit der rechten Maustaste auf die Registerkarte „Diagramm“ und wählen Sie **„In eigenes Fenster auslagern“**, um eine große Arbeitsfläche neben der Workbench zu bearbeiten. An beiden Stellen wird dasselbe Diagramm angezeigt.
- **Text als Format.** **Export** schreibt eine DOT-Datei; **Import** liest eine solche wieder ein. Der gleiche Text steuert sowohl die CLI als auch einen Agenten, sodass ein Patch die Anwendung verlassen und unverändert zurückkehren kann – einschließlich verschachtelter Systeme und der darin enthaltenen Tabellen.

| Schlüssel | Ist |
| --- | --- |
| `Cmd/Ctrl+Enter` | Den Synth aus einer Grafikregisterkarte rendern |

Die Funktionen „Rückgängig“ und „Wiederherstellen“ gelten für eine Diagrammbearbeitung im Zusammenhang mit dem restlichen Projekt; siehe [Behalten, rückgängig machen und Daten entfernen](009_projects.md).

## Mit einem Makler

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

Eine DOT-Zeichenkette ist in beide Richtungen die kanonische Form: einen Graphen einlesen, den Text bearbeiten, ihn zurücksenden. `list_nodes` und `get_node` stammen aus derselben Tabelle, aus der sowohl der Parser als auch der Editor lesen; daher ist ein Portname, den ein Agent sieht, auch ein Portname, den die App akzeptiert.

## Über die Befehlszeile

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` auf `analyze` und `synth` wendet ein Diagramm für diesen Durchlauf an; auf `project` wird es zusammen mit seinem Status („angewendet“ oder „umgangen“) in der Datei gespeichert.

Weiter: [Inhalt des Fensters messen](005_analyzers.md)
