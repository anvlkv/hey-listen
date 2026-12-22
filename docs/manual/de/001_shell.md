---
slug: 001-shell
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 001 — Orientieren Sie sich im Fenster

**Kurz gesagt.** Eine Aufzeichnung, ein Bildschirm. Die Bereiche bleiben an ihrem Platz, sodass Sie sie einmal lernen und dann direkt zu dem Teil springen können, den Sie benötigen. Lediglich die Workbench ist mit Tabulatoren versehen.

![Das gesamte Fenster, mit dem Spektrogramm des eingerahmten Fensters geöffnet](../assets/001-shell.png)

## Lesen Sie das Fenster Region für Region durch

1. **Symbolleiste** (oben). Der Name des Projekts und die Pfeile „Zurück“/„Weiter“, die gemeinsamen Analyseparameter, die Vorschau-Ausgabe (Verstärkung, Pegel, Gerät), „Darstellung“, MCP und die Umschaltfläche für Anmerkungen.
2. **Aktivitätsleiste** (ganz links). Ein Reiter pro Analysebereich – *Zeitbereich*, *Spektralbereich*, *Tonhöhe/Melodie*, *Rhythmus/Tempo*, *Lautstärke*, *Wahrnehmung* – sowie *Diagramme*. **Quellen** und **Export** sind unten fixiert.
3. **Seitenleiste**. Der Inhalt der ausgewählten Aktivität: durchsuchbare Werkzeugeinträge, die Grafikeditoren, die Quellcodeverwaltung oder der Audioexport.
4. **Workbench** (Mitte). Der größte Bereich. Analysatoren und Diagrammeditoren werden hier als Registerkarten geöffnet – und nur hier.
5. **Anmerkungen** (rechts). Die Notizen zu diesem Projekt. Sie können sie über die Symbolleiste ausblenden.
6. **Zeitleiste** (unten). Die Wellenform, das Analysefenster und die Transportsteuerung. Sie bleibt von Beginn an eingeblendet und enthält einen Platzhalter, bis eine Quelle eintrifft.

Wenn Sie die Registerkarte der Aktivitätsleiste auswählen, die bereits angezeigt wird, wird die Seitenleiste **eingeklappt** und ihre Breite der Workbench zugewiesen. „Quellen“ und „Export“ sind Ansichten der Seitenleiste, keine separaten Bereiche: Sie befinden sich an der Stelle, an der normalerweise die Analysatorliste angezeigt würde.

Wenn Sie sich nur eine Sache merken: Das **Analysefenster** auf der Zeitleiste bestimmt, was jedes geöffnete Werkzeug misst. Bei [„Die Frage auf der Zeitleiste formulieren“](003_timeline.md) geht es darum, eines auszuwählen.

## Fortgeschrittene – Layout und Tasten

- Ziehen Sie die Trennlinien, um die Größe anzupassen. Jeder Bereich behält eine Mindestgröße bei, sodass die Zeitleiste niemals vollständig weggezogen werden kann.
- Öffnen Sie einen Reiter erneut, ordnen Sie ihn neu an, teilen Sie ihn, fügen Sie ihn zusammen oder lösen Sie ihn aus der Reistenleiste heraus. Ein herausgelöster Analysator zeigt weiterhin dieselbe Ansicht desselben Projekts an.
- **„Tabs (n)“** oben rechts in der Workbench listet alle Registerkarten auf und durchsucht sie – das ist besser, als nach einem abgeschnittenen Titel zu suchen.
- Klicken Sie mit der rechten Maustaste auf eine Registerkarte, um deren Aktionen aufzurufen: *Mit … vergleichen*, *In eigenes Fenster auslagern*, die Exportfunktionen und *Registerkarte schließen*.
- Ein kleiner Punkt auf einer Aktivitätsregisterkarte bedeutet, dass die aktuelle Suche Treffer in einem Abschnitt liefert, den Sie gerade nicht betrachten.

| Schlüssel | Gilt |
| --- | --- |
| `F6` / `Shift+F6` | Wechseln Sie zum nächsten bzw. vorherigen Bereich |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Nächster / vorheriger Workbench-Reiter |
| `Cmd/Ctrl+1` … `9` | Aktivieren Sie die Registerkarte „Workbench“ |
| `Cmd/Ctrl+K` | Befehlspalette: Führen Sie einen beliebigen Befehl aus oder öffnen Sie ein beliebiges Werkzeug |
| `?` | Tastaturkürzel, einschließlich der festen Tasten des nativen Menüs |
| `Cmd/Ctrl+Shift+F` | Fokus auf das Suchfeld in der Seitenleiste |

## Mit einem Agenten

Ein Agent stellt eine Verbindung über das MCP her oder arbeitet über die Chat-Leiste innerhalb der App. Öffnen Sie **AI** in der Symbolleiste und wählen Sie einen der drei Zustände aus: **Aus**, **MCP** oder **Agent**. **MCP** zeigt den Live-Endpunkt und das kopierbare `mcpServers`-JSON an; richten Sie Ihren Client auf `heylisten-mcp` (die Brücke zur laufenden App) oder auf `hey-listen-cli --mcp` (einen headless Server ohne Fenster). **„Follow this window“** legt fest, ob eine über die Brücke verbundene Sitzung dieses Fenster steuert: Bei „Ein“ verfolgt die Benutzeroberfläche jeden Aufruf; bei „Aus“ läuft die Sitzung getrennt und greift niemals auf das geladene Projekt zu. **„Agent“** aktiviert den integrierten Agenten – dessen Einstellungen, die Leisten **„Chat“** und **„History“** sowie die Arbeitsbereich-Sandbox –, der in [016](016_agent.md) behandelt wird.

Ein Agent sieht dasselbe Projekt, keine Kopie davon. `get_state` meldet die Quelle, das Analysefenster, die gemeinsam genutzten Parameter, die geöffneten Werkzeuge sowie den Namen und den Pfad des Projekts, damit er sich orientieren kann, bevor er Änderungen vornimmt.

`open_tool` öffnet oder fokussiert eine Registerkarte. Auf der Bridge kann damit auch die Workbench **geteilt** werden, sodass mehrere Ergebnisse nebeneinander statt übereinander angezeigt werden können:

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` schließt eine Region; `list_projects` und `open_project_window` funktionieren fensterübergreifend.

## Über die Befehlszeile

Es gibt kein Fenster im Headless-Modus, daher muss kein Layout gesteuert werden. Verwenden Sie die CLI, um Namen zu ermitteln und Dateioperationen per Skript auszuführen:

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Ein mit `--open-tool` erstelltes Projekt stellt diese Registerkarten wieder her, wenn die App die Datei öffnet – dies kommt der Einrichtung der Workbench durch ein Skript am nächsten.

Weiter: [Eine Quelle öffnen, aufnehmen oder synthetisieren](002_sources.md)
