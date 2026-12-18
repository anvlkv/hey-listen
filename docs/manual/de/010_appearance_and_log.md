---
slug: 010-appearance-and-log
locale: de
sourceCommit: 58098e1
status: machine-translated
---

# 010 — Ändern Sie das Erscheinungsbild, aktualisieren Sie die Seite und lesen Sie das Protokoll

**Kurz gesagt.** Das Erscheinungsbild ist eine persönliche Einstellung, keine Projekteinstellung: Es wird für die App gespeichert und bestimmt das Layout von Diagrammen und Grafikeditoren sowie der Shell. Über denselben Menüpunkt können Sie die CLI installieren und das Protokoll öffnen, wenn Sie überprüfen möchten, was die App gerade getan hat.

![Das Popover „Darstellung“](../assets/010-appearance.png)

## Ändern Sie das Erscheinungsbild

1. Öffnen Sie **Darstellung** in der Symbolleiste.
2. Passen Sie die **Textgröße** an, falls Ihnen alles zu klein oder zu groß erscheint.
3. Wählen Sie den **Modus** – *Auto*, *Dunkel* oder *Hell*. *Auto* passt sich Ihrem System an.
4. Wählen Sie ein **dunkles Design** und ein **helles Design** separat aus, damit jeder Modus sein eigenes Erscheinungsbild behält.

Themes werden sofort angewendet – sowohl auf die Workbench als auch auf die darin gezeichneten Diagramme.

## Hilfe, Updates und das Protokoll finden

- *Hilfe → Hey Listen Handbuch* (`F1`) öffnet dieses Handbuch in einem eigenen Fenster. Es handelt sich um die mit der App mitgelieferte Version, sodass jedes Kapitel offline verfügbar ist; ein Link ins Internet öffnet sich in Ihrem Browser, anstatt die Seite zu ersetzen.
- *Hilfe → Nach Updates suchen…* führt eine Überprüfung durch und zeigt die Ergebnisse im Dialogfeld „Über“ an.
- *Hilfe → Befehlszeilentool installieren…* liest den tatsächlichen Installationsstatus aus und bietet die entsprechende Aktion an: **Installieren**, wenn nicht vorhanden, **Aktualisieren**, wenn veraltet, **Reparieren** in allen anderen Fällen sowie **Deinstallieren**. Die Version der installierten Kopie richtet sich nach der App.
- *Hilfe → Protokoll anzeigen…* öffnet ein Fenster mit dem App-Protokoll; *Protokollordner öffnen* zeigt die Datei an.

![Das Protokollfenster mit seinem Filter und dem Schalter zum Verfolgen](../assets/010-log.png)

Jede Analyse und jeder Vergleich wird zu Beginn und am Ende mit der verstrichenen Zeit und dem Ergebnis protokolliert und wiederholt, solange der Vorgang noch läuft – so lässt sich ein langsamer Lauf erkennen, anstatt dass er unbemerkt bleibt.

Das Protokoll besteht aus einer einzigen Datei, deren Größe auf etwa 2 MB begrenzt ist: Wenn diese Größe erreicht ist, wird die Datei neu angelegt, anstatt datierte Archive zu führen, sodass sie niemals unbegrenzt anwächst.

## Fortgeschritten – Designs als Dateien

- **Importieren** Sie eine `.heyltheme`-Datei, um ein neues Design hinzuzufügen, **exportieren** Sie das aktuelle Design, um es zu teilen, **löschen** Sie ein Design, das Sie nicht mehr benötigen, oder zeigen Sie den Design-Ordner an, um eine Datei manuell zu bearbeiten.
- **Auch Diagramme sind thematisch angepasst.** Die Farben eines Diagramms stammen aus dem Design, sodass ein Screenshot, der in einem bestimmten Design aufgenommen wurde, mit der App in diesem Design übereinstimmt.
- Ein Theme betrifft ausschließlich die Benutzeroberfläche: Es verändert niemals ein Projekt, eine Messung oder einen exportierten Wert.
- Die Design-Einstellung wird für die App gespeichert, nicht in der `.heyl`-Datei.

## Mit einem Agenten

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

Die Design-Einstellung gilt auf App-Ebene und wird nicht in ein Projekt geschrieben; daher verändert ein Agent, der sie festlegt, Ihr Fenster, nicht die Datei. Im Headless-Modus werden nur die mitgelieferten Designs aufgelistet.

Das Analyseprotokoll ist eine Datei, keine MCP-Ressource: Lesen Sie es von der Festplatte ein, falls Sie eine langsame Ausführung erklären müssen.

## Über die Befehlszeile

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

Die CLI verfügt über kein Design: Sie gibt Daten aus, kein Fenster. Sie ist mit demselben Kern verbunden, sodass ein von einem Skript berechnetes Ergebnis und eines, das auf dem Bildschirm berechnet wird, dieselben Zahlen und denselben Rahmen aufweisen.

Weiter: [Wenn etwas schiefgeht](011_errors.md)
