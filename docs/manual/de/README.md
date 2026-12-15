---
slug: readme
locale: de
sourceCommit: ce35021
status: machine-translated
---

# Hey Listen – Bedienungsanleitung

„Hey Listen“ misst einen Ton und speichert das Gelernte daneben. Dieses Handbuch orientiert sich an der App, die Sie heute öffnen können – ein Aufgabenbereich pro Kapitel.

## Beginnen Sie mit der Frage

| Du möchtest… | Lesen |
| --- | --- |
| Installiere „Hey Listen“ oder kompiliere es aus dem Quellcode | [000](000_install.md) |
| Sehen Sie sich eine komplette Analyse von Anfang bis Ende an | [012](012_tutorial.md) |
| Finde heraus, an welcher Stelle in einer Aufnahme etwas passiert | [001](001_shell.md), dann [003](003_timeline.md) |
| Erfahren Sie anhand von Zahlen, wie sich ein Moment anhört | [005](005_analyzers.md) |
| Einen Teil des Signals bereinigen oder isolieren | [004](004_graphs.md) |
| Bewahre eine von dir getroffene Entscheidung zusammen mit den entsprechenden Belegen auf | [006](006_annotations.md) |
| Eine Aufnahme mit einer anderen vergleichen | [007](007_compare.md) |
| Das Fenster hören und ohne Maus arbeiten | [008](008_preview.md) |
| Speichern Sie das Projekt oder übertragen Sie die Daten an einen anderen Ort | [009](009_projects.md) |
| Audio einspielen oder erstellen | [002](002_sources.md) |
| Lassen Sie einen Mitarbeiter den ersten Durchgang übernehmen | die Ebene *Mit einem Agenten* in einem beliebigen Kapitel, dann [die Agentenreferenz](audio-analysis/SKILL.md) |
| Einen Fehler melden, eine Funktion vorschlagen oder einen Patch senden | [013](013_contributing.md) |

## Wie die einzelnen Kapitel aufgebaut sind

Lies dir den Anfang einmal durch; springe anschließend zu der Ebene, die du benötigst. Der mittlere Abschnitt ist nach der Aufgabe benannt, die er erfüllt, und nicht nach einer festen Phase.

| Ebene | Was es Ihnen bietet |
| --- | --- |
| **Kurz gesagt** | Die Frage, die in diesem Kapitel in wenigen Sätzen beantwortet wird. |
| **Die Aufgabe** (Kapitelbezeichnung) | Die Schritte, mit denen Sie die Aufgabe erledigen – in der Reihenfolge, in der Sie sie ausführen. |
| **Erweiterte Funktionen – Optionen und Tasten** | Jedes Steuerelement in diesem Bereich und ausschließlich die dazugehörigen Tastenkombinationen. |
| **Mit einem Makler** | Die MCP-Tools (Model Context Protocol), die dieselbe Aufgabe erfüllen. |
| **Über die Befehlszeile** | Der Befehl `hey-listen-cli` für eine Batch-Datei, ein Skript oder CI. |

Der Agent ist ein optionaler externer Partner, kein Bestandteil der App, der die Antwort kennt. Die manuelle Nutzung des Fensters und der CLI ist für sich genommen vollständig. Wenn ein Modell zum Einsatz kommt – die psychoakustischen Analysatoren –, wird dies im Handbuch angegeben, und es wird erläutert, wovon der Wert abhängt.

## Kapitel

| Kapitel | Antworten |
| --- | --- |
| [000 – Installieren und aus dem Quellcode kompilieren](000_install.md) | Wo man die App bekommt und wie man sie selbst erstellen kann |
| [001 – Orientieren Sie sich im Fenster](001_shell.md) | Welche Region enthält was und wie verhalten sich die Registerkarten? |
| [002 – Eine Quelle öffnen, aufnehmen oder synthetisieren](002_sources.md) | Woher der Ton kommt und wo er gespeichert wird |
| [003 – Die Frage in den Kontext der Zeitleiste einordnen](003_timeline.md) | Was ist das Analysefenster? Zoom, Kanäle, Einrasten |
| [004 – Den Klang gestalten](004_graphs.md) | Filter, Synth, Subsysteme und DOT-Austausch |
| [005 – Messen, was das Fenster enthält](005_analyzers.md) | Welches Tool beantwortet welche Frage und wie liest man die Ergebnisse? |
| [006 – Behalte, was du findest](006_annotations.md) | Anmerkungen: die Notiz, die festgehaltenen Werte, die Spur |
| [007 – Zwei Projekte vergleichen](007_compare.md) | A/B und Δ, Ausrichtung und wann ein Delta unzuverlässig ist |
| [008 – Hören und per Tastatur steuern](008_preview.md) | Transport, Geschwindigkeit, Tastenkombinationen und Neuzuweisung von Tasten |
| [009 – Behalten, rückgängig machen und Daten extrahieren](009_projects.md) | Die `.heyl`-Datei, Rückgängig, Export als JSON/CSV/PNG/Audio |
| [010 – Design ändern, aktualisieren, Protokoll lesen](010_appearance_and_log.md) | Themes, Updates, die CLI-Installation, das App-Protokoll |
| [011 – Wenn etwas schiefgeht](011_errors.md) | Wo ein Fehler auftritt und wie man wieder zurückkommt |
| [012 – Eine Analyse von Anfang bis Ende durchführen](012_tutorial.md) | Die Kapitel in der Reihenfolge: eine Aufnahme, eine Frage, ein Durchgang |
| [013 – Ideen, Probleme und Code einbringen](013_contributing.md) | Issues, Pull-Anfragen und die Zusammenarbeit mit einem Agenten |

012 ist ein Abschlusskapitel, keine neue Region: Es führt eine einzige Analyse von „Was ist das für ein Ton?“ bis hin zu „Hier ist die Datei“ durch und verweist zurück auf das jeweilige Kapitel, zu dem die einzelnen Schritte gehören.

## Ein Projekt, das man verfolgen kann

Die Kapitel, in denen das Fenster erklärt wird, sind auch als Videoanleitung mit Sprachausgabe verfügbar: Jedes Kapitel wird parallel zur laufenden App abgespielt, mit Untertiteln, Tastaturkürzeln und dem tatsächlichen Cursor. Die Aufzeichnung erfolgt direkt aus der App heraus, sodass sie nicht vom schriftlichen Inhalt abweichen kann. Außerdem gibt es einen längeren Film, [Eine Analyse von Anfang bis Ende durchführen](012_tutorial.md), der die Kapitel der Reihe nach durchläuft; er ist ebenfalls schriftlich niedergeschrieben, sodass Sie ihm auch ohne Ton folgen können.

Die Beispiele stammen aus einer Aufnahme: ein Präludium von Grieg mit einer 31-sekündigen Schleife, die als Analysefenster dient, sowie den Anmerkungen, in denen begründet wird, warum diese Schleife ausgewählt wurde. Wenn Sie dieses Projekt öffnen und einem Kapitel folgen, stimmen die Nummern in einem Bild mit denen im nächsten überein. Das Vergleichskapitel fügt ein zweites, kürzeres Projekt hinzu, damit ein Vergleich möglich ist.

## Die gleiche Arbeit, für einen Makler

Ein Agent steuert denselben Motor entweder über das Model Context Protocol (MCP) oder über die Batch-Befehlszeilenschnittstelle (CLI). Die Referenz für diese Schnittstelle ist in diesem Handbuch enthalten, sodass es niemals zu Abweichungen zwischen beiden kommt:

| Seite | Umschläge |
| --- | --- |
| [Die Analyse-Engine steuern](audio-analysis/SKILL.md) | Welche Oberfläche verwendet werden soll und der Arbeitsablauf, den beide gemeinsam haben |
| [MCP-Server](audio-analysis/mcp.md) | Werkzeuge, Registerkarten, Fenster, Projekte, Anmerkungen, Export |
| [Batch-CLI](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analysatoren](audio-analysis/analyzers.md) | Wozu jedes Werkzeug dient und in welchen Fällen es nicht das richtige ist |
| [Filter- und Synthesizer-Diagramme](audio-analysis/graphs.md) | Knotenkatalog, DOT, Subsysteme, Sounddesign |

Jedes der folgenden Kapitel endet mit dem einen oder den beiden Aufrufen, die die Aufgabe erledigen, sodass die Agentenebene nie weit von der Stelle entfernt ist, an der Sie die Aufgabe gelernt haben.
