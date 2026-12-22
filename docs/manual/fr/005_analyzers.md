---
slug: 005-analyzers
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 005 — Mesurer le contenu de la fenêtre

**En bref.** Les analyseurs transforment la fenêtre d’analyse en chiffres que vous pouvez lire, comparer et utiliser pour étayer vos arguments. Ils mesurent tous la même fenêtre avec les mêmes paramètres communs ; ainsi, deux graphiques ne divergent jamais sur la nature du « signal ».

![Le spectre de la fenêtre de 31,2 s de l'exemple](../assets/005-spectrum.png)

## Choisissez un outil en fonction de la question

Commencez par ce que vous souhaitez savoir, et non par la liste. Chaque outil se trouve dans `list_analyzers` et dans la barre latérale ; ce tableau constitue le chemin le plus court entre une question et un outil.

| Question | Ouvrir |
| --- | --- |
| À quel moment le son devient-il fort ou faible ? | *Forme d'onde*, *Niveaux*, *RMS par trame* (domaine temporel) |
| Quelles sont les fréquences présentes ? | *Spectre*, *Spectrogramme* (spectral) |
| Comment l’énergie est-elle répartie ? | *Spectrogramme Mel*, *Chromagramme*, *MFCC* (spectral) |
| Est-ce brillant ou terne ? | *centroïde spectral*, *atténuation*, *bande passante*, *crête* (spectrale) |
| S'agit-il d'un signal tonal ou bruité ? | *Planéité spectrale*, *rapport harmonique*, *taux de passage à zéro*, *tonalité* |
| À quel endroit le spectre change-t-il ? | *Flux spectral*, *Entropie spectrale* |
| Quelle hauteur tonale, et à quel moment ? | *Hauteur (pYIN / YIN / autocorrélation)*, *Segments de notes* (Hauteur / mélodie) |
| À quelle vitesse, et où se situent les pics ? | *Tempo*, *Attaques*, *Temps forts* (Rythme / tempo) |
| Quel est le niveau sonore en termes absolus ? | *LUFS intégré*, *Plage de niveau sonore*, *Niveau sonore (momentané)* |
| À quel point cela *semble-t-il* fort ? | *Intensité sonore (sone/phon)*, *Aiguité*, *Rugosité*, *Amplitude des fluctuations*, *Masquage* (Perception) |
| Est-ce le niveau ou la hauteur qui fluctue ? | *Modulation AM/FM* (spectrale) |

1. Sélectionnez la section dans la barre d’activité, ou effectuez une recherche dans la barre latérale par nom ou mot-clé — « luminosité » permet de trouver *Centre spectral*.
2. Cliquez sur l’outil. Il se transforme en onglet du Workbench ; le rouvrir met cet onglet au premier plan au lieu d’en créer un second.
3. Lisez d’abord la ligne située sous le titre du graphique : elle indique le pic, les paramètres effectivement utilisés et le nombre d’images. Si ces paramètres ne correspondent pas à ce à quoi vous vous attendiez, le graphique ne répond pas à la question que vous avez posée.
4. Passez la souris sur le graphique pour afficher les valeurs à un point donné. Cliquez avec le bouton droit pour définir le début ou la fin de la fenêtre à cet endroit, ou pour ajouter une annotation.

## Lisez le résultat

Chaque outil dispose d’une fenêtre contextuelle **À propos** : ce qu’il mesure, comment l’interpréter et quelles sont ses limites. Lisez-la avant de vous fier à un chiffre, en particulier pour les outils perceptuels.

![La fenêtre contextuelle « À propos » : ce que l'outil mesure et comment l'interpréter](../assets/005-about.png)

Les *valeurs de mesure* (intensité sonore intégrée, plage d’intensité sonore) sont des chiffres uniques. Les *graphiques* (spectres, spectrogrammes, traces de hauteur, modulation) sont des axes que vous pouvez examiner. Les *tableaux*, tels que les segments de notes détectés, associent chaque ligne à un temps et à un niveau. Certains graphiques ajoutent une fiche détaillée pour le point situé sous le pointeur.

## Avancé — deux niveaux de paramètres

**Partagés** (Barre d’outils → icône des curseurs) : **Taille de la FFT**, **Saut / chevauchement**, **Fenêtre**, **Fréquence d’analyse**, **Chevauchement aléatoire**, **Plage de fréquences**, ainsi que les paramètres du modèle — la bande de recherche de hauteur et le niveau d’étalonnage. La modification de l’un d’entre eux relance tous les outils ouverts, car ils décrivent le même signal.

![Les paramètres d’analyse communs, que chaque outil ouvert lit](../assets/005-params.png)

**Par outil** (le bouton **Params** de l’onglet) : options propres à une mesure, telles qu’une porte en dB ou un seuil YIN. Elles n’interfèrent jamais avec un autre outil.

**Pendant son exécution.** Un outil lent conserve son onglet, affiche la progression et peut être **annulé**. Une exécution remplacée par une nouvelle fenêtre est abandonnée au lieu de se terminer silencieusement et d’afficher un résultat erroné.

**Les outils perceptuels nécessitent un étalonnage.** Le volume, l’acuité, la rugosité, l’intensité des fluctuations, la tonalité et le masquage affichent des valeurs proches de zéro alors que `calibrationDbSpl` correspond à 0, car les unités absolues ont besoin d’une référence. Considérez ces modèles comme des indications : ils sont étalonnés par rapport à un signal de référence, et non par rapport à la pression acoustique réelle de votre enregistrement.

## Avec un agent

Un agent obtient le même catalogue et les mêmes résultats, à trois niveaux de détail. Commencez par l’option la plus simple, et passez à un niveau supérieur uniquement lorsque le résumé ne suffit pas :

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` effectue le calcul sans ouvrir d’onglet ; `transient: true` signifie que la fenêtre, les paramètres et les options de l’appel ne modifient pas le projet.
- `channels: [0, 1]` exécute le même outil une fois par canal de sortie, ce qui permet de comparer les bandes d’un filtre à sorties multiples en un seul appel.
- `noteMetrics.bounds` indique chaque intervalle de note détecté, même dans la réponse compacte, de sorte que la segmentation ne nécessite pas les tableaux complets.
- Les réponses décimées prennent par défaut la valeur `maxPointsMode: "poi"` (points d’intérêt) : les extrémités, les valeurs minimales et maximales de chaque colonne, les pics et creux marqués, les transitions brusques, ainsi que les trames les plus riches et les plus ternes d’une matrice ou d’un spectrogramme sont conservés ; le reste du budget est réparti sur les écarts les plus importants. Indiquez `"uniform"` pour un espacement régulier.

## Depuis la ligne de commande

Un analyseur sur une fenêtre, ou un outil sur plusieurs fenêtres :

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

Le contenu est identique à celui renvoyé par MCP : fenêtre et paramètres effectifs, un résumé canonique et le résultat. `--format json` génère le format auto-descriptif ; `--format csv` génère une matrice étendue accompagnée de ses informations de provenance.

Suivant : [Conservez ce que vous trouvez](006_annotations.md)
