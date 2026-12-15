---
slug: 005-analyzers
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 005 — Mesurer le contenu de la fenêtre

**En résumé.** Les analyseurs transforment la fenêtre d'analyse en chiffres que l'on peut lire, comparer et utiliser pour étayer un argument. Ils mesurent tous la même fenêtre avec les mêmes paramètres communs ; ainsi, deux graphiques ne divergent jamais sur la nature du « signal ».

![Spectre de la fenêtre de 31,2 s de l'exemple](../assets/005-spectrum.png)

## Choisissez un outil en fonction de la question

Commencez par ce que vous souhaitez savoir, et non par la liste. Tous les outils se trouvent dans `list_analyzers` et dans la barre latérale ; ce tableau représente le chemin le plus court entre une question et un outil.

| Question | Ouvrir |
| --- | --- |
| À quel moment le bruit augmente-t-il ou diminue-t-il ? | *Forme d'onde*, *Niveaux*, *RMS par trame* (domaine temporel) |
| Quelles sont les fréquences présentes ? | *Spectre*, *spectrogramme* (spectral) |
| Comment l'énergie se répartit-elle ? | *Spectrogramme Mel*, *Chromagramme*, *MFCC* (spectral) |
| Est-ce très brillant ou plutôt terne ? | *Centre de gravité spectral*, *pente*, *largeur de bande*, *crête* (spectrale) |
| Est-ce un son pur ou un bruit ? | *planéité spectrale*, *rapport harmonique*, *fréquence de passage à zéro*, *tonalité* |
| À quel endroit le spectre change-t-il ? | *Flux spectral*, *Entropie spectrale* |
| Quelle hauteur, et quand ? | *Hauteur (pYIN / YIN / autocorrélation)*, *Segments de notes* (Hauteur / mélodie) |
| À quelle vitesse, et où se produisent les impacts ? | *Tempo*, *Attaques*, *Premiers temps* (Rythme / tempo) |
| À quel niveau sonore, en valeur absolue ? | *LUFS intégré*, *Plage de volume*, *Volume (instantané)* |
| À quel point ça *semble* fort ? | *Intensité sonore (sone/phon)*, *Aiguité*, *Rugosité*, *Amplitude des fluctuations*, *Masquage* (Perception) |
| Est-ce le niveau ou la hauteur du son qui fluctue ? | *Modulation AM/FM* (Spectral) |

1. Sélectionnez la section dans la barre d'activités, ou effectuez une recherche dans la barre latérale par nom ou par mot-clé — en tapant « luminosité », vous trouverez *Centre de gravité spectral*.
2. Cliquez sur l'outil. Il se transforme en onglet « Workbench » ; si vous l'ouvrez à nouveau, cet onglet sera mis en avant au lieu d'en créer un deuxième.
3. Commencez par lire la ligne située sous le titre du graphique : elle indique le pic, les paramètres réellement utilisés et le nombre d'images. Si ces paramètres ne correspondent pas à ce à quoi vous vous attendiez, le graphique ne répond pas à la question que vous avez posée.
4. Passez la souris sur le graphique pour afficher les valeurs correspondant à un point précis. Cliquez avec le bouton droit pour définir le début ou la fin de la fenêtre à cet endroit, ou pour ajouter une annotation.

## Consultez le résultat

Chaque outil dispose d'une fenêtre contextuelle « **À propos** » : ce qu'il mesure, comment l'interpréter et quelles sont ses limites. Lisez-la avant de vous fier à un chiffre, en particulier pour les outils perceptifs.

![La fenêtre contextuelle « À propos » : ce que mesure l'outil et comment l'interpréter](../assets/005-about.png)

Les *valeurs affichées* (intensité sonore intégrée, plage d'intensité sonore) sont des nombres uniques. *Les graphiques* (spectres, spectrogrammes, courbes de hauteur, modulation) sont des axes que vous pouvez explorer. *Les tableaux*, tels que ceux présentant les segments de notes détectés, associent chaque ligne à un instant et à un niveau. Certains graphiques proposent une fiche d'exploration détaillée pour le point situé sous le pointeur.

## Avancé — deux niveaux de paramètres

**Partagé** (Barre d'outils → icône des curseurs) : **Taille de la FFT**, **Pas / chevauchement**, **Fenêtre**, **Taux d'analyse**, **Chevauchement aléatoire**, **Plage de fréquences**, ainsi que les paramètres du modèle : la bande de recherche de hauteur et le niveau d'étalonnage. La modification de l'un de ces paramètres entraîne la réinitialisation de tous les outils ouverts, car ils décrivent le même signal.

![Les paramètres d'analyse partagés, que chaque outil ouvert lit](../assets/005-params.png)

**Par outil** (bouton **Params** de l'onglet) : options propres à une mesure, telles qu'un gate en dB ou un seuil YIN. Elles n'interfèrent jamais avec un autre outil.

**Pendant son exécution.** Un outil lent affiche un onglet, indique la progression et peut être **annulé**. Une exécution remplacée par une nouvelle fenêtre est interrompue au lieu de se terminer silencieusement et d'afficher un résultat erroné.

**Les outils perceptifs doivent être étalonnés.** Le volume sonore, l'acuité, la rugosité, l'intensité des fluctuations, la tonalité et le masquage affichent des valeurs proches de zéro, tandis que `calibrationDbSpl` correspond à 0, car les unités absolues nécessitent une référence. Considérez ces modèles comme des indications : ils sont étalonnés par rapport à un signal de référence, et non par rapport à la pression acoustique réelle de votre enregistrement.

## Avec un agent

Un agent dispose du même catalogue et des mêmes résultats, à trois niveaux de détail. Commencez par l'option la moins chère, et passez à un niveau supérieur uniquement si le résumé ne suffit pas :

```text
list_analyzers { }                                   # ids, sections, result families
get_analyzer   { id: "pitchYin" }                    # options, ranges, summary keys
run_analysis   { tool: "pitchYin", summaryOnly: true }        # one line + labelled items
run_analysis   { tool: "noteMetrics" }                        # compact: stats + spans
run_analysis   { tool: "spectrum", includeData: true, maxPoints: 256 }
```

- `display: false` effectue le calcul sans ouvrir d'onglet ; `transient: true` signifie que la fenêtre, les paramètres et les options de l'appel ne modifient pas le projet.
- `channels: [0, 1]` exécute le même outil une fois par canal de sortie ; c'est ainsi qu'on peut comparer les bandes d'un filtre à sorties multiples en un seul appel.
- `noteMetrics.bounds` fournit toutes les plages de notes détectées, même dans la réponse compacte ; la segmentation ne nécessite donc pas les tableaux complets.

## Depuis la ligne de commande

Un analyseur sur une seule fenêtre, ou un outil sur plusieurs fenêtres :

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli analyze song.heyl -t noteMetrics --start 52 --end 83.2 --format csv --out notes/
hey-listen-cli analyzers                      # ids, sections, descriptions
```

L'enveloppe est la même que celle renvoyée par MCP : fenêtre et paramètres effectifs, résumé canonique et résultat. `--format json` génère le formulaire autodescriptif ; `--format csv` génère une matrice large accompagnée de son fichier de provenance.

Suivant : [Conservez ce que vous trouvez](006_annotations.md)
