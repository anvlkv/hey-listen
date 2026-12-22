---
slug: 014-analysis-graphs
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 014 — Erstellen Sie Analysatoren, Code und Diagramme

**Kurz gesagt.** Ein **Analysegraphen** fasst die Werkzeuge in diesem Handbuch zu einem typisierten Datenfluss zusammen: Analyseknoten lesen die Quelle und das Fenster ein, ein Rhai-Code-Knoten transformiert deren Ergebnisse, und ein Diagramm-Sink zeichnet einen Wert oder ein `export`-Sink schreibt eine Datei. Ein Graph wird als Ganzes ausgeführt, zusammen mit dem Projekt gespeichert und ist derselbe Graph, den ein Agent als DOT steuert.

![Der Analyse-Graph: Analyzer-, Rhai-Code- und Chart-Sink-Knoten](../assets/014-graph.png)

## Erstellen Sie einen Graphen

1. Öffnen Sie **Graphen** in der Aktivitätsleiste und wählen Sie **Analysegraph**. Es öffnet sich ein neues Projekt mit dem Standardbeispiel: ein *Spectrum*-Analysator-Knoten, der eine Rhai-Verstärkungstransformation speist, die wiederum einen *Spectrum-Chart*-Sink speist.
2. Fügen Sie einen Knoten aus einer der Registerkarten der Palette hinzu: **Analysatoren** (gruppiert nach den Abschnitten der Seitenleiste), **Code** (vom Typ `rhai` sowie dessen Codeausschnitte, gruppiert nach Kategorie) oder **Ergebnisse** (alle Diagramm-Senken sowie die Senke *In Datei exportieren*). Klicken Sie auf einen Eintrag oder ziehen Sie ihn auf die Arbeitsfläche.
3. Verbinden Sie Knoten, indem Sie sie von einem Ausgangsanschluss zu einem Eingangsanschluss ziehen. Jeder Anschluss ist mit seiner **Familie** (`spectrum`, `series`, `notes`, `scalar`, …) beschriftet; die Legende unten links ordnet die Familie einer Farbe und die Achse einem Linienmuster zu. Ein Diagramm-Sink führt eine Familienprüfung durch und lehnt einen inkompatiblen Anschluss ab; ein `rhai`- oder `export`-Eingang akzeptiert jede Familie.
4. Öffnen Sie die **Parameter** eines Knotens auf dessen Karte, um das optionale **Start**-/**End**-Fenster, die gemeinsamen Analyseparameter, die tool-spezifischen Optionen und die Ergebnisaufbereitung festzulegen. Die Werte eines Knotens überschreiben die Projektstandardwerte ausschließlich für diesen Knoten.
5. Klicken Sie in der Symbolleiste auf **Ausführen**. Der Graph führt Berechnungen über die aktuelle Quelle und das aktuelle Analysefenster durch; ein Graph ohne Diagramm-Sink wird dennoch ausgeführt, sodass ein reiner Berechnungsgraph funktioniert. Mit **Löschen** (dem Papierkorbsymbol) wird der Graph auf das Standardbeispiel zurückgesetzt.
6. Öffnen Sie ein Diagramm aus dem Abschnitt **Ergebnisse** in der Seitenleiste „Diagramme“ – oder über die Schaltfläche **Diagramm öffnen** an einem Senkenknoten. „Run“ öffnet keine Diagramme für Sie.

![Die Registerkarte „Rhai-Code“ mit der Schaltfläche „Ausführen“ und der Konsole](../assets/014-rhai.png)

## Schreiben Sie einen Rhai-Knoten

Ein `rhai`-Knoten ist die isolierte Transformationsschicht: Er filtert, formt um und leitet Werte aus den Ergebnissen des Analysators ab. Seine Karte verwaltet die Anschlüsse und öffnet die Registerkarte „Code“.

- **Ports** befinden sich auf der Karte. Fügen Sie **Eingänge** hinzu, benennen Sie diese um und entfernen Sie sie; fügen Sie **Ausgänge** hinzu, benennen Sie diese um und entfernen Sie sie, wobei Sie für jeden Ausgang die **Familie** und die **Achse** auswählen. Die Reihenfolge der Eingänge entspricht der Parameterreihenfolge des Skripts; die Indizes der Ausgangsports folgen der alphabetischen Reihenfolge ihrer Namen.
- **Bearbeiten** (die Bleistift-Schaltfläche) öffnet die Registerkarte **Rhai-Code** des Knotens in der Workbench. Dort befindet sich ein Editor in voller Höhe, der die deklarierten Eingangsports als Vervollständigungsvorschläge anbietet, sowie eine eigene **Ausführen**-Schaltfläche, einen Link zu den **Rhai-Dokumenten** unter [`https://rhai.rs/book/`](https://rhai.rs/book/) und die **Konsole** darunter.
- **Skriptdatei.** Ein Knoten führt standardmäßig ein Inline-`script` aus. Über die Ordner-Schaltfläche wird stattdessen eine `.rhai`-Datei ausgewählt (relativ zum Projektverzeichnis); nur ein dateibasierter Knoten zeigt das Dateifeld mit Schaltflächen zum Durchsuchen oder zur Rückkehr zu einem Inline-Skript an. `script` und `scriptFile` schließen sich gegenseitig aus.
- **Ausführung und Konsole.** Die Ausgabe von `print` und `debug` wird erfasst (begrenzt) und mit der Ausführung zurückgegeben: Die **Konsole** auf der Registerkarte „Code“ zeigt jede Zeile an, und die Knoten-Karte zeigt die letzte Zeile an.
- **Sandbox.** Die Engine deaktiviert `import` und `eval` und registriert keine Host-Funktionen – ein Skript kann keine Dateien lesen. Für jeden Durchlauf gelten Begrenzungen hinsichtlich Operationen, Tiefe, Zeichenketten, Arrays und Maps. Zusätzlich zum Sprachkern stehen die mitgelieferten Pakete **rhai-sci** (Statistik und lineare Algebra) und **rhai-rand** (Zufallszahlen) zur Verfügung. Die eingeschränkte Teilmenge, die Regeln für Einstiegsfunktionen und die zulässige Rückgabestruktur pro Familie sind in der Fähigkeit `rhai` enthalten: [`.agents/skills/rhai/SKILL.md`](https://github.com/anvlkv/hey-listen/blob/main/.agents/skills/rhai/SKILL.md).

## Schreiben oder zeichnen Sie ein Ergebnis

- **Diagramm-Senken** – jeder Diagramm-Renderer verfügt über eine `viz:<kind>`-Senke (`viz:series`, `viz:spectrum`, `viz:spectrogram`, `viz:matrix`, `viz:events`, `viz:notes`, `viz:modulation`, `viz:waveform`, `viz:scalar`). Er zeichnet den berechneten Wert in einem eigenen Reiter, der pro Sink-Knoten adressiert wird. Doppelklicken Sie auf den Titel eines Sinks, um ihn zu benennen; der Name ist sein Eintrag unter **Ergebnisse** und der Titel seines Diagramms. Seine Parameter `xField` / `yField` / `colorField` überschreiben die Standardzuordnung des Renderers. Ein Diagramm, das direkt mit einem Analysator verbunden ist, erhält das vollständige Ergebnis, selbst wenn die eigene Formung des Analysators kompakt ist.
- **Export** (der Eintrag *In Datei exportieren* in der Ergebnispalette) schreibt seine Eingabe in eine Datei, anstatt sie zu zeichnen: `path` ist absolut oder relativ zum Projektverzeichnis (fehlende Ordner werden angelegt), und `format` ist `json` oder `csv`. Die Eingabe ist typfrei, sodass sie sowohl das geformte Ergebnis eines Analysators als auch den Wert eines Rhai-Ports akzeptiert.

## Fortgeschritten – Formatierung, Text und Speichern

**Parameter der Analysierknoten.** Jeder Analysierknoten enthält neben seinen eigenen Tool-Optionen: `start` / `end` (Quellzeit in Sekunden; bei leerem Wert wird das Projektfenster verwendet), die gemeinsamen Parameter (`fftSize`, `hop` als Bruchteil von `fftSize`, `randomizedOverlap`, `windowFn`, `channel`, `resampleTo`, `freqMinHz`, `freqMaxHz`) sowie die Formungsparameter, die ein MCP-Aufruf `run_analysis` benötigt:

- **Nur Zusammenfassung** (`summaryOnly`) speist die kanonische Zusammenfassungs-Map anstelle von Daten.
- **Include data** (`includeData`) gibt die Rohdaten-Arrays anstelle der kompakten Vorschau zurück. Diese Option ist standardmäßig deaktiviert, sodass ein Rhai-Knoten, der mit einem Analysator gespeist wird, Statistiken und keine Arrays sieht – aktivieren Sie sie (und stellen Sie **Max points** ein, um die Daten zu verdünnen), bevor ein Skript `magDb` oder `values` liest.
- **Max-Punkte** (`maxPoints`) reduziert Reihen und Matrix-Arrays, wenn Daten enthalten sind.
- **Achse** (`array` oder `compact`) bezeichnet eine einheitliche Zeitachse als „jedes Mal“ oder als `{ start, hop, length, end }`.

**Rhai-Werte.** Das geformte Ergebnis eines Analysators wird als einfache Rhai-Map oder -Array zurückgegeben; eine nicht verbundene Eingabe wird als Einheit `()` zurückgegeben. Eine Ausgabe gibt den Wert direkt zurück; mehrere Ausgänge geben eine Map zurück, deren Schlüssel die Portnamen sind. Der zurückgegebene Wert wird strukturell anhand der deklarierten Familie überprüft.

**DOT und die Projektdatei.** Der Graph ist Teil des Projektinhalts: Er wird in der `.heyl`-Datei (`LAYOUT.graphs.analysis`) zusammen mit seinen Knotenpositionen gespeichert, ebenso wie die Schritte zum Rückgängigmachen und Wiederherstellen der Bearbeitungen, zusammen mit dem Rest des Projekts. DOT ist die kanonische Textform für den Austausch und für einen Agenten: `get_graph { graph: "analysis" }` liest sie ein und `set_analysis_graph` sendet einen bearbeiteten Graphen zurück. Im Gegensatz zu „Filter“ und „Synth“ verfügt der Analyse-Editor über keine eigene Schaltfläche zum Importieren bzw. Exportieren von DOT. Die Beschriftung eines Knotens mit mehreren Anschlüssen muss dessen Anschlüsse in der Reihenfolge „Eingänge, dann Ausgänge“ auflisten, und ein mit einem Himmelsrichtungsbuchstaben beginnender Anschlussname muss in Anführungszeichen gesetzt werden; übernehmen Sie das Grundgerüst aus `get_node`, anstatt zu raten.

**Installieren Sie die Agent-Skills.** Im Popover **AI** der Symbolleiste (bei ausgewählter Option **MCP**) kopiert die Funktion **Skills installieren** die gebündelten Skills `audio-analysis` und `rhai` in einen von Ihnen ausgewählten Ordner, sodass Ihr Agent über denselben Katalog, dieselben DOT-Konventionen und denselben Rhai-Vertrag verfügt, wie in diesem Kapitel beschrieben. Der integrierte Agent verfügt bereits über diese Skills – im **Agent**-Modus erstellt, validiert und führt er denselben Graphen aus [Chat](016_agent.md) aus.

## Mit einem Agenten

```text
get_graph          { graph: "analysis" }                  # canonical DOT, layout and spec
list_nodes         { graph: "analysis" }                  # analyzers, viz:* sinks, rhai, export
get_node           { graph: "analysis", kind: "rhai" }    # one kind and its DOT skeleton
set_analysis_graph { graphFile: "graph.dot" }             # install and validate (or graph: null)
run_analysis_graph { summaryOnly: true }                  # compute the installed graph
run_analysis_graph { graphFile: "graph.dot", includeData: true, maxPoints: 256 }
```

- `get_graph` gibt DOT, das strukturierte `spec` und den Editor `layout` (in der App) zurück. `set_analysis_graph` validiert bei der Installation Typen, Parameter, Ports und Kantentypen, sodass ein ungültiger Graph abgelehnt wird, bevor irgendetwas berechnet wird.
- `run_analysis_graph` beantwortet `{ graph, window, params, nodes, rhai, visualizers, exports }`. `nodes` ordnet jede Analysator-ID ihrer Zusammenfassung (und, auf Anfrage, ihrem Ergebnis) zu, `rhai` ordnet jede Knoten-ID ihren Ports und dem erfassten `console` zu, `visualizers` ordnet jede Senken-ID ihrem Wert zu und `exports` meldet den Pfad, das Format und die Byte jedes Exports.
- Die Aufrufparameter `summaryOnly` / `includeData` / `maxPoints` / `axis` begrenzen die Antwort, unabhängig von der jeweiligen Formgebung der einzelnen Knoten. Auf der Bridge werden beim Ausführen eines installierten Graphen dessen Diagramme ebenfalls im Fenster angezeigt; ein einmaliger `graph`-Aufruf berührt keine Registerkarten.
- Verwenden Sie für einen mehrzeiligen DOT-Graphen vorzugsweise `graphFile`: Bei einem JSON-String-Argument können die Zeilenumbrüche verloren gehen, bevor der Parser es verarbeitet.
- Der integrierte Agent führt dieselben Aufrufe aus – Analysator-Knoten, `rhai`-Transformationen, `viz:*`- und `export`-Senken – wie im Chat-Rail; siehe [016](016_agent.md).

Der vollständige Überblick – Knotentypen, Regeln für Ports und Datensatzbezeichnungen, die Hüllkurve und die Fallstricke – finden Sie in der Agent-Referenz: [Steuerung der Analyse-Engine](audio-analysis/SKILL.md), [Analysegraphen](audio-analysis/analysis-graphs.md), [MCP-Server](audio-analysis/mcp.md) und [Filter- und Synth-Graphen](audio-analysis/graphs.md) für die gemeinsamen DOT-Konventionen.

## Über die Befehlszeile

Die Batch-CLI verfügt noch nicht über einen Befehl für Analysegraphen: `hey-listen-cli` führt jeweils einen Analysator aus (`analyze`), und der Befehl `nodes` listet den Filter-/Synth-Katalog auf. Für ein Analyse-Diagramm in einem Skript oder in der CI verwenden Sie den headless MCP-Server (`hey-listen-cli --mcp`) zusammen mit `set_analysis_graph` und `run_analysis_graph`.

## Wo dies angebracht ist

Der Analyse-Graph verwendet dieselben Analysatoren, dasselbe Fenster und dieselben gemeinsamen Parameter wie der Rest der App – siehe [Messen Sie, was das Fenster enthält](005_analyzers.md), [Führen Sie eine End-to-End-Analyse durch](012_tutorial.md) und [Erweiterte Analyse: Teilen Sie die Bänder auf und stellen Sie den Aufruf grafisch dar](015_advanced_analysis.md) für ein Beispiel. Informationen zu den Audiodiagrammen finden Sie unter [Den Klang gestalten](004_graphs.md).

Zurück zum [Handbuch-Index](README.md)
