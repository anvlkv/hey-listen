---
slug: 007-compare
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 007 — Comparer deux projets

**En bref.** Hey Listen compare des **projets**, et non deux pistes dans une même fenêtre : il s'agit du même analyseur appliqué à deux enregistrements, chacun disposant de sa propre fenêtre, de son propre filtre et de ses propres options. L'important n'est pas que les courbes diffèrent, mais de savoir si ces différences s'expliquent par une raison fiable.

![Une comparaison, avec ses différences et ses réserves](../assets/007-compare.png)

## Lancer une comparaison

1. Ouvrez le deuxième enregistrement dans sa propre fenêtre de projet : **Fichier → Nouvelle fenêtre**, puis ouvrez ou enregistrez sa source.
2. Dans le premier projet, ouvrez l'analyseur qui vous intéresse.
3. Cliquez avec le bouton droit sur son onglet et sélectionnez **Comparer avec…** (ou utilisez **Analyse → Comparer avec…** lorsque l'analyseur est actif), puis sélectionnez l'autre projet.
4. Un onglet de comparaison s'ouvre à côté. A correspond au projet à partir duquel vous avez commencé ; B correspond à la référence.
5. Commencez par lire l'en-tête. Il mentionne les deux éléments — projet, fenêtre, canal — et l'icône indique s'ils sont **alignés**.

## Découvrez la différence

**Le graphique.** Un graphique linéaire représente simultanément A, B et Δ (B − A), l'échelle propre à Δ étant indiquée dans la légende située au-dessus (`Δ mean`, `max |Δ|`, corrélation). Une carte thermique ou une vue matricielle affiche un côté à la fois et propose un bouton A / B / Δ, car deux images sur un même canevas ne feraient que se masquer l'une l'autre.

![Comparaison de matrices, commutation vers Δ](../assets/007-matrix.png)

**La bande d'information.** Au-dessus du graphique, une ligne sobre pour chaque réalité qu'une comparaison doit reconnaître :

- *Différence sur la partie commune…* — les deux fenêtres ayant des longueurs différentes, la différence ne concerne que la partie qu’elles ont en commun.
- *Un paramètre diffère — cliquez pour le voir* — par exemple, le canal, la taille de la FFT ou la fonction de fenêtre. Une différence entre différents paramètres n'est pas un delta.
- Les mentions *Référence enregistrée*, *Référence fermée* et *L'audio de référence est enregistré avec la comparaison…* décrivent ce qu'est réellement la face B.

**Temps relatif.** Les flancs s'alignent au début de chaque fenêtre d'analyse, ce qui permet de comparer équitablement deux enregistrements de durées différentes. **Réglage fin B** décale la référence sur cet axe relatif ; **Réinitialiser** la ramène à zéro.

## Avancé — le conserver, et quand un delta n'est pas fiable

La comparaison reste active dans le projet source. La fermeture de l'onglet de comparaison ou de la fenêtre de référence conserve le dernier résultat : les mises à jour en temps réel s'arrêtent et une bannière l'indique. Le menu déroulant « Référence » redirige vers le même onglet au lieu d'en ouvrir un autre, et les options **Ouvrir la référence** / **Afficher la référence** font passer l'autre projet au premier plan. ****Afficher dans une fenêtre séparée**** permet d’afficher la comparaison dans une fenêtre distincte.

Une comparaison **enregistrée** conserve l'audio de la fenêtre de référence ; elle se rouvre donc sans le projet de référence et génère tout de même un delta lorsque vous modifiez la FFT ou les options de l'outil ; l'audio de référence est alors réanalysé sur la grille de ce côté.

Faites confiance à un Delta lorsque le badge indique **Aligné** et que la bande d'avertissement reste silencieuse. Considérez cela comme un indicateur lorsque les grilles diffèrent, que les filtres diffèrent ou que les fenêtres se chevauchent à peine : ce sont là les cas où une différence peut provenir de la configuration plutôt que du son.

## Avec un agent

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

La réponse contient les résumés des deux côtés, les données de comparabilité, l'alignement relatif et le delta par famille. `bOffset` déplace la référence sur l'axe relatif, exactement comme le fait **Fine-tune B**. B est en lecture seule : une comparaison ne modifie jamais l'audio, la fenêtre, les paramètres ou les onglets du projet de référence.

Lisez `mismatches` et `alignment.common` avant de signaler une différence. La dernière comparaison réussie est enregistrée dans le projet propriétaire ; ainsi, `save_project` l'écrit et l'application la rouvre sous forme d'onglet de comparaison. `open_project_window` ouvre une référence dans une deuxième fenêtre lorsque vous souhaitez suivre une comparaison en direct.

## Depuis la ligne de commande

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` limite les deux côtés à leur point d'intersection en temps absolu, au lieu d'effectuer une comparaison sur l'axe relatif. `--save` enregistre le projet propriétaire avec les instantanés de référence ajoutés ; c'est ainsi qu'un lot génère une comparaison que l'application peut rouvrir.

Suivant : [Écouter et conduire à l'aide du clavier](008_preview.md)
