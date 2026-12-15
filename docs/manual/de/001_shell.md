---
slug: 001-shell
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 001 — Machen Sie sich mit dem Fenster vertraut

**Kurz gesagt:** Eine Aufnahme, ein Bildschirm. Die Bereiche bleiben unverändert, sodass man sie sich einmal einprägt und dann direkt zu dem gewünschten Teil springen kann. Nur die Workbench ist in Registerkarten unterteilt.

![Das gesamte Fenster, in dem das Spektrogramm des gerahmten Fensters geöffnet ist](../assets/001-shell.png)

## Das Fenster Region für Region durchlesen

1. **Symbolleiste** (oben). Der Name des Projekts und die Pfeile „Zurück“ und „Weiter“, die gemeinsam genutzten Analyseparameter, die Vorschau der Ausgabe (Verstärkung, Pegel, Gerät), „Darstellung“, MCP und die Umschaltfläche „Anmerkungen“.
2. **Aktivitätsleiste** (ganz links). Je eine Registerkarte pro Analysebereich – *Zeitbereich*, *Spektrum*, *Tonhöhe/Melodie*, *Rhythmus/Tempo*, *Lautstärke*, *Wahrnehmung* – sowie *Diagramme*. **Quellen** und **Export** sind unten angeheftet.
3. **Seitenleiste**. Der Inhalt der ausgewählten Aktivität: durchsuchbare Werkzeugeinträge, die Grafikeditoren, die Quellcodeverwaltung oder der Audioexport.
4. **Workbench** (Mitte). Der größte Bereich. Analysatoren und Diagrammeditoren werden hier – und nur hier – als Registerkarten geöffnet.
5. **Anmerkungen** (rechts). Die Notizen zu diesem Projekt. Über die Symbolleiste lässt sich diese Ansicht ausblenden.
6. **Zeitleiste** (unten). Die Wellenform, das Analysefenster und der Transport. Sie bleibt von Beginn an eingeblendet und enthält einen Platzhalter, bis eine Quelle eintrifft.

Wenn man die Registerkarte der Aktivitätsleiste auswählt, die bereits angezeigt wird, wird die Seitenleiste **eingeklappt** und ihre Breite dem Workbench zugewiesen. „Quellen“ und „Export“ sind Ansichten der Seitenleiste und keine separaten Bereiche: Sie befinden sich an der Stelle, an der normalerweise die Analysatorliste angezeigt würde.

Wenn Sie sich nur eine Sache merken sollten: Das **Analysefenster** auf der Zeitleiste bestimmt, was jedes geöffnete Werkzeug misst. Bei [„Die Frage auf der Zeitleiste formulieren“](003_timeline.md) geht es darum, eines auszuwählen.

## Fortgeschrittene – Layout und Tasten

- Ziehen Sie die Trennlinien, um die Größe anzupassen. Jeder Bereich hat eine Mindestgröße, sodass die Zeitleiste niemals vollständig weggezogen werden kann.
- Eine Registerkarte erneut öffnen, neu anordnen, teilen, zusammenführen oder aus der Registerkartenleiste herauslösen. Ein herausgelöster Analysator zeigt weiterhin dieselbe Ansicht desselben Projekts an.
- **Registerkarten (n)** oben rechts in der Workbench listet alle Registerkarten auf und durchsucht sie – das ist viel praktischer, als nach einem unvollständigen Titel zu suchen.
- Klicken Sie mit der rechten Maustaste auf eine Registerkarte, um die entsprechenden Funktionen aufzurufen: *Mit … vergleichen*, *Als eigenes Fenster anzeigen*, die Exportoptionen und *Registerkarte schließen*.
- Ein kleiner Punkt auf einer Aktivitätsregisterkarte bedeutet, dass die aktuelle Suche Treffer in einem Bereich liefert, den Sie gerade nicht betrachten.

| Schlüssel | Ist |
| --- | --- |
| `F6` / `Shift+F6` | Fokus auf die nächste / vorherige Region verschieben |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Nächste / vorherige Registerkarte in der Workbench |
| `Cmd/Ctrl+1` … `9` | Aktivieren Sie die Registerkarte „Workbench“ |
| `Cmd/Ctrl+K` | Befehlspalette: Führen Sie beliebige Befehle aus oder öffnen Sie beliebige Werkzeuge |
| `?` | Tastaturkürzel, einschließlich der festen Tasten des nativen Menüs |
| `Cmd/Ctrl+Shift+F` | Das Suchfeld in der Seitenleiste in den Fokus rücken |

## Mit einem Makler

Ein Agent stellt über das Model Context Protocol eine Verbindung her. Öffnen Sie **MCP** in der Symbolleiste und schalten Sie es auf **Aktiviert**; das Popover zeigt den Live-Endpunkt an und gibt das JSON `mcpServers` aus. Richten Sie Ihren Client auf `heylisten-mcp` (die Brücke zur laufenden App) oder auf `hey-listen-cli --mcp` (einen headless Server ohne Fenster) aus. **Agent-Aktionen verfolgen** entscheidet, ob eine über die Bridge verbundene Sitzung dieses Fenster steuert: Bei „Ein“ verfolgt die Benutzeroberfläche jeden Aufruf; bei „Aus“ läuft die Sitzung getrennt und greift niemals auf das geladene Projekt zu.

Ein Agent sieht dasselbe Projekt, keine Kopie davon. `get_state` meldet die Quelle, das Analysefenster, die gemeinsam genutzten Parameter, die geöffneten Werkzeuge sowie den Namen und den Pfad des Projekts, damit er sich orientieren kann, bevor er Änderungen vornimmt.

`open_tool` öffnet einen Reiter oder setzt den Fokus darauf. Auf der Bridge kann damit auch die Workbench **getrennt** werden, sodass mehrere Ergebnisse nebeneinander statt übereinander angezeigt werden können:

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` schließt ein Fenster; `list_projects` und `open_project_window` wirken fensterübergreifend.

## Über die Befehlszeile

Es gibt keine grafische Benutzeroberfläche, daher muss auch kein Layout gesteuert werden. Verwenden Sie die CLI, um Namen zu ermitteln und Dateioperationen per Skript auszuführen:

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Ein mit `--open-tool` erstelltes Projekt stellt diese Registerkarten wieder her, wenn die App die Datei öffnet – das kommt der Einrichtung der Workbench durch ein Skript am nächsten.

Weiter: [Quelle öffnen, aufnehmen oder synthetisieren](002_sources.md)
