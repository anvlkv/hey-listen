---
slug: 012-tutorial
locale: fr
sourceCommit: 58098e1
status: machine-translated
---

# 012 — Effectuez une analyse de bout en bout

**En résumé.** Chaque chapitre traite d’une partie de la fenêtre. Celui-ci les présente dans l’ordre suivant : un enregistrement, une question, une étape — décrire le son, cerner la partie importante, la caractériser, valider la boucle à l’aide de plusieurs outils, consigner les preuves, écouter, comparer et extraire les données.

Il s’agit de la version écrite de la vidéo ci-dessus, et chaque écran qu’elle contient a été enregistré à partir de l’application. Suivez ces étapes dans le projet d’exemple et les numéros d’une image correspondront à ceux de la suivante.

![La fenêtre d’analyse de l’exemple, mesurée par le spectre](../assets/005-spectrum.png)

## La structure d’un passage

Cinq étapes, à répéter jusqu’à ce que la question trouve sa réponse :

| Déplacer | Question à laquelle il répond | Où |
| --- | --- | --- |
| **Demandez** | Que dois-je écouter ? | votre propre esprit, puis [003](003_timeline.md) |
| **Cadre** | Quelle partie de l’enregistrement correspond à la question ? | la fenêtre d’analyse |
| **Mesure** | Que révèlent les chiffres à propos de cette partie ? | les analyseurs |
| **Vérifier** | Deux lectures indépendantes concordent-elles ? | un deuxième outil, puis votre oreille |
| **Conservez** | Que souhaitez-vous pouvoir montrer ultérieurement ? | annotations, le projet, une exportation |

Une analyse n’est pas un pipeline : une vérification qui échoue vous renvoie à la définition d’une fenêtre différente, et une définition que vous ne pouvez pas défendre vous renvoie à une question plus restreinte.

## 1. Décrivez le son

Ouvrez une source — un fichier, une capture ou un rendu de synthétiseur ([002](002_sources.md)). Avant toute mesure, vérifiez le volet « Sources » : le nom du fichier, la fréquence d’échantillonnage, le nombre de canaux et la manière dont l’enregistrement conservera l’audio (**intégré** dans le fichier `.heyl` ou **lié** au chemin d’accès).

Deux éléments déterminent la signification des autres chiffres. La fréquence d’échantillonnage définit la fréquence la plus élevée que vous êtes autorisé à percevoir. Le nombre de canaux détermine si vous analysez une piste ou le mixage final. Un enregistrement que vous ne pouvez pas décrire en une seule ligne est un enregistrement que vous interpréterez de manière erronée.

## 2. Cerner la question

La chronologie contient l’intégralité de l’enregistrement ; la bande ombrée correspond à la **fenêtre d’analyse**, et c’est la seule partie que tout outil est autorisé à mesurer ([003](003_timeline.md)).

![La timeline, la fenêtre et la barre de canal](../assets/003-timeline.png)

1. Faites glisser votre curseur sur la forme d’onde pour sélectionner, comme vous le feriez pour sélectionner du texte ; faites glisser un bord pour ajuster.
2. Ou saisissez des limites précises : le crayon à côté de l’affichage ouvre les champs **Début**, **Fin** et **Durée**.
3. Les flèches situées à côté permettent de parcourir les fenêtres récentes vers l’avant et vers l’arrière, ce qui facilite la comparaison des cadrages potentiels.

L’exemple du film porte sur l’intervalle **1:00.00 → 1:31.20** — une boucle de 31,2 secondes d’un prélude de Grieg. Assez courte pour être écoutée deux fois, assez longue pour contenir une phrase.

**Le zoom ne correspond pas au cadrage.** Faites défiler pour zoomer, appuyez sur `0` pour ajuster l’image à la source, sur `Z` pour zoomer sur la fenêtre. Le zoom modifie ce que vous voyez, jamais ce qui est mesuré.

## 3. Caractérisez-le

Commencez par une approche globale, puis affinez votre analyse. Chacune de ces réponses répond à une question différente concernant la même fenêtre, et toutes partagent une même grille de paramètres.

| Outil | Vous indique | Faites attention à |
| --- | --- | --- |
| *Spectre* | quelles fréquences transportent de l’énergie, sur l’ensemble de la fenêtre | Cela représente en moyenne du temps passé loin de |
| *Spectrogramme* | où cette énergie se déplace, et où elle s’accumule | La luminosité n’est pas le volume sonore |
| *Intensité sonore (instantanée)* | le push and pull, en LUFS | Aucun étalonnage n’est nécessaire pour que cela ait un sens |
| *Hauteur (pYIN)* | le fondamental en une ligne | sur les accords denses, il ne signale généralement aucune hauteur |
| *Tempo* / *Attaques* | le pouls, et où se situent les attaques | Lisez le niveau de confiance avant le chiffre |

Ouvrez un outil à partir de la section dans la barre d’activités, ou effectuez une recherche dans la barre latérale par mot-clé — « luminosité » permet de trouver *Centre spectral*. Un outil s’ouvre une seule fois : cliquer à nouveau dessus met son onglet au premier plan.

**Lisez d’abord la ligne située sous le titre du graphique.** Elle indique le pic, les paramètres réellement utilisés et le nombre d’images. Si ces informations ne correspondent pas à ce à quoi vous vous attendiez, le graphique ne répond pas encore à votre question.

![Les paramètres d’analyse partagés, que chaque outil ouvert lit](../assets/005-params.png)

**Une seule grille.** Barre d’outils → curseurs : **Taille de la FFT**, **Pas / chevauchement**, **Fenêtre**, **Taux d’analyse**, **Chevauchement aléatoire**, **Plage de fréquences**, ainsi que les paramètres du modèle. La modification d’un paramètre relance tous les outils ouverts, car ils décrivent le même signal. Le bouton **Params** propre à chaque outil contient des options qui ne concernent que cette mesure — une porte en dB, un seuil YIN — et n’affecte en aucun cas les autres outils.

## 4. Formulez la question de manière précise

Dès que vous savez approximativement où le son change, cessez de parcourir : saisissez le contenu de la fenêtre. Chaque outil ouvert s’exécute à nouveau sur cette portion uniquement, et son graphique s’adapte en conséquence au lieu d’afficher une vue obsolète.

La Timeline permet également d’effectuer des actions directement : cliquez avec le bouton droit sur la forme d’onde pour *Définir le début de la fenêtre ici*, *Définir la fin de la fenêtre ici*, *Ajouter une annotation ici*, *Fenêtre : source entière*, *Zoom sur la fenêtre*, *Tout ajuster* et *Aligner sur la grille et les marqueurs*.

![Le menu contextuel de la chronologie](../assets/003-menu.png)

L’**alignement automatique** est désactivé par défaut. Activez-le lorsqu’une poignée doit se positionner sur la grille de la règle ou sur un repère ; laissez-le désactivé lorsque vous souhaitez obtenir l’image exacte vers laquelle vous avez fait glisser la poignée.

**Créez ensuite une boucle.** Une boucle n’est une boucle que si ses deux extrémités correspondent. Trois lectures, trois outils :

| Vérifiez | Outil | Qu’est-ce qui pourrait vous trahir ? |
| --- | --- | --- |
| Niveau | *Frame RMS* | Les niveaux des premières et dernières trames d’enveloppe diffèrent |
| Luminosité | *Centre de gravité spectral* | le centroïde fait un bond en Hz au niveau de la jonction |
| Hauteur | *Hauteur (pYIN)* | les changements fondamentaux, ou qui ne sont pas signalés, à la marge |

`frameRms` n’affiche les détails au niveau de l’échantillon que sur une fenêtre courte — une fenêtre de 31 secondes élargit l’intervalle à la milliseconde, utilisez-la donc comme une enveloppe, et non comme un compteur précis à l’échantillon près. Sur une source polyphonique, une piste de hauteur tonale qui ne signale rien est une réponse véridique, et non un échec.

## 5. Consignez les preuves par écrit

Une **annotation** est une note que vous associez à un instant ou à un intervalle, dont les valeurs et les paramètres à l’origine de celui-ci sont figés à l’intérieur ([006](006_annotations.md)).

![Une annotation sélectionnée, dessinée sur la chronologie et sur chaque graphique temporel](../assets/006-annotations.png)

1. Appuyez sur `N` pour en ajouter un au niveau de la tête de lecture, ou utilisez **+** dans la barre de défilement, la barre d’outils de la timeline ou via un clic droit sur un graphique.
2. Rédigez-le en Markdown ; la première ligne deviendra le titre.
3. Appuyez sur `Cmd/Ctrl+Enter` pour enregistrer. La rédaction d’une note ne déplace jamais la fenêtre ni la tête de lecture.
4. Sélectionnez-le pour le voir s’afficher simultanément dans le rail, sur la piste d’annotation de la chronologie et sur tous les graphiques temporels.

L’instantané figé est l’essentiel. Modifiez la FFT ultérieurement ou relancez l’outil : la fiche conserve ce que vous avez vu ; lorsque la lecture en temps réel dérive, elle s’affiche barrée à côté de la version figée.

## 6. Écoutez

Les chiffres réduisent le nombre de candidats ; c’est l’oreille qui décide ([008](008_preview.md)).

- `Space` lit la fenêtre d’analyse en boucle ; `Shift+Space` l’arrête et conserve la position du curseur de lecture.
- `L` active/désactive la boucle, `F` suit la tête de lecture, l’affichage de la position est `playhead / source duration`.
- Ralentissez la vitesse dans la fenêtre contextuelle dédiée : l’échelle est logarithmique, et la vitesse modifie ce que vous entendez, jamais ce qui est mesuré.
- La tête de lecture partagée est représentée sur chaque graphique temporel ; ainsi, un instant que vous entendez est un instant que vous pouvez lire.

Si une boucle résiste aux trois contrôles de continuité et semble continue, il s’agit d’une boucle. Si cela vous semble logique, revenez à l’étape 4 en réduisant la fenêtre.

## 7. Contrôlez-le à l’aide du clavier

Chaque commande dispose d’un raccourci. `?` ouvre **Raccourcis clavier**, qui répertorie chaque commande par catégorie avec son raccourci actuel ; une nouvelle attribution prend effet immédiatement, et un raccourci déjà utilisé dans une portée qui se chevauche est refusé plutôt que d’être subtilisé sans avertissement.

`Cmd/Ctrl+K` ouvre la palette de commandes : toutes les commandes, y compris celles des outils que vous n’avez pas encore ouverts, s’exécutent à partir d’une seule recherche.

## 8. Comparer, exporter, conserver

**Comparez.** Une comparaison consiste à utiliser le même analyseur sur deux **projets**, chacun disposant de sa propre fenêtre, de son propre filtre et de ses propres options ([007](007_compare.md)). Ouvrez le deuxième enregistrement dans sa propre fenêtre, puis cliquez avec le bouton droit sur l’onglet de l’analyseur → **Comparer avec…**. Lisez d’abord le badge : lorsqu’il indique **Aligné** et que la bande d’avis est vide, le delta correspond à une différence sonore. Lorsque les grilles diffèrent, que les filtres diffèrent ou que les fenêtres se chevauchent à peine, il ne s’agit que d’un indicateur.

![Une comparaison, avec son delta et ses mises en garde](../assets/007-compare.png)

**Exportez les données.** Chaque onglet d’analyse exporte au format *JSON* (une enveloppe autodescriptive), *CSV* (une matrice accompagnée de métadonnées), le graphique au format *PNG*, ou permet d’**exporter toutes les analyses ouvertes** dans un seul dossier ([009](009_projects.md)). L’onglet d’activité **Exporter** enregistre la fenêtre d’analyse elle-même — Format, Profondeur, Canaux, éventuellement via le graphe de filtrage — et ne modifie jamais la source, le commutateur ni la fenêtre.

**Conservez le projet.** `Cmd/Ctrl+S` génère un fichier `.heyl` : la source et son mode de stockage, les graphiques, les paramètres et les options propres à chaque outil, la fenêtre, les annotations, les onglets ouverts et toutes les comparaisons enregistrées. Ouvrez-le plus tard et le passage se trouvera exactement là où vous l’avez laissé.

## 9. Rédigez l’analyse

Lorsqu’une question nécessite plusieurs lectures simultanées, regroupez les outils dans un **graphique d’analyse** ([014](014_analysis-graphs.md)). Ouvrez **Graphiques → Graphique d’analyse** : l’exemple par défaut est un analyseur de *spectre* alimentant une transformation de Rhai qui alimente à son tour un *graphique de spectre*.

- La palette à onglets unique contient les types de nœuds : **Analyseurs** (regroupés par section), **Code** (le type `rhai` et ses extraits) et **Résultats** (récepteurs de graphiques et **Exporter vers un fichier**). Les nœuds sont connectés port à port ; chaque port transporte une famille, et un récepteur de graphique refuse toute famille incompatible.
- Le bouton en forme de crayon d’un nœud Rhai ouvre son onglet **Code Rhai** : modifiez le script, cliquez sur son bouton **Exécuter**, puis lisez la sortie `print` capturée dans la **Console** ci-dessous. Sur la fiche, les ports sont déclarés par nœud, et un fichier `.rhai` peut remplacer le script intégré.
- **Exécuter** calcule le graphe mais n’ouvre pas les graphiques. Chaque destination de graphique est une entrée nommée dans la section **Résultats** de la barre latérale des graphes — ou **Ouvrir le graphique** sur le nœud — et s’ouvre lorsque vous le demandez.

Le graphe est enregistré dans le fichier `.heyl` avec le reste du passage, et DOT correspond au même graphe pour un agent (`get_graph`, `set_analysis_graph`, `run_analysis_graph`).

## Le film, de Mark

| Marquer | Contenu |
| --- | --- |
| 0:00 | Couvrez d’abord la fenêtre, puis la source et la question |
| 0:35 | Caractériser : spectre, spectrogramme, intensité sonore, hauteur, tempo |
| 1:13 | Une grille de paramètres partagés |
| 1:22 | Limites exactes, historique de la fenêtre, zoom, menu contextuel |
| 1:57 | Annotations : la note et ses valeurs figées |
| 2:15 | Vérifiez la cohérence au niveau du niveau, de la luminosité et de la hauteur tonale |
| 2:42 | Écoute, transport, raccourcis, palette de commandes |
| 3:17 | Comparez, exportez les données, exportez le fichier audio, enregistrez le projet |
| 3:51 | Créez le graphique d’analyse : les nœuds, la palette à onglets, l’onglet de code Rhai et un résultat |

## Avancé — les clés utilisées par ce passage

| Clé | Est-ce que |
| --- | --- |
| `0` / `Z` / `=` / `-` | Ajuster la source / zoomer sur la fenêtre / zoomer / dézoomer |
| `[` / `]` | Définissez le début et la fin de la fenêtre au niveau de la tête de lecture |
| `PageUp` / `PageDown` | Fenêtre d’analyse précédente / suivante |
| `Space` / `Shift+Space` | Lecture ou pause / arrêt |
| `L` / `F` | Lancez la boucle de la fenêtre / suivez la tête de lecture |
| `N` / `E` | Ajoutez une annotation au niveau de la tête de lecture / modifiez celle qui est sélectionnée |
| `Cmd/Ctrl+Enter` | Enregistrez une annotation ou analysez celle qui est sélectionnée |
| `?` / `Cmd/Ctrl+K` | Raccourcis clavier / palette de commandes |
| `Cmd/Ctrl+S` / `Cmd/Ctrl+Z` | Enregistrer / Annuler |

## Avec un agent

Même passage, un appel par action. Commencez par la solution la plus simple et n’allez plus loin que si le résumé ne suffit pas :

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

Un agent dispose de la même fenêtre, des mêmes paramètres et des mêmes chiffres — et il doit rendre compte de la fenêtre qu’il a mesurée, car une lecture sans sa fenêtre ne constitue pas une preuve. La référence pour l’ensemble de la surface est [la compétence de l’agent](audio-analysis/SKILL.md).

## Depuis la ligne de commande

Les parties d’un passage qui ne nécessitent ni fenêtre ni haut-parleur peuvent être traitées proprement :

```sh
hey-listen-cli analyze song.heyl -t spectrum --start 60 --end 91.2 --summary
hey-listen-cli analyze song.heyl -t spectralCentroid --start 60 --end 91.2 --format csv --out pass/
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli project pass.heyl --source song.wav --start 60 --end 91.2 \
  --open-tool spectrum --annotations notes.json
```

La lecture et l’image du graphique restent dans l’application : un lot ne doit pas dépendre d’un appareil, et un fichier PNG nécessite un canevas.

## Où chaque chapitre approfondit le sujet

| Recherché | Chapitre |
| --- | --- |
| Les zones, onglets et fenêtres contextuelles de la fenêtre | [001](001_shell.md) |
| Fichiers, captures, rendus de synthétiseur, modes de stockage | [002](002_sources.md) |
| La fenêtre, les voies, l’alignement, le zoom | [003](003_timeline.md) |
| Filtres et graphiques de synthèse, DOT | [004](004_graphs.md) |
| Chaque analyseur, et dans quels cas il s’agit d’un outil inadapté | [005](005_analyzers.md) |
| Annotations, plages, la trace figée | [006](006_annotations.md) |
| A/B, alignement, quand un écart apparaît | [007](007_compare.md) |
| Transport, vitesse, réaffectation | [008](008_preview.md) |
| Le fichier `.heyl`, annuler, chaque exportation | [009](009_projects.md) |
| Thèmes, mises à jour, journal | [010](010_appearance_and_log.md) |
| En cas de problème | [011](011_errors.md) |
| Nœuds « Analyzer », « Rhai » et « chart » dans un graphe typé | [014](014_analysis-graphs.md) |

Retour à [l’index du manuel](README.md)
