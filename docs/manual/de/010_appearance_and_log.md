---
slug: 010-appearance-and-log
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 010 — Das Erscheinungsbild ändern, aktualisieren, das Protokoll lesen

**Kurz gesagt:** Das Erscheinungsbild ist eine persönliche Einstellung und keine Projekteinstellung: Es wird für die App gespeichert und bestimmt das Aussehen von Diagrammen und Diagrammeditoren sowie der Benutzeroberfläche. Über denselben Menüpunkt lässt sich die CLI starten und das Protokoll öffnen, wenn Sie nachsehen möchten, was die App gerade gemacht hat.

![Das Popover „Darstellung“](../assets/010-appearance.png)

## Das Aussehen ändern

1. Öffnen Sie **Darstellung** in der Symbolleiste.
2. Stellen Sie die **Textgröße** ein, wenn Ihnen alles zu klein oder zu groß erscheint.
3. Wählen Sie den **Modus** aus – *Auto*, *Dunkel* oder *Hell*. *Auto* passt sich Ihrem System an.
4. Wählen Sie ein **dunkles Design** und ein **helles Design** separat aus, damit jeder Modus sein eigenes Erscheinungsbild behält.

Themes werden sofort angewendet – sowohl auf die Workbench als auch auf die darin erstellten Diagramme.

## Hier finden Sie Hilfe, aktuelle Informationen und das Protokoll

- *Hilfe → „Hey Listen“-Handbuch* (`F1`) öffnet dieses Handbuch in einem eigenen Fenster. Es handelt sich um die mit der App mitgelieferte Version, sodass jedes Kapitel offline verfügbar ist; ein Link ins Internet wird in Ihrem Browser geöffnet, anstatt die aktuelle Seite zu ersetzen.
- *Hilfe → Nach Updates suchen…* führt eine Überprüfung durch und zeigt das Ergebnis im Dialogfeld „Über das Programm“ an.
- *Hilfe → Befehlszeilentool installieren…* ermittelt den tatsächlichen Installationsstatus und schlägt die entsprechende Aktion vor: **Installieren**, wenn das Tool nicht vorhanden ist, **Aktualisieren**, wenn es veraltet ist, **Reparieren** in allen anderen Fällen sowie **Deinstallieren**. Die Version der installierten Kopie richtet sich nach der App.
- *Hilfe → Protokoll anzeigen…* öffnet ein Fenster über dem App-Protokoll; *Protokollordner öffnen* zeigt die Datei an.

![Das Protokollfenster mit Filter und Schaltfläche zum Verfolgen](../assets/010-log.png)

Jede Analyse und jeder Vergleich wird zu Beginn und am Ende protokolliert, einschließlich der verstrichenen Zeit und des Ergebnisses, und diese Protokollierung wird während der Ausführung fortgesetzt – so lässt sich ein langsamer Durchlauf erkennen, anstatt dass er unbemerkt bleibt.

Das Protokoll besteht aus einer einzigen Datei, deren Größe auf etwa 2 MB begrenzt ist: Sobald diese Größe erreicht ist, wird die Datei neu angelegt, anstatt datumsbezogene Archive zu führen, sodass sie niemals unbegrenzt anwächst.

## Fortgeschritten – Themen als Dateien

- **Importieren** Sie eine `.heyltheme`-Datei, um ein Thema hinzuzufügen, **exportieren** Sie das aktuelle Thema, um es zu teilen, **löschen** Sie ein Thema, das Sie nicht mehr benötigen, oder öffnen Sie den Themenordner, um eine Datei manuell zu bearbeiten.
- **Auch Diagramme sind an das Design angepasst.** Die Farben eines Diagramms richten sich nach dem Design, sodass ein Screenshot, der in einem bestimmten Design aufgenommen wurde, farblich zur App in diesem Design passt.
- Ein Theme ist ausschließlich auf Chrome beschränkt: Es nimmt keinerlei Änderungen an einem Projekt, einer Messung oder einem exportierten Wert vor.
- Die Design-Einstellung wird für die App gespeichert, nicht in der `.heyl`-Datei.

## Mit einem Makler

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

Die Design-Einstellung gilt auf App-Ebene und wird nicht in ein Projekt geschrieben. Ein Agent, der diese Einstellung festlegt, ändert daher Ihr Fenster, nicht die Datei. Im Headless-Modus werden nur die mitgelieferten Designs aufgelistet.

Das Analyseprotokoll ist eine Datei und keine MCP-Ressource: Lesen Sie es von der Festplatte ein, wenn Sie eine langsame Ausführung erklären müssen.

## Über die Befehlszeile

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

Die CLI hat kein Design: Sie gibt Daten aus, kein Fenster. Sie greift auf denselben Kern zurück, sodass ein von einem Skript berechnetes Ergebnis und ein auf dem Bildschirm berechnetes Ergebnis dieselben Zahlen und dieselbe Darstellung aufweisen.

Weiter: [Wenn etwas schiefgeht](011_errors.md)
