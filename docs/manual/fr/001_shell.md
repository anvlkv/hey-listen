---
slug: 001-shell
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 001 — Découvrez comment vous repérer dans la fenêtre

**En bref.** Un enregistrement, un écran. Les régions restent fixes ; vous les apprenez donc une seule fois, puis vous accédez directement à la partie qui vous intéresse. Seul le Workbench est organisé en onglets.

![La fenêtre entière, avec le spectrogramme de la fenêtre encadrée ouverte](../assets/001-shell.png)

## Lisez la fenêtre, région par région

1. **Barre d’outils** (en haut). Le nom du projet et ses flèches « Précédent »/« Suivant », les paramètres d’analyse partagés, l’aperçu de la sortie (gain, niveau, périphérique), « Apparence », MCP et le bouton de basculement « Annotations ».
2. **Barre d’activités** (à l’extrême gauche). Un onglet par section d’analyse — *Domaine temporel*, *Spectral*, *Hauteur / mélodie*, *Rythme / tempo*, *Intensité sonore*, *Perception* — puis *Graphiques*. Les onglets **Sources** et **Exporter** sont épinglés en bas.
3. **Encadré**. Le contenu de l’activité sélectionnée : les entrées d’outils consultables, les éditeurs de graphiques, les contrôles de source ou l’exportation audio.
4. **Workbench** (au centre). La zone la plus grande. Les analyseurs et les éditeurs de graphiques s’ouvrent ici sous forme d’onglets, et uniquement ici.
5. **Annotations** (à droite). Les notes associées à ce projet. Réduisez-les depuis la barre d’outils.
6. **Ligne de temps** (en bas). La forme d’onde, la fenêtre d’analyse et les commandes de transport. Elle reste affichée dès le début, avec un espace réservé jusqu’à l’arrivée d’une source.

Le fait de sélectionner l’onglet de la barre d’activités qui est déjà affiché **réduit** la barre latérale et attribue sa largeur au Workbench. « Sources » et « Export » sont des vues de la barre latérale, et non des zones distinctes : elles occupent l’emplacement où se trouverait la liste des analyseurs.

Si vous ne devez retenir qu’une seule chose : la **fenêtre d’analyse** sur la Timeline détermine ce que chaque outil ouvert mesure. [Formuler la question sur la Timeline](003_timeline.md) consiste à en choisir une.

## Avancé — mise en page et touches

- Faites glisser les séparateurs pour redimensionner. Chaque zone conserve une taille minimale, de sorte que la Timeline ne puisse jamais être entièrement déplacée hors de l’écran.
- Rouvrez, réorganisez, divisez, fusionnez ou détachez un onglet de sa barre d’onglets. Un analyseur détaché reste la même vue du même projet.
- **Onglets (n)**, en haut à droite du Workbench, répertorie tous les onglets et permet d’y effectuer une recherche, ce qui est bien plus pratique que de chercher un titre tronqué.
- Cliquez avec le bouton droit sur un onglet pour accéder à ses actions : *Comparer avec…*, *Afficher dans une fenêtre séparée*, les exportations et *Fermer l’onglet*.
- Un petit point sur l’onglet d’une activité indique que la recherche en cours a trouvé des correspondances dans une section que vous n’êtes pas en train de consulter.

| Clé | Fait-il |
| --- | --- |
| `F6` / `Shift+F6` | Déplacez le focus vers la région suivante / précédente |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Onglet suivant / précédent du Workbench |
| `Cmd/Ctrl+1` … `9` | Activez cet onglet « Workbench » |
| `Cmd/Ctrl+K` | Palette de commandes : exécutez n’importe quelle commande ou ouvrez n’importe quel outil |
| `?` | Raccourcis clavier, y compris les touches fixes du menu natif |
| `Cmd/Ctrl+Shift+F` | Mettez en avant le champ de recherche de la barre latérale |

## Avec un agent

Un agent se connecte via le MCP ou fonctionne à partir de la barre de chat intégrée à l’application. Ouvrez **AI** dans la barre d’outils et choisissez l’un des trois états suivants : **Désactivé**, **MCP** ou **Agent**. **MCP** affiche le point de terminaison en temps réel et le JSON `mcpServers` copiable ; dirigez votre client vers `heylisten-mcp` (la passerelle vers l’application en cours d’exécution) ou vers `hey-listen-cli --mcp` (un serveur sans interface graphique). **Suivre cette fenêtre** détermine si une session pontée pilote cette fenêtre : activé, l’interface utilisateur suit chaque appel ; désactivé, la session s’exécute de manière détachée et n’interagit jamais avec le projet chargé. **Agent** active l’agent intégré — ses paramètres, les volets **Chat** et **Historique**, ainsi que le bac à sable de l’espace de travail — décrits dans [016](016_agent.md).

Un agent voit le même projet, et non une copie de celui-ci. `get_state` indique la source, la fenêtre d’analyse, les paramètres partagés, les outils ouverts, ainsi que le nom et le chemin d’accès du projet, ce qui lui permet de s’orienter avant d’effectuer la moindre modification.

`open_tool` ouvre ou met en surbrillance un onglet. Sur le « bridge », cette commande permet également de **diviser** le Workbench, afin que plusieurs résultats puissent être affichés côte à côte plutôt qu’empilés :

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` en ferme une ; `list_projects` et `open_project_window` fonctionnent d’une fenêtre à l’autre.

## Depuis la ligne de commande

Il n’y a pas de fenêtre sans interface graphique, il n’y a donc pas de mise en page à gérer. Utilisez l’interface en ligne de commande (CLI) pour rechercher des noms et automatiser les opérations sur les fichiers :

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Un projet créé avec `--open-tool` rétablit ces onglets lorsque l’application ouvre le fichier, ce qui est ce qui se rapproche le plus, dans un script, de la configuration du Workbench.

Suivant : [Ouvrir, enregistrer ou synthétiser une source](002_sources.md)
