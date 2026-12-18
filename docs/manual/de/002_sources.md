---
slug: 002-sources
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 002 — Öffnen, aufnehmen oder synthetisieren Sie eine Quelle

**Kurz gesagt.** Ein Projekt hat genau eine Quelle, und alles, was Sie messen, filtern oder mit Anmerkungen versehen, gehört dazu. Wählen Sie diese in der Leiste **Quellen** aus: eine Datei, eine Live-Eingabe oder einen Synth-Render. Eine neue Quelle ersetzt die alte; die App fragt Sie zunächst, ob ungespeicherte Arbeit vorliegt.

![Die Quellenleiste mit der geladenen Datei und der Darstellung, wie diese beim Speichern abgelegt wird](../assets/002-sources.png)

## Öffnen Sie eine Datei

1. Öffnen Sie **Quellen** – die angeheftete Registerkarte am unteren Rand der Aktivitätsleiste oder die Schaltfläche **Quelle ersetzen** auf der Zeitleiste, sobald eine Quelle vorhanden ist.
2. Wählen Sie **Audiodatei**, dann die Ordnerschaltfläche und wählen Sie eine Aufnahme aus.
3. Wählen Sie aus, wo das Audiomaterial gespeichert werden soll (unten), und klicken Sie dann auf **Öffnen**. Hey Listen decodiert es und zeichnet es auf der Zeitleiste ein.

Die Leiste zeigt an, was geladen ist: Name, Format, Abtastrate, Kanäle und wie es beim Speichern abgelegt wird. Das Öffnen oder Aufnehmen einer neuen Quelle **ersetzt** die aktuelle; die vorherige Quelle wird nicht beibehalten.

### Wo sich das Audiomaterial befindet

| Auswahl | Was das bedeutet |
| --- | --- |
| **Eingebettet** | Die Samples werden in die Projektdatei geschrieben. Das Projekt ist eigenständig. |
| **Verlinkt** | Das Projekt verweist auf die Audiodatei. Bewahren Sie beide zusammen auf; im selben Ordner wird der Pfad relativ gespeichert. |
| **Live-Link** | Wie bei „verlinkt“ wird die Zeitleiste bei jeder Änderung der Datei neu geladen – ein erneuter Export erfolgt also, ohne dass etwas erneut geöffnet werden muss. |

Ihre letzte Auswahl wird für die nächste Datei gespeichert. Eine bereits eingebettete Quelle kann nur durch Ersetzen mit einer verknüpften Quelle ersetzt werden, da das im Speicher befindliche Audiomaterial keinen Bezug zu einer Datei auf der Festplatte herstellen kann. Die Leiste weist ausdrücklich darauf hin, anstatt die Option auszublenden.

![Die Speicherauswahl: der einzige Ort, an dem eine neue Datei zu einem Link wird](../assets/002-storage.png)

Ein verknüpftes Projekt, dessen Datei nicht mehr vorhanden ist, lässt sich weiterhin öffnen – mit einer leeren Zeitleiste und einem Dialogfeld, um **die Datei** erneut zu **finden**. Beim Speichern eines Links, der nicht aufgelöst werden kann, wird angeboten, das Audio, das sich noch im Speicher befindet, einzubetten, anstatt ein Projekt zu speichern, das sich nicht wieder öffnen ließe.

## Nehmen Sie eine Live-Eingabe auf

Wählen Sie **Mikrofon**, **System-Audio**, **Anwendung** oder **Mikrofon + System**. Stellen Sie das Gerät (oder die Anwendung) sowie die Eingangsverstärkung (**Gain**) ein und beobachten Sie die Pegelanzeige (**Level**). Anschließend:

- **Start in** verzögert die Aufnahme; **Stop after** beendet sie automatisch (`0` = bis Sie die Aufnahme beenden).
- **Aufnahme** startet, **Pause** und **Fortsetzen** halten die Aufnahme an bzw. setzen sie fort, **Stopp** beendet die Aufnahme.

Was Sie erfasst haben, wird zur Quelle. Während eine Erfassung läuft, bleibt die Leiste „Quellen“ geöffnet – dort befindet sich die Schaltfläche „Stopp“.

## Synth-Render

Öffnen Sie den **Synth**-Graphen in der Workbench und erstellen Sie den Patch. Wählen Sie anschließend unter „Quellen“ **Synth (Graph)** aus:

- Unter **Länge** legen Sie fest, wie viele Sekunden gerendert werden sollen (bis zu 60).
- **Render** erstellt die Quelle, genau wie es eine Aufnahme tun würde.
- **Live** wird an Ort und Stelle neu gerendert, sobald Grafikbearbeitungen übernommen werden, sodass das Analysefenster, die Anmerkungen und die geöffneten Diagramme ihre Positionen beibehalten. Live-Renderings sind auf 10 Sekunden begrenzt; verwenden Sie „Einmal rendern“ für alles, was länger dauert.

![Eine gerenderte Synth-Quelle auf der Zeitleiste](../assets/002-synth.png)

## Fortgeschritten – Details zu Speicherung und Erfassung

- Der Wechsel des Speicherorts erfolgt bei verknüpften ↔ Live-Links sofort. Ein fehlender Link wird in der Leiste und beim Speichern gemeldet, niemals unbemerkt.
- Wenn eine Aufzeichnung nicht gestartet werden kann, wird der Grund dafür in der Leiste angezeigt; die vorherige Quelle bleibt unverändert.
- Das Öffnen einer Datei aus Ihrem Betriebssystem (Doppelklick oder per Drag & Drop in das Fenster) startet ein **neues Projekt** mit dieser Datei als Quelle; ein per Drag & Drop eingefügtes `.heyl` wird stattdessen als Projekt geöffnet.
- Es gibt keine Tastenkombination für die Quelle. Das Ersetzen der Quelle startet einen neuen Rückgängig-Verlauf (siehe [Behalten, rückgängig machen und Daten entfernen](009_projects.md)).

## Mit einem Agenten

Sofern nicht anders angegeben, gelten alle diese Funktionen sowohl für die App als auch für den Headless-Modus:

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` gibt die Struktur der geladenen Quelle an, sodass ein Agent überprüfen kann, ob das Audio, von dem er annimmt, dass er es geöffnet hat, tatsächlich das vorliegende Audio ist.

## Über die Befehlszeile

Die CLI rendert einen Synth-Graphen und kann ein Projekt aus beiden Arten von Quellen erstellen:

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

Für die Live-Aufzeichnung sind ein Fenster, ein Gerät und eine Person erforderlich, daher nimmt die CLI keine Aufzeichnungen vor.

Weiter: [Formulieren Sie die Frage auf der Zeitleiste](003_timeline.md)
