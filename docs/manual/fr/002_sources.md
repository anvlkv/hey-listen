---
slug: 002-sources
locale: fr
sourceCommit: 58098e1
status: machine-translated
---

# 002 — Ouvrez, enregistrez ou synthétisez une source

**En bref.** Un projet comporte exactement une source, et tout ce que vous mesurez, filtrez ou annotez lui appartient. Sélectionnez-la dans la barre **Sources** : un fichier, une entrée en temps réel ou un rendu de synthétiseur. Une nouvelle source remplace l’ancienne ; l’application vous demande d’abord si vous avez du travail non enregistré.

![Le volet Sources, avec le fichier chargé et la manière dont une sauvegarde le stockera](../assets/002-sources.png)

## Ouvrez un fichier

1. Ouvrez **Sources** — l’onglet épinglé au bas de la barre d’activité, ou le bouton **Remplacer la source** sur la Timeline dès qu’une source existe.
2. Sélectionnez **Fichier audio**, puis le bouton du dossier, et choisissez un enregistrement.
3. Choisissez l’emplacement où l’audio doit être placé (ci-dessous), puis **Ouvrir**. Hey Listen le décode et le trace sur la timeline.

Le volet affiche les informations relatives à la source chargée : nom, format, fréquence d’échantillonnage, canaux, ainsi que la manière dont elle sera enregistrée. L’ouverture ou l’enregistrement d’une nouvelle source **remplace** celle en cours ; la source précédente n’est pas conservée.

### Où se trouve l’audio

| Choix | Ce que cela signifie |
| --- | --- |
| **Intégré** | Les échantillons sont enregistrés dans le fichier de projet. Le projet est autonome. |
| **Liens** | Le projet pointe vers le fichier audio. Conservez les deux ensemble ; dans le même dossier, le chemin d’accès est stocké de manière relative. |
| **Lien actif** | Tout comme pour les liens, la chronologie se recharge à chaque modification du fichier — ainsi, une réexportation s’effectue sans qu’il soit nécessaire de rouvrir quoi que ce soit. |

Votre dernier choix est mémorisé pour le fichier suivant. Une source déjà intégrée ne peut être liée qu’en la remplaçant, car l’audio en mémoire ne peut pas faire correspondre à un fichier sur le disque. Le volet l’indique clairement plutôt que de masquer cette option.

![Le sélecteur de stockage : le seul endroit où un nouveau fichier devient un lien](../assets/002-storage.png)

Un projet lié dont le fichier a disparu s’ouvre tout de même, avec une timeline vide et une boîte de dialogue permettant de **retrouver le fichier**. L’enregistrement d’un lien qui ne peut être résolu propose d’intégrer l’audio encore présent en mémoire, au lieu d’enregistrer un projet qui ne pourrait pas être rouvert.

## Enregistrez une entrée en direct

Sélectionnez **Microphone**, **Audio système**, **Application** ou **Micro + système**. Définissez le périphérique (ou l’application), le **Gain** d’entrée, puis surveillez le vumètre **Niveau**. Ensuite :

- **Démarrer à** retarde l’enregistrement ; **S’arrêter après** y met fin automatiquement (`0` = jusqu’à ce que vous vous arrêtiez).
- **Enregistrer** lance l’enregistrement, **Pause** et **Reprendre** suspendent et poursuivent l’enregistrement, **Arrêter** met fin à la prise.

Ce que vous avez capturé devient la source. Tant qu’une capture est en cours, le volet Sources reste ouvert — c’est là que se trouve son bouton Arrêter.

## Rendu d’un synthétiseur

Ouvrez le graphe **Synth** dans le Workbench et compilez le patch. Ensuite, dans Sources, choisissez **Synth (graphe)** :

- **Durée** définit le nombre de secondes de rendu (jusqu’à 60).
- **Render** crée la source, exactement comme le ferait un enregistrement.
- Le **Live** se réaffiche à la volée à mesure que les modifications du graphe sont prises en compte, de sorte que la fenêtre d’analyse, les annotations et les graphiques ouverts conservent leurs positions. Les affichages en direct sont limités à 10 s ; utilisez « Render once » pour toute durée supérieure.

![Une source de synthétiseur rendue sur la timeline](../assets/002-synth.png)

## Avancé — détails sur le stockage et la capture

- Le changement de stockage est immédiat pour les liens ↔ actifs. Un lien manquant est signalé dans la barre latérale et au moment de l’enregistrement, jamais de manière silencieuse.
- Si une capture ne parvient pas à démarrer, la raison s’affiche dans le volet ; la source précédente reste inchangée.
- L’ouverture d’un fichier depuis votre système d’exploitation (double-clic ou glisser-déposer dans la fenêtre) lance un **nouveau projet** avec ce fichier comme source ; un `.heyl` glissé-déposé s’ouvre quant à lui en tant que projet.
- Il n’existe pas de raccourci pour la source. Le remplacement de la source lance un nouvel historique d’annulation (voir [Conserver, annuler et extraire les données](009_projects.md)).

## Avec un agent

Sauf indication contraire, toutes ces opérations s’effectuent via l’application et en mode « headless » :

```text
open_audio_file { path, storage: "embedded" | "linked" | "liveLink", replace: true }
render_synth    { graph: "digraph { … }", seconds: 8, replace: true }
set_synth_graph { graph }                    # app only: fills the synth editor
start_capture   { kind: "mic" | "system" | "process" | "mix", deviceId, gain }
stop_capture    { }
list_input_devices { }   list_processes { }   list_output_devices { }
close_source    { }                          # clears the timeline
```

`get_state` indique la structure de la source chargée, ce qui permet à un agent de vérifier que le fichier audio qu’il pense avoir ouvert correspond bien à celui qui est effectivement présent.

## Depuis la ligne de commande

L’interface en ligne de commande (CLI) génère un graphe de synthèse et peut créer un projet à partir de l’un ou l’autre type de source :

```sh
# Render a DOT synth graph for 8 s and analyze the result
hey-listen-cli synth pad.dot --seconds 8 -t spectrum --summary

# Build a .heyl from an audio file, linking (not embedding) the audio
hey-listen-cli project song.heyl --source music.wav --storage linked --name "Song"

# …or from a synth graph
hey-listen-cli project pad.heyl --synth pad.dot --seconds 8 --open-tool spectrogram
```

La capture en direct nécessite une fenêtre, un périphérique et une personne ; par conséquent, la CLI n’effectue pas d’enregistrement.

Suivant : [Formuler la question sur la timeline](003_timeline.md)
