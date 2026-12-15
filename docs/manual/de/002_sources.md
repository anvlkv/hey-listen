---
slug: 002-sources
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 002 — Eine Quelle öffnen, aufnehmen oder synthetisieren

**Kurz gesagt:** Ein Projekt hat genau eine Quelle, und alles, was Sie messen, filtern oder mit Anmerkungen versehen, gehört dazu. Wählen Sie diese in der Leiste **Quellen** aus: eine Datei, eine Live-Eingabe oder einen Synth-Render. Eine neue Quelle ersetzt die alte; die App fragt zunächst nach, ob ungespeicherte Änderungen vorliegen.

![Die Leiste „Quellen“ mit der geladenen Datei und einer Darstellung, wie diese beim Speichern abgelegt wird](../assets/002-sources.png)

## Eine Datei öffnen

1. **Quellen** öffnen – über die angeheftete Registerkarte am unteren Rand der Aktivitätsleiste oder über die Schaltfläche **Quelle ersetzen** in der Zeitleiste, sobald eine Quelle vorhanden ist.
2. Wählen Sie **Audiodatei**, dann die Ordnerschaltfläche und wählen Sie eine Aufnahme aus.
3. Wählen Sie aus, wo die Audiodatei gespeichert werden soll (unten), und klicken Sie dann auf **Öffnen**. Hey Listen decodiert die Datei und zeichnet sie in die Zeitleiste ein.

In der Leiste wird angezeigt, was geladen ist: Name, Format, Abtastrate, Kanäle und wie die Datei beim Speichern abgelegt wird. Das Öffnen oder Aufnehmen einer neuen Quelle **ersetzt** die aktuelle; die vorherige Quelle bleibt nicht erhalten.

### Wo der Ton zu Hause ist

| Auswahl | Was das bedeutet |
| --- | --- |
| **Eingebettet** | Die Samples werden in die Projektdatei geschrieben. Das Projekt ist eigenständig. |
| **Verlinkt** | Das Projekt verweist auf die Audiodatei. Bewahren Sie beide Dateien zusammen auf; im selben Ordner wird der Pfad relativ gespeichert. |
| **Live-Link** | Wie verlinkt, und die Zeitleiste wird jedes Mal neu geladen, wenn sich die Datei ändert – ein erneuter Export erfolgt also, ohne dass etwas erneut geöffnet werden muss. |

Ihre letzte Auswahl wird für die nächste Datei gespeichert. Eine bereits eingebettete Quelle kann nur durch Ersetzen verlinkt werden, da die im Speicher befindlichen Audiodaten nicht mit einer Datei auf der Festplatte abgeglichen werden können. Die Leiste weist darauf hin, anstatt die Option auszublenden.

![Die Speicherauswahl: Der einzige Ort, an dem eine neue Datei zu einem Link wird](../assets/002-storage.png)

Ein verknüpftes Projekt, dessen Datei verloren gegangen ist, lässt sich weiterhin öffnen – mit einer leeren Zeitleiste und einem Dialogfeld, in dem man die Datei erneut **auswählen** kann. Beim Speichern eines Links, der nicht aufgelöst werden kann, wird angeboten, die Audiodatei, die sich noch im Arbeitsspeicher befindet, einzubetten, anstatt ein Projekt zu speichern, das sich nicht wieder öffnen lässt.

## Live-Eingang aufzeichnen

Wählen Sie **Mikrofon**, **System-Audio**, **Anwendung** oder **Mikrofon + System**. Stellen Sie das Gerät (oder die Anwendung) sowie die Eingangsverstärkung (**Gain**) ein und beobachten Sie die **Pegelanzeige**. Dann:

- **Start in** verzögert den Beginn der Aufnahme; **Stop after** beendet sie automatisch (`0` = bis Sie die Aufnahme beenden).
- **Aufnahme** startet, **Pause** und **Weiter** unterbrechen und setzen die Aufnahme fort, **Stopp** beendet die Aufnahme.

Das, was Sie aufgenommen haben, wird zur Quelle. Während eine Aufnahme läuft, bleibt die Quellenleiste geöffnet – dort befindet sich die Schaltfläche „Stopp“.

## Einen Synthesizer rendern

Öffnen Sie den **Synth**-Graph in der Workbench und erstellen Sie den Patch. Wählen Sie anschließend unter „Sources“ die Option **Synth (Graph)** aus:

- **Länge** legt fest, wie viele Sekunden gerendert werden sollen (bis zu 60).
- **Render** erzeugt die Quelle, genau wie es bei einer Aufnahme der Fall wäre.
- **Live**-Renderings werden direkt an Ort und Stelle neu berechnet, sobald die Änderungen am Diagramm übernommen sind, sodass das Analysefenster, die Anmerkungen und die geöffneten Diagramme ihre Positionen beibehalten. Live-Renderings sind auf 10 Sekunden begrenzt; verwenden Sie für längere Zeiträume die Option „Einmal rendern“.

![Eine gerenderte Synth-Quelle auf der Zeitachse](../assets/002-synth.png)

## Erweitert – Details zu Speicherung und Erfassung

- Bei verknüpften ↔ aktiven Verknüpfungen erfolgt die Umschaltung des Speicherorts sofort. Eine fehlende Verknüpfung wird in der Schiene und zum Zeitpunkt des Speichervorgangs gemeldet – niemals stillschweigend.
- Wenn eine Aufzeichnung nicht gestartet werden kann, wird der Grund dafür in der Leiste angezeigt; die vorherige Quelle bleibt unverändert.
- Wenn Sie eine Datei über Ihr Betriebssystem öffnen (Doppelklick oder per Drag & Drop in das Fenster ziehen), wird ein **neues Projekt** mit dieser Datei als Quelle gestartet; ein per Drag & Drop eingefügtes `.heyl` wird stattdessen als Projekt geöffnet.
- Es gibt keine Verknüpfung zur Quelle. Durch das Ersetzen der Quelle wird ein neuer Rückgängig-Verlauf gestartet (siehe [Behalten, rückgängig machen und Daten entfernen](009_projects.md)).

## Mit einem Makler

Sofern nicht anders angegeben, handelt es sich bei allen um App- und Headless-Lösungen:

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` gibt die Form der geladenen Quelle an, sodass ein Agent überprüfen kann, ob die Audiodatei, von der er annimmt, dass er sie geöffnet hat, auch tatsächlich diejenige ist, die tatsächlich vorhanden ist.

## Über die Befehlszeile

Die CLI rendert einen Synth-Graph und kann ein Projekt aus beiden Arten von Quellen erstellen:

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

Für die Live-Aufnahme sind ein Fenster, ein Gerät und eine Person erforderlich, daher nimmt die CLI keine Aufzeichnung vor.

Weiter: [Die Frage in den Kontext der Zeitleiste einordnen](003_timeline.md)
