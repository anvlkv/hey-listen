---
slug: 012-tutorial
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 012 — Führen Sie eine Analyse durch, von Anfang bis Ende

**Kurz gesagt.** Jedes Kapitel behandelt einen Bereich des Fensters. Dieses Kapitel fasst die Schritte zusammen: eine Aufnahme, eine Frage, ein Durchgang – beschreiben Sie, um welchen Klang es sich handelt, grenzen Sie den relevanten Teil ein, charakterisieren Sie ihn, überprüfen Sie die Schleife mit mehr als einem Werkzeug, halten Sie die Ergebnisse schriftlich fest, hören Sie zu, vergleichen Sie und extrahieren Sie die Daten.

Es handelt sich um die schriftliche Fassung des obigen Films, und jeder Bildschirm darin wurde über die App aufgezeichnet. Folgen Sie den Schritten im Beispielprojekt, dann stimmen die Nummern in einem Bild mit denen im nächsten überein.

![Das Analysefenster des Beispiels, gemessen anhand des Spektrums](../assets/005-spectrum.png)

## Der Ablauf eines Durchgangs

Fünf Schritte, die so lange wiederholt werden, bis die Frage beantwortet ist:

| Verschieben | Frage, die damit beantwortet wird | Wo |
| --- | --- | --- |
| **Fragen Sie** | Worauf achte ich beim Hören? | Ihren eigenen Kopf, dann [003](003_timeline.md) |
| **Rahmen** | Welcher Teil der Aufnahme ist die Frage? | das Analysefenster |
| **Messen** | Was sagen die Zahlen über diesen Teil aus? | Die Analysatoren |
| **Überprüfen** | Stimmen zwei unabhängige Lesarten überein? | ein zweites Werkzeug, dann Ihr Gehör |
| **Behalten Sie** | Was möchte ich später zeigen können? | Anmerkungen, das Projekt, ein Export |

Eine Analyse ist keine Pipeline: Eine fehlgeschlagene Überprüfung schickt Sie zurück, um ein anderes Fenster zu definieren, und eine Definition, die Sie nicht verteidigen können, schickt Sie zurück, um eine engere Frage zu stellen.

## 1. Beschreiben Sie, um welches Geräusch es sich handelt

Öffnen Sie eine Quelle – eine Datei, eine Aufnahme oder einen Synth-Render ([002](002_sources.md)). Bevor Sie Messungen vornehmen, überprüfen Sie die Quellenleiste: den Dateinamen, die Abtastrate, die Kanalanzahl und wie das Audio beim Speichern erhalten bleibt (**eingebettet** in die `.heyl`-Datei oder **verlinkt** auf den Pfad).

Zwei Faktoren bestimmen, was die übrigen Zahlen bedeuten können. Die Abtastrate legt die höchste Frequenz fest, die Sie erkennen können. Die Kanalanzahl entscheidet darüber, ob Sie eine Spur oder den Downmix analysieren. Eine Aufnahme, die Sie nicht in einer Zeile beschreiben können, werden Sie falsch interpretieren.

## 2. Die Frage eingrenzen

Die Zeitleiste enthält die gesamte Aufnahme; der schattierte Bereich ist das **Analysefenster**, und dies ist der einzige Teil, den ein Tool messen darf ([003](003_timeline.md)).

![Die Zeitleiste, das Fenster und die Kanalleiste](../assets/003-timeline.png)

1. Ziehen Sie über die Wellenform, um einen Bereich auszuwählen, so wie Sie Text auswählen würden; ziehen Sie an einer Kante, um die Auswahl anzupassen.
2. Oder geben Sie genaue Grenzen ein: Der Bleistift neben der Anzeige öffnet die Felder **Start**, **Ende** und **Dauer**.
3. Mit den Pfeilen daneben können Sie zwischen den letzten Fenstern hin- und herwechseln, sodass sich mögliche Einrahmungen mühelos vergleichen lassen.

Das Beispiel aus dem Film umfasst den Ausschnitt **1:00.00 → 1:31.20** – eine 31,2 Sekunden lange Schleife eines Grieg-Präludiums. Klein genug, um sie zweimal anzuhören, lang genug, um eine Phrase zu enthalten.

**Zoomen ist kein Einrahmen.** Scrollen Sie, um zu zoomen; drücken Sie `0`, um die Quelle anzupassen, und `Z`, um auf das Fenster zu zoomen. Das Zoomen verändert das, was Sie sehen, niemals das, was gemessen wird.

## 3. Charakterisieren Sie es

Fangen Sie breit an und schränken Sie dann ein. Jede dieser Antworten beantwortet eine andere Frage zum selben Fenster, und alle basieren auf demselben Einstellungsraster.

| Tool | Erklärt Ihnen | Achten Sie auf |
| --- | --- | --- |
| *Spektrum* | Welche Frequenzen tragen Energie über das gesamte Fenster hinweg? | Es berechnet die durchschnittliche Abwesenheitszeit |
| *Spektrogramm* | wo sich diese Energie bewegt und wo sie verweilt | Helligkeit ist nicht Lautstärke |
| *Lautstärke (momentan)* | Das Push-and-Pull-Verfahren in LUFS | Es bedarf keiner Kalibrierung, um aussagekräftig zu sein |
| *Tonhöhe (pYIN)* | Das Wesentliche in einem Satz | Bei dichten Akkorden wird meist keine Tonhöhe gemeldet |
| *Tempo* / *Anschläge* | den Puls und die Anschlagpunkte | Lesen Sie den Konfidenzwert vor der Zahl |

Öffnen Sie ein Werkzeug aus dem entsprechenden Abschnitt in der Aktivitätsleiste oder suchen Sie in der Seitenleiste nach einem Stichwort – „Helligkeit“ führt zu *Spektralzentrum*. Ein Werkzeug wird einmal geöffnet: Wenn Sie erneut darauf klicken, wird dessen Registerkarte in den Fokus gerückt.

**Lesen Sie zunächst die Zeile unter dem Diagrammtitel.** Dort sind der Spitzenwert, die tatsächlich verwendeten Einstellungen und die Frame-Anzahl angegeben. Wenn diese Angaben nicht Ihren Erwartungen entsprechen, beantwortet das Diagramm Ihre Frage noch nicht.

![Die gemeinsamen Analyseparameter, die jedes geöffnete Tool liest](../assets/005-params.png)

**Ein Raster.** Symbolleiste → Schieberegler: **FFT-Größe**, **Hop / Überlappung**, **Fenster**, **Analyserate**, **Zufällige Überlappung**, **Frequenzbereich** sowie die Modellparameter. Die Bearbeitung eines Elements führt zu einer Neuausführung aller geöffneten Werkzeuge, da diese dasselbe Signal beschreiben. Die tool-eigene Schaltfläche **Params** enthält Optionen, die ausschließlich zu dieser Messung gehören – ein Gate in dB, ein YIN-Schwellenwert – und hat keinerlei Auswirkungen auf andere Tools.

## 4. Formulieren Sie die Frage konkret

Sobald Sie ungefähr wissen, wo sich der Klang ändert, hören Sie auf zu blättern: Geben Sie den Ausschnitt ein. Jedes geöffnete Tool wird ausschließlich für diesen Ausschnitt neu ausgeführt, und sein Diagramm passt sich neu an, anstatt eine veraltete Ansicht anzuzeigen.

Die Zeitleiste bietet zudem direkte Befehlsmöglichkeiten: Klicken Sie mit der rechten Maustaste auf die Wellenform, um *Fenster hier beginnen*, *Fenster hier enden*, *Hier eine Anmerkung hinzufügen*, *Fenster: gesamte Quelle*, *Auf Fenster zoomen*, *Alles anpassen* und *An Raster und Markierungen ausrichten* auszuwählen.

![Das Rechtsklick-Menü der Zeitleiste](../assets/003-menu.png)

**Das Einrasten** ist standardmäßig deaktiviert. Aktivieren Sie es, wenn ein Griff auf dem Linealraster oder einer Markierung liegen soll; lassen Sie es deaktiviert, wenn Sie genau den Frame erreichen möchten, zu dem Sie gezogen haben.

**Erstellen Sie anschließend eine Schleife.** Eine Schleife ist nur dann eine Schleife, wenn ihre beiden Endpunkte übereinstimmen. Drei Lesarten, drei Werkzeuge:

| Überprüfen | Tool | Was würde es verraten? |
| --- | --- | --- |
| Ebene | *Frame RMS* | Der erste und der letzte Hüllkurven-Frame unterscheiden sich im Pegel |
| Helligkeit | *Spektraler Schwerpunkt* | Der Schwerpunkt springt in Hz über die Nahtstelle hinweg |
| Tonhöhe | *Tonhöhe (pYIN)* | die grundlegenden Veränderungen, oder sie bleiben unerwähnt, am Rande |

`frameRms` zeigt Details auf Sample-Ebene nur in einem kurzen Zeitfenster an – ein 31-Sekunden-Fenster erweitert den Sprung auf Millisekunden; verwenden Sie es daher als Hüllkurve und nicht als samplegenaues Messinstrument. Bei einer polyphonen Quelle ist eine Tonhöhenverfolgung, die nichts meldet, eine wahrheitsgemäße Antwort und kein Fehler.

## 5. Notieren Sie die Belege

Eine **Anmerkung** ist Ihre Notiz, die Sie einem Moment oder einem Abschnitt zuordnen, wobei die Werte und Einstellungen, die dazu geführt haben, darin festgehalten sind ([006](006_annotations.md)).

![Eine ausgewählte Anmerkung, eingezeichnet auf der Zeitleiste und jedem zeitbasierten Diagramm](../assets/006-annotations.png)

1. Drücken Sie `N`, um einen am Abspielkopf hinzuzufügen, oder verwenden Sie **+** in der Leiste, in der Zeitleisten-Symbolleiste oder über einen Rechtsklick auf ein Diagramm.
2. Verfassen Sie den Text in Markdown; die erste Zeile wird zum Titel.
3. Drücken Sie `Cmd/Ctrl+Enter`, um zu speichern. Das Verfassen einer Notiz verschiebt weder das Fenster noch den Abspielkopf.
4. Wählen Sie es aus, um es gleichzeitig in der Schiene, auf der Anmerkungsspur der Zeitleiste und in jedem zeitbasierten Diagramm dargestellt zu sehen.

Der festgehaltene Moment ist entscheidend. Ändern Sie später die FFT oder führen Sie das Tool erneut aus – die Karte behält bei, was Sie gesehen haben; wenn die Live-Anzeige abweicht, wird sie neben der festgehaltenen Anzeige durchgestrichen angezeigt.

## 6. Hören

Die Zahlen grenzen die Kandidaten ein; das Ohr entscheidet ([008](008_preview.md)).

- `Space` spielt das Analysefenster in einer Schleife ab; `Shift+Space` stoppt die Wiedergabe und hält die Wiedergabeposition fest.
- `L` schaltet die Schleife um, `F` folgt dem Abspielkopf, die Positionsanzeige ist `playhead / source duration`.
- Verlangsamen Sie die Wiedergabe im Geschwindigkeits-Popover: Die Skala ist logarithmisch, und die Geschwindigkeit verändert das, was Sie hören, niemals jedoch das, was gemessen wird.
- Der gemeinsame Abspielzeiger wird in jedes zeitbasierte Diagramm eingezeichnet, sodass ein Moment, den Sie hören, auch ein Moment ist, den Sie lesen können.

Wenn eine Schleife die drei Nahtstellenprüfungen übersteht und kontinuierlich klingt, handelt es sich um eine Schleife. Wenn es „klickt“, kehren Sie mit einem engeren Zeitfenster zu Schritt 4 zurück.

## 7. Steuerung über die Tastatur

Jeder Befehl hat eine Tastenkombination. `?` öffnet **Tastaturkürzel**, wo jeder Befehl nach Kategorie mit seiner aktuellen Tastenkombination aufgelistet ist; eine Neuzuweisung wird sofort wirksam, und eine Tastenkombination, die bereits in einem überlappenden Bereich verwendet wird, wird abgelehnt, anstatt stillschweigend übernommen zu werden.

`Cmd/Ctrl+K` öffnet die Befehlspalette: Jeder Befehl, einschließlich der Werkzeuge, die Sie noch nicht geöffnet haben, lässt sich über eine einzige Suche ausführen.

## 8. Vergleichen, exportieren, speichern

**Vergleichen.** Ein Vergleich ist derselbe Analysator, der zwei **Projekte** gleichzeitig auswertet, wobei jedes über ein eigenes Fenster, einen eigenen Filter und eigene Optionen verfügt ([007](007_compare.md)). Öffnen Sie die zweite Aufnahme in einem eigenen Fenster, klicken Sie dann mit der rechten Maustaste auf die Registerkarte des Analysators → **Vergleichen mit…**. Lesen Sie zunächst die Anzeige: Wenn dort **Ausgerichtet** steht und der Hinweisbalken leer ist, handelt es sich bei dem Delta um einen klanglichen Unterschied. Wenn sich die Raster unterscheiden, die Filter abweichen oder sich die Fenster kaum überlappen, dient dies lediglich als Indikator.

![Ein Vergleich mit seinen Abweichungen und Vorbehalten](../assets/007-compare.png)

**Exportieren Sie die Ergebnisse.** Jede Registerkarte des Analysators exportiert *JSON* (ein selbstbeschreibendes Format), *CSV* (eine Matrix plus Metadaten-Sidecar), das Diagramm als *PNG* oder **alle geöffneten Analysen** in einen Ordner ([009](009_projects.md)). Die Registerkarte „**Export**“ schreibt das Analysefenster selbst – Format, Tiefe, Kanäle, optional über den Filtergraphen – und verändert dabei niemals die Quelle, den Schalter oder das Fenster.

**Behalten Sie das Projekt bei.** `Cmd/Ctrl+S` erstellt eine `.heyl`-Datei: die Quelle und deren Speichermodus, die Diagramme, die Parameter und die werkzeugspezifischen Optionen, das Fenster, die Anmerkungen, die geöffneten Registerkarten sowie alle gespeicherten Vergleiche. Öffnen Sie die Datei später, und der Durchlauf befindet sich genau dort, wo Sie ihn zurückgelassen haben.

## 9. Verfassen Sie die Analyse

Wenn eine Frage mehr als eine Auswertung gleichzeitig erfordert, fügen Sie die Werkzeuge in ein **Analyse-Diagramm** ([014](014_analysis-graphs.md)) ein. Öffnen Sie **Diagramme → Analyse-Diagramm**: Das Standardbeispiel ist ein *Spektrum*-Analysator, der eine Rhai-Transformation speist, die wiederum ein *Spektrumdiagramm* speist.

- Die einzige Palette mit Registerkarten enthält die Knotentypen: **Analysatoren** (nach Abschnitten gruppiert), **Code** (der Typ `rhai` und seine Codeausschnitte) sowie **Ergebnisse** (Diagramm-Senken und **In Datei exportieren**). Knoten sind Port-zu-Port verbunden; jeder Port überträgt eine Familie, und eine Diagramm-Senke lehnt eine inkompatible Familie ab.
- Die Bleistift-Schaltfläche eines Rhai-Knotens öffnet dessen Registerkarte **Rhai-Code**: Bearbeiten Sie das Skript, klicken Sie auf die Schaltfläche **Ausführen** und lesen Sie die erfasste `print`-Ausgabe in der **Konsole** darunter ab. Auf der Karte werden die Ports pro Knoten deklariert, und eine `.rhai`-Datei kann das Inline-Skript ersetzen.
- **Ausführen** berechnet den Graphen, öffnet jedoch keine Diagramme. Jeder Diagramm-Empfänger ist ein benannter Eintrag im Abschnitt **Ergebnisse** der Seitenleiste „Graphen“ – oder **Diagramm öffnen** am Knoten – und wird auf Ihre Anforderung hin geöffnet.

Der Graph wird zusammen mit dem Rest des Durchlaufs in der Datei `.heyl` gespeichert, und DOT ist derselbe Graph für einen Agenten (`get_graph`, `set_analysis_graph`, `run_analysis_graph`).

## Der Film von Mark

| Mark | Inhalt |
| --- | --- |
| 0:00 | Behandeln Sie zunächst das Fenster, dann die Quelle und schließlich die Frage |
| 0:35 | Charakterisieren: Spektrum, Spektrogramm, Lautstärke, Tonhöhe, Tempo |
| 1:13 | Ein Raster mit gemeinsamen Einstellungen |
| 1:22 | Genaue Begrenzungen, Fensterverlauf, Zoom, das Rechtsklick-Menü |
| 1:57 | Anmerkungen: Die Notiz und ihre festgelegten Werte |
| 2:15 | Überprüfen Sie die Übereinstimmung hinsichtlich Pegel, Helligkeit und Tonhöhe |
| 2:42 | Anhören, Transport, Tastenkombinationen, die Befehlspalette |
| 3:17 | Vergleichen Sie die Daten, exportieren Sie sie, exportieren Sie die Audiodatei und speichern Sie das Projekt. |
| 3:51 | Erstellen Sie das Analyse-Diagramm: Knoten, die Registerkarten-Palette, die Rhai-Code-Registerkarte und ein Ergebnis |

## Fortgeschritten – die Schlüssel, die dieser Durchlauf verwendet

| Schlüssel | Tut |
| --- | --- |
| `0` / `Z` / `=` / `-` | Quelle anpassen / Auf das Fenster zoomen / Vergrößern / Verkleinern |
| `[` / `]` | Legen Sie den Start- und Endpunkt des Fensters auf die Wiedergabemarkierung fest |
| `PageUp` / `PageDown` | Vorheriges / nächstes Analysefenster |
| `Space` / `Shift+Space` | Abspielen oder pausieren / stoppen |
| `L` / `F` | Das Fenster in einer Schleife abspielen / dem Abspielkopf folgen |
| `N` / `E` | Fügen Sie eine Anmerkung am Abspielkopf hinzu / bearbeiten Sie die ausgewählte Anmerkung |
| `Cmd/Ctrl+Enter` | Speichern Sie eine Anmerkung oder analysieren Sie die ausgewählte Anmerkung |
| `?` / `Cmd/Ctrl+K` | Tastaturkürzel / Befehlspalette |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Speichern / Rückgängig machen |

## Mit einem Agenten

Derselbe Durchlauf, ein Aufruf pro Schritt. Beginnen Sie mit minimalem Aufwand und eskalieren Sie nur, wenn die Zusammenfassung nicht ausreicht:

```text
get_state          { }                                      # source, window, params, mode
set_analysis_window { start: 60.0, end: 91.2 }
run_analysis       { tool: "spectrum", summaryOnly: true }
run_analysis       { tool: "spectralCentroid", summaryOnly: true }
run_analysis       { tool: "pitchPyin", summaryOnly: true }
create_annotation  { time: 60.0, tool: "spectralCentroid", title: "Seam, brightness",
                     body: "First and last centroid agree within the window." }
preview            { start: 60.0, end: 91.2, loop: true }
compare_analysis   { tool: "spectrum", with: "reference-1", summaryOnly: true }
export_analysis    { tool: "spectrum", format: "json", path: "out/spectrum.json" }
save_project       { path: "pass.heyl" }
```

Ein Agent erhält dasselbe Fenster, dieselben Einstellungen und dieselben Zahlen – und er sollte das von ihm gemessene Fenster melden, da eine Messung ohne das zugehörige Fenster kein Nachweis ist. Die Referenz für die gesamte Oberfläche ist [die Agentenfähigkeit](audio-analysis/SKILL.md).

## Über die Befehlszeile

Die Teile eines Durchgangs, die weder ein Fenster noch einen Lautsprecher erfordern, lassen sich sauber bündeln:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

Die Wiedergabe und das Diagrammbild verbleiben in der App: Ein Batch darf nicht von einem Gerät abhängig sein, und ein PNG benötigt eine Zeichenfläche.

## Wo jedes Kapitel tiefer in die Materie eintaucht

| Gesucht | Kapitel |
| --- | --- |
| Die Bereiche, Registerkarten und Popouts des Fensters | [001](001_shell.md) |
| Dateien, Aufnahmen, Synth-Renderings, Speichermodi | [002](002_sources.md) |
| Das Fenster, die Bahnen, das Einrasten, der Zoom | [003](003_timeline.md) |
| Filter- und Synth-Diagramme, DOT | [004](004_graphs.md) |
| Jeder Analysator und wo er das falsche Werkzeug ist | [005](005_analyzers.md) |
| Anmerkungen, Bereiche, die eingefrorene Spur | [006](006_annotations.md) |
| A/B, Ausrichtung, wenn ein Delta vorliegt | [007](007_compare.md) |
| Transport, Geschwindigkeit, Neubindung | [008](008_preview.md) |
| Die `.heyl`-Datei, Rückgängig, jeder Export | [009](009_projects.md) |
| Themen, Aktualisierungen, das Protokoll | [010](010_appearance_and_log.md) |
| Wenn etwas schiefgeht | [011](011_errors.md) |
| Analyzer-, Rhai- und Diagrammknoten in einem typisierten Graphen | [014](014_analysis-graphs.md) |

Zurück zum [Handbuch-Index](README.md)
