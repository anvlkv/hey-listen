---
slug: 003-timeline
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 003 — Placer la question dans le contexte chronologique

**En résumé.** La chronologie contient l'intégralité de l'enregistrement. La **fenêtre d'analyse** correspond à la partie de cet enregistrement que chaque analyseur examine ; c'est donc là qu'une question vague (« où y a-t-il un changement ? ») devient une question précise (« que se passe-t-il entre 52,0 et 83,2 secondes ? »).

![La Timeline avec sa fenêtre et sa barre de canaux](../assets/003-timeline.png)

## Définir la fenêtre d'analyse

1. Faites glisser le curseur sur la courbe pour sélectionner une nouvelle fenêtre d'analyse, comme vous le feriez pour sélectionner du texte.
2. Faites glisser l'un des bords pour l'ajuster.
3. Vous pouvez également saisir des chiffres précis : le bouton en forme de crayon situé à côté de l'affichage permet d'ouvrir les champs *Début*, *Fin* et *Durée*. Les flèches situées à côté permettent de parcourir les fenêtres récentes vers l'avant ou vers l'arrière.
4. Relancez les analyses en cours : le fait de déplacer la fenêtre relance tous les analyseurs ouverts sur la nouvelle région. Les graphiques s'adaptent à celle-ci au lieu d'afficher une vue obsolète.
5. **Zoom sur la fenêtre** encadre la sélection ; **Afficher tout le contenu source** affiche l'intégralité du contenu.

![Les champs numériques d'une fenêtre que vous connaissez déjà](../assets/003-window.png)

Ces deux derniers outils sont différents : l'un modifie ce que vous *voyez*, l'autre modifie ce que vous *mesurez*. L'affichage situé au-dessus de la forme d'onde indique toujours à la fois la durée de la fenêtre et celle de la source, ce qui permet de ne jamais les confondre.

## Lire les voies

En audio multicanal, chaque canal dispose de sa propre piste, avec une barre permettant de sélectionner la piste que vous souhaitez écouter et analyser, ainsi qu'un mixage mono. La piste sélectionnée est mise en évidence.

Un graphe de filtrage peut générer plusieurs canaux de sortie (un nœud `Output` par canal). Pendant l’application du filtre, les voies sources restent en arrière-plan et chaque sortie est dessinée par-dessus dans la couleur filtrée, à raison d’une ligne de voie par sortie — `Output 1`, `Output 2`, … dans le rail. Chaque branche est visible, analysable et jouable côte à côte. Le choix du canal *source* lu par le graphe relève de ce dernier et est défini par les `Ch` (`-1` downmixes) de son nœud `Input`.

## Fonctions avancées — le menu, l'alignement et le zoom

Cliquez avec le bouton droit sur la forme d'onde pour accéder aux actions rapides : *Définir le début de la fenêtre ici*, *Définir la fin de la fenêtre ici*, *Ajouter une annotation ici*, *Fenêtre : source entière*, *Zoom sur la fenêtre*, *Tout afficher* et *Aligner sur la grille et les marqueurs*.

![Menu contextuel de la chronologie](../assets/003-menu.png)

La fonction **Alignement** est désactivée par défaut. Activez-la lorsque vous souhaitez qu'une poignée s'aligne sur la grille de la règle ou sur un repère plutôt que sous votre pointeur ; désactivez-la lorsque vous souhaitez obtenir exactement l'image vers laquelle vous avez fait glisser la poignée.

**Zoom et défilement.** Passez la souris sur la forme d'onde pour zoomer, et utilisez la barre située en bas pour faire un panoramique lorsque vous êtes en mode zoom. Le zoom et la fenêtre d'analyse sont indépendants : le zoom ne relance jamais un outil.

| Clé | Est-ce que |
| --- | --- |
| `←` / `→` | Déplacer la tête de lecture (1 % de la durée visible) ; `Shift` pour dix pas |
| `Alt+←` / `Alt+→` | Déplacer la tête de lecture d'une trame d'échantillon |
| `Home` / `End` | Positionner la tête de lecture au début / à la fin de la source |
| `[` / `]` | Définir le début et la fin de la fenêtre au niveau de la tête de lecture |
| `PageUp` / `PageDown` | Fenêtre d'analyse précédente / suivante |
| `Z` | Agrandir la vue sur la fenêtre d'analyse |
| `0` | Afficher l'intégralité du texte source |
| `=` / `-` | Zoomer / Dézoomer |

La chronologie indique ce qu'une commande au clavier a déclenché — l'heure et la fenêtre —, ce qui vous permet de cadrer une fenêtre sans avoir à surveiller les chiffres. Les touches de lecture et de boucle se trouvent dans [Écouter et contrôler au clavier](008_preview.md).

## Avec un agent

La fenêtre étant un argument à chaque appel, l'agent formule la question de manière explicite :

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` accepte également `start`/`end` pour un seul appel. Par défaut, ces valeurs sont répercutées dans le projet (la fenêtre à l'écran suit donc) ; passez `transient: true` pour mesurer une région sans modifier la fenêtre du projet. `get_state.window` indique la valeur actuelle.

## Depuis la ligne de commande

Les fenêtres constituent l'unité de travail de la CLI. Une fenêtre, ou une liste de fenêtres :

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Un fichier de fenêtre contient un `start,end[,tool,tool…]` par ligne, avec des commentaires `#` ; ainsi, un lot peut mesurer toutes les plages candidates en un seul passage. `compare` repose sur le même principe de chaque côté (`--a-start`, `--b-start`, …) plus `--overlap`, qui limite les deux côtés à leur intersection en temps absolu.

Suivant : [Façonner le son](004_graphs.md)
