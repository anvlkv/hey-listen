---
slug: 013-contributing
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 013 — Ideen, Probleme und Code einbringen

**Kurz gesagt:** Hey Listen ist kostenlos und gemeinfrei, und Beiträge jeder Art sind willkommen: ein Fehlerbericht, eine Idee für eine neue Funktion oder eine Codeänderung als Pull-Request. Du kannst die Arbeit selbst erledigen oder sie einem KI-Agenten überlassen – das Repository ist für beides ausgelegt.

## Ein Problem melden oder eine Funktion vorschlagen

Eröffne ein [Ticket](https://github.com/anvlkv/hey-listen/issues). Ein aussagekräftiger Bericht enthält Angaben dazu, was du getan hast, was du erwartet hast, was passiert ist und die App-Version aus **Hilfe → Über**. Eine kurze Audiodatei oder ein `.heyl`-Projekt ([009](009_projects.md)) erklärt den Sachverhalt oft schneller als Worte.

Beschreiben Sie bei einer neuen Funktion zunächst das Problem und erst danach die Lösung. Was entwickelt wird und welche Layout-Einschränkungen dabei zu beachten sind, ist in der [Roadmap](../development/000_roadmap.md) und den dazugehörigen Designhinweisen festgehalten, sodass ein Vorschlag, der zu einem offenen Meilenstein passt, leichter akzeptiert werden kann.

## Codeänderung senden

Erstelle einen [Pull Request](https://github.com/anvlkv/hey-listen/pulls). Kleine Korrekturen – ein Tippfehler, ein defekter Link, ein offensichtlicher Fehler – können direkt als PR eingereicht werden. Bei umfangreicheren Änderungen oder bei einer Änderung des Verhaltens solltest du zunächst ein Issue eröffnen, damit das Design vor Beginn der Arbeit abgestimmt werden kann.

Beschreiben Sie in der PR das Problem, die Änderung und genau, was Sie ausgeführt haben. Geben Sie an, was Sie nicht validiert haben. Eine Änderung an der Benutzeroberfläche lässt sich ohne Vorher-Nachher-Screenshots nur schwer überprüfen.

## Mit einem Makler zusammenarbeiten

Das Repository ist so konzipiert, dass es von KI-Agenten bearbeitet werden kann, und die Betreuer arbeiten entsprechend.

1. Geben Sie Ihrem Agenten [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Er enthält die Projektregeln, das Dateiformat und die Validierungstabelle.
2. Die im Repo enthaltenen Skills befinden sich unter [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills): `audio-analysis` (die Agentenebene dieses Handbuchs), `i18n` und die `remotion-*` Video-Skills. Die in `AGENTS.md` – `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` — sind global installiert.
3. Ein guter Agent folgt dem projektinternen Ablauf: Er liest die Roadmap und die Entwurfsnotizen für den Bereich, lädt die passende Funktion **bevor** er diesen Bereich bearbeitet, nimmt die minimale Änderung vor, führt die Validierung der Änderung durch und meldet das Ergebnis.
4. Überprüfen Sie das Ergebnis genauso wie bei jedem anderen Patch. Sie sind für das verantwortlich, was Sie versenden.

## Manuell arbeiten

1. Erstelle einen Fork des Repositorys und erstelle einen Branch ausgehend von `main`.
2. Folgen Sie [000](000_install.md), um die Einrichtung und den Aufbau durchzuführen. Für die Arbeit mit der reinen Browser-Benutzeroberfläche benötigen Sie nur `npm run dev`, anschließend `http://localhost:1420/preview.html`.
3. Nehmen Sie gezielte Änderungen an der bestehenden Struktur und dem bestehenden Stil vor – keine spontanen Refactorings und keine neuen Abhängigkeiten, es sei denn, die Aufgabe rechtfertigt dies.
4. Überprüfe den geänderten Geltungsbereich und eröffne anschließend den PR.

## Konventionen

Diese werden von CI durchgesetzt und sind aus `AGENTS.md` zusammengefasst:

- **Halte die Datei schlank.** Quelldateien sollten unter 400 Zeilen bleiben; das Budget in [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) wird nur schrittweise gesenkt, teile also lieber eine Datei auf, anstatt sie zu vergrößern.
- **Keine kopierten Blöcke.** Eine zweite Kopie bedeutet, dass ein Helfer extrahiert wird. Das Klon-Gate funktioniert wie eine Sperrklinke: Fixiere den Klon und setze `threshold` in [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) im Rahmen derselben Änderung herab.
- **Eine Liste, ein Ort.** Wählen Sie den Eigentümer aus – eine Enumeration, ein Dokument, einen Typ – und lassen Sie alles andere darauf verweisen oder es importieren. Wenn zwei Oberflächen übereinstimmen müssen, fügen Sie einen Test statt eines Kommentars hinzu.
- **Typisierte IDs, keine Zeichenketten.** Eine ID wird einmal an der Grenze geparst und dann intern überall weiterverwendet; ein paralleles `String` wird niemals hinzugefügt.
- **Es werden generierte Dateien erstellt.** `src/bindings/` stammt aus `cargo test` (ts-rs) – bitte niemals manuell bearbeiten und das neu generierte Ergebnis committen, wenn sich ein Grenzwerttyp ändert.
- **Neuen Text übersetzen.** Jede für den Benutzer sichtbare Zeichenfolge folgt der `i18n`-Fähigkeit.

## Was man vor einem PR laufen sollte

Führen Sie den kürzestmöglichen Befehl aus, der die Änderung abdeckt, und hören Sie dann auf. Ein Befehl pro Problem – führen Sie dasselbe Gate nicht erneut aus.

| Du hast dich verändert | Laufen |
| --- | --- |
| Frontend-Typen oder -Logik | `npm run typecheck`; ein reiner Helfer erhält ebenfalls `npm run test:unit -- src/tests/<suite>.test.ts` |
| Rust-Logik | `cargo check` in `src-tauri/`; `cargo test -p <crate> <filter>` für die durchgeführten Tests hinzufügen |
| Ein Grenzwerttyp (IPC / Projekt) | `cargo test` — es wird `src/bindings/` neu generiert; das Ergebnis wird übernommen |
| Nur Benutzeroberfläche, Layout oder CSS | `npm run dev`, dann `http://localhost:1420/preview.html` |
| Startseite, Handbuchseiten, Roadmap, Danksagungen | `npm run check:landing`; `npm run build:landing` |
| E2E-sichtbares Verhalten | `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts` |
| Lint / Format / Duplikate / Größe | das passende Skript `maid:*`; einmal vollständig `npm run maid` vor der Übergabe |

Führe `npm run build` nur aus, wenn das Bundle selbst von Bedeutung ist; ein fehlendes `dist/` blockiert `cargo check`.

## Lizenz für Beiträge

„Hey Listen“ wird unter der [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE) veröffentlicht, einer Widmung an die Public Domain. Mit Ihrem Beitrag erklären Sie sich damit einverstanden, dass Ihr Beitrag unter denselben Bedingungen der Public Domain gewidmet wird.
