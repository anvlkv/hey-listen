---
slug: 008-preview
locale: fr
sourceCommit: 58098e1
status: machine-translated
---

# 008 — Écoutez et naviguez à l’aide du clavier

**En bref.** L'écoute permet de vérifier une interprétation. Le transport lit la fenêtre d'analyse, les graphiques suivent une tête de lecture partagée et le clavier encadre une fenêtre sans quitter l'enregistrement.

![Le transport, sous la forme d'onde](../assets/008-transport.png)

## Lire la fenêtre

1. Appuyez sur **Lecture** (ou `Space`) pour lire la fenêtre d’analyse en boucle. **Arrêt** maintient la tête de lecture à sa position actuelle ; le bouton « Retour au début » vous ramène au début.
2. Sélectionnez le **périphérique de sortie** et le **gain** dans la barre d’outils, puis surveillez le vumètre **Level**.
3. Déplacez la fenêtre d’analyse pendant la lecture et l’aperçu se recharge sur la nouvelle zone au lieu de lire un extrait audio que vous ne voyez plus.
4. Ouvrez le menu contextuel de vitesse pour modifier le débit. Le ralentissement modifie ce que vous entendez, jamais ce qui est mesuré.

L’échelle est logarithmique ; ainsi, une vitesse deux fois plus rapide ou deux fois plus lente semble tout aussi éloignée de la vitesse normale. Pendant que vous écoutez, la tête de lecture est affichée sur chaque graphique temporel — forme d’onde, spectrogramme, piste de hauteur — ; ainsi, chaque instant que vous entendez est un instant que vous pouvez lire.

## Avancé — boucle, suivi et liaisons

- **La boucle** (activée par défaut) permet de lire la fenêtre en boucle ; lorsqu’elle est désactivée, la lecture s’arrête à la fin.
- **Suivre la tête de lecture** fait défiler la timeline afin de garder la tête de lecture visible pendant la lecture.
- L'affichage de la position est `playhead / source duration`, indépendamment de la fenêtre.
- Si l’aperçu ne démarre pas, la raison s’affiche dans la barre d’outils ; une nouvelle tentative efface le message dès que la lecture fonctionne.

| Clé | Est-ce que |
| --- | --- |
| `Space` / `Shift+Space` | Lecture ou pause / arrêt |
| `L` | Lancer la boucle de la fenêtre |
| `←` / `→` | Recherche (1 % de la plage visible) ; `Shift` pour dix pas |
| `Alt+←` / `Alt+→` | Recherche par trame d'échantillon |
| `Home` / `End` | Tête de lecture au début / à la fin |
| `F` | Suivez la tête de lecture |
| `?` | Raccourcis clavier |

![La fenêtre « Raccourcis clavier » : chaque commande, son accord par défaut et son accord actuel](../assets/008-shortcuts.png)

**Modifiez vos raccourcis.** La fenêtre répertorie toutes les commandes par catégorie avec leur combinaison de touches actuelle, ainsi que les touches fixes du menu natif (Nouveau, Ouvrir, Enregistrer, Enregistrer sous, Nouvelle fenêtre, Quitter). Recherchez une commande, puis enregistrez un nouveau raccourci : `Escape` annule, un simple `Backspace` supprime le raccourci, et un raccourci déjà utilisé par une autre commande dans une portée qui se chevauche est refusé plutôt que d’être subtilisé sans avertissement. **Tout réinitialiser** rétablit les valeurs par défaut. Un nouveau raccourci prend effet immédiatement.

La saisie dans un champ de recherche ne déclenche jamais de raccourci.

## Avec un agent

```text
preview            { start: 52.0, end: 83.2, loop: true, speed: 0.5 }
stop_preview       { }
set_output_gain    { gain: 0.8 }
list_output_devices { }
```

`preview` correspond par défaut à la fenêtre d’analyse actuelle et la fait boucler, ce qui permet à un agent de pointer l’instant qu’il décrit et de vous le faire écouter. La lecture nécessite l’application : en mode « headless », il n’y a pas de périphérique de sortie pour la lecture.

## Depuis la ligne de commande

L'interface en ligne de commande (CLI) ne dispose ni de fonction de lecture ni de périphérique de sortie — par conception : une exécution par lots ne doit pas dépendre d'un haut-parleur. Pour vérifier un segment à l'oreille, lisez-le dans l'application ou dans n'importe quel lecteur. Pour le vérifier par numéro, lancez les analyseurs sur cette fenêtre (`--start`/`--end`, ou une liste `--windows`). Voir [Mesurer le contenu de la fenêtre](005_analyzers.md).

Suivant : [Conserver, annuler et extraire les données](009_projects.md)
