---
slug: 001-shell
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 001 — Découvrez comment utiliser cette fenêtre

**En bref.** Un enregistrement, un écran. Les zones restent fixes : vous les mémorisez une fois pour toutes, puis vous passez directement à la partie qui vous intéresse. Seul le Workbench est organisé en onglets.

![La fenêtre dans son intégralité, avec le spectrogramme de la fenêtre encadrée ouvert](../assets/001-shell.png)

## Lire la fenêtre, région par région

1. **Barre d'outils** (en haut). Le nom du projet et ses flèches « Précédent » et « Suivant », les paramètres d'analyse partagés, l'aperçu du résultat (gain, niveau, périphérique), « Apparence », « MCP » et le bouton d'activation/désactivation des annotations.
2. **Barre d'activités** (à l'extrême gauche). Un onglet par section d'analyse — *Domaine temporel*, *Spectral*, *Hauteur / mélodie*, *Rythme / tempo*, *Intensité sonore*, *Perception* — puis *Graphiques*. Les onglets **Sources** et **Exporter** sont épinglés en bas.
3. **Encadré**. Contenu de l'activité sélectionnée : entrées de l'outil de recherche, éditeurs de graphiques, contrôles de source ou exportation audio.
4. **Workbench** (au centre). C'est la zone la plus grande. C'est ici, et uniquement ici, que s'ouvrent les analyseurs et les éditeurs de graphiques sous forme d'onglets.
5. **Annotations** (à droite). Les notes associées à ce projet. Vous pouvez les masquer depuis la barre d'outils.
6. **Ligne de temps** (en bas). La forme d'onde, la fenêtre d'analyse et le transport. Elle reste affichée dès le début, avec un espace réservé jusqu'à l'arrivée d'une source.

Lorsque vous sélectionnez l'onglet de la barre d'activités qui est déjà affiché, la barre latérale **se replie** et cède sa largeur à l'espace de travail. Les onglets « Sources » et « Export » sont des vues de la barre latérale, et non des zones distinctes : ils occupent l'emplacement où se trouverait normalement la liste des analyseurs.

Si vous ne devez retenir qu'une seule chose, c'est que la **fenêtre d'analyse** de la Timeline détermine ce que mesure chaque outil ouvert. [Formuler la question sur la Timeline](003_timeline.md) consiste à en choisir une.

## Avancé — mise en page et touches

- Faites glisser les séparateurs pour redimensionner. Chaque zone conserve une taille minimale, ce qui empêche de faire glisser la timeline hors de l'écran.
- Rouvrir, réorganiser, diviser, fusionner ou détacher un onglet de sa barre d'onglets. Un analyseur détaché reste la même vue du même projet.
- **Onglets (n)**, en haut à droite de Workbench, répertorie tous les onglets et effectue une recherche parmi eux, ce qui évite d'avoir à chercher un titre tronqué.
- Cliquez avec le bouton droit sur un onglet pour accéder à ses options : *Comparer avec…*, *Afficher dans une fenêtre séparée*, les options d'exportation et *Fermer l'onglet*.
- Une petit point sur un onglet d'activité indique que la recherche en cours a donné des résultats dans une section que vous n'êtes pas en train de consulter.

| Clé | Est-ce que |
| --- | --- |
| `F6` / `Shift+F6` | Déplacer le curseur vers la région suivante / précédente |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Suivant / Précédent : onglet « Workbench » |
| `Cmd/Ctrl+1` … `9` | Activez l'onglet « Workbench » |
| `Cmd/Ctrl+K` | Palette de commandes : exécutez n'importe quelle commande ou ouvrez n'importe quel outil |
| `?` | Raccourcis clavier, y compris les touches fixes du menu natif |
| `Cmd/Ctrl+Shift+F` | Mettre en avant le champ de recherche de la barre latérale |

## Avec un agent

Un agent se connecte via le protocole MCP (Model Context Protocol). Ouvrez **MCP** dans la barre d'outils et activez-le en le réglant sur **Enabled** ; la fenêtre contextuelle affiche le point de terminaison actif et affiche le JSON `mcpServers`. Orientez votre client vers `heylisten-mcp` (la passerelle vers l’application en cours d’exécution) ou vers `hey-listen-cli --mcp` (un serveur sans interface graphique). L’option **Suivre les actions de l’agent** détermine si une session via le pont pilote cette fenêtre : si elle est activée, l’interface utilisateur suit chaque appel ; si elle est désactivée, la session s’exécute de manière détachée et n’interagit jamais avec le projet chargé.

Un agent voit le projet tel quel, et non une copie de celui-ci. `get_state` lui indique la source, la fenêtre d'analyse, les paramètres partagés, les outils ouverts, ainsi que le nom et le chemin d'accès du projet, afin qu'il puisse s'orienter avant d'effectuer la moindre modification.

`open_tool` ouvre un onglet ou y place le focus. Sur le « bridge », cette commande permet également de **diviser** le Workbench, ce qui permet d'afficher plusieurs résultats côte à côte plutôt qu'empilés :

```text
open_tool { tool: "spectrogram" }
open_tool { tool: "spectrum",   position: { direction: "right" } }
open_tool { tool: "spectralCentroid", position: { referenceGroup: "spectrogram", direction: "below" } }
```

`close_tool` ferme une fenêtre ; `list_projects` et `open_project_window` agissent sur toutes les fenêtres.

## Depuis la ligne de commande

Il n'y a pas d'interface graphique, il n'y a donc pas de mise en page à gérer. Utilisez l'interface en ligne de commande (CLI) pour rechercher des noms et automatiser les opérations sur les fichiers :

```sh
hey-listen-cli analyzers          # every analyzer id, section and one-line description
hey-listen-cli nodes              # every filter/synth node kind a DOT graph may use
hey-listen-cli project --help     # build a .heyl (including which tabs it reopens with)
```

Un projet créé avec `--open-tool` rétablit ces onglets lorsque l'application ouvre le fichier ; c'est ce qui se rapproche le plus, dans un script, de la configuration de Workbench.

Suivant : [Ouvrir, enregistrer ou synthétiser une source](002_sources.md)
