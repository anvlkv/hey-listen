---
slug: 000-install
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 000 — Installation et compilation à partir du code source

**En bref.** Hey Listen est une application de bureau pour macOS, Windows et Linux. Téléchargez le paquet adapté à votre plateforme depuis GitHub Releases, ou compilez-le vous-même à partir du code source avec Rust et Node.js.

## Installez une version

1. Ouvrez la [dernière version](https://github.com/anvlkv/hey-listen/releases/latest).
2. Téléchargez le fichier d'installation adapté à votre plateforme dans la section *Assets* :

   | Plateforme | Pack |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` ou `.AppImage` |

3. Installez-la — faites glisser l’application vers le dossier *Applications* sous macOS, exécutez le programme d’installation sous Windows ou installez le paquet sous Linux — puis ouvrez-la.

Les versions pour macOS ne sont pas encore signées ni certifiées ; le premier lancement est donc bloqué par le message « Apple n’a pas pu vérifier que … ne contient pas de logiciels malveillants susceptibles d’endommager votre Mac ». Ouvrez **Paramètres système → Confidentialité et sécurité**, autorisez l’application, puis relancez-la, comme indiqué dans les [instructions d’Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

Les copies installées se mettent à jour via **Aide → Vérifier les mises à jour…**, qui lit le flux `latest.json` publié à chaque nouvelle version. Ce même menu permet d’installer l’outil en ligne de commande ([010](010_appearance_and_log.md)).

## Compilation à partir du code source

Prérequis :

- Rust 1.90+
- Node.js 22.19+
- Linux uniquement : les en-têtes de développement de Tauri et du backend audio, à partir d’Ubuntu 24.04 ou d’une version plus récente :

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

Ensuite, depuis la racine du dépôt :

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar` doit être exécuté avant **toute** commande `cargo`, car Tauri résout `bundle.externalBin` à chaque invocation de cargo, et pas seulement lors de `tauri build`. Le paquet final se trouve dans `src-tauri/target/release/bundle/`.

## Avancé — ce que vous installez

L’application de bureau est l’un des trois binaires ; les deux autres sont fournis avec elle :

- **`hey-listen`** — la fenêtre, ainsi que le serveur MCP intégré à l’application lorsqu’il est activé.
- **`hey-listen-cli`** — le moteur de traitement par lots et l’entrée MCP stdio sans interface graphique.
- **`heylisten-mcp`** — une passerelle stdio vers le serveur MCP de l’application en cours d’exécution.

La [note de développement 007](../development/007_cli-gui-mcp-separation.md) explique cette distinction. L’interface CLI et le pont (bridge) sont gérés par `npm run sidecar` ; une compilation à partir du code source les inclut donc également.

## Avec un agent

L'installation ne nécessite aucun appel MCP — mais une fois l'application ouverte, un agent la pilote. Ouvrez **AI** dans la barre d’outils et sélectionnez **MCP** pour associer un agent externe à l’application, ou sélectionnez **Agent** pour discuter avec l’agent intégré ([016](016_agent.md)) ; la section [Pilotage du moteur d’analyse](audio-analysis/SKILL.md) traite des deux interfaces externes (application en direct ou en mode headless) et explique par où commencer.
