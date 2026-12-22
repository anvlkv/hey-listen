---
slug: 015-advanced-analysis
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 015 — Erweiterte Analyse: Teilen Sie die Frequenzbänder auf und stellen Sie den Ruf grafisch dar

**Kurz gesagt.** Ein zweiter Fall anhand einer anderen Aufnahme: Ein **Multi-Output-Filter** teilt eine verrauschte Vogelaufnahme in drei Frequenzbänder auf drei Ausgangskanäle auf, und ein **Analyse-Diagramm** ordnet seine Analysatoren sowie eine Rhai-Transformation dem relevanten Frequenzband zu und stellt anschließend das Spektrum, die Spitzenfrequenz und die Tonhöhenkurve als benannte Ergebnisse dar.

## Der Fall

Bei der Aufnahme handelt es sich um 25,2 Sekunden Mono-Audio mit 22,05 kHz (ein Vogelruf, aufgenommen in einer lauten Feldumgebung). Die Fragestellung ist konkret:

- In welchem Frequenzband liegt der Ruf?
- Bei welcher Frequenz erreicht der Ruf seinen Höchstwert, gemessen an den lautesten Rufen?
- Welche Tonhöhe weist der Ruf auf – und wo nimmt der Tracker nichts wahr?

Markieren Sie **10,0 → 16,0 Sekunden** auf der Zeitachse: Dort sind die Rufe am deutlichsten. Alle folgenden Angaben beziehen sich ausschließlich auf dieses Zeitfenster; geben Sie die Grenzen über den Bleistift neben der Zeitanzeige ein, damit Start, Ende und Dauer gemeinsam übernommen werden.

## 1. Teilen Sie die Aufnahme in Frequenzbänder auf

Öffnen Sie **Diagramme → Filterdiagramm**. Das Filterdiagramm besteht aus einem Eingang, der auf **mehrere `output`-Knoten** verteilt wird, wobei jeder Knoten auf einem eigenen Kanal liegt:

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

Die drei Ausgänge sind **Bänder**: Kanal 0 ist das Rumpeln unterhalb von 800 Hz, Kanal 1 ist das Rufband (2,5–8 kHz), Kanal 2 ist der Bereich oberhalb von 9 kHz. Importieren Sie das Diagramm über die Ordner-Schaltfläche aus einer `.dot`-Datei oder verbinden Sie die Anschlüsse manuell – die Anschlüsse sind typisiert, und eine inkompatible Verbindung wird abgelehnt. Informationen zum Diagrammeditor und zum Knotenkatalog finden Sie unter [Den Klang gestalten](004_graphs.md).

**Aktivieren Sie den Filter** in der Symbolleiste der Zeitleiste, damit alle Analysatoren, die Vorschau und die Wellenform die Ausgabe des Diagramms lesen. Da das Diagramm mehr als einen Ausgang deklariert, bietet die Registerkarte „Filter“ eine Auswahl für den **Ausgang**; diese legt die gemeinsame Analyse `channel` fest:

| Ausgabe | Band | Was ein Spektrum zeigt |
| --- | --- | --- |
| Ausgabe 1 (Kanal 0) | Rumpeln, unterhalb von 800 Hz | ein niedriger Peak bei etwa 86 Hz, etwa 32 dB unter dem Referenzpegel |
| Ausgabe 2 (Kanal 1) | Rufband, 2,5–8 kHz | Der Vogelruf – eine Spitze bei etwa 5,37 kHz |
| Ausgabe 3 (Kanal 2) | Luft, über 9 kHz | fast nichts |

Analysieren Sie jeweils ein Band, indem Sie dessen Ausgangssignal auswählen: Die gleiche Registerkarte „Spektrum“ wird auf einem anderen Kanal erneut ausgeführt, ohne die Quelle, das Fenster oder das Diagramm zu ändern. Das ist der Sinn eines Filters mit mehreren Ausgängen – eine Trennung, die Sie messen können, und keine Mischung, die Sie erraten müssen.

## 2. Stellen Sie das Rufband in einem Diagramm dar

Öffnen Sie **Diagramme → Analysediagramm**. Das gespeicherte Diagramm durchläuft denselben Ablauf wie ein manuell eingegebener Datenfluss ([Analysatoren, Code und Diagramme zusammenstellen](014_analysis-graphs.md)):

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

Das Skript des Knotens `rhai` ist das Beispiel *Spitzenfrequenz* aus der Code-Palette (`fn main(spec)` über `freqs` und `magDb`; das vollständige Skript finden Sie auf der Registerkarte „Code“ des Knotens).

- **Analysator-Knoten sind an ihren eigenen Kanal gebunden.** Sowohl `spectrum` als auch `pitchYin` übertragen `channel: 1` (das Rufband), sodass der Graph nicht davon abhängt, welcher Ausgang auf der Registerkarte „Filter“ gerade angezeigt wird. Die gemeinsamen Parameter eines Knotens überschreiben die Projektparameter ausschließlich für diesen Knoten.
- **Die Formung ist ein Knotenparameter.** `spectrum` setzt `includeData: true` (und `maxPoints` auf „thin“), da der Rhai-Knoten seine Arrays `magDb` und `freqs` ausliest; `pitchYin` speist seinen Chart-Sink direkt, sodass der Sink unabhängig von der Formung das vollständige Ergebnis erhält.
- **Rhai ist die Verbindungsschicht.** Sein Skript gibt die Frequenz des stärksten Bins als typisiertes `scalar` zurück; die Ausgabe `print` erscheint in der **Konsole** der Code-Registerkarte und auf der Knoten-Karte. Der genaue Vertrag ist in der `rhai`-Fähigkeit (`skills/rhai/SKILL.md`) enthalten.
- **Sinks sind benannte Ergebnisse.** Doppelklicken Sie auf den Titel eines Sinks, um ihm einen Namen zu geben; der Name ist der Eintrag **Ergebnisse** in der Seitenleiste „Diagramme“ sowie der Diagrammtitel. Durch das Ausführen des Diagramms werden keine Diagramme geöffnet – öffnen Sie ein Ergebnis über die Seitenleiste oder mit **Diagramm öffnen** auf dem Knoten.

Klicken Sie in der Diagramm-Symbolleiste auf **Ausführen** (oder auf der Registerkarte „Rhai-Code“ – beide Optionen führen das gesamte Diagramm aus). Die drei Messwerte entsprechen einem Durchlauf über ein Fenster:

| Ergebnis | Wert zwischen 10,0 und 16,0 s | Warum dies vertrauenswürdig ist |
| --- | --- | --- |
| *Spitzenfrequenz (Hz)* | 5372.53 | der stärkste Bin des Rufband-Spektrums, ausgelesen durch Rhai |
| *Spektrum des Rufbandes* | Spitzenwert −32,07 dBFS | das vollständige Spektrum von Kanal 1, dargestellt durch den Spektrum-Sink |
| *Tonhöhe des Rufbandes* | Median 889,31 Hz, 42,75 % stimmhaft | YIN meldet eine Grundfrequenz nur bei stimmhaften Rufen |

Die Lücken im Tonhöhenverlauf sind Teil der Antwort: Bei einer polyphonen oder verrauschten Quelle ist ein Stimmanteil deutlich unter 100 % ein zutreffendes Ergebnis und kein Fehler. Überprüfen Sie das Fenster und den Kanal, bevor Sie den Zahlen Glauben schenken – das Diagramm zeigt beides an.

## Fortgeschrittene – worauf Sie achten sollten

- **Die Kanalregel.** Der Bereich **Ausgang** auf der Registerkarte „Filter“ legt das gemeinsame `channel` fest; das eigene `channel` eines Analysator-Knotens überschreibt dieses für diesen Knoten. Ein Diagramm, dessen Kanäle festgepinnt sind, liefert auch dann noch dasselbe Ergebnis, wenn sich der Ausgang auf der Registerkarte „Filter“ ändert – und genau das ist der Grund, warum man sie festpinnen sollte.
- **`includeData` steht für Rhai, nicht für Senken.** Eine Diagramm-Senke, die direkt mit einem Analysator verbunden ist, erhält immer das vollständige Ergebnis; ein Rhai-Knoten sieht die kompakte Vorschau (Statistiken, keine Arrays), es sei denn, `includeData` ist aktiviert.
- **Ein Filter, drei Ansichten.** Das Filterdiagramm wird vor der Vorschau und allen Analysatoren ausgeführt; die Zeitachsen-Spuren zeigen jeweils eine Spur pro Ausgangskanal an, sodass Sie die vom Diagramm erzeugten Frequenzbänder erkennen können.
- **Speichern Sie die Datei.** Sowohl das Filterdiagramm als auch das Analysediagramm befinden sich in der `.heyl`-Datei zusammen mit dem Fenster, den Parametern und den Anmerkungen – öffnen Sie das Projekt erneut, und der Durchlauf befindet sich genau dort, wo Sie ihn verlassen haben.

## Der Film von Mark

| Mark | Inhalt |
| --- | --- |
| 0:06 | Die Aufnahme, die „Sources“-Leiste, das 10–16-Sekunden-Fenster |
| 0:18 | Eingabe von Start / Ende / Dauer |
| 0:27 | Das Drei-Band-Filterdiagramm: ein Eingang, drei Ausgänge |
| 0:38 | Schalten Sie den Filter ein und wählen Sie „Output 2“ (das Rufband) aus. |
| 0:49 | Das Spektrum des Rufbandes erreicht seinen Höchstwert bei etwa 5,4 kHz |
| 0:59 | Ausgabe 1 – das Rumpeln – auf derselben Spektrum-Registerkarte |
| 1:09 | Das Diagramm zur Call-Band-Analyse: kanalgebundene Analysatoren, Rhai, Senken |
| 1:21 | Die Registerkarte „Rhai-Code“: magDb und freqs als Eingabe, peakHz als Ausgabe |
| 1:33 | Führen Sie den gesamten Graphen aus; drei benannte Ergebnisse werden in der Seitenleiste angezeigt. |
| 1:43 | Die angezeigte Spitzenfrequenz des Rufs: 5372,5 Hz |
| 1:51 | Das Spektrumdiagramm des Rufbandes |
| 2:01 | Die Tonhöhenkurve des Rufbandes, Lücken und alles Weitere |

## Mit einem Agenten

Derselbe Fall, ein Aufruf pro Schritt:

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph` überprüft bei der Installation Typen, Parameter, Anschlüsse und Kantenarten, sodass ein ungültiges Diagramm bereits vor der Berechnung abgelehnt wird. `run_analysis_graph` liefert die Zusammenfassung jedes Knotens und den Wert jedes Senkers; die vollständige Übersicht finden Sie in der Agentenreferenz: [Analysegraphen](audio-analysis/analysis-graphs.md) und [Filter- und Synthesegraphen](audio-analysis/graphs.md).

## Über die Befehlszeile

Die Batch-CLI führt denselben Durchlauf im Headless-Modus durch:

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0` steht für das Rumpeln und `channel=1` für das Rufband; die Ausgangskanäle sind die `output`-Knoten des Filtergraphen, genau so, wie die App sie ausliest.

## Wo es passt

In diesem Fall werden [Den Klang gestalten](004_graphs.md) und [Analysatoren, Code und Diagramme erstellen](014_analysis-graphs.md) anhand einer echten Aufnahme kombiniert; [Eine Analyse von Anfang bis Ende durchführen](012_tutorial.md) ist der erste Durchlauf durch dieselbe Arbeitsumgebung.

Zurück zum [Handbuch-Inhaltsverzeichnis](README.md)
