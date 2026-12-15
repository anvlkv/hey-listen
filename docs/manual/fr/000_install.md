---
slug: 000-install
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 000 — Installer et compiler à partir du code source

**En bref.** Hey Listen est une application de bureau disponible pour macOS, Windows et Linux. Téléchargez le pack adapté à votre plateforme depuis GitHub Releases, ou compilez-la vous-même à partir du code source avec Rust et Node.js.

## Installer une version

1. Ouvrez la [dernière version](https://github.com/anvlkv/hey-listen/releases/latest).
2. Téléchargez le pack correspondant à votre plateforme dans la rubrique *Ressources* :

   | Plateforme | Offre groupée |
   | --- | --- |
   | macOS (Apple Silicon) | `.dmg`, `aarch64-apple-darwin` |
   | macOS (Intel) | `.dmg`, `x86_64-apple-darwin` |
   | Windows | `.msi` |
   | Linux | `.deb` ou `.AppImage` |

3. Installez-la — faites glisser l'application vers le dossier *Applications* sous macOS, lancez le programme d'installation sous Windows ou installez le paquet sous Linux — puis ouvrez-la.

Les versions pour macOS ne sont pas encore signées ni certifiées ; le premier lancement est donc bloqué par le message « Apple n'a pas pu vérifier que […] ne contient pas de logiciels malveillants susceptibles d'endommager votre Mac ». Ouvrez **Paramètres système → Confidentialité et sécurité**, autorisez l’application, puis relancez-la, comme indiqué dans les [instructions d’Apple](https://support.apple.com/en-gb/guide/mac-help/mh40616/mac).

Les versions installées se mettent à jour via **Aide → Vérifier les mises à jour…**, qui consulte le flux `latest.json` publié à chaque nouvelle version. Ce même menu permet d'installer l'outil en ligne de commande ([010](010_appearance_and_log.md)).

## Compiler à partir du code source

Conditions requises :

- Rust 1.90 ou version ultérieure
- Node.js 22.19 ou version ultérieure
- Linux uniquement : les en-têtes de développement de Tauri et du backend audio, à partir d'Ubuntu 24.04 ou d'une version plus récente :

```sh
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev libgtk-3-dev libglib2.0-dev \
  libayatana-appindicator3-dev librsvg2-dev patchelf pkg-config \
  libasound2-dev libpipewire-0.3-dev libspa-0.2-dev libclang-dev
```

Ensuite, depuis la racine du référentiel :

```sh
npm install
npm run sidecar        # stage the CLI and MCP sidecars — once per checkout
npm run tauri dev      # run the app
npm run tauri build    # write a release bundle
```

`npm run sidecar` doit être exécuté avant **n'importe quelle** commande `cargo`, car Tauri résout `bundle.externalBin` à chaque appel de cargo, et pas seulement lors de `tauri build`. Le bundle finalisé est placé dans `src-tauri/target/release/bundle/`.

## Options avancées — ce que vous installez

L'application de bureau est l'un des trois fichiers binaires ; les deux autres sont fournis avec elle :

- **`hey-listen`** — la fenêtre et le serveur MCP intégré à l'application lorsqu'il est activé.
- **`hey-listen-cli`** — le moteur de traitement par lots et l'entrée MCP « headless » via stdio.
- **`heylisten-mcp`** — une passerelle stdio vers le serveur MCP de l'application en cours d'exécution.

La [note de développement 007](../development/007_cli-gui-mcp-separation.md) explique cette séparation. L'interface CLI et le pont sont intégrés dans `npm run sidecar` ; ils sont donc également inclus dans une compilation source.

## Avec un agent

L'installation ne nécessite aucun appel MCP — mais une fois l'application ouverte, c'est un agent qui la pilote. Activez le MCP dans la fenêtre contextuelle de l'agent, puis associez l'agent à l'application ; la section [Pilotage du moteur d'analyse](audio-analysis/SKILL.md) couvre les deux cas de figure (application en direct ou sans interface utilisateur) et explique par où commencer.
