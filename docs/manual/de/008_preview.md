---
slug: 008-preview
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 008 — Hören Sie zu und steuern Sie das Programm über die Tastatur

**Kurz gesagt.** Durch das Anhören überprüfen Sie eine Interpretation. Der Transport spielt das Analysefenster ab, die Diagramme folgen einem gemeinsamen Abspielkopf, und die Tastatur rahmt ein Fenster ein, ohne die Aufnahme zu verlassen.

![Der Transport unter der Wellenform](../assets/008-transport.png)

## Das Fenster abspielen

1. Drücken Sie **Play** (oder `Space`), um das Analysefenster in einer Schleife abzuspielen. Mit **Stop** bleibt der Abspielkopf an seiner Position; die Schaltfläche „Zurück zum Anfang“ springt zurück.
2. Wählen Sie das **Ausgabegerät** und die **Verstärkung** in der Symbolleiste aus und beobachten Sie die **Pegelanzeige**.
3. Wenn Sie das Analysefenster während der Wiedergabe verschieben, wird die Vorschau auf den neuen Bereich neu geladen, anstatt Audio abzuspielen, das Sie nicht mehr sehen können.
4. Öffnen Sie das Popover „Geschwindigkeit“, um die Wiedergabegeschwindigkeit anzupassen. Eine Verlangsamung verändert das, was Sie hören, niemals jedoch die gemessenen Werte.

Die Skala ist logarithmisch, sodass sich die halbe und die doppelte Geschwindigkeit gleichermaßen weit von der Normalgeschwindigkeit entfernt anfühlen. Während Sie zuhören, wird der Abspielkopf auf jedem zeitbasierten Diagramm – Wellenform, Spektrogramm, Tonhöhenkurve – eingezeichnet, sodass ein Moment, den Sie hören, auch ein Moment ist, den Sie ablesen können.

## Fortgeschrittene Funktionen – Schleife, Folgen und Bindungen

- **Loop** (standardmäßig aktiviert) spielt das Fenster in einer Schleife ab; ist diese Funktion deaktiviert, stoppt die Wiedergabe am Ende.
- **Dem Abspielkopf folgen** scrollt die Zeitleiste, um den abspielenden Abspielkopf sichtbar zu halten.
- Die Positionsanzeige lautet `playhead / source duration`, unabhängig vom Fenster.
- Wenn eine Vorschau nicht startet, wird der Grund dafür in der Symbolleiste angezeigt; ein erneuter Versuch löscht die Meldung, sobald die Wiedergabe funktioniert.

| Schlüssel | Gilt |
| --- | --- |
| `Space` / `Shift+Space` | Abspielen oder Anhalten / Stoppen |
| `L` | Das Fenster wiederholen |
| `←` / `→` | Springen (1 % des sichtbaren Bereichs); `Shift` für zehn Schritte |
| `Alt+←` / `Alt+→` | Um einen Sample-Frame vorspulen |
| `Home` / `End` | Wiedergabe-Cursor an den Anfang / das Ende |
| `F` | Folgen Sie dem Abspielkopf |
| `?` | Tastaturkürzel |

![Das Fenster „Tastaturkürzel“: jeder Befehl, sein Standard- und aktueller Akkord](../assets/008-shortcuts.png)

**Ändern Sie Ihre Tastenbelegungen.** Das Fenster listet jeden Befehl nach Kategorie mit seiner aktuellen Tastenkombination auf, zusätzlich zu den festen Tasten des nativen Menüs (Neu, Öffnen, Speichern, Speichern unter, Neues Fenster, Beenden). Suchen Sie nach einem Befehl und nehmen Sie dann eine neue Tastenkombination auf: `Escape` bricht den Vorgang ab, ein einzelnes `Backspace` hebt die Zuordnung auf, und eine Tastenkombination, die bereits von einem anderen Befehl in einem überlappenden Geltungsbereich verwendet wird, wird abgelehnt, anstatt stillschweigend übernommen zu werden. **Alle zurücksetzen** stellt die Standardeinstellungen wieder her. Eine neue Tastenkombination wird sofort wirksam.

Die Eingabe in ein Suchfeld löst niemals eine Tastenkombination aus.

## Mit einem Agenten

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` ist standardmäßig auf das aktuelle Analysefenster eingestellt und lässt dieses in einer Schleife ablaufen, sodass ein Agent auf den Moment zeigen kann, den er beschreibt, und Sie diesen anhören können. Für die Wiedergabe ist die App erforderlich: Im Headless-Modus gibt es kein Ausgabegerät, über das die Wiedergabe erfolgen könnte.

## Über die Befehlszeile

Die CLI verfügt über keine Wiedergabefunktion und kein Ausgabegerät – dies ist beabsichtigt: Ein Batch-Lauf darf nicht von einem Lautsprecher abhängig sein. Um einen Abschnitt nach Gehör zu überprüfen, spielen Sie ihn in der App oder in einem beliebigen Player ab. Um ihn anhand von Zahlen zu überprüfen, führen Sie die Analysatoren über dieses Fenster aus (`--start`/`--end` oder eine `--windows`-Liste). Siehe [Messen Sie den Inhalt des Fensters](005_analyzers.md).

Weiter: [Daten beibehalten, rückgängig machen und extrahieren](009_projects.md)
