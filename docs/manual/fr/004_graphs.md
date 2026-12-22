---
slug: 004-graphs
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 004 — Façonnez le son

**En bref.** Deux éditeurs de graphes modifient le signal audio : **Filter** traite le signal source avant qu’aucun analyseur ne le perçoive, et **Synth** génère son propre signal source. Tous deux sont constitués des mêmes nœuds et partagent le même format de texte.

![Une chaîne de filtres : entrée, mise en forme de la tonalité, espace et limiteur](../assets/004-filter.png)

## Construire une chaîne

1. Ouvrez **Graphs** dans la barre d’activités et sélectionnez **Filter** ou **Synth**.
2. Ajouter un nœud : recherchez-le dans la palette, puis cliquez dessus ou faites-le glisser sur le canevas. Déposer un nœud **sur un fil** l’insère entre les deux nœuds.
3. Reliez les nœuds en les faisant glisser d’un port étiqueté à un autre. Les ports incompatibles sont refusés plutôt que connectés.
4. Réglez les paramètres d’un nœud sur sa fiche. Son menu contextuel permet de réinitialiser le nœud.
5. Appuyez sur **Mise en page** si le graphique s’est décalé ; la zone de travail s’adapte automatiquement au résultat.

![La palette, où chaque type de nœud est consultable](../assets/004-palette.png)

Pour écouter et mesurer le signal filtré, activez **Filter** dans la barre d’outils de la timeline. Tant qu’il est activé, tous les analyseurs, l’aperçu et la forme d’onde lisent le signal traité ; c’est en comparant les deux formes d’onde que vous vérifiez l’effet produit par le graphique.

Pour un synthétiseur, le graphe n’est qu’une recette : ouvrez **Sources**, choisissez **Synth (graphe)**, définissez la **Longueur**, puis cliquez sur **Rendu**. Voir [Ouvrir, enregistrer ou synthétiser une source](002_sources.md).

## Imbriquez un sous-système

Un graphe peut en imbriquer un autre. Le nœud imbriqué affiche une vignette ; ouvrez-le dans son propre onglet pour le modifier, et le nœud parent se met à jour au fur et à mesure. Utilisez un sous-système lorsqu’une chaîne doit s’intégrer à une autre — un envoi de réverbération, une voix de batterie, un étage de son partagé — plutôt que de copier ses nœuds dans chaque patch.

![Un sous-système imbriqué avec un point de dérivation « snoop »](../assets/004-subsystem.png)

## Avancé — sorties, tableaux et DOT

- **Plusieurs sorties.** Reliez chaque branche à son propre nœud `Output`. Chaque sortie constitue un canal distinct, représenté par une voie séparée ; ainsi, un filtre peut afficher, par exemple, trois bandes côte à côte. Les nœuds `Input` du graphe déterminent le canal *source* que chaque branche lit.
- **Snoop.** Ajoutez un nœud `snoop` pour intercepter un signal et observer son niveau en temps réel pendant que vous ajustez le graphe.
- **Tableaux.** Les nœuds de tableau (tables d’ondes, séquences de notes) comportent leurs lignes dans le graphe et sont modifiés ou importés dans leur propre onglet.
- **Sa propre fenêtre.** Cliquez avec le bouton droit sur l’onglet du graphe et choisissez **« Afficher dans une fenêtre séparée »** pour modifier un grand canevas à côté du Workbench. Il s’agit du même graphe aux deux endroits.
- **Le texte comme format.** **Export** génère un fichier DOT ; **Import** en lit un. Le même texte pilote l’interface CLI et un agent ; ainsi, un patch peut quitter l’application et y revenir sans modification — y compris les systèmes imbriqués et les tableaux qu’ils contiennent.

| Clé | Est-ce que |
| --- | --- |
| `Cmd/Ctrl+Enter` | Affichez le synthé à partir d’un onglet de graphe |

Les fonctions « Annuler » et « Rétablir » s’appliquent à une modification du graphe ainsi qu’au reste du projet ; voir [Conserver, annuler et extraire les données](009_projects.md).

## Avec un agent

```text
get_graph         { graph: "filter" }          # canonical DOT, plus the editor layout
set_filter_graph  { graph: "digraph { … }", enabled: true }
get_graph         { graph: "synth" }
set_synth_graph   { graph }                     # app only
render_synth      { graph, seconds: 8 }         # render and adopt as the source
list_nodes        { }                           # kinds, ports, parameter ranges
get_node          { kind: "reverb" }            # a DOT skeleton at default values
```

Une chaîne DOT constitue la forme canonique dans les deux sens : lire un graphe, modifier le texte, le renvoyer. `list_nodes` et `get_node` proviennent du même tableau que le parseur et l’éditeur lisent ; ainsi, un nom de port vu par un agent est un nom de port accepté par l’application.

## Depuis la ligne de commande

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` sur `analyze` et `synth` applique un graphe pour cette exécution ; sur `project`, il est enregistré dans le fichier, avec son état (appliqué ou contourné).

Suivant : [Mesurer le contenu de la fenêtre](005_analyzers.md)
