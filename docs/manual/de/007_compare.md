---
slug: 007-compare
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 007 — Zwei Projekte vergleichen

**Kurz gesagt:** Hey Listen vergleicht **Projekte**, nicht zwei Spuren in einem Fenster: Es handelt sich um denselben Analysator für zwei Aufnahmen, wobei jede Aufnahme ein eigenes Fenster, einen eigenen Filter und eigene Optionen hat. Es geht nicht darum, dass sich die Kurven unterscheiden, sondern darum, ob sie sich aus einem Grund unterscheiden, dem man vertrauen kann.

![Ein Vergleich mit seinen Abweichungen und seinen Einschränkungen](../assets/007-compare.png)

## Vergleich erstellen

1. Öffnen Sie die zweite Aufnahme in einem eigenen Projektfenster: **Datei → Neues Fenster**, und öffnen oder nehmen Sie anschließend die Quelle auf.
2. Öffnen Sie im ersten Projekt den gewünschten Analysator.
3. Klicken Sie mit der rechten Maustaste auf die entsprechende Registerkarte und wählen Sie **Vergleichen mit…** (oder wählen Sie **Analyse → Vergleichen mit…**, wenn der Analysator aktiv ist), und wählen Sie dann das andere Projekt aus.
4. Daneben öffnet sich eine Registerkarte „Vergleichen“. A ist das Projekt, von dem aus Sie begonnen haben; B ist die Referenz.
5. Lesen Sie zuerst die Kopfzeile. Dort sind beide Seiten – Projekt, Fenster, Kanal – aufgeführt, und das Symbol zeigt an, ob sie **ausgerichtet** sind.

## Lies den Unterschied

**Das Diagramm.** Ein Liniendiagramm stellt A, B und Δ (B − A) gemeinsam dar, wobei die eigene Skala des Delta-Werts in der Anzeige darüber angegeben ist (`Δ mean`, `max |Δ|`, Korrelation). Eine Heatmap oder Matrixansicht stellt jeweils nur eine Seite dar und bietet einen A/B/Δ-Umschalter, da sich zwei Bilder auf einer Leinwand gegenseitig verdecken würden.

![Ein Matrixvergleich, umgeschaltet auf Δ](../assets/007-matrix.png)

**Der Hinweisstreifen.** Über der Tabelle steht zu jeder Tatsache, die ein Vergleich anerkennen muss, eine einzige, unauffällige Zeile:

- *Delta über die gemeinsame Spannweite …* — Da sich die beiden Fenster in ihrer Länge unterscheiden, erstreckt sich das Delta nur auf den gemeinsamen Teil.
- *1 Einstellung weicht ab – zum Anzeigen bitte öffnen* – zum Beispiel Kanal, FFT-Größe oder Fensterfunktion. Eine Differenz zwischen verschiedenen Einstellungen ist keine Differenz.
- *„Referenz gespeichert“, *„Referenz geschlossen“* und *„Die Referenzaufnahme ist zusammen mit dem Vergleich gespeichert…“* beschreiben, was die B-Seite eigentlich ist.

**Relative Zeit.** Die Kurven werden zu Beginn jedes Analysefensters aneinander ausgerichtet, sodass sich zwei Aufzeichnungen unterschiedlicher Länge dennoch fair vergleichen lassen. Mit **Fine-tune B** wird der Referenzpunkt auf dieser relativen Achse verschoben; mit **Reset** wird er auf Null zurückgesetzt.

## Fortgeschrittene – Beibehaltung und wann ein Delta unzuverlässig ist

Ein Vergleich wird im aktuellen Projekt angezeigt. Beim Schließen der Vergleichsregisterkarte oder des Referenzfensters bleibt das letzte Ergebnis erhalten – die Live-Aktualisierungen werden angehalten und ein Banner weist darauf hin. Das Referenz-Dropdown-Menü lenkt zum selben Tab zurück, anstatt einen neuen zu öffnen, und die Optionen **Referenz öffnen** / **Referenz anzeigen** rücken das andere Projekt in den Vordergrund. Mit ************************************************************************************************************************************************************************

Ein **gespeicherter** Vergleich speichert das Audio aus dem Referenzfenster, sodass er auch ohne das Referenzprojekt wieder geöffnet werden kann und nach einer Änderung der FFT oder der Werkzeugoptionen weiterhin ein Delta erzeugt; das Audio der Referenz wird dabei auf dem Raster dieser Seite neu analysiert.

Vertrauen Sie einem Delta, wenn auf dem Abzeichen **Aligned** steht und der Hinweisstreifen ruhig ist. Betrachten Sie es als Anhaltspunkt, wenn sich die Raster unterscheiden, die Filter abweichen oder sich die Fenster kaum überlappen: Das sind die Fälle, in denen ein Unterschied eher auf die Einstellung als auf den Klang zurückzuführen sein kann.

## Mit einem Makler

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

Die Antwort enthält die Zusammenfassungen beider Seiten, die Vergleichsdaten, die relative Ausrichtung und die Abweichung pro Familie. `bOffset` verschiebt die Referenz auf der relativen Achse, genau wie **Fine-tune B**. B ist schreibgeschützt: Ein Vergleich verändert niemals die Audio-Datei, das Fenster, die Parameter oder die Registerkarten des Referenzprojekts.

Lies `mismatches` und `alignment.common`, bevor du einen Unterschied meldest. Der letzte erfolgreiche Vergleich wird im Eigentümerprojekt gespeichert, daher schreibt `save_project` ihn und die App öffnet ihn erneut als Vergleichsregisterkarte. `open_project_window` öffnet eine Referenz in einem zweiten Fenster, wenn Sie einen Live-Vergleich verfolgen möchten.

## Über die Befehlszeile

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` beschneidet beide Seiten auf ihren Schnittpunkt in der absoluten Zeit, anstatt einen Vergleich auf der relativen Achse durchzuführen. `--save` schreibt das Eigentümerprojekt mit den hinzugefügten Referenz-Snapshots; auf diese Weise hinterlässt ein Batch einen Vergleich, den die App erneut öffnen kann.

Weiter: [Anhören und per Tastatur steuern](008_preview.md)
