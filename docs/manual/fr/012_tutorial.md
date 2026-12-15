---
slug: 012-tutorial
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 012 — Effectuez une analyse de bout en bout

**En bref.** Chaque chapitre traite d'une partie de la fenêtre. Celui-ci les présente dans l'ordre suivant : un enregistrement, une question, une étape — identifier le son, cerner la partie pertinente, la caractériser, valider la boucle à l'aide de plusieurs outils, consigner les résultats, écouter, comparer et extraire les données.

Il s'agit de la version écrite de la vidéo de quatre minutes ci-dessus, et chaque capture d'écran qu'elle contient a été enregistrée à partir de l'application. Suivez les étapes du projet d'exemple et les chiffres d'une image correspondront à ceux de la suivante.

![Fenêtre d'analyse de l'exemple, mesurée à l'aide du spectre](../assets/005-spectrum.png)

## La forme d'une passe

Cinq étapes, à répéter jusqu'à ce que la question trouve une réponse :

| Déplacer | Question à laquelle elle répond | Où |
| --- | --- | --- |
| **Demander** | Qu'est-ce que je cherche à entendre ? | votre propre tête, puis [003](003_timeline.md) |
| **Cadre** | À quelle partie de l'enregistrement la question se rapporte-t-elle ? | la fenêtre d'analyse |
| **Mesure** | Que révèlent les chiffres à ce sujet ? | les analyseurs |
| **Vérifier** | Les résultats de deux mesures indépendantes concordent-ils ? | un deuxième outil, puis ton oreille |
| **Conserver** | Qu'est-ce que je voudrais pouvoir montrer plus tard ? | annotations, le projet, une exportation |

Une analyse n'est pas un processus linéaire : une vérification qui échoue vous ramène à un autre angle d'approche, et un angle d'approche que vous ne pouvez pas défendre vous ramène à une question plus restreinte.

## 1. Dis de quel son il s'agit

Ouvrez une source : un fichier, une capture ou un rendu de synthétiseur ([002](002_sources.md)). Avant de procéder à toute mesure, vérifiez la barre « Sources » : le nom du fichier, la fréquence d’échantillonnage, le nombre de canaux et la manière dont l’audio sera conservé lors de l’enregistrement (**intégré** dans le fichier `.heyl` ou **lié** au chemin d’accès).

Deux éléments déterminent la signification des autres chiffres. La fréquence d'échantillonnage définit la fréquence la plus élevée que vous pouvez percevoir. Le nombre de canaux détermine si vous analysez une piste ou le mixage final. Un enregistrement que vous ne pouvez pas décrire en une seule ligne est un enregistrement que vous interpréterez mal.

## 2. Formuler la question

La chronologie contient l'intégralité de l'enregistrement ; la bande ombrée correspond à la **fenêtre d'analyse**, et c'est la seule partie que les outils sont autorisés à analyser ([003](003_timeline.md)).

![La chronologie, la fenêtre et la barre de canaux](../assets/003-timeline.png)

1. Faites glisser le curseur sur la courbe pour la sélectionner, comme vous le feriez pour sélectionner du texte ; faites glisser un bord pour l'ajuster.
2. Ou saisissez des limites précises : le crayon situé à côté de l'affichage permet d'ouvrir les champs **Début**, **Fin** et **Durée**.
3. Les flèches situées à côté permettent de parcourir les fenêtres récentes en avant et en arrière, ce qui facilite la comparaison des cadrages possibles.

L'exemple tiré du film couvre la période **1:00.00 → 1:31.20** — une boucle de 31,2 secondes d'un prélude de Grieg. Assez courte pour être écoutée deux fois, assez longue pour contenir une phrase.

**Le zoom ne modifie pas le cadrage.** Faites défiler pour zoomer, appuyez sur `0` pour ajuster l'image à la source, sur `Z` pour zoomer sur la fenêtre. Le zoom modifie ce que vous voyez, mais jamais ce qui est mesuré.

## 3. Le caractériser

Commencez par une approche globale, puis affinez votre recherche. Chacune de ces réponses répond à une question différente concernant la même fenêtre, et toutes partagent un même ensemble de paramètres.

| Outil | Vous indique | À surveiller : |
| --- | --- | --- |
| *Spectrum* | quelles fréquences transportent de l'énergie, sur l'ensemble de la fenêtre | il calcule la durée moyenne d'absence |
| *Spectrogramme* | là où cette énergie circule, et là où elle reste | la luminosité n'est pas le volume sonore |
| *Intensité sonore (instantanée)* | les fluctuations, en LUFS | il n'a pas besoin d'être calibré pour être pertinent |
| *Pitch (pYIN)* | le fondamental en tant que ligne | sur les accords denses, il n'indique généralement aucune hauteur |
| *Tempo* / *Attaques* | le pouls, et où se situent les crises | lire le signe avant le chiffre |

Ouvrez un outil à partir de la section correspondante dans la barre d'activités, ou effectuez une recherche par mot-clé dans la barre latérale — le mot-clé « luminosité » permet de trouver *Centre de gravité spectral*. Un outil s'ouvre une seule fois : cliquer à nouveau dessus permet d'afficher son onglet.

**Commencez par lire la ligne située sous le titre du graphique.** Elle indique la valeur maximale, les paramètres réellement utilisés et le nombre d'images. Si ces informations ne correspondent pas à ce à quoi vous vous attendiez, cela signifie que le graphique ne répond pas encore à votre question.

![Les paramètres d'analyse partagés, que chaque outil ouvert lit](../assets/005-params.png)

**Une grille.** Barre d'outils → curseurs : **Taille de la FFT**, **Pas / chevauchement**, **Fenêtre**, **Fréquence d'analyse**, **Chevauchement aléatoire**, **Plage de fréquences**, ainsi que les paramètres du modèle. La modification d’un paramètre réactive tous les outils ouverts, car ils décrivent le même signal. Le bouton **Params** propre à chaque outil contient des options qui n’appartiennent qu’à cette mesure — une porte en dB, un seuil YIN — et n’affecte jamais les autres outils.

## 4. Formulez une question précise

Dès que vous savez à peu près où le son change, arrêtez de parcourir la page : tapez sur la fenêtre. Chaque outil ouvert se relance uniquement sur cette portion, et son graphique s'actualise au lieu d'afficher une vue obsolète.

La chronologie permet également d'effectuer certaines opérations directement : cliquez avec le bouton droit sur la forme d'onde pour accéder aux options suivantes : *Définir le début de la fenêtre ici*, *Définir la fin de la fenêtre ici*, *Ajouter une annotation ici*, *Fenêtre : source entière*, *Zoom sur la fenêtre*, *Tout afficher* et *Aligner sur la grille et les marqueurs*.

![Menu contextuel de la chronologie](../assets/003-menu.png)

La fonction **Alignement** est désactivée par défaut. Activez-la lorsque vous souhaitez qu'un repère s'aligne sur la grille de la règle ou sur un marqueur ; laissez-la désactivée lorsque vous souhaitez obtenir exactement l'image vers laquelle vous avez fait glisser le repère.

**Faites ensuite une boucle.** Une boucle n'est une boucle que si ses deux extrémités se rejoignent. Trois mesures, trois outils :

| Vérifier | Outil | Qu'est-ce qui le trahirait ? |
| --- | --- | --- |
| Niveau | *RMS par image* | les première et dernière trames d'enveloppe présentent un niveau différent |
| Luminosité | *Centre de gravité spectral* | le centre de gravité fait un saut en Hz au niveau de la jonction |
| Pitch | *Pitch (pYIN)* | les changements fondamentaux, ou bien ne sont pas signalés, à la périphérie |

`frameRms` n'affiche les détails au niveau de l'échantillon que sur une courte fenêtre : une fenêtre de 31 secondes élargit l'intervalle à quelques millisecondes ; utilisez-la donc comme une enveloppe, et non comme un indicateur précis au niveau de l'échantillon. Sur une source polyphonique, une piste de hauteur tonale qui n'affiche aucune valeur est une réponse correcte, et non un échec.

## 5. Notez les éléments de preuve

Une **annotation** est une note que vous ajoutez à un moment ou à un intervalle, dans laquelle les valeurs et les paramètres qui l'ont générée sont figés ([006](006_annotations.md)).

![Une annotation sélectionnée, dessinée sur la chronologie et sur chaque graphique temporel](../assets/006-annotations.png)

1. Appuyez sur `N` pour en ajouter un au niveau de l'indicateur de lecture, ou utilisez **+** dans le rail, dans la barre d'outils de la timeline ou via le menu contextuel d'un graphique.
2. Écrivez-le en Markdown ; la première ligne deviendra le titre.
3. Appuyez sur `Cmd/Ctrl+Enter` pour enregistrer. La saisie d'une note ne déplace jamais la fenêtre ni la tête de lecture.
4. Sélectionnez-le pour le voir s'afficher simultanément dans la barre, sur la piste d'annotation de la timeline et sur tous les graphiques temporels.

L'instantané figé est ce qui importe. Que vous modifiiez les paramètres de la FFT par la suite ou que vous relanciez l'outil, la carte conserve ce que vous avez vu ; lorsque la mesure en temps réel varie, elle s'affiche barrée à côté de l'instantané figé.

## 6. Écouter

Les chiffres réduisent le nombre de candidats ; c'est l'oreille qui décide ([008](008_preview.md)).

- `Space` lit la fenêtre d'analyse en boucle ; `Shift+Space` arrête la lecture et conserve la position du curseur.
- `L` active/désactive la boucle, `F` suit la tête de lecture, l'affichage de la position correspond à `playhead / source duration`.
- Réduisez la vitesse dans le menu contextuel « Vitesse » : l'échelle est logarithmique, et la vitesse modifie ce que vous entendez, jamais ce qui est mesuré.
- La tête de lecture partagée est représentée sur chaque graphique temporel ; ainsi, chaque instant que vous entendez est un instant que vous pouvez lire.

Si une boucle passe avec succès les trois contrôles de continuité et semble continue, il s'agit d'une boucle. Si elle présente des cliquetis, revenez à l'étape 4 en réduisant la plage de fréquences.

## 7. Le piloter à l'aide du clavier

Chaque commande est associée à une combinaison de touches. `?` ouvre la fenêtre **Raccourcis clavier**, qui répertorie toutes les commandes par catégorie avec leur raccourci actuel ; toute nouvelle attribution prend effet immédiatement, et une combinaison déjà utilisée dans un périmètre qui se chevauche est refusée plutôt que d'être détournée sans avertissement.

`Cmd/Ctrl+K` ouvre la palette de commandes : toutes les commandes, y compris celles que vous n'avez pas encore ouvertes, sont accessibles à partir d'une seule recherche.

## 8. Comparer, exporter, conserver

**Comparaison.** Une comparaison consiste à utiliser le même analyseur sur deux **projets**, chacun disposant de sa propre fenêtre, de son propre filtre et de ses propres options ([007](007_compare.md)). Ouvrez le deuxième enregistrement dans sa propre fenêtre, puis cliquez avec le bouton droit sur l'onglet de l'analyseur → **Comparer avec…**. Lisez d’abord l’indicateur : lorsqu’il indique **Aligné** et que la bande d’avertissement est inactive, le delta correspond à une différence sonore. Lorsque les grilles diffèrent, que les filtres diffèrent ou que les fenêtres se chevauchent à peine, il ne s’agit que d’un indicateur.

![Une comparaison, avec ses différences et ses réserves](../assets/007-compare.png)

**Exporter les données.** Chaque onglet d'analyse permet d'exporter au format *JSON* (une enveloppe auto-descriptive), *CSV* (une matrice accompagnée de métadonnées), le graphique au format *PNG*, ou d'**exporter toutes les analyses ouvertes** dans un seul dossier ([009](009_projects.md)). L'onglet d'activité **Exporter** enregistre la fenêtre d'analyse elle-même — format, profondeur, canaux, éventuellement via le graphe de filtrage — et ne modifie jamais la source, le commutateur ni la fenêtre.

**Conservez le projet.** `Cmd/Ctrl+S` enregistre un fichier `.heyl` : la source et son mode de stockage, les graphiques, les paramètres et les options propres à chaque outil, la fenêtre, les annotations, les onglets ouverts et toutes les comparaisons enregistrées. Ouvrez-le plus tard et la session sera exactement là où vous l'avez laissée.

## Le film, réalisé par Mark

| Mark | Couverture |
| --- | --- |
| 0:00 | La couverture, puis la fenêtre, la source et la question |
| 0:35 | Caractéristiques : spectre, spectrogramme, intensité sonore, hauteur, tempo |
| 1:13 | Une grille de paramètres communs |
| 1:22 | Limites exactes, historique des fenêtres, zoom, menu contextuel |
| 1:57 | Annotations : la note et ses valeurs figées |
| 2:15 | Vérifier la cohérence de la transition en termes de niveau, de luminosité et de hauteur tonale |
| 2:42 | Écouter, déplacement, raccourcis, palette de commandes |
| 3:17 | Comparer, exporter les données, exporter le fichier audio, enregistrer le projet |

## Avancé — les clés utilisées par ce pass

| Clé | Est-ce que |
| --- | --- |
| `0` / `Z` / `=` / `-` | Ajuster à la source / adapter à la fenêtre / agrandir / réduire |
| `[` / `]` | Définir le début et la fin de la fenêtre au niveau de la tête de lecture |
| `PageUp` / `PageDown` | Fenêtre d'analyse précédente / suivante |
| `Space` / `Shift+Space` | Lecture ou pause / arrêt |
| `L` / `F` | Répéter la fenêtre / suivre la tête de lecture |
| `N` / `E` | Ajouter une annotation au niveau de la tête de lecture / modifier celle qui est sélectionnée |
| `Cmd/Ctrl+Enter` | Enregistrer une annotation ou analyser celle qui est sélectionnée |
| `?` / `Cmd/Ctrl+K` | Raccourcis clavier / palette de commandes |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Enregistrer / Annuler |

## Avec un agent

Même tour, un appel par action. Commencez par un coût faible et n'augmentez-le que lorsque le résumé ne suffit pas :

```text
get_state          { }                                      # source, window, params, mode
set_analysis_window { start: 60.0, end: 91.2 }
run_analysis       { tool: "spectrum", summaryOnly: true }
run_analysis       { tool: "spectralCentroid", summaryOnly: true }
run_analysis       { tool: "pitchPyin", summaryOnly: true }
create_annotation  { time: 60.0, tool: "spectralCentroid", title: "Seam, brightness",
                     body: "First and last centroid agree within the window." }
preview            { start: 60.0, end: 91.2, loop: true }
compare_analysis   { tool: "spectrum", with: "reference-1", summaryOnly: true }
export_analysis    { tool: "spectrum", format: "json", path: "out/spectrum.json" }
save_project       { path: "pass.heyl" }
```

Un agent dispose de la même fenêtre, des mêmes paramètres et des mêmes chiffres — et il doit indiquer la fenêtre à partir de laquelle il a effectué sa mesure, car une mesure sans indication de la fenêtre ne constitue pas une preuve. La référence pour l'ensemble de la surface est [la compétence de l'agent](audio-analysis/SKILL.md).

## Depuis la ligne de commande

Les parties d'un passage qui ne nécessitent ni fenêtre ni haut-parleur se nettoient facilement :

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

La lecture et l'image du graphique restent dans l'application : un lot ne doit pas dépendre d'un appareil, et un fichier PNG nécessite un canevas.

## Chaque chapitre approfondit le sujet

| Recherché | Chapitre |
| --- | --- |
| Les zones, les onglets et les fenêtres contextuelles de la fenêtre | [001](001_shell.md) |
| Fichiers, captures, rendus de synthétiseur, modes de stockage | [002](002_sources.md) |
| La fenêtre, les pistes, le découpage, le zoom | [003](003_timeline.md) |
| Graphiques de filtres et de synthétiseurs, DOT | [004](004_graphs.md) |
| Chaque analyseur, et dans quels cas il ne s'agit pas de l'outil adéquat | [005](005_analyzers.md) |
| Annotations, plages, la piste gelée | [006](006_annotations.md) |
| A/B, alignement, quand un delta se trouve | [007](007_compare.md) |
| Transport, vitesse, reliure | [008](008_preview.md) |
| Le fichier `.heyl`, annuler, chaque exportation | [009](009_projects.md) |
| Thèmes, mises à jour, journal | [010](010_appearance_and_log.md) |
| Quand quelque chose tourne mal | [011](011_errors.md) |

Retour à [l'index du manuel](README.md)
