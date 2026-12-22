---
slug: 011-errors
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 011 — Wenn etwas schiefgeht

**Kurz gesagt.** Hey Listen meldet einen Fehler genau dort, wo er aufgetreten ist, und hält den Rest des Fensters weiterhin nutzbar. Nichts wird nur teilweise geladen: Eine Datei, die sich nicht öffnen lässt, hinterlässt eine leere Zeitleiste und eine Meldung – nicht Stille, die wie eine stille Aufnahme aussieht.

![Eine Datei, die nicht dekodiert werden konnte](../assets/011-error.png)

## Lesen Sie die Meldung an der Stelle, an der sie erscheint

1. Lesen Sie die Meldung dort, wo sie erschienen ist – in der Symbolleiste, im Quellenbereich, auf der Registerkarte „Analysator“ oder im Diagrammeditor.
2. Beheben Sie die Ursache und versuchen Sie es erneut. Die meisten Fehler werden bei der nächsten erfolgreichen Aktion behoben.
3. Wenn eine Bearbeitung fehlgeschlagen ist, machen Sie sie rückgängig. Wenn eine gesamte Sitzung fehlgeschlagen ist, öffnen Sie das gespeicherte `.heyl` erneut – eine Datei ist ein wiederherstellbarer Ausgangspunkt.

Die Regel lautet: eine Meldung pro Oberfläche. Eine fehlerhafte Quelle führt nicht dazu, dass ein Analysator abgedunkelt wird, und ein fehlgeschlagener Analysatorlauf schließt nicht dessen Registerkarte. Auf diese Weise benennt die angezeigte Meldung genau das, was behoben werden muss.

## Fortgeschritten – jede Meldung und ihre Bedeutung

| Was Sie sehen | Was das bedeutet |
| --- | --- |
| Ein Fehler in der Symbolleiste, leere Zeitleiste, `Source failed — see Sources` | Die Datei konnte nicht untersucht oder entschlüsselt werden. Es wurde nichts davon beibehalten. |
| Ein Fehler innerhalb einer Analysator-Registerkarte | Dieser Durchlauf ist fehlgeschlagen. Die Registerkarte bleibt geöffnet; passen Sie das Fenster oder die Optionen an und führen Sie den Vorgang erneut aus. |
| Ein Diagrammfehler, das vorherige Diagramm wurde beibehalten | Die Grafik wurde abgelehnt. Ihr Status („angewendet“/„umgangen“) bleibt unverändert, bis Sie den Fehler beheben. |
| Eine Warnung zum Diagramm: *Ausgabe ist nicht verbunden* | Das Diagramm erzeugt keine Ausgabe, daher gibt es nichts zu hören oder zu messen. |
| Ein fehlgeschlagenes Rendering | Der Grafikeditor oder die Quellenleiste meldet dies; **Render** ist wieder verfügbar. |
| Ein Banner zum Ausgabegerät | Das Gerät ist nicht erreichbar oder beschäftigt. Die Meldung verschwindet, sobald ein Gerät wieder verfügbar ist. |
| Eine Vorschau, die nicht startet | Die Symbolleiste meldet den Fehler; ein erneuter Versuch löscht die Meldung, sobald die Wiedergabe funktioniert. |
| Ein Projekt, das sich nicht öffnen lässt | Die Symbolleiste meldet dies. Ein *fehlender Link* ist etwas anderes: Das Projekt öffnet sich, wobei der Ton fehlt. |
| Eine im Chat als „fehlgeschlagen“ markierte Werkzeugleiste | Der Aufruf des Agenten ist fehlgeschlagen; die Zeile zeigt den Fehler an, und der Lauf kann fortgesetzt oder mit **Stopp** beendet werden. |

Das App-Protokoll zeichnet dieselben Fehler mit Zeitstempeln auf. Über *Hilfe → Protokoll anzeigen…* können Sie es öffnen; *Protokollordner öffnen* zeigt die Datei an. Dort erscheint auch eine langsame Analyse, deren Wiederholungen angezeigt werden, solange sie noch läuft – so können Sie „noch in Bearbeitung“ von „gefroren“ unterscheiden.

## Mit einem Agenten

Ein fehlgeschlagener Aufruf wird als Fehler zurückgegeben, nicht als leeres Ergebnis; daher sollte ein Agent den Fehler melden, anstatt über Nullen zu spekulieren:

- Ein ungültiger Pfad oder eine nicht entschlüsselbare Datei führt zu einem Fehler `open_audio_file`.
- Ein unbekanntes Tool oder eine unbekannte Optionstaste führt zum Fehlschlagen des Aufrufs, anstatt ignoriert zu werden (Optionstasten werden anhand des Katalogs überprüft).
- `compare_analysis` gibt die Vergleichbarkeitsdaten auch dann zurück, wenn das Delta begrenzt ist; lesen Sie `mismatches` und `alignment.common`, bevor Sie einen Unterschied geltend machen.

Im Headless-Modus gibt es keine Symbolleiste: Der Fehler ist die Antwort. Auf der Bridge wird er ebenfalls im Fenster angezeigt, sodass Sie sehen können, was der Agent sieht. In der Chat-Leiste des integrierten Agenten erscheint ein fehlgeschlagener Aufruf in der Werkzeugleiste, und **Stopp** beendet den Lauf sowie alle noch laufenden Berechnungen; Nachrichten in der Warteschlange werden versendet, sobald der abgebrochene Lauf beendet ist.

## Über die Befehlszeile

Die CLI schreibt pro Ergebnis eine JSON-Zeile, und eine fehlerhafte Datei oder ein fehlerhaftes Tool wird in dieser Zeile gemeldet, anstatt den Batch-Lauf abzubrechen:

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Exit-Codes:

- `0` – Alle Dateien und Tools wurden erfolgreich verarbeitet.
- `1` – mindestens ein Fehler ist aufgetreten, oder die Ausgabe konnte nicht geschrieben werden.
- `2` – ein Anwendungsfehler (ein ungültiges Argument, eine unbekannte Option, ein unbrauchbares `--filter`).

Ohne `--fail-fast` verdeckt eine fehlerhafte Datei nicht die guten Ergebnisse daneben.

Weiter: [Führen Sie eine End-to-End-Analyse durch](012_tutorial.md)
