---
slug: readme
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# Hey Listen – Benutzerhandbuch

Hey Listen misst ein Geräusch und speichert das, was Sie dabei lernen, daneben. Dieses Handbuch orientiert sich an der App, die Sie heute öffnen können – eine Aufgabe pro Kapitel.

## Beginnen Sie mit der Frage

| Sie möchten… | Lesen |
| --- | --- |
| Installieren Sie Hey Listen oder erstellen Sie es aus dem Quellcode | [000](000_install.md) |
| Sehen Sie sich eine vollständige Analyse von Anfang bis Ende an | [012](012_tutorial.md) |
| Teilen Sie Frequenzbänder mit einem Filter mit mehreren Ausgängen auf und stellen Sie sie in einem Diagramm dar | [015](015_advanced_analysis.md) |
| Finden Sie heraus, an welcher Stelle in einer Aufnahme etwas geschieht | [001](001_shell.md), dann [003](003_timeline.md) |
| Erfahren Sie anhand der Zahlen, wie sich ein Moment anhört | [005](005_analyzers.md) |
| Reinigen oder Isolieren eines Teils des Signals | [004](004_graphs.md) |
| Fassen Sie Analysatoren, Code und Diagramme zu einem einzigen Diagramm zusammen | [014](014_analysis-graphs.md) |
| Behalten Sie eine von Ihnen getroffene Entscheidung mit den dazugehörigen Belegen bei | [006](006_annotations.md) |
| Vergleichen Sie eine Aufnahme mit einer anderen | [007](007_compare.md) |
| Hören Sie das Fenster und arbeiten Sie ohne Maus | [008](008_preview.md) |
| Speichern Sie das Projekt oder übertragen Sie die Daten an einen anderen Ort | [009](009_projects.md) |
| Fügen Sie Audio ein oder erstellen Sie es | [002](002_sources.md) |
| Lassen Sie einen Agenten den ersten Durchgang übernehmen | [den integrierten Agenten](016_agent.md), die Ebene *Mit einem Agenten* in jedem Kapitel sowie [die Agentenreferenz](audio-analysis/SKILL.md) |
| Melden Sie einen Fehler, schlagen Sie eine Funktion vor oder senden Sie einen Patch | [013](013_contributing.md) |

## Der Aufbau der einzelnen Kapitel

Lesen Sie den Anfang einmal durch; springen Sie anschließend zu dem Abschnitt, den Sie benötigen. Der mittlere Abschnitt ist nach der Aufgabe benannt, die er erfüllt, nicht nach einer festen Phase.

| Ebene | Was Sie davon haben |
| --- | --- |
| **Kurz gesagt** | Die Frage, die das Kapitel in wenigen Sätzen beantwortet. |
| **Die Aufgabe** (mit dem Namen des Kapitels) | Die Schritte zur Erledigung der Aufgabe, in der Reihenfolge, in der Sie sie ausführen. |
| **Fortgeschrittene Funktionen – Optionen und Tasten** | Jedes Steuerelement in diesem Bereich und ausschließlich die dazugehörigen Tastenkombinationen. |
| **Mit einem Agenten** | Der integrierte Agent und die MCP-Tools (Model Context Protocol), die dieselbe Aufgabe erfüllen. |
| **Über die Befehlszeile** | Der Befehl `hey-listen-cli` für einen Batch, ein Skript oder CI. |

Der Agent ist optional: Ein externer MCP-Client kann die App steuern, oder der **integrierte Agent** kann neben Ihnen im Fenster innerhalb eines von Ihnen gewählten Arbeitsbereichs chatten ([016](016_agent.md)). Die manuelle Nutzung des Fensters und der CLI ist für sich genommen vollständig. Wo ein Modell zum Einsatz kommt – die psychoakustischen Analysatoren –, wird dies im Handbuch angegeben, und es wird erläutert, wovon der Wert abhängt.

## Kapitel

| Kapitel | Antworten |
| --- | --- |
| [000 – Installation und Kompilierung aus dem Quellcode](000_install.md) | Wo Sie die App erhalten und wie Sie sie selbst erstellen können |
| [001 – Orientieren Sie sich im Fenster](001_shell.md) | Welche Region enthält was und wie verhalten sich die Registerkarten? |
| [002 – Eine Quelle öffnen, aufnehmen oder synthetisieren](002_sources.md) | Woher das Audiomaterial stammt und wo es gespeichert wird |
| [003 – Formulieren Sie die Frage zur Zeitleiste](003_timeline.md) | Was das Analysefenster ist; Zoom, Kanäle, Ausrichten |
| [004 – Den Klang gestalten](004_graphs.md) | Filter, Synth, Subsysteme und DOT-Austausch |
| [005 – Messen Sie, was das Fenster enthält](005_analyzers.md) | Welches Tool beantwortet welche Frage und wie ist es zu lesen? |
| [006 – Behalten Sie, was Sie finden](006_annotations.md) | Anmerkungen: die Notiz, die festgehaltenen Werte, der Verlauf |
| [007 – Zwei Projekte vergleichen](007_compare.md) | A/B und Δ, Ausrichtung und wann ein Delta unzuverlässig ist |
| [008 – Hören und per Tastatur steuern](008_preview.md) | Transport, Geschwindigkeit, Tastenkombinationen und Neuzuweisung |
| [009 – Daten speichern, rückgängig machen und exportieren](009_projects.md) | Die `.heyl`-Datei, Rückgängig-Funktion, Export in JSON/CSV/PNG/Audio |
| [010 – Das Erscheinungsbild ändern, aktualisieren, das Protokoll lesen](010_appearance_and_log.md) | Themen, Updates, die CLI-Installation, das App-Protokoll |
| [011 – Wenn etwas schiefgeht](011_errors.md) | Wo ein Fehler auftritt und wie Sie wieder zurückkommen |
| [012 – Führen Sie eine Analyse von Anfang bis Ende durch](012_tutorial.md) | Die Kapitel in der Reihenfolge: eine Aufnahme, eine Frage, ein Durchgang |
| [013 – Ideen, Probleme und Code einbringen](013_contributing.md) | Issues, Pull-Anfragen und die Zusammenarbeit mit einem Agenten |
| [014 – Analysatoren, Code und Diagramme erstellen](014_analysis-graphs.md) | Ein typisierter Graph: Analysator-Knoten, Rhai-Code, Diagramm und Export-Senken |
| [015 – Erweiterte Analyse: Frequenzbänder aufteilen und den Anruf grafisch darstellen](015_advanced_analysis.md) | Ein konkretes Beispiel: ein Filter mit mehreren Ausgängen und ein Analysediagramm zu einer Vogelaufnahme |
| [016 – Arbeiten mit dem integrierten Agenten](016_agent.md) | Agentenmodus: Anbieter, Modell, Arbeitsbereich, Chat und Verlauf, Koop |

012 ist ein Abschlusskapitel, kein neuer Abschnitt: Es führt durch eine einzelne Analyse von „Was ist das für ein Ton?“ bis hin zu „Hier ist die Datei“ und verweist zurück auf das jeweilige Kapitel, in dem die einzelnen Schritte behandelt werden.

## Ein Projekt zum Mitmachen

Die Kapitel, die die Bedienung des Fensters erklären, sind auch als Videoanleitung mit Sprachausgabe verfügbar: Jedes wird parallel zur laufenden App abgespielt, mit Untertiteln, Tastaturkürzeln und dem tatsächlichen Cursor. Die Aufzeichnung erfolgt direkt aus der App selbst, sodass sie nicht vom schriftlichen Inhalt abweichen kann. Außerdem gibt es zwei längere Videos: [Führen Sie eine Analyse von Anfang bis Ende durch](012_tutorial.md), in dem die Kapitel der Reihe nach durchgegangen werden, und [Teilen Sie die Frequenzbänder auf und stellen Sie den Ruf grafisch dar](015_advanced_analysis.md), ein fortgeschrittenes Beispiel anhand einer Vogelaufnahme; beide sind ebenfalls schriftlich niedergelegt, sodass Sie ihnen auch ohne Ton folgen können.

Die Beispiele stammen aus einer einzigen Aufnahme: einem Präludium von Grieg mit einer 31-Sekunden-Schleife, die als Analysefenster dient, sowie den Anmerkungen, in denen festgehalten ist, warum diese Schleife ausgewählt wurde. Wenn Sie dieses Projekt öffnen und einem Kapitel folgen, stimmen die Nummern in einem Bild mit denen im nächsten überein. Das Vergleichskapitel fügt ein zweites, kürzeres Projekt hinzu, damit ein Vergleich möglich ist.

## Die gleiche Aufgabe für einen Agenten

Ein Agent steuert dieselbe Engine über das Model Context Protocol (MCP) oder die Batch-Befehlszeilenschnittstelle (CLI). Die Referenz für diese Schnittstelle ist in diesem Handbuch enthalten, sodass es niemals zu Unstimmigkeiten zwischen beiden kommt:

| Seite | Umfasst |
| --- | --- |
| [Die Analyse-Engine steuern](audio-analysis/SKILL.md) | Welche Oberfläche verwendet werden soll und der gemeinsame Arbeitsablauf |
| [MCP-Server](audio-analysis/mcp.md) | Werkzeuge, Registerkarten, Fenster, Projekte, Anmerkungen, Export |
| [Batch-CLI](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analysatoren](audio-analysis/analyzers.md) | Wozu die einzelnen Tools dienen und in welchen Fällen sie nicht geeignet sind |
| [Filter- und Synth-Diagramme](audio-analysis/graphs.md) | Knotenkatalog, DOT, Subsysteme, Sounddesign |
| [Analyse-Diagramme](audio-analysis/analysis-graphs.md) | Analyzer → Rhai → `viz:*` / `export`-Knoten, DOT, `get_graph` / `set_analysis_graph` / `run_analysis_graph` |
| [Integrierter Agent](016_agent.md) | Der In-App-Agent: Einstellungen, Chat/Verlauf, Sandbox, Koop-Delegierung |

Jedes der folgenden Kapitel endet mit dem einen oder den beiden Aufrufen, die die jeweilige Aufgabe ausführen, sodass die Agentenebene nie weit von der Stelle entfernt ist, an der Sie die Aufgabe gelernt haben.
