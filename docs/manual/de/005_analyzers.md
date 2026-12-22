---
slug: 005-analyzers
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 005 — Messen Sie, was das Fenster enthält

**Kurz gesagt.** Analysatoren wandeln das Analysefenster in Zahlen um, die Sie lesen, vergleichen und diskutieren können. Sie alle messen dasselbe Fenster mit denselben gemeinsamen Parametern, sodass sich zwei Diagramme niemals darüber uneinig sind, was „das Signal“ ist.

![Das Spektrum des 31,2-Sekunden-Fensters aus dem Beispiel](../assets/005-spectrum.png)

## Wählen Sie ein Tool entsprechend der Fragestellung aus

Beginnen Sie mit dem, was Sie wissen möchten, nicht mit der Liste. Jedes Tool befindet sich in `list_analyzers` und in der Seitenleiste; diese Tabelle ist der kürzeste Weg zwischen einer Frage und einem Tool.

| Frage | Öffnen |
| --- | --- |
| Wo wird es laut oder leise? | *Wellenform*, *Pegel*, *Frame-RMS* (Zeitbereich) |
| Welche Frequenzen sind vorhanden? | *Spektrum*, *Spektrogramm* (spektral) |
| Wie verteilt sich die Energie? | *Mel-Spektrogramm*, *Chromagramm*, *MFCC* (spektral) |
| Wie hell oder matt ist es? | *Spektralzentrum*, *Rolloff*, *Bandbreite*, *Spitzenwert* (spektral) |
| Ist es tonal oder verrauscht? | *Spektrale Ebenheit*, *Obertonsverhältnis*, *Nulldurchgangsrate*, *Tonalität* |
| Wo verändert sich das Spektrum? | *Spektraler Fluss*, *Spektrale Entropie* |
| Welche Tonhöhe und wann? | *Tonhöhe (pYIN / YIN / Autokorrelation)*, *Notensegmente* (Tonhöhe / Melodie) |
| Wie schnell und wo treten die Hits auf? | *Tempo*, *Anschläge*, *Schlagzeiten* (Rhythmus / Tempo) |
| Wie laut in absoluten Werten? | *Integriertes LUFS*, *Lautheitsbereich*, *Lautheit (momentan)* |
| Wie laut *klingt* es? | *Lautstärke (sone/phon)*, *Schärfe*, *Rauheit*, *Fluktuationsstärke*, *Maskierung* (Wahrnehmung) |
| Schwankt der Pegel oder die Tonhöhe? | *AM/FM-Modulation* (Spektral) |

1. Wählen Sie den Abschnitt in der Aktivitätsleiste aus oder suchen Sie in der Seitenleiste nach Namen oder Stichworten – „Helligkeit“ führt zu *Spektralzentrum*.
2. Klicken Sie auf das Tool. Es wird zu einer Registerkarte in der Workbench; wenn Sie es erneut öffnen, wird diese Registerkarte in den Vordergrund geholt, anstatt eine zweite zu erstellen.
3. Lesen Sie zunächst die Zeile unter dem Diagrammtitel: Dort sind der Spitzenwert, die tatsächlich verwendeten Einstellungen und die Frame-Anzahl angegeben. Wenn diese Einstellungen nicht Ihren Erwartungen entsprechen, beantwortet das Diagramm nicht die von Ihnen gestellte Frage.
4. Bewegen Sie den Mauszeiger über das Diagramm, um die Werte an einem bestimmten Punkt anzuzeigen. Klicken Sie mit der rechten Maustaste darauf, um dort den Beginn oder das Ende des Fensters festzulegen oder eine Anmerkung hinzuzufügen.

## Lesen Sie das Ergebnis

Jedes Tool verfügt über ein **„Über“**-Popover: Was es misst, wie man die Ergebnisse interpretiert und wo seine Grenzen liegen. Lesen Sie dieses Popover, bevor Sie einer Zahl vertrauen – insbesondere bei den wahrnehmungsbezogenen Tools.

![Das „Über“-Popover: Was das Tool misst und wie man die Ergebnisse liest](../assets/005-about.png)

*Anzeigewerte* (integrierte Lautstärke, Lautstärkebereich) sind einzelne Zahlen. *Diagramme* (Spektren, Spektrogramme, Tonhöhenverläufe, Modulation) sind Achsen, die Sie untersuchen können. *Tabellen*, wie beispielsweise die erkannten Notensegmente, ordnen jeder Zeile einen Zeitpunkt und einen Pegel zu. Einige Diagramme verfügen über eine Detailansicht für den Punkt unter dem Mauszeiger.

## Fortgeschritten – zwei Einstellungsebenen

**Gemeinsam genutzt** (Symbolleiste → das Schieberegler-Symbol): **FFT-Größe**, **Hop / Überlappung**, **Fenster**, **Analysierate**, **Zufällige Überlappung**, **Frequenzbereich** sowie die Modellparameter – das Tonhöhen-Suchband und der Kalibrierungspegel. Die Bearbeitung eines Parameters führt zu einer Neuausführung aller geöffneten Werkzeuge, da diese dasselbe Signal beschreiben.

![Die gemeinsamen Analyseparameter, die jedes geöffnete Tool ausliest](../assets/005-params.png)

**Pro Tool** (die Schaltfläche **Params** auf der Registerkarte): Optionen, die zu einer bestimmten Messung gehören, wie beispielsweise ein Gate in dB oder ein YIN-Schwellenwert. Sie haben keinerlei Auswirkungen auf andere Tools.

**Während der Ausführung.** Ein langsames Tool behält seinen Tab bei, zeigt den Fortschritt an und kann **abgebrochen** werden. Ein Lauf, der durch ein neueres Fenster ersetzt wird, wird verworfen, anstatt stillschweigend zu Ende zu laufen und das falsche Ergebnis anzuzeigen.

**Wahrnehmungsbasierte Werkzeuge müssen kalibriert werden.** Lautstärke, Schärfe, Rauheit, Schwankungsstärke, Tonalität und Maskierung werden nahe Null angezeigt, während `calibrationDbSpl` den Wert 0 hat, da absolute Einheiten eine Referenz benötigen. Betrachten Sie die Modelle als Orientierungshilfe: Sie sind anhand eines Referenzsignals kalibriert, nicht anhand des tatsächlichen Schalldrucks Ihrer Aufnahme.

## Mit einem Agenten

Ein Bearbeiter erhält denselben Katalog und dieselben Ergebnisse in drei Detailstufen. Beginnen Sie mit der einfachsten Stufe und gehen Sie erst dann zur nächsten über, wenn die Zusammenfassung nicht ausreicht:

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` führt Berechnungen durch, ohne einen neuen Tab zu öffnen; `transient: true` bedeutet, dass das Fenster, die Parameter und die Optionen des Aufrufs das Projekt nicht verändern.
- `channels: [0, 1]` führt dasselbe Tool einmal pro Ausgangskanal aus; auf diese Weise lassen sich die Bänder eines Filters mit mehreren Ausgängen in einem einzigen Aufruf vergleichen.
- `noteMetrics.bounds` gibt jede erkannte Notenspanne auch in der kompakten Antwort an, sodass für die Segmentierung nicht die vollständigen Arrays benötigt werden.
- Reduzierte Auswertungen werden standardmäßig auf `maxPointsMode: "poi"` gesetzt (wichtige Punkte): Endpunkte, die Minimal- und Maximalwerte jeder Spalte, markante Spitzen und Täler, abrupte Übergänge sowie die aussagekräftigsten und flachsten Frames einer Matrix oder eines Spektrogramms bleiben erhalten; der Rest des Budgets verteilt sich auf die größten Lücken. Geben Sie `"uniform"` an, um gleichmäßige Abstände zu erzielen.

## Über die Befehlszeile

Ein Analysator für ein Fenster oder ein Tool für mehrere Fenster:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

Der Rahmen entspricht dem von MCP zurückgegebenen: effektives Fenster und Einstellungen, eine kanonische Zusammenfassung sowie das Ergebnis. `--format json` schreibt die selbstbeschreibende Form; `--format csv` schreibt eine breite Matrix sowie deren Herkunfts-Sidecar.

Weiter: [Behalten Sie, was Sie finden](006_annotations.md)
