---
slug: 012-tutorial
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 012 — Führen Sie eine durchgängige Analyse durch

**Kurz gesagt:** In jedem Kapitel wird ein Bereich des Fensters behandelt. Hier sind die Schritte der Reihe nach aufgeführt: eine Aufnahme, eine Frage, ein Durchgang – benennen Sie den Klang, grenzen Sie den relevanten Teil ein, beschreiben Sie ihn, überprüfen Sie die Schleife mit mehreren Werkzeugen, notieren Sie die Ergebnisse, hören Sie zu, vergleichen Sie und extrahieren Sie die Daten.

Es handelt sich um die schriftliche Fassung des oben gezeigten vierminütigen Films, und jeder Bildschirm darin wurde über die App aufgezeichnet. Wenn Sie den Schritten im Beispielprojekt folgen, stimmen die Zahlen in einem Bild mit denen im nächsten überein.

![Das Analysefenster des Beispiels, gemessen anhand des Spektrums](../assets/005-spectrum.png)

## Die Form eines Passes

Fünf Schritte, die so lange wiederholt werden, bis die Frage beantwortet ist:

| Verschieben | Frage, auf die sie eine Antwort gibt | Wo |
| --- | --- | --- |
| **Fragen** | Worauf soll ich achten? | deinen eigenen Kopf, dann [003](003_timeline.md) |
| **Rahmen** | Auf welchen Teil der Aufnahme bezieht sich die Frage? | das Analysefenster |
| **Maß** | Was sagen die Zahlen zu diesem Aspekt aus? | die Analysegeräte |
| **Prüfen** | Stimmen zwei unabhängige Messwerte überein? | ein zweites Werkzeug, dann dein Ohr |
| **Behalten** | Was möchte ich später zeigen können? | Anmerkungen, das Projekt, ein Export |

Eine Analyse ist keine Pipeline: Eine Prüfung, die fehlschlägt, führt dazu, dass man wieder bei einem anderen Blickwinkel ansetzt, und ein Blickwinkel, den man nicht verteidigen kann, führt dazu, dass man wieder eine engere Fragestellung stellt.

## 1. Sag, um welches Geräusch es sich handelt

Öffnen Sie eine Quelle – eine Datei, eine Aufnahme oder einen Synth-Render ([002](002_sources.md)). Bevor Sie Messungen vornehmen, überprüfen Sie die Quellenleiste: den Dateinamen, die Abtastrate, die Kanalanzahl und wie das Audio beim Speichern behandelt wird (**eingebettet** in die `.heyl`-Datei oder **verlinkt** auf den Pfad).

Zwei Faktoren bestimmen, was die übrigen Zahlen bedeuten können. Die Abtastrate legt die höchste Frequenz fest, die man erkennen kann. Die Kanalanzahl entscheidet darüber, ob man eine einzelne Spur oder den Downmix analysiert. Eine Aufnahme, die man nicht in einem Satz beschreiben kann, wird man falsch interpretieren.

## 2. Die Frage formulieren

Die Zeitleiste enthält die gesamte Aufzeichnung; der schattierte Bereich ist das **Analysefenster**, und dies ist der einzige Teil, den ein Werkzeug messen darf ([003](003_timeline.md)).

![Die Zeitleiste, das Fenster und die Kanalleiste](../assets/003-timeline.png)

1. Ziehen Sie den Mauszeiger über die Wellenform, um einen Bereich auszuwählen – genau wie beim Auswählen von Text; ziehen Sie an einer Kante, um die Einstellung anzupassen.
2. Oder geben Sie genaue Grenzen ein: Durch Klicken auf den Bleistift neben der Anzeige werden die Felder **Start**, **Ende** und **Dauer** geöffnet.
3. Mit den Pfeilen daneben kann man zwischen den zuletzt geöffneten Fenstern hin- und herwechseln, sodass sich mögliche Bildausschnitte mühelos vergleichen lassen.

Das Beispiel aus dem Film umfasst die Zeitraums **1:00.00 → 1:31.20** – eine 31,2 Sekunden lange Schleife eines Präludiums von Grieg. Kurz genug, um es zweimal anzuhören, lang genug, um eine Phrase zu enthalten.

**Zoom verändert nicht den Bildausschnitt.** Scrollen Sie, um zu zoomen, drücken Sie `0`, um das Bild an die Quelle anzupassen, und `Z`, um auf die Fenstergröße zu zoomen. Der Zoom verändert nur das, was Sie sehen, niemals die gemessenen Werte.

## 3. Beschreibe es

Fangen Sie breit an und schränken Sie dann ein. Jede dieser Antworten beantwortet eine andere Frage zum selben Fenster, und alle nutzen dasselbe Einstellungsraster.

| Werkzeug | Sagt dir | Achten Sie auf |
| --- | --- | --- |
| *Spektrum* | welche Frequenzen über das gesamte Fenster hinweg Energie transportieren | die durchschnittliche Abwesenheitszeit |
| *Spektrogramm* | wo sich diese Energie bewegt und wo sie verbleibt | Helligkeit ist nicht dasselbe wie Lautstärke |
| *Lautstärke (momentan)* | das Auf und Ab, in LUFS | Es bedarf keiner Kalibrierung, damit es aussagekräftig ist. |
| *Pitch (pYIN)* | das Grundlegende als Linie | Bei dichten Akkorden wird meist keine Tonhöhe angezeigt |
| *Tempo* / *Anschläge* | den Puls und wo die Anfälle auftreten | Lies den Vertraulichkeitsgrad vor der Zahl vor |

Öffnen Sie ein Werkzeug aus dem entsprechenden Abschnitt in der Aktivitätsleiste oder suchen Sie in der Seitenleiste nach einem Stichwort – bei der Eingabe von „Helligkeit“ wird *Spektralzentrum* angezeigt. Ein Werkzeug wird einmal geöffnet: Wenn Sie erneut darauf klicken, wird die entsprechende Registerkarte in den Vordergrund geholt.

**Lesen Sie zuerst die Zeile unter dem Diagrammtitel.** Dort sind der Spitzenwert, die tatsächlich verwendeten Einstellungen und die Bildrate angegeben. Wenn diese Angaben nicht Ihren Erwartungen entsprechen, gibt das Diagramm noch keine Antwort auf Ihre Frage.

![Die gemeinsamen Analyseparameter, die jedes geöffnete Tool ausliest](../assets/005-params.png)

**Ein Raster.** Symbolleiste → Schieberegler: **FFT-Größe**, **Hop / Überlappung**, **Fenster**, **Analysierrate**, **Zufällige Überlappung**, **Frequenzbereich** sowie die Modellparameter. Bei der Bearbeitung eines Gitters werden alle geöffneten Werkzeuge neu gestartet, da sie dasselbe Signal beschreiben. Die Schaltfläche **Params** eines Werkzeugs enthält Optionen, die ausschließlich zu dieser Messung gehören – ein Gate in dB, ein YIN-Schwellenwert – und hat keinerlei Auswirkungen auf andere Werkzeuge.

## 4. Formulieren Sie die Frage konkret

Sobald Sie ungefähr wissen, wo sich der Ton ändert, hören Sie auf zu scrollen: Geben Sie den Bereich ein. Jedes geöffnete Tool wird erneut nur für diesen Bereich ausgeführt, und das Diagramm wird neu angepasst, anstatt eine veraltete Ansicht anzuzeigen.

Die Zeitleiste bietet außerdem Direktbefehle: Klicken Sie mit der rechten Maustaste auf die Wellenform, um folgende Optionen aufzurufen: *Fenster hier beginnen*, *Fenster hier enden*, *Anmerkung hier hinzufügen*, *Fenster: gesamte Quelle*, *Auf Fenster zoomen*, *Alles anpassen* und *An Raster und Markierungen ausrichten*.

![Das Rechtsklick-Menü der Zeitleiste](../assets/003-menu.png)

**Das Einrasten** ist standardmäßig deaktiviert. Aktivieren Sie diese Funktion, wenn ein Griffpunkt auf dem Linealraster oder einer Markierung liegen soll; lassen Sie sie deaktiviert, wenn Sie genau den Frame erreichen möchten, zu dem Sie gezogen haben.

**Dann bilden Sie eine Schleife.** Eine Schleife ist nur dann eine Schleife, wenn ihre beiden Enden zusammenpassen. Drei Messwerte, drei Werkzeuge:

| Überprüfen | Werkzeug | Was würde es verraten? |
| --- | --- | --- |
| Stufe | *Frame RMS* | Der erste und der letzte Hüllkurvenrahmen unterscheiden sich in der Höhe |
| Helligkeit | *Spektralzentrum* | Der Schwerpunkt springt in Hz über die Naht hinweg |
| Pitch | *Pitch (pYIN)* | die grundlegenden Veränderungen, oder bleibt unerwähnt, am Rande |

`frameRms` zeigt Details auf Sample-Ebene nur in einem kurzen Zeitfenster an – ein 31-Sekunden-Fenster erweitert den Sprung auf Millisekunden, verwenden Sie es daher als Hüllkurve und nicht als samplegenaues Messgerät. Bei einer polyphonen Quelle ist eine Tonhöhenverfolgung, die keine Werte anzeigt, eine korrekte Antwort und kein Fehler.

## 5. Halten Sie die Beweise schriftlich fest

Eine **Anmerkung** ist eine Notiz, die Sie einem Moment oder einem Zeitabschnitt hinzugefügt haben, wobei die Werte und Einstellungen, die dazu geführt haben, darin festgehalten sind ([006](006_annotations.md)).

![Eine ausgewählte Anmerkung, die auf der Zeitleiste und jedem zeitbasierten Diagramm eingezeichnet ist](../assets/006-annotations.png)

1. Drücken Sie `N`, um am Abspielkopf einen hinzuzufügen, oder verwenden Sie **+** in der Schiene, in der Zeitleisten-Symbolleiste oder über den Rechtsklick in einem Diagramm.
2. Schreibe den Text in Markdown; die erste Zeile wird zum Titel.
3. Drücken Sie `Cmd/Ctrl+Enter`, um zu speichern. Beim Verfassen einer Notiz werden weder das Fenster noch der Abspielkopf verschoben.
4. Wählen Sie diese Option aus, um das Element gleichzeitig in der Schiene, in der Anmerkungsspalte der Zeitleiste und in jedem zeitbasierten Diagramm anzuzeigen.

Der festgehaltene Moment ist entscheidend. Wenn Sie die FFT später ändern oder das Tool erneut ausführen, behält die Karte den zuvor angezeigten Wert bei; wenn der Live-Messwert abweicht, wird er neben dem festgehaltenen Wert durchgestrichen angezeigt.

## 6. Zuhören

Die Zahlen grenzen die Kandidaten ein; das Ohr entscheidet ([008](008_preview.md)).

- `Space` spielt das Analysefenster in einer Schleife ab; `Shift+Space` stoppt die Wiedergabe und hält die Position des Abspielzeigers an.
- `L` schaltet die Schleife ein bzw. aus, `F` folgt dem Abspielkopf, die Positionsanzeige ist `playhead / source duration`.
- Passen Sie die Geschwindigkeit im Popover „Geschwindigkeit“ an: Die Skala ist logarithmisch, und die Geschwindigkeit beeinflusst das, was Sie hören – niemals das, was gemessen wird.
- Der gemeinsame Abspielzeiger wird in jedem zeitbasierten Diagramm dargestellt, sodass jeder Moment, den Sie hören, auch ein Moment ist, den Sie ablesen können.

Wenn eine Schleife die drei Nahtprüfungen besteht und kontinuierlich klingt, handelt es sich um eine Schleife. Wenn sie klickt, kehre mit einem engeren Fenster zu Schritt 4 zurück.

## 7. Über die Tastatur steuern

Jeder Befehl ist mit einer Tastenkombination verknüpft. Mit `?` werden die **Tastaturkürzel** geöffnet, in denen alle Befehle nach Kategorien geordnet mit ihrer aktuellen Tastenkombination aufgelistet sind; eine neue Tastenkombination wird sofort wirksam, und eine Tastenkombination, die bereits in einem überlappenden Bereich verwendet wird, wird abgelehnt, anstatt stillschweigend übernommen zu werden.

`Cmd/Ctrl+K` öffnet die Befehlspalette: Alle Befehle, einschließlich der Werkzeuge, die Sie noch nicht geöffnet haben, lassen sich über eine einzige Suche ausführen.

## 8. Vergleichen, exportieren, speichern

**Vergleichen.** Ein Vergleich ist derselbe Analysator in zwei **Projekten**, jedes mit eigenem Fenster, eigenem Filter und eigenen Optionen ([007](007_compare.md)). Öffnen Sie die zweite Aufnahme in einem eigenen Fenster, klicken Sie dann mit der rechten Maustaste auf die Registerkarte „Analysator“ → **Vergleichen mit…**. Lesen Sie zuerst die Anzeige: Wenn dort **Ausgerichtet** steht und der Hinweisstreifen leer ist, handelt es sich bei dem Delta um einen klanglichen Unterschied. Wenn sich die Raster unterscheiden, die Filter abweichen oder sich die Fenster kaum überlappen, ist es lediglich ein Indikator.

![Ein Vergleich mit seinen Abweichungen und seinen Einschränkungen](../assets/007-compare.png)

**Die Ergebnisse exportieren.** Jede Registerkarte des Analysators exportiert *JSON* (ein selbstbeschreibendes Format), *CSV* (eine Matrix plus Metadaten-Sidecar), das Diagramm als *PNG* oder **alle geöffneten Analysen** in einen Ordner ([009](009_projects.md)). Die Registerkarte **Export** schreibt das Analysefenster selbst – Format, Tiefe, Kanäle, optional durch den Filtergraphen – und verändert dabei niemals die Quelle, den Schalter oder das Fenster.

**Das Projekt speichern.** `Cmd/Ctrl+S` schreibt eine `.heyl`-Datei: die Quelle und deren Speichermodus, die Diagramme, die Parameter und die werkzeugspezifischen Optionen, das Fenster, die Anmerkungen, die geöffneten Registerkarten sowie alle gespeicherten Vergleiche. Wenn Sie es später wieder öffnen, befindet sich der Durchlauf genau dort, wo Sie ihn zurückgelassen haben.

## Der Film von Mark

| Mark | Umschläge |
| --- | --- |
| 0:00 | Zunächst die Einleitung, dann das Fenster, die Quelle und die Frage |
| 0:35 | Charakterisieren: Spektrum, Spektrogramm, Lautstärke, Tonhöhe, Tempo |
| 1:13 | Ein Raster mit gemeinsamen Einstellungen |
| 1:22 | Genaue Begrenzungen, Fensterverlauf, Zoom, das Kontextmenü |
| 1:57 | Anmerkungen: Die Notiz und ihre festgelegten Werte |
| 2:15 | Überprüfen Sie die Naht auf Ausrichtung, Helligkeit und Tonhöhe |
| 2:42 | „Hören“, „Transport“, „Tastenkombinationen“, die Befehlspalette |
| 3:17 | Daten vergleichen, Daten exportieren, Audio exportieren, Projekt speichern |

## Erweitert – die Schlüssel, die dieser Durchlauf verwendet

| Schlüssel | Ist |
| --- | --- |
| `0` / `Z` / `=` / `-` | An das Fenster anpassen / An das Fenster anpassen / Vergrößern / Verkleinern |
| `[` / `]` | Fang- und Endpunkt des Fensters auf die Abspielposition setzen |
| `PageUp` / `PageDown` | Vorheriges / nächstes Analysefenster |
| `Space` / `Shift+Space` | Wiedergabe oder Pause/Stopp |
| `L` / `F` | Fenster wiederholen / dem Abspielkopf folgen |
| `N` / `E` | Eine Markierung am Abspielzeiger hinzufügen / die ausgewählte bearbeiten |
| `Cmd/Ctrl+Enter` | Eine Anmerkung speichern oder die ausgewählte Anmerkung analysieren |
| `?` / `Cmd/Ctrl+K` | Tastaturkürzel / Befehlspalette |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Speichern / Rückgängig machen |

## Mit einem Makler

Derselbe Durchgang, ein Aufruf pro Zug. Fangen Sie mit einer niedrigen Zahl an und erhöhen Sie diese nur, wenn die Zusammenfassung nicht ausreicht:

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

Ein Agent erhält dasselbe Fenster, dieselben Einstellungen und dieselben Zahlen – und er sollte das von ihm gemessene Fenster melden, da ein Messwert ohne das dazugehörige Fenster keinen Beweis darstellt. Die Referenz für die gesamte Oberfläche ist [die Agentenfähigkeit](audio-analysis/SKILL.md).

## Über die Befehlszeile

Die Teile eines Passes, die weder ein Fenster noch einen Lautsprecher benötigen, lassen sich sauber stapeln:

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

Die Wiedergabe und die Diagrammdarstellung verbleiben in der App: Ein Batch darf nicht von einem Gerät abhängig sein, und ein PNG benötigt eine Zeichenfläche.

## In jedem Kapitel wird das Thema vertieft

| Gesucht | Kapitel |
| --- | --- |
| Die Bereiche, Registerkarten und Popouts des Fensters | [001](001_shell.md) |
| Dateien, Aufnahmen, Synth-Renderings, Speichermodi | [002](002_sources.md) |
| Das Fenster, die Spuren, das Schnappen, das Zoomen | [003](003_timeline.md) |
| Filter- und Synthesizer-Diagramme, DOT | [004](004_graphs.md) |
| Jedes Analysewerkzeug – und wann es das falsche Werkzeug ist | [005](005_analyzers.md) |
| Anmerkungen, Bereiche, die eingefrorene Spur | [006](006_annotations.md) |
| A/B, Ausrichtung, wenn ein Delta vorliegt | [007](007_compare.md) |
| Transport, Geschwindigkeit, Neubindung | [008](008_preview.md) |
| Die `.heyl`-Datei, Rückgängig, jeder Export | [009](009_projects.md) |
| Themen, Aktualisierungen, das Protokoll | [010](010_appearance_and_log.md) |
| Wenn etwas schiefgeht | [011](011_errors.md) |

Zurück zum [Inhaltsverzeichnis des Handbuchs](README.md)
