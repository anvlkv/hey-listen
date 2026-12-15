---
slug: 000-install
locale: de
sourceCommit: ce35021
status: machine-translated
---

# 000 — Installieren und aus dem Quellcode kompilieren

**Kurz gesagt:** „Hey Listen“ ist eine Desktop-Anwendung für macOS, Windows und Linux. Laden Sie das Paket für Ihre Plattform von GitHub Releases herunter oder kompilieren Sie es selbst aus dem Quellcode mit Rust und Node.js.

## Eine Version installieren

1. Öffnen Sie die [neueste Version](https://github.com/anvlkv/hey-listen/releases/latest).
2. Laden Sie das Paket für Ihre Plattform unter *Assets* herunter:

   | Plattform | Paket |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` oder `.AppImage` |

3. Installieren Sie die App – ziehen Sie sie unter macOS in den Ordner „Programme“, führen Sie unter Windows das Installationsprogramm aus oder installieren Sie das Paket unter Linux – und öffnen Sie sie.

Die macOS-Builds sind noch nicht signiert oder beglaubigt, daher wird der erste Start mit der Meldung „Apple konnte nicht überprüfen, ob … frei von Malware ist, die Ihrem Mac schaden könnte“ blockiert. Öffnen Sie **Systemeinstellungen → Datenschutz & Sicherheit**, erteilen Sie der App die Berechtigung und starten Sie sie erneut, wie in den [Anweisungen von Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac) beschrieben.

Installierte Exemplare aktualisieren sich über **Hilfe → Nach Updates suchen…**, wodurch der mit jeder Veröffentlichung veröffentlichte `latest.json`-Feed abgerufen wird. Über dasselbe Menü lässt sich das Befehlszeilen-Tool ([010](010_appearance_and_log.md)) installieren.

## Aus dem Quellcode kompilieren

Voraussetzungen:

- Rust 1.90+
- Node.js 22.19+
- Nur für Linux: Die Entwicklungs-Header für Tauri und das Audio-Backend, aus Ubuntu 24.04 oder neuer:

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

Anschließend, vom Stammverzeichnis des Repositorys aus:

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar` muss vor **jedem** `cargo`-Befehl ausgeführt werden, da Tauri `bundle.externalBin` bei jedem Aufruf von „cargo“ auflöst, nicht nur bei `tauri build`. Das fertige Bundle landet in `src-tauri/target/release/bundle/`.

## Erweitert – Was Sie installieren

Die Desktop-App ist eine von drei ausführbaren Dateien; die beiden anderen werden zusammen mit ihr ausgeliefert:

- **`hey-listen`** — das Fenster und der in der App integrierte MCP-Server, sofern dieser aktiviert ist.
- **`hey-listen-cli`** — die Batch-Engine und der Headless-stdio-MCP-Eintrag.
- **`heylisten-mcp`** — eine stdio-Brücke zum MCP-Server der laufenden App.

In [Entwicklungshinweis 007](../development/007_cli-gui-mcp-separation.md) wird die Aufteilung erläutert. Die CLI und die Bridge werden von `npm run sidecar` bereitgestellt, sodass sie auch in einem Quellcode-Build enthalten sind.

## Mit einem Makler

Für die Installation ist kein MCP-Aufruf erforderlich – sobald die App jedoch geöffnet ist, wird sie von einem Agenten gesteuert. Aktivieren Sie MCP im Popover des Agenten und weisen Sie den Agenten dann auf die App hin; unter [Steuerung der Analyse-Engine](audio-analysis/SKILL.md) werden beide Szenarien (Live-App oder Headless) sowie die ersten Schritte erläutert.
