---
slug: 011-errors
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 011 — Wenn etwas schiefgeht

**Kurz gesagt:** „Hey Listen“ meldet einen Fehler genau dort, wo er aufgetreten ist, und sorgt dafür, dass der Rest des Fensters weiterhin nutzbar bleibt. Es wird nichts nur teilweise geladen: Eine Datei, die sich nicht öffnen lässt, hinterlässt eine leere Zeitleiste und eine Meldung – und keine Stille, die wie eine stumme Aufnahme wirkt.

![Eine Datei, die nicht dekodiert werden konnte](../assets/011-error.png)

## Lies die Nachricht dort, wo sie erscheint

1. Lesen Sie die Meldung dort, wo sie angezeigt wurde – in der Symbolleiste, im Quellenbereich, auf der Registerkarte „Analysator“ oder im Diagrammeditor.
2. Beheben Sie die Ursache und versuchen Sie es erneut. Die meisten Fehler werden bei der nächsten erfolgreichen Aktion behoben.
3. Wenn eine Bearbeitung schiefgelaufen ist, mach sie rückgängig. Wenn eine ganze Sitzung schiefgelaufen ist, öffne die gespeicherte `.heyl` erneut – eine Datei ist ein wiederherstellbarer Ausgangspunkt.

Es gilt die Regel: eine Meldung pro Oberfläche. Eine ausgefallene Quelle führt nicht dazu, dass auch ein Analysator gedimmt wird, und ein fehlgeschlagener Analysatorlauf führt nicht zum Schließen der entsprechenden Registerkarte. Auf diese Weise wird in der angezeigten Meldung genau das benannt, was behoben werden muss.

## Fortgeschritten – jede Nachricht und ihre Bedeutung

| Was Sie sehen | Was das bedeutet |
| --- | --- |
| Ein Fehler in der Symbolleiste, leere Zeitleiste, `Source failed — see Sources` | Die Datei konnte weder untersucht noch entschlüsselt werden. Es wurde nichts davon gespeichert. |
| Ein Fehler auf einer Registerkarte des Analysators | Der Vorgang ist fehlgeschlagen. Die Registerkarte bleibt geöffnet; passen Sie das Fenster oder die Optionen an und führen Sie den Vorgang erneut aus. |
| Ein Diagrammfehler, das vorherige Diagramm wurde beibehalten | Die Grafik wurde abgelehnt. Ihr Status („angewendet“ oder „umgangen“) bleibt unverändert, bis Sie das Problem beheben. |
| Eine Warnung im Diagramm: *Ausgang ist nicht angeschlossen* | Das Diagramm liefert keine Ausgabe, daher gibt es nichts zu hören oder zu messen. |
| Ein fehlgeschlagenes Rendering | Der Grafikeditor oder die Quellenleiste zeigt dies an; **Render** ist wieder verfügbar. |
| Ein Banner zum Ausgabegerät | Das Gerät ist nicht erreichbar oder beschäftigt. Die Meldung verschwindet, sobald wieder ein Gerät verfügbar ist. |
| Eine Vorschau, die nicht startet | Die Symbolleiste zeigt dies an; durch einen erneuten Versuch wird die Meldung ausgeblendet, sobald die Wiedergabe funktioniert. |
| Ein Projekt, das sich nicht öffnen lässt | Die Symbolleiste zeigt dies an. Ein *fehlender Link* ist etwas anderes: Das Projekt wird geöffnet, aber die Audiodatei fehlt. |

Das App-Protokoll zeichnet dieselben Fehler mit Zeitstempeln auf. Über *Hilfe → Protokoll anzeigen…* lässt es sich öffnen; mit *Protokollordner öffnen* wird die Datei angezeigt. Dort wird auch eine langsame Analyse angezeigt, die während der Ausführung wiederholt wird – so kann man unterscheiden, ob die App „noch arbeitet“ oder „gefroren“ ist.

## Mit einem Makler

Ein fehlgeschlagener Aufruf wird als Fehler zurückgegeben, nicht als leeres Ergebnis; daher sollte ein Agent den Fehler melden, anstatt über Nullen zu spekulieren:

- Ein ungültiger Pfad oder eine nicht entkodierbare Datei führt zu einem Fehler `open_audio_file`.
- Ein unbekanntes Werkzeug oder eine unbekannte Option führt zum Fehlschlagen des Aufrufs, anstatt ignoriert zu werden (Optionen werden anhand des Katalogs überprüft).
- `compare_analysis` gibt die Vergleichbarkeitsangaben auch dann zurück, wenn das Delta begrenzt ist; lesen Sie `mismatches` und `alignment.common`, bevor Sie einen Unterschied geltend machen.

Im Headless-Modus gibt es keine Symbolleiste: Der Fehler ist die Antwort. Auf der Bridge wird dies ebenfalls im Fenster angezeigt, sodass Sie sehen können, was der Agent sieht.

## Über die Befehlszeile

Die CLI schreibt pro Ergebnis eine JSON-Zeile, und eine fehlerhafte Datei oder ein fehlerhaftes Tool wird in dieser Zeile gemeldet, anstatt den Batch-Lauf abzubrechen:

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Exit-Codes:

- `0` — Alle Dateien und Tools wurden erfolgreich verarbeitet.
- `1` — Mindestens ein Vorgang ist fehlgeschlagen oder die Ausgabe konnte nicht geschrieben werden.
- `2` – ein Anwendungsfehler (ein ungültiges Argument, eine unbekannte Option, ein unzulässiges `--filter`).

Ohne `--fail-fast` verdeckt eine schlechte Datei nicht die guten Ergebnisse daneben.

Weiter: [Eine Analyse von Anfang bis Ende durchführen](012_tutorial.md)
