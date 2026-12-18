---
slug: 003-timeline
locale: fr
sourceCommit: 58098e1
status: machine-translated
---

# 003 — Formulez la question relative à la chronologie

**En résumé.** La chronologie contient l’intégralité de l’enregistrement. La **fenêtre d’analyse** est la partie de celle-ci que chaque analyseur mesure ; c’est donc là qu’une question vague (« où cela change-t-il ? ») devient une question précise (« que se passe-t-il entre 52,0 et 83,2 secondes ? »).

![La chronologie avec sa fenêtre et sa barre de canaux](../assets/003-timeline.png)

## Définissez la fenêtre d’analyse

1. Faites glisser votre curseur sur la forme d'onde pour sélectionner une nouvelle fenêtre d'analyse, de la même manière que vous sélectionnez du texte.
2. Faites glisser l’un des bords pour l’ajuster.
3. Ou saisissez des chiffres exacts : le bouton en forme de crayon situé à côté de l’affichage ouvre les champs *Début*, *Fin* et *Durée*. Les flèches situées à côté permettent de parcourir les fenêtres récentes vers l’avant ou vers l’arrière.
4. Relancez ce que vous avez ouvert : le déplacement de la fenêtre relance tous les analyseurs ouverts sur la nouvelle région. Les graphiques s’adaptent à celle-ci au lieu d’afficher une vue obsolète.
5. **Le zoom sur la fenêtre** encadre la sélection ; **l’affichage de l’intégralité de la source** affiche tout.

![Les champs numériques de la fenêtre, pour une fenêtre que vous connaissez déjà](../assets/003-window.png)

Ces deux derniers outils sont différents : l’un modifie ce que vous *voyez*, l’autre modifie ce que vous *mesurez*. L’affichage au-dessus de la forme d’onde indique toujours à la fois la fenêtre et la durée de la source, ce qui permet de ne jamais les confondre.

## Lisez les voies

Dans le cas d’un enregistrement audio multicanal, chaque canal dispose de sa propre piste, avec une barre permettant de sélectionner la piste que vous écoutez et analysez, ainsi qu’un mixage mono. La piste sélectionnée est mise en évidence.

Un graphe de filtrage peut produire plusieurs canaux de sortie (un nœud `Output` pour chacun). Lorsque le filtre est appliqué, les voies sources restent en arrière-plan et chaque sortie est tracée par-dessus dans la couleur filtrée, à raison d’une ligne de voie par sortie — `Output 1`, `Output 2`, … dans le rail. Chaque branche est visible, analysable et jouable côte à côte. Le choix du canal *source* lu par le graphe relève de la seule décision de ce dernier, défini par les `Ch` (`-1` downmixes) de son nœud `Input`.

## Avancé — le menu, l’alignement et le zoom

Cliquez avec le bouton droit de la souris sur la forme d'onde pour accéder aux actions rapides : *Définir le début de la fenêtre ici*, *Définir la fin de la fenêtre ici*, *Ajouter une annotation ici*, *Fenêtre : source entière*, *Zoomer sur la fenêtre*, *Tout ajuster* et *Aligner sur la grille et les marqueurs*.

![Le menu contextuel de la chronologie](../assets/003-menu.png)

Le **snapping** est désactivé par défaut. Activez-le lorsque vous souhaitez qu’un repère s’aligne sur la grille de la règle ou sur un marqueur plutôt que sous votre pointeur ; désactivez-le lorsque vous souhaitez obtenir l’image exacte vers laquelle vous avez fait glisser le repère.

**Zoom et défilement.** Faites défiler la forme d'onde pour zoomer, et utilisez la barre située en bas pour effectuer un panoramique lorsque vous êtes en mode zoomé. Le zoom et la fenêtre d'analyse sont indépendants : le zoom ne relance jamais un outil.

| Clé | Est-ce que |
| --- | --- |
| `←` / `→` | Déplacez la tête de lecture (1 % de la portion visible) ; `Shift` pour dix pas |
| `Alt+←` / `Alt+→` | Déplacez la tête de lecture d’une trame d’échantillon |
| `Home` / `End` | Placez la tête de lecture au début / à la fin de la source |
| `[` / `]` | Définissez le début et la fin de la fenêtre au niveau de la tête de lecture |
| `PageUp` / `PageDown` | Fenêtre d’analyse précédente / suivante |
| `Z` | Zoomez sur la fenêtre d'analyse |
| `0` | Adaptez l'intégralité du texte source |
| `=` / `-` | Zoom avant / arrière |

La chronologie indique l’effet d’une action au clavier — l’heure et la fenêtre —, ce qui vous permet de définir une fenêtre sans avoir à surveiller les chiffres. Les touches de lecture et de boucle se trouvent dans [Écouter et contrôler au clavier](008_preview.md).

## Avec un agent

La fenêtre est un argument de chaque appel ; un agent formule donc la question de manière explicite :

```text
set_analysis_window { start: 52.0, end: 83.2 }
run_analysis { tool: "spectralCentroid", summaryOnly: true }
set_view { start: 40, end: 95 }        # what is visible, not what is measured
```

`run_analysis` accepte également `start`/`end` pour un seul appel. Par défaut, ces valeurs sont réécrites dans le projet (de sorte que la fenêtre à l’écran suit) ; transmettez `transient: true` pour mesurer une région sans modifier la fenêtre du projet. `get_state.window` indique la valeur actuelle.

## Depuis la ligne de commande

Les fenêtres constituent l’unité de travail de la CLI. Une plage, ou une liste de celles-ci :

```sh
hey-listen-cli analyze song.heyl -t loudnessIntegrated --start 52 --end 83.2 --summary
hey-listen-cli analyze song.heyl -t frameRms --windows windows.txt --out results/
```

Un fichier de fenêtre contient un `start,end[,tool,tool…]` par ligne, avec des commentaires `#` ; ainsi, un lot peut mesurer chaque intervalle candidat en un seul passage. `compare` repose sur le même principe de chaque côté (`--a-start`, `--b-start`, …) plus `--overlap`, qui découpe les deux côtés à leur intersection en temps absolu.

Suivant : [Façonner le son](004_graphs.md)
