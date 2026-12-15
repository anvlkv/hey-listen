---
slug: 004-graphs
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 004 — Façonner le son

**En bref.** Deux éditeurs de graphiques modifient le signal audio : **Filter** traite le signal source avant qu'il ne soit analysé par un analyseur, tandis que **Synth** génère son propre signal source. Tous deux sont constitués des mêmes nœuds et partagent le même format de texte.

![Une chaîne de filtres : entrée, modelage du son, espace et limiteur](../assets/004-filter.png)

## Construire une chaîne

1. Ouvrez **Graphs** dans la barre d'activités, puis sélectionnez **Filter** ou **Synth**.
2. Ajouter un nœud : recherchez-le dans la palette, puis cliquez dessus ou faites-le glisser sur le canevas. Si vous déposez un nœud **sur un fil**, celui-ci s'insère entre les deux nœuds.
3. Reliez les nœuds en faisant glisser un nœud d'un port étiqueté à un autre. Les ports incompatibles sont refusés et ne sont pas connectés.
4. Modifiez les paramètres d'un nœud dans sa fiche. Son menu contextuel permet de réinitialiser le nœud.
5. Appuyez sur **Mise en page** si le graphique s'est décalé ; la zone d'affichage s'adapte automatiquement au résultat.

![La palette, où l'on peut rechercher tous les types de nœuds](../assets/004-palette.png)

Pour écouter et mesurer le signal filtré, activez l'option **Filtre** dans la barre d'outils de la timeline. Tant que cette option est activée, tous les analyseurs, l'aperçu et la forme d'onde affichent le signal traité ; c'est en comparant les deux formes d'onde que vous pouvez vérifier le résultat obtenu.

Pour un synthé, le graphique ne constitue qu'une recette : ouvrez **Sources**, sélectionnez **Synth (graph)**, définissez la **Longueur**, puis cliquez sur **Render**. Voir [Ouvrir, enregistrer ou synthétiser une source](002_sources.md).

## Imbriquer un sous-système

Un graphe peut en imbriquer un autre. Le nœud imbriqué s'affiche sous forme de vignette ; ouvrez-le dans un onglet séparé pour le modifier, et le graphe parent se mettra à jour au fur et à mesure. Utilisez un sous-système lorsqu'une chaîne doit s'intégrer à une autre — un envoi de réverbération, une voix de batterie, un étage de son partagé — plutôt que de copier ses nœuds dans chaque patch.

![Un sous-système imbriqué avec une prise de mesure « snoop »](../assets/004-subsystem.png)

## Avancé — sorties, tableaux et DOT

- **Plusieurs sorties.** Reliez chaque branche à son propre nœud `Output`. Chaque sortie constitue un canal distinct, représenté par une voie séparée ; ainsi, un filtre peut afficher, par exemple, trois bandes côte à côte. Les nœuds `Input` du graphe déterminent le canal *source* que chaque branche lit.
- **Snoop.** Ajoutez un nœud `snoop` pour intercepter un signal et observer son niveau en temps réel pendant que vous ajustez le graphique.
- **Tableaux.** Les nœuds de tableau (tables d'ondes, séquences de notes) conservent leurs lignes dans le graphe et sont modifiés ou importés dans leur propre onglet.
- **Sa propre fenêtre.** Cliquez avec le bouton droit sur l'onglet du graphique et sélectionnez **Afficher dans une fenêtre séparée** pour modifier le graphique dans une zone de travail plus grande, à côté du Workbench. Le graphique est identique aux deux endroits.
- **Le format est le texte.** La fonction **Exporter** génère un fichier DOT ; la fonction **Importer** le lit. Le même texte pilote à la fois l'interface CLI et un agent ; ainsi, un correctif peut quitter l'application et y revenir sans modification — y compris les systèmes imbriqués et les tables qu'ils contiennent.

| Clé | Est-ce que |
| --- | --- |
| `Cmd/Ctrl+Enter` | Afficher le synthétiseur à partir d'un onglet du graphique |

Les fonctions « Annuler » et « Refaire » s'appliquent à une modification apportée au graphique ainsi qu'au reste du projet ; voir [Conserver, annuler et extraire les données](009_projects.md).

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

Une chaîne DOT correspond à la forme canonique dans les deux sens : lecture d'un graphe, modification du texte, renvoi de celui-ci. Les valeurs `list_nodes` et `get_node` proviennent de la même table que celle lue par l'analyseur et l'éditeur ; ainsi, le nom de port vu par un agent est le nom de port accepté par l'application.

## Depuis la ligne de commande

```sh
hey-listen-cli nodes                        # every node kind
hey-listen-cli nodes reverb                 # its params and a ready DOT skeleton
hey-listen-cli synth pad.dot --seconds 8    # render a synth graph
hey-listen-cli analyze song.wav --filter chain.dot -t spectrum --summary
hey-listen-cli project out.heyl --source song.wav --filter chain.dot
```

`--filter` sur `analyze` et `synth` applique un graphe à cette exécution ; sur `project`, celui-ci est enregistré dans le fichier, avec son état (appliqué ou contourné).

Suivant : [Mesurer le contenu de la fenêtre](005_analyzers.md)
