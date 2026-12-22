---
slug: 016-agent
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 016 — Arbeiten Sie mit dem integrierten Agenten

**Kurz gesagt.** Der integrierte Agent ist ein Kooperationspartner innerhalb des Fensters: Wählen Sie **Agent** auf der Schaltfläche **AI** in der Symbolleiste, konfigurieren Sie einen Anbieter und ein Modell und unterhalten Sie sich im Chat, während der Agent Tools öffnet, Analysen durchführt, Analysegrafiken erstellt und Daten exportiert – und zwar ausschließlich in einem von Ihnen ausgewählten Ordner und nicht außerhalb davon.

![Die Chat-Leiste: eine Benutzeranfrage, eine kompakte Werkzeugleiste und die Antwort des Agenten](../assets/016-chat.png)

## Starten Sie einen Chat

1. Öffnen Sie **AI** in der Symbolleiste und wählen Sie im Schalter **Agent** aus (**Aus** · **MCP** · **Agent**). Das Popover zeigt nun die Agent-Einstellungen an.
2. Wählen Sie einen **Anbieter** aus, wählen Sie ein **Modell** (oder geben Sie eine Modell-ID ein, falls der Anbieter keine Liste bereitstellt) und **speichern** Sie einen API-Schlüssel. Der Schlüssel wird an Stronghold übermittelt und nie wieder angezeigt; die Statuszeile gibt an, ob einer gespeichert wurde.
3. Wählen Sie einen **Workspace**-Ordner aus. Dieser dient als Sandbox des Agenten: Jede Datei, die er liest oder schreibt, muss sich darin befinden, und solange kein Ordner ausgewählt ist, verweigern die Dateifunktionen die Ausführung.
4. Öffnen Sie **Chat** in der Aktivitätsleiste. Geben Sie eine Anfrage ein und drücken Sie `Enter` (`Shift+Enter` für einen Zeilenumbruch). Der Agent überträgt seine Überlegungen in Echtzeit, führt Tools als kompakte Zeilen aus und antwortet im Transkript.
5. Überprüfen Sie das Ergebnis: Eine Werkzeugzeile wird um ihre Argumente und das Ergebnis erweitert, ein Analyseergebnis wird über dasselbe Diagramm dargestellt, das auch die App verwendet, und die Kopfzeile zeigt den noch verbleibenden Kontext an. Verwenden Sie den Zurück-Pfeil vor dem Chat-Titel, um zum **Verlauf** zu gelangen, wo jede vergangene Unterhaltung mit dem Namen ihres Projekts aufgeführt ist.

![Das KI-Popover im Agentenmodus: Anbieter, Modell, Schlüssel, Arbeitsbereich und Zusammenarbeit](../assets/016-settings.png)

![Verlauf: vergangene Unterhaltungen, jeweils mit Angabe des jeweiligen Projekts](../assets/016-history.png)

## Erweitert – Optionen und Tasten

| Steuerung | Gilt |
| --- | --- |
| **Modell** (Kompositor) | Wechseln Sie das Modell für den nächsten Zug, ohne den Chat zu verlassen. |
| **Thinking** (Composer) | Legen Sie den vom Modell unterstützten Argumentationsaufwand fest – **Aus**, **Niedrig**, **Mittel**, **Hoch** oder die zusätzlichen Stufen, die ein Modell bietet. |
| **Stopp** | Beendet den Lauf und alle noch laufenden Tools. Nachrichten in der Warteschlange werden versendet, sobald der Lauf beendet ist. |
| **Während der Ausführung senden** | Ihre Nachricht wird angehängt und in die Warteschlange gestellt; sie wird gesendet, sobald der aktuelle Durchlauf abgeschlossen ist. In der Zwischenzeit können Sie weiter tippen. |
| **Kontext** | Verbleibendes Token-Kontingent für die Konversation, dargestellt in kompakten Zählwerten (`1.5k`, `1.5m`). |
| **Arbeitsbereich** | Der einzige Ordner, auf den der Agent zugreifen darf. Ändern Sie diesen im KI-Popover. |
| **Kooperation (MCP)** | Stellt neben dem Hauptserver einen MCP-Endpunkt (`delegate_task`) für ein einzelnes Tool bereit; siehe unten. |
| **Beachten Sie dieses Fenster** | Der Vorgang läuft im Hintergrund ab: Die Tools ändern das Projekt, ohne die Ansicht zu verschieben. |

Der Agent nutzt dieselbe Werkzeugoberfläche wie der MCP-Server, einschließlich des **Analysegraphen** und der **Rhai**-Knoten: Er kann einen Graphen erstellen, diesen ausführen und jedes Ergebnis auslesen. Seine Werkzeugergebnisse werden standardmäßig im „Point-of-Interest“-Modus reduziert, sodass Spitzen, Täler, Übergänge sowie die aussagekräftigsten und unauffälligsten Frames aus einem umfangreichen Ergebnis hervorgehoben werden.

## Mit einem Agenten

Ein externer Client kann diesem integrierten Agenten über den **Kooperationsmodus** eine Aufgabe übergeben. Aktivieren Sie den **Kooperationsmodus** in den Agenten-Einstellungen; das Popover zeigt den Endpunkt (Standardport `47101`) und eine kopierbare Client-Konfiguration an. Der Endpunkt bedient genau ein Tool:

```text
delegate_task { task: "Find the loop and compare it with reference.heyl",
                project: "song", workingDirectory: "/abs/projects" }
```

- `project` ist eine Fensterbezeichnung oder ein Anzeigename (Standard: das aktuell aktive Projekt).
- `workingDirectory` ist das Sandbox-Stammverzeichnis für diesen Durchlauf (Standard: der konfigurierte Arbeitsbereich); es überschreibt den Arbeitsbereich ausschließlich für diesen Aufruf.
- Der Aufruf erstellt eine neue Sitzung, führt dieselbe Schleife aus und wartet auf das Ergebnis. Der Aufrufer erhält ein kompaktes Ergebnis – `sessionId`, `status`, ein abschließendes `output` mit begrenzter Länge, `usage` sowie das aufgelöste Projekt und Verzeichnis – nicht das gesamte Transkript.
- Der Lauf bleibt in der App sichtbar: Er wird in den **Chat** gestreamt und landet im **Verlauf** unter einer neuen Sitzung; mit **Stopp** können Sie ihn wie jeden anderen Lauf abbrechen.

Binden Sie einen externen MCP-Client über die Bridge ein:

```sh
heylisten-mcp --coop
```

Die gesamte MCP-Oberfläche, die der Agent steuert, ist die Agent-Referenz: [Steuerung der Analyse-Engine](audio-analysis/SKILL.md), [MCP-Server](audio-analysis/mcp.md) und [Analyse-Diagramme](audio-analysis/analysis-graphs.md).

## Über die Befehlszeile

Der integrierte Agent ist in der App eingebettet, daher verfügt seine Schleife über keinen CLI-Einstieg; ein Skript delegiert Aufgaben über den Co-op-Endpunkt (`heylisten-mcp --coop`) an ihn oder nutzt die Batch-Engine direkt:

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
```

## Wo es passt

Die Schaltfläche und die Schienen sind Teil [des Fensters](001_shell.md); was der Agent misst, sind [die Analysatoren](005_analyzers.md) und [die Analysediagramme](014_analysis-graphs.md). Für einen konkreten Anwendungsfall kann er den gesamten Prozess von Anfang bis Ende ausführen; siehe [Erweiterte Analyse](015_advanced_analysis.md).

Zurück zum [Handbuch-Index](README.md)
