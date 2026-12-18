---
slug: 004-graphs
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 004 — Den Klang gestalten

**Kurz gesagt.** Zwei Graph-Editoren verändern das Audiosignal: **Filter** verarbeitet das Ausgangssignal, bevor es von einem Analysator erfasst wird, und **Synth** erzeugt ein eigenes Ausgangssignal. Beide bestehen aus denselben Knoten und verwenden dasselbe Textformat.

![Eine Filterkette: Eingang, Klangformung, Raum und ein Limiter](../assets/004-filter.png)

## Erstellen Sie eine Kette

1. Öffnen Sie **Graphs** in der Aktivitätsleiste und wählen Sie **Filter** oder **Synth** aus.
2. Einen Knoten hinzufügen: Durchsuchen Sie die Palette, klicken Sie dann darauf oder ziehen Sie ihn auf die Arbeitsfläche. Wenn Sie einen Knoten **auf eine Verbindung** ablegen, wird er zwischen den beiden Knoten eingefügt.
3. Verbinden Sie Knoten, indem Sie sie von einem beschrifteten Anschluss zu einem anderen ziehen. Inkompatible Anschlüsse werden abgelehnt und nicht verbunden.
4. Passen Sie die Parameter eines Knotens auf dessen Karte an. Über das Kontextmenü können Sie den Knoten zurücksetzen.
5. Klicken Sie auf **Layout**, falls sich das Diagramm verschoben hat; die Arbeitsfläche passt sich dann dem Ergebnis an.

![Die Palette, in der jeder Knotentyp durchsuchbar ist](../assets/004-palette.png)

Um das gefilterte Signal anzuhören und zu messen, aktivieren Sie **Filter** in der Symbolleiste der Zeitleiste. Solange es angewendet wird, lesen alle Analysatoren, die Vorschau und die Wellenform das verarbeitete Signal aus; durch den Vergleich der beiden Wellenformen können Sie überprüfen, wie sich der Graph ausgewirkt hat.

Bei einem Synth ist der Graph lediglich das Rezept: Öffnen Sie **Quellen**, wählen Sie **Synth (Graph)**, legen Sie die **Länge** fest und klicken Sie auf **Render**. Siehe [Eine Quelle öffnen, aufnehmen oder synthetisieren](002_sources.md).

## Ein Subsystem verschachteln

Ein Graph kann einen anderen Graphen verschachteln. Der verschachtelte Knoten zeigt eine Miniaturansicht an; öffnen Sie ihn in einem eigenen Tab, um ihn zu bearbeiten, und der übergeordnete Knoten wird dabei entsprechend aktualisiert. Verwenden Sie ein Subsystem, wenn eine Kette in eine andere gehört – beispielsweise einen Reverb-Send, eine Drum-Stimme oder eine gemeinsam genutzte Tonstufe –, anstatt deren Knoten in jeden Patch zu kopieren.

![Ein verschachteltes Subsystem mit einem Snoop-Tap](../assets/004-subsystem.png)

## Fortgeschritten – Ausgaben, Tabellen und DOT

- **Mehrere Ausgänge.** Verbinden Sie jeden Zweig mit seinem eigenen `Output`-Knoten. Jeder Ausgang ist ein eigener Kanal, der als eigene Spur dargestellt wird, sodass ein Filter beispielsweise drei Bänder nebeneinander anzeigen kann. Die `Input`-Knoten des Graphen wählen den *Quell*-Kanal aus, den jeder Zweig liest.
- **Snoop.** Fügen Sie einen `snoop`-Knoten hinzu, um ein Signal abzuzweigen und dessen Pegel live zu beobachten, während Sie den Graphen anpassen.
- **Tabellen.** Tabellenknoten (Wavetables, Notenfolgen) übertragen ihre Zeilen mit dem Graphen und werden in einem eigenen Reiter bearbeitet oder importiert.
- **Ein eigenes Fenster.** Klicken Sie mit der rechten Maustaste auf die Grafik-Registerkarte und wählen Sie **„In eigenes Fenster auslagern“**, um eine große Arbeitsfläche neben der Workbench zu bearbeiten. An beiden Stellen wird dieselbe Grafik angezeigt.
- **Text als Format.** **Export** schreibt eine DOT-Datei; **Import** liest eine solche wieder ein. Derselbe Text steuert sowohl die CLI als auch einen Agenten, sodass ein Patch die App verlassen und unverändert zurückkehren kann – einschließlich verschachtelter Systeme und der darin enthaltenen Tabellen.

| Schlüssel | Gilt |
| --- | --- |
| `Cmd/Ctrl+Enter` | Rendern Sie den Synth aus einer Grafik-Registerkarte |

Die Funktionen „Rückgängig“ und „Wiederherstellen“ gelten für eine Grafikbearbeitung im Zusammenhang mit dem restlichen Projekt; siehe [Behalten, rückgängig machen und Daten extrahieren](009_projects.md).

## Mit einem Agenten

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

Eine DOT-Zeichenkette ist in beide Richtungen die kanonische Form: Lesen Sie ein Diagramm, bearbeiten Sie den Text und senden Sie ihn zurück. `list_nodes` und `get_node` stammen aus derselben Tabelle, die sowohl der Parser als auch der Editor lesen; daher ist ein Portname, den ein Agent sieht, ein Portname, den die App akzeptiert.

## Über die Befehlszeile

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` bei `analyze` und `synth` wendet einen Graphen für diesen Durchlauf an; bei `project` wird er zusammen mit seinem Status (angewendet/umgangen) in der Datei gespeichert.

Weiter: [Messen Sie den Inhalt des Fensters](005_analyzers.md)
