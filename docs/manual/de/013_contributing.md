---
slug: 013-contributing
locale: de
sourceCommit: 028fffc
status: machine-translated
---

# 013 — Bringen Sie Ideen, Probleme und Code ein

**Kurz gesagt.** Hey Listen ist kostenlos und gemeinfrei, und Beiträge jeder Art sind willkommen: ein Fehlerbericht, eine Idee für eine neue Funktion oder eine Codeänderung als Pull-Request. Sie können die Arbeit manuell erledigen oder sie einem KI-Agenten überlassen – das Repository ist für beides ausgelegt.

## Melden Sie ein Problem oder schlagen Sie eine Funktion vor

Eröffnen Sie ein [Issue](https://github.com/anvlkv/hey-listen/issues). Ein aussagekräftiger Bericht enthält Angaben dazu, was Sie getan haben, was Sie erwartet haben, was passiert ist sowie die App-Version aus **Hilfe → Über**. Eine kurze Audiodatei oder ein `.heyl`-Projekt ([009](009_projects.md)) verdeutlicht den Sachverhalt oft schneller als Worte.

Beschreiben Sie bei einer Funktion zunächst das Problem und erst danach die Lösung. Was entwickelt wird und welche Layout-Einschränkungen dabei gelten, ist in der [Roadmap](../development/000_roadmap.md) und den dazugehörigen Design-Hinweisen festgehalten, sodass ein Vorschlag, der zu einem offenen Meilenstein passt, leichter akzeptiert wird.

## Senden Sie eine Codeänderung

Eröffnen Sie einen [Pull-Request](https://github.com/anvlkv/hey-listen/pulls). Kleine Korrekturen – ein Tippfehler, ein defekter Link, ein offensichtlicher Fehler – können direkt als PR eingereicht werden. Bei umfangreicheren Änderungen oder bei einer Änderung des Verhaltens eröffnen Sie bitte zunächst ein Issue, damit das Design vor Beginn der Arbeit abgestimmt werden kann.

Beschreiben Sie im Pull-Request das Problem, die Änderung und genau, was Sie ausgeführt haben. Geben Sie an, was Sie nicht überprüft haben. Eine Änderung an der Benutzeroberfläche ohne Vorher-Nachher-Screenshot ist schwer zu begutachten.

## Arbeiten Sie mit einem Agenten

Das Repository ist für die Bearbeitung durch KI-Agenten konzipiert, und die Betreuer arbeiten auf diese Weise.

1. Geben Sie Ihrem Agenten [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Es enthält die Projektregeln, das Dateiformat und die Validierungstabelle.
2. Die im Repository enthaltenen Skills befinden sich unter [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills): `audio-analysis` (die Agentenebene dieses Handbuchs), `i18n` und die `remotion-*` Video-Skills. Die in `AGENTS.md` – `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` — sind global installiert.
3. Ein guter Agent folgt dem projektinternen Ablauf: Lesen Sie die Roadmap und die Designnotiz für den jeweiligen Bereich, laden Sie die passende Funktion **bevor** Sie sich mit diesem Bereich befassen, nehmen Sie die minimale Änderung vor, führen Sie die Validierung der Änderungen durch und melden Sie das Ergebnis.
4. Überprüfen Sie das Ergebnis so, wie Sie es bei jedem anderen Patch tun würden. Sie sind für das verantwortlich, was Sie einreichen.

## Manuell bearbeiten

1. Erstellen Sie einen Fork des Repositorys und erstellen Sie einen Branch ausgehend von `main`.
2. Befolgen Sie [000](000_install.md), um das Repository einzurichten und zu erstellen. Für die Arbeit an der reinen Browser-Benutzeroberfläche benötigen Sie zunächst nur `npm run dev`, anschließend `http://localhost:1420/preview.html`.
3. Nehmen Sie gezielte Änderungen an der bestehenden Struktur und dem Stil vor – keine spontanen Refactorings und keine neuen Abhängigkeiten, es sei denn, die Aufgabe rechtfertigt dies.
4. Überprüfen Sie den geänderten Umfang und öffnen Sie anschließend den PR.

## Konventionen

Diese werden durch CI durchgesetzt und sind unter `AGENTS.md` zusammengefasst:

- **Halten Sie die „Maid“ grün.** Quelldateien sollten unter 400 Zeilen bleiben; das Budget in [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) verringert sich nur schrittweise, teilen Sie daher eine Datei lieber auf, anstatt sie zu vergrößern.
- **Keine kopierten Blöcke.** Eine zweite Kopie bedeutet, dass ein Hilfselement extrahiert wird. Die Klon-Prüfung funktioniert wie eine Ratsche: Korrigieren Sie den Klon und senken Sie `threshold` in [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) im Rahmen derselben Änderung.
- **Eine Liste, ein Ort.** Wählen Sie den Eigentümer – eine Enumeration, ein Dokument, einen Typ – und lassen Sie alles andere darauf verweisen oder es importieren. Wenn zwei Oberflächen übereinstimmen müssen, fügen Sie einen Test anstelle eines Kommentars hinzu.
- **Typisierte IDs, keine Zeichenfolgen.** Analysieren Sie eine ID einmal an der Grenze und übertragen Sie die Enumeration dann überall intern; fügen Sie niemals ein paralleles `String` hinzu.
- **Generierte Dateien werden generiert.** `src/bindings/` stammt aus `cargo test` (ts-rs) – bearbeiten Sie es niemals manuell und committen Sie das neu generierte Ergebnis, wenn sich ein Begrenzungstyp ändert.
- **Neuen Text übersetzen.** Jede für den Benutzer sichtbare Zeichenfolge folgt dem Skill `i18n`.

## Was Sie vor einem PR ausführen sollten

Führen Sie den engstmöglichen Befehl aus, der die Änderung abdeckt, und hören Sie dann auf. Ein Befehl pro Problem – führen Sie denselben Gate nicht erneut aus.

| Sie haben geändert | Ausführen |
| --- | --- |
| Frontend-Typen oder Logik | `npm run typecheck`; ein reiner Helfer erhält ebenfalls `npm run test:unit -- src/tests/<suite>.test.ts` |
| Rust-Logik | `cargo check` in `src-tauri/`; fügen Sie `cargo test -p <crate> <filter>` für die betroffenen Tests hinzu |
| Ein Grenztyp (IPC / Projekt) | `cargo test` – daraus wird `src/bindings/` generiert; committen Sie das Ergebnis |
| Nur UI, Layout oder CSS | `npm run dev`, dann `http://localhost:1420/preview.html` |
| Startseite, Handbuchseiten, Roadmap, Danksagungen | `npm run check:landing`; `npm run build:landing` |
| E2E-sichtbares Verhalten | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| Lint / Format / Duplikate / Größe | das passende `maid:*`-Skript; einmal vollständig `npm run maid`, bevor Sie die Arbeit übergeben |

Führen Sie `npm run build` nur aus, wenn das Bundle selbst von Bedeutung ist; ein fehlendes `dist/` blockiert `cargo check`.

## Lizenz für Beiträge

Hey Listen wird unter der [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE) veröffentlicht, einer Widmung an die Public Domain. Mit Ihrem Beitrag erklären Sie sich damit einverstanden, dass Ihr Beitrag unter denselben Bedingungen der Public Domain gewidmet wird.
