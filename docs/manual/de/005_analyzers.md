---
slug: 005-analyzers
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 005 — Den Inhalt des Fensters messen

**Kurz gesagt:** Analysatoren wandeln das Analysefenster in Zahlen um, die man lesen, vergleichen und diskutieren kann. Sie alle messen dasselbe Fenster mit denselben gemeinsamen Parametern, sodass sich zwei Diagramme niemals darüber uneinig sind, was „das Signal“ ist.

![Das Spektrum des 31,2-Sekunden-Fensters des Beispiels](../assets/005-spectrum.png)

## Wählen Sie ein Tool entsprechend der Frage aus

Gehen Sie von dem aus, was Sie wissen möchten, und nicht von der Liste. Jedes Tool befindet sich unter `list_analyzers` und in der Seitenleiste; diese Tabelle ist der kürzeste Weg von einer Frage zu einem Tool.

| Frage | Öffnen |
| --- | --- |
| Wo wird es laut oder leise? | *Wellenform*, *Pegel*, *RMS-Wert pro Frame* (Zeitbereich) |
| Welche Frequenzen sind vorhanden? | *Spektrum*, *Spektrogramm* (spektral) |
| Wie verteilt sich die Energie? | *Mel-Spektrogramm*, *Chromagramm*, *MFCC* (spektral) |
| Wie hell oder dunkel ist es? | *Spektraler Schwerpunkt*, *Abfall*, *Bandbreite*, *Spitzenwert* (spektral) |
| Ist es klangvoll oder verrauscht? | *Spektrale Gleichförmigkeit*, *Oberschwingungsverhältnis*, *Nulldurchgangsrate*, *Tonalität* |
| Wo ändert sich das Spektrum? | *Spektraler Fluss*, *Spektrale Entropie* |
| Welcher Ton, und wann? | *Tonhöhe (pYIN / YIN / Autokorrelation)*, *Notensegmente* (Tonhöhe / Melodie) |
| Wie schnell und wo liegen die Treffer? | *Tempo*, *Anschläge*, *Schlagzeiten* (Rhythmus / Tempo) |
| Wie laut ist es in absoluten Werten? | *Integrierter LUFS-Wert*, *Lautstärkebereich*, *Lautstärke (momentan)* |
| Wie laut *klingt* es? | *Lautstärke (sone/phon)*, *Schärfe*, *Rauheit*, *Schwankungsstärke*, *Maskierung* (Wahrnehmung) |
| Schwankt die Höhe oder die Tonhöhe? | *AM/FM-Modulation* (Spektral) |

1. Wählen Sie den Abschnitt in der Aktivitätsleiste aus oder suchen Sie in der Seitenleiste nach einem Namen oder Stichwort – bei der Eingabe von „Helligkeit“ wird *Spektralzentrum* angezeigt.
2. Klicken Sie auf das Werkzeug. Es wird zu einer Registerkarte in der Workbench; wenn Sie es erneut öffnen, wird diese Registerkarte in den Vordergrund geholt, anstatt eine zweite zu erstellen.
3. Lesen Sie zunächst die Zeile unter dem Diagrammtitel: Dort sind der Spitzenwert, die tatsächlich verwendeten Einstellungen und die Bildanzahl angegeben. Wenn diese Einstellungen nicht Ihren Erwartungen entsprechen, gibt das Diagramm keine Antwort auf Ihre Frage.
4. Bewegen Sie den Mauszeiger über das Diagramm, um die Werte an einem bestimmten Punkt anzuzeigen. Klicken Sie mit der rechten Maustaste darauf, um den Start- oder Endpunkt des Fensters dort festzulegen oder eine Anmerkung hinzuzufügen.

## Das Ergebnis lesen

Jedes Tool verfügt über ein **„Über“**-Popover: Was es misst, wie man die Ergebnisse interpretiert und wo seine Grenzen liegen. Lesen Sie sich dies durch, bevor Sie sich auf einen Wert verlassen – insbesondere bei den wahrnehmungsbezogenen Tools.

![Das „Über“-Popover: Was das Tool misst und wie man die Ergebnisse interpretiert](../assets/005-about.png)

*Anzeigewerte* (integrierte Lautstärke, Lautstärkebereich) sind einzelne Zahlen. *Diagramme* (Spektren, Spektrogramme, Tonhöhenverläufe, Modulation) sind Achsen, die Sie untersuchen können. *Tabellen*, wie beispielsweise die erkannten Notensegmente, ordnen jeder Zeile einen Zeitpunkt und einen Pegel zu. Einige Diagramme fügen eine Detailansicht für den Punkt unter dem Mauszeiger hinzu.

## Erweitert – zwei Einstellungsstufen

**Gemeinsam** (Symbolleiste → Schieberegler-Symbol): **FFT-Größe**, **Hop / Überlappung**, **Fenster**, **Analysierate**, **Zufällige Überlappung**, **Frequenzbereich** sowie die Modellparameter – das Tonhöhensuchband und der Kalibrierungspegel. Die Bearbeitung eines Parameters führt zur Neuanzeige aller geöffneten Werkzeuge, da diese dasselbe Signal beschreiben.

![Die gemeinsamen Analyseparameter, die jedes geöffnete Tool ausliest](../assets/005-params.png)

**Pro Tool** (die Schaltfläche **Params** auf der Registerkarte): Optionen, die zu einer bestimmten Messung gehören, wie beispielsweise ein Gate in dB oder ein YIN-Schwellenwert. Sie haben keinerlei Auswirkungen auf andere Tools.

**Während der Ausführung.** Ein langsames Tool behält seinen Reiter bei, zeigt den Fortschritt an und kann **abgebrochen** werden. Ein Lauf, der durch ein neueres Fenster ersetzt wird, wird verworfen, anstatt stillschweigend zu Ende geführt zu werden und das falsche Ergebnis anzuzeigen.

**Wahrnehmungswerkzeuge müssen kalibriert werden.** Lautstärke, Schärfe, Rauheit, Schwankungsstärke, Tonalität und Maskierung werden nahe Null angezeigt, während `calibrationDbSpl` gleich 0 ist, da absolute Einheiten eine Referenz benötigen. Betrachten Sie die Modelle als Orientierungshilfe: Sie sind anhand eines Referenzsignals kalibriert, nicht anhand des tatsächlichen Schalldrucks Ihrer Aufnahme.

## Mit einem Makler

Ein Mitarbeiter erhält denselben Katalog und dieselben Ergebnisse in drei Detailstufen. Beginnen Sie mit der einfachsten Stufe und gehen Sie erst dann in die nächste Stufe über, wenn die Zusammenfassung nicht ausreicht:

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` führt die Berechnung durch, ohne einen Tab zu öffnen; `transient: true` bedeutet, dass das Fenster, die Parameter und die Optionen des Aufrufs das Projekt nicht verändern.
- `channels: [0, 1]` führt das gleiche Tool einmal pro Ausgangskanal aus. Auf diese Weise lassen sich die Bänder eines Filters mit mehreren Ausgängen in einem einzigen Aufruf vergleichen.
- `noteMetrics.bounds` gibt jede erkannte Notenspanne auch in der kompakten Antwort an, sodass für die Segmentierung nicht die vollständigen Arrays benötigt werden.

## Über die Befehlszeile

Ein Analysator für ein Fenster oder ein Tool für mehrere Fenster:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

Das Datenpaket entspricht dem, das MCP zurückgibt: aktuelles Fenster und Einstellungen, eine kanonische Zusammenfassung sowie das Ergebnis. `--format json` schreibt das selbstbeschreibende Format; `--format csv` schreibt eine breite Matrix samt ihrem Provenienz-Sidecar.

Weiter: [Behalte, was du findest](006_annotations.md)
