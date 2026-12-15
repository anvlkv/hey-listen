---
slug: 002-sources
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 002 — Ouvrir, enregistrer ou synthétiser une source

**En bref.** Un projet ne comporte qu'une seule source, et tout ce que vous mesurez, filtrez ou annotez lui appartient. Sélectionnez-la dans la barre **Sources** : un fichier, une entrée en direct ou un rendu de synthétiseur. Une nouvelle source remplace l'ancienne ; l'application vous demande d'abord si vous avez des modifications non enregistrées.

![La barre « Sources », avec le fichier chargé et la manière dont il sera enregistré](../assets/002-sources.png)

## Ouvrir un fichier

1. **Sources** — l'onglet épinglé en bas de la barre d'activité, ou le bouton **Remplacer la source** dans la chronologie dès qu'une source existe.
2. Sélectionnez **Fichier audio**, puis le bouton « Dossier », et choisissez un enregistrement.
3. Choisissez l'emplacement où le fichier audio doit être enregistré (ci-dessous), puis cliquez sur **Ouvrir**. Hey Listen le décode et l'affiche sur la timeline.

La barre d'outils affiche les informations relatives au fichier chargé : nom, format, fréquence d'échantillonnage, nombre de canaux, ainsi que la manière dont il sera enregistré. L'ouverture ou l'enregistrement d'une nouvelle source **remplace** la source actuelle ; la source précédente n'est pas conservée.

### Là où réside le son

| Choix | Ce que cela signifie |
| --- | --- |
| **Intégré** | Les échantillons sont enregistrés dans le fichier de projet. Le projet est autonome. |
| **Lien** | Le projet pointe vers le fichier audio. Conservez les deux ensemble ; s'ils se trouvent dans le même dossier, le chemin d'accès est stocké de manière relative. |
| **Lien actif** | Comme indiqué, la chronologie se recharge à chaque modification du fichier ; ainsi, une réexportation s'effectue sans qu'il soit nécessaire de rouvrir quoi que ce soit. |

Votre dernier choix est mémorisé pour le fichier suivant. Une source déjà intégrée ne peut être liée qu'en la remplaçant, car l'audio en mémoire ne peut pas correspondre à un fichier présent sur le disque. La barre d'outils l'indique clairement, plutôt que de masquer cette option.

![Le sélecteur de stockage : le seul endroit où un nouveau fichier devient un lien](../assets/002-storage.png)

Un projet lié dont le fichier a disparu s'ouvre tout de même, avec une timeline vide et une boîte de dialogue permettant de **localiser à nouveau le fichier**. Lorsque l'on enregistre un lien qui ne peut pas être résolu, le logiciel propose d'intégrer le fichier audio encore présent en mémoire, plutôt que de créer un projet qui ne pourrait pas être rouvert.

## Enregistrer une entrée en direct

Sélectionnez **Microphone**, **Audio système**, **Application** ou **Micro + système**. Configurez le périphérique (ou l'application), le **Gain** d'entrée, puis surveillez l'indicateur de **niveau**. Ensuite :

- **Démarrer dans** retarde le début de l'enregistrement ; **Arrêter après** y met automatiquement fin (`0` = jusqu'à ce que vous l'arrêtiez).
- **Enregistrement** : lance l'enregistrement ; **Pause** et **Reprendre** : mettent en pause et reprennent l'enregistrement ; **Arrêt** : met fin à l'enregistrement.

Ce que vous avez capturé devient la source. Tant qu'une capture est en cours, la barre « Sources » reste ouverte — c'est là que se trouve son bouton « Stop ».

## Rendu d'un synthé

Ouvrez le graphique **Synth** dans Workbench et créez le patch. Ensuite, dans « Sources », sélectionnez **Synth (graphique)** :

- **Durée** : permet de définir la durée du rendu en secondes (jusqu'à 60).
- **Render** génère le fichier source, exactement comme le ferait un enregistrement.
- Le **rendu en direct** s'actualise automatiquement au fur et à mesure que les modifications apportées au graphique sont prises en compte ; ainsi, la fenêtre d'analyse, les annotations et les graphiques ouverts conservent leur position. Le rendu en direct est limité à 10 secondes ; pour toute durée supérieure, utilisez l'option « Rendu unique ».

![Une source de synthé rendue sur la timeline](../assets/002-synth.png)

## Avancé — détails sur le stockage et la capture

- Le changement de stockage est immédiat pour les liens « linked » ↔ « live ». Un lien manquant est signalé dans le rail et au moment de l'enregistrement, jamais de manière silencieuse.
- Si une capture ne démarre pas, la raison s'affiche dans la barre ; la source précédente reste inchangée.
- Lorsque vous ouvrez un fichier depuis votre système d'exploitation (en double-cliquant dessus ou en le faisant glisser dans la fenêtre), un **nouveau projet** est créé avec ce fichier comme source ; en revanche, si vous faites glisser un fichier `.heyl`, celui-ci s'ouvre directement en tant que projet.
- Il n'existe pas de raccourci pour la source. Le remplacement de la source entraîne la création d'un nouvel historique d'annulation (voir [Conserver, annuler et extraire les données](009_projects.md)).

## Avec un agent

Sauf indication contraire, tous ces modèles sont de type « app-and-headless » :

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` indique la forme de la source chargée, ce qui permet à un agent de vérifier que le fichier audio qu'il pense avoir ouvert correspond bien à celui qui se trouve réellement là.

## Depuis la ligne de commande

L'interface en ligne de commande (CLI) génère un graphe de synthèse et peut créer un projet à partir de l'un ou l'autre de ces types de sources :

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

La capture en direct nécessite une fenêtre, un périphérique et une personne ; c'est pourquoi la CLI n'effectue pas d'enregistrement.

Suivant : [Placer la question dans la chronologie](003_timeline.md)
