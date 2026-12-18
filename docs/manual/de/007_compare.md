---
slug: 007-compare
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 007 — Vergleichen Sie zwei Projekte

**Kurz gesagt.** Hey Listen vergleicht **Projekte**, nicht zwei Spuren in einem Fenster: denselben Analysator auf zwei Aufnahmen, wobei jede über ein eigenes Fenster, einen eigenen Filter und eigene Optionen verfügt. Es geht nicht darum, dass sich die Kurven unterscheiden, sondern darum, ob sie sich aus einem Grund unterscheiden, dem Sie vertrauen können.

![Ein Vergleich mit seinen Abweichungen und seinen Vorbehalten](../assets/007-compare.png)

## Richten Sie einen Vergleich ein

1. Öffnen Sie die zweite Aufnahme in einem eigenen Projektfenster: **Datei → Neues Fenster**, und öffnen oder nehmen Sie anschließend deren Quelle auf.
2. Öffnen Sie im ersten Projekt den Analysator, der Sie interessiert.
3. Klicken Sie mit der rechten Maustaste auf die entsprechende Registerkarte und wählen Sie **Vergleichen mit…** (oder verwenden Sie **Analyse → Vergleichen mit…**, während der Analysator aktiv ist), und wählen Sie dann das andere Projekt aus.
4. Daneben öffnet sich eine Registerkarte „Vergleichen“. A ist das Projekt, von dem Sie ausgegangen sind; B ist die Referenz.
5. Lesen Sie zunächst die Überschrift. Sie benennt beide Seiten – Projekt, Fenster, Kanal – und das Symbol gibt an, ob diese **ausgerichtet** sind.

## Lesen Sie den Unterschied

**Das Diagramm.** Ein Liniendiagramm stellt A, B und Δ (B − A) gemeinsam dar, wobei die eigene Skala des Deltas in der Anzeige darüber angegeben ist (`Δ mean`, `max |Δ|`, Korrelation). Eine Heatmap oder Matrixansicht zeigt jeweils nur eine Seite und bietet einen A/B/Δ-Umschalter, da sich zwei Bilder auf einer Leinwand gegenseitig verdecken würden.

![Ein Matrixvergleich, umgeschaltet auf Δ](../assets/007-matrix.png)

**Der Hinweisstreifen.** Über dem Diagramm erscheint pro Tatsache, die ein Vergleich anerkennen muss, eine unauffällige Zeile:

- *Delta über den gemeinsamen Bereich …* – da sich die beiden Fenster in ihrer Länge unterscheiden, deckt das Delta nur den Teil ab, den sie gemeinsam haben.
- *Eine Einstellung unterscheidet sich – öffnen Sie das Fenster, um sie zu sehen* – zum Beispiel Kanal, FFT-Größe oder Fensterfunktion. Ein Delta über verschiedene Einstellungen hinweg ist kein Delta.
- *Gespeicherte Referenz*, *Referenz geschlossen* und *Die Referenzaufnahme wird zusammen mit dem Vergleich gespeichert…* beschreiben, was die B-Seite tatsächlich ist.

**Relative Zeit.** Die Seiten werden am Anfang jedes Analysefensters ausgerichtet, sodass zwei Aufnahmen unterschiedlicher Länge dennoch fair verglichen werden können. **Feineinstellung B** verschiebt den Bezugspunkt auf dieser relativen Achse; **Zurücksetzen** setzt ihn wieder auf Null zurück.

## Fortgeschritten – Beibehaltung und wann ein Delta unzuverlässig ist

Ein Vergleich ist an das zugehörige Projekt gebunden. Wenn Sie die Registerkarte „Vergleichen“ oder das Referenzfenster schließen, bleibt das letzte Ergebnis erhalten – Live-Aktualisierungen werden angehalten und ein Banner weist darauf hin. Das Referenz-Dropdown-Menü lenkt Sie zurück zur gleichen Registerkarte, anstatt eine neue zu öffnen, und **„Referenz öffnen“** / **„Referenz anzeigen“** rückt das andere Projekt in den Vordergrund. **„In eigenes Fenster auslagern“** verschafft dem Vergleich ein eigenes Fenster.

Ein **gespeicherter** Vergleich speichert das Audio des Referenzfensters, sodass er auch ohne das Referenzprojekt wieder geöffnet werden kann und nach einer Änderung der FFT oder der Tool-Optionen weiterhin ein Delta erzeugt; das Audio der Referenz wird auf dem Raster dieser Seite neu analysiert.

Vertrauen Sie einem Delta, wenn das Abzeichen **„Aligned“** anzeigt und der Hinweisstreifen leer ist. Betrachten Sie es als Anhaltspunkt, wenn sich die Raster unterscheiden, die Filter abweichen oder sich die Fenster kaum überlappen: Das sind die Fälle, in denen ein Unterschied eher auf die Einstellungen als auf den Klang zurückzuführen sein kann.

## Mit einem Agenten

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

Die Antwort enthält die Zusammenfassungen beider Seiten, die Vergleichsdaten, die relative Ausrichtung sowie die Abweichung pro Familie. `bOffset` verschiebt den Bezugspunkt auf der relativen Achse, genau wie es **„Fine-tune B“** tut. B ist schreibgeschützt: Ein Vergleich verändert niemals das Audio, das Fenster, die Parameter oder die Registerkarten des Referenzprojekts.

Lesen Sie `mismatches` und `alignment.common`, bevor Sie einen Unterschied geltend machen. Der letzte erfolgreiche Vergleich wird im Eigentümerprojekt gespeichert, sodass `save_project` diesen schreibt und die App ihn als Vergleichsregisterkarte erneut öffnet. `open_project_window` öffnet eine Referenz in einem zweiten Fenster, wenn Sie einen Live-Vergleich verfolgen möchten.

## Über die Befehlszeile

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` beschneidet beide Seiten auf ihren Schnittpunkt in der absoluten Zeit, anstatt einen Vergleich auf der relativen Achse durchzuführen. `--save` schreibt das Eigentümerprojekt mit den hinzugefügten Referenz-Snapshots, wodurch ein Stapel einen Vergleich hinterlässt, den die App erneut öffnen kann.

Weiter: [Hören und per Tastatur steuern](008_preview.md)
