---
slug: 008-preview
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 008 — Écoutez et conduisez à l'aide du clavier

**En bref.** L'écoute permet de vérifier une interprétation. Le lecteur lit la fenêtre d'analyse, les partitions suivent une tête de lecture commune, et le clavier encadre une fenêtre sans quitter l'enregistrement.

![Le transport, sous la forme d'une courbe](../assets/008-transport.png)

## Jouer la fenêtre

1. Appuyez sur **Lecture** (ou `Space`) pour lire la fenêtre d'analyse en boucle. La touche **Arrêt** maintient la tête de lecture à sa position actuelle ; la touche « Retour au début » permet de revenir au début.
2. Sélectionnez le **périphérique de sortie** et le **gain** dans la barre d'outils, puis surveillez l'indicateur de **niveau**.
3. Si vous déplacez la fenêtre d'analyse pendant la lecture, l'aperçu se recharge sur la nouvelle zone au lieu de continuer à lire le contenu audio qui n'est plus visible.
4. Ouvrez le menu contextuel « Vitesse » pour modifier la vitesse. Le fait de ralentir modifie ce que vous entendez, mais en aucun cas ce qui est mesuré.

L'échelle est logarithmique ; ainsi, une vitesse deux fois plus rapide ou deux fois plus lente semble tout aussi éloignée de la normale. Pendant que vous écoutez, la tête de lecture est tracée sur chaque graphique temporel — forme d'onde, spectrogramme, courbe de hauteur —, de sorte que chaque instant que vous entendez est un instant que vous pouvez lire.

## Avancé — boucles, suivi et liaisons

- **Boucle** (activée par défaut) permet de lire la fenêtre en boucle ; lorsqu'elle est désactivée, la lecture s'arrête à la fin.
- **« Suivre la tête de lecture »** fait défiler la timeline pour que la tête de lecture reste visible pendant la lecture.
- La valeur de position affichée est `playhead / source duration`, quelle que soit la fenêtre.
- Si la prévisualisation ne démarre pas, la raison s'affiche dans la barre d'outils ; une nouvelle tentative efface ce message dès que la lecture fonctionne.

| Clé | Est-ce que |
| --- | --- |
| `Space` / `Shift+Space` | Lecture ou pause / arrêt |
| `L` | Faire défiler la fenêtre |
| `←` / `→` | Rechercher (1 % de la largeur visible) ; `Shift` pour dix pas |
| `Alt+←` / `Alt+→` | Rechercher par un échantillon |
| `Home` / `End` | Placer la tête de lecture au début / à la fin |
| `F` | Suivez la tête de lecture |
| `?` | Raccourcis clavier |

![La fenêtre « Raccourcis clavier » : chaque commande, sa combinaison par défaut et sa combinaison actuelle](../assets/008-shortcuts.png)

**Modifiez vos raccourcis clavier.** La fenêtre répertorie toutes les commandes par catégorie avec leur raccourci actuel, ainsi que les touches fixes du menu natif (Nouveau, Ouvrir, Enregistrer, Enregistrer sous, Nouvelle fenêtre, Quitter). Recherchez une commande, puis enregistrez un nouveau raccourci : `Escape` annule, un simple `Backspace` supprime le raccourci, et un raccourci déjà utilisé par une autre commande dans une portée qui se chevauche est refusé plutôt que d'être pris en silence. **Tout réinitialiser** rétablit les valeurs par défaut. Un nouveau raccourci prend effet immédiatement.

La saisie dans un champ de recherche ne déclenche jamais de raccourci.

## Avec un agent

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` sélectionne par défaut la fenêtre d'analyse actuelle et la fait défiler en boucle, ce qui permet à un agent de mettre en avant le moment qu'il décrit et de vous le faire écouter. La lecture nécessite l'application : en mode « headless », il n'y a pas de périphérique de sortie pour la lecture.

## Depuis la ligne de commande

L'interface CLI ne dispose ni de fonction de lecture ni de périphérique de sortie — c'est voulu : une exécution par lots ne doit pas dépendre d'un haut-parleur. Pour vérifier un intervalle à l'oreille, lisez-le dans l'application ou dans n'importe quel lecteur. Pour la vérifier par des chiffres, lancez les analyseurs sur cette fenêtre (`--start`/`--end`, ou une liste `--windows`). Voir [Mesurer le contenu de la fenêtre](005_analyzers.md).

Suivant : [Conserver, annuler et extraire les données](009_projects.md)
