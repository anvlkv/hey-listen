---
slug: 008-preview
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 008 — Zuhören und per Tastatur steuern

**Kurz gesagt:** Durch Zuhören überprüft man eine Interpretation. Der Transport spielt das Analysefenster ab, die Noten folgen einem gemeinsamen Abspielkopf, und die Tastatur rahmt ein Fenster ein, ohne die Aufnahme zu verlassen.

![Der Transport unter der Wellenform](../assets/008-transport.png)

## Das Fenster abspielen

1. Drücken Sie **Play** (oder `Space`), um das Analysefenster in einer Schleife abzuspielen. Mit **Stop** bleibt der Abspielkopf an seiner aktuellen Position; die Schaltfläche „Zurück zum Anfang“ springt an den Anfang.
2. Wählen Sie in der Symbolleiste das **Ausgabegerät** und die **Verstärkung** aus und beobachten Sie die **Pegelanzeige**.
3. Wenn Sie das Analysefenster während der Wiedergabe verschieben, wird die Vorschau auf den neuen Bereich neu geladen, anstatt Audio abzuspielen, das Sie nicht mehr sehen können.
4. Öffnen Sie das Popover „Geschwindigkeit“, um die Geschwindigkeit anzupassen. Eine Verlangsamung verändert nur das, was Sie hören, niemals jedoch die gemessenen Werte.

Die Skala ist logarithmisch, sodass sich die halbe und die doppelte Geschwindigkeit gleichermaßen weit von der Normalgeschwindigkeit entfernt anfühlen. Während Sie zuhören, wird der Abspielkopf in jedem zeitbasierten Diagramm – Wellenform, Spektrogramm, Tonhöhenverlauf – eingezeichnet, sodass jeder Moment, den Sie hören, auch visuell nachvollziehbar ist.

## Fortgeschrittene – Schleifen, „follow“ und Bindungen

- **Loop** (standardmäßig aktiviert) spielt das Fenster in einer Endlosschleife ab; ist diese Option deaktiviert, wird die Wiedergabe am Ende beendet.
- **„Dem Abspielkopf folgen“** scrollt die Zeitleiste so, dass der gerade abspielende Abspielkopf sichtbar bleibt.
- Der Positionswert lautet `playhead / source duration`, unabhängig vom Fenster.
- Wenn eine Vorschau nicht startet, wird der Grund dafür in der Symbolleiste angezeigt; durch einen erneuten Versuch wird die Meldung gelöscht, sobald die Wiedergabe funktioniert.

| Schlüssel | Ist |
| --- | --- |
| `Space` / `Shift+Space` | Wiedergabe oder Pause/Stopp |
| `L` | Das Fenster in eine Schleife einbinden |
| `←` / `→` | Suchen (1 % der sichtbaren Spannweite); `Shift` für zehn Schritte |
| `Alt+←` / `Alt+→` | Nach einem einzelnen Stichprobenrahmen suchen |
| `Home` / `End` | Abspielposition an den Anfang / das Ende |
| `F` | Dem Abspielzeiger folgen |
| `?` | Tastaturkürzel |

![Das Fenster „Tastaturkürzel“: jeder Befehl, seine Standardkombination und die aktuelle Tastenkombination](../assets/008-shortcuts.png)

**Ändern Sie Ihre Tastenbelegungen.** Das Fenster listet alle Befehle nach Kategorien geordnet mit ihrer aktuellen Tastenkombination auf, zusätzlich zu den festen Tasten des nativen Menüs (Neu, Öffnen, Speichern, Speichern unter, Neues Fenster, Beenden). Suchen Sie nach einem Befehl und legen Sie dann eine neue Tastenkombination fest: `Escape` bricht den Vorgang ab, ein einzelnes `Backspace` hebt die Zuordnung auf, und eine Tastenkombination, die bereits von einem anderen Befehl in einem überlappenden Geltungsbereich verwendet wird, wird abgelehnt, anstatt stillschweigend übernommen zu werden. **Alle zurücksetzen** stellt die Standardeinstellungen wieder her. Eine neue Tastenkombination wird sofort wirksam.

Das Eingeben von Text in ein Suchfeld löst niemals eine Tastenkombination aus.

## Mit einem Makler

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` wählt standardmäßig das aktuelle Analysefenster aus und spielt es in einer Schleife ab, sodass ein Agent auf den Moment zeigen kann, den er gerade beschreibt, und Sie ihn anhören können. Für die Wiedergabe ist die App erforderlich: Im Headless-Modus gibt es kein Ausgabegerät, über das die Wiedergabe erfolgen könnte.

## Über die Befehlszeile

Die CLI verfügt über keine Wiedergabefunktion und kein Ausgabegerät – das ist beabsichtigt: Ein Batch-Lauf darf nicht von einem Lautsprecher abhängig sein. Um einen Bereich akustisch zu überprüfen, spielen Sie ihn in der App oder in einem beliebigen Player ab. Um sie anhand von Zahlen zu überprüfen, führen Sie die Analysatoren über dieses Fenster aus (`--start`/`--end` oder eine `--windows`-Liste). Siehe [Messen, was das Fenster enthält](005_analyzers.md).

Weiter: [Behalten, rückgängig machen und Daten entfernen](009_projects.md)
