---
slug: 007-compare
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 007 — Comparer deux projets

**En bref.** Hey Listen compare des **projets**, et non deux pistes dans une même fenêtre : il s’agit d’appliquer le même analyseur à deux enregistrements, chacun disposant de sa propre fenêtre, de son propre filtre et de ses propres options. L’important n’est pas que les courbes diffèrent, mais de savoir si elles diffèrent pour une raison fiable.

![Une comparaison, avec son écart et ses mises en garde](../assets/007-compare.png)

## Configurer une comparaison

1. Ouvrez le deuxième enregistrement dans sa propre fenêtre de projet : **Fichier → Nouvelle fenêtre**, puis ouvrez ou enregistrez sa source.
2. Dans le premier projet, ouvrez l’analyseur qui vous intéresse.
3. Cliquez avec le bouton droit sur son onglet et choisissez **Comparer avec…** (ou utilisez **Analyse → Comparer avec…** lorsque l’analyseur est sélectionné), puis sélectionnez l’autre projet.
4. Un onglet de comparaison s’ouvre à côté. A correspond au projet à partir duquel vous avez commencé ; B est la référence.
5. Lisez d’abord l’en-tête. Il nomme les deux côtés — projet, fenêtre, canal — et le badge indique s’ils sont **alignés**.

## Lisez la différence

**Le graphique.** Un graphique linéaire représente simultanément A, B et Δ (B − A), l’échelle propre au delta étant indiquée dans la légende au-dessus (`Δ mean`, `max |Δ|`, corrélation). Une carte thermique ou une vue matricielle affiche un côté à la fois et propose un commutateur A / B / Δ, car deux images sur un même canevas ne feraient que se masquer mutuellement.

![Une comparaison matricielle, convertie en Δ](../assets/007-matrix.png)

**La bande d’information.** Au-dessus du graphique, une ligne discrète par fait qu’une comparaison doit admettre :

- *Delta sur la plage commune…* — les deux fenêtres ayant des longueurs différentes, le delta ne couvre que la partie qu’elles ont en commun.
- *Un paramètre diffère — ouvrez la fenêtre pour le voir* — par exemple le canal, la taille de la FFT ou la fonction de fenêtre. Un écart entre différents paramètres n’est pas un écart.
- *Référence enregistrée*, *Référence fermée* et *L’audio de référence est stocké avec la comparaison…* décrivent ce qu’est réellement la face B.

**Temps relatif.** Les côtés s’alignent sur le début de chaque fenêtre d’analyse, de sorte que deux enregistrements de durées différentes peuvent tout de même être comparés de manière équitable. **Fine-tune B** décale la référence sur cet axe relatif ; **Reset** la ramène à zéro.

## Avancé — comment conserver ces éléments, et quand un écart n’est pas fiable

Une comparaison est associée au projet propriétaire. La fermeture de l’onglet de comparaison ou de la fenêtre de référence conserve le dernier résultat : les mises à jour en temps réel s’arrêtent et une bannière vous en informe. Le menu déroulant « Référence » redirige vers le même onglet au lieu d’en ouvrir un autre, et les options **« Ouvrir la référence »** / **« Afficher la référence »** font passer l’autre projet au premier plan. L’option **« Afficher dans une fenêtre séparée »** donne à la comparaison sa propre fenêtre.

Une comparaison **enregistrée** stocke l’audio de la fenêtre de référence ; elle se rouvre donc sans le projet de référence et produit tout de même un delta après que vous ayez modifié la FFT ou les options de l’outil ; l’audio de référence est réanalysé sur la grille de ce côté-ci.

Faites confiance à un delta lorsque le badge indique **Aligné** et que la bande d’avis est vide. Considérez-le comme un indicateur lorsque les grilles diffèrent, que les filtres diffèrent ou que les fenêtres se chevauchent à peine : ce sont les cas où une différence peut provenir de la configuration plutôt que du son.

## Avec un agent

```text
list_projects  { }                                   # labels, windows, saved comparisons
compare_analysis { tool: "spectrum", with: "reference-1", summaryOnly: true }
compare_analysis { tool: "spectrum", with: "/audio/other.heyl" }   # headless
compare_analysis { tool: "spectrum", saved: true, id: "…" }         # the saved snapshot
```

La réponse contient les résumés des deux parties, les faits relatifs à la comparabilité, l’alignement relatif et le delta par famille. `bOffset` décale la référence sur l’axe relatif, exactement comme le fait **Fine-tune B**. B est en lecture seule : une comparaison ne modifie jamais l’audio, la fenêtre, les paramètres ou les onglets du projet de référence.

Lisez `mismatches` et `alignment.common` avant de signaler une différence. La dernière comparaison réussie est enregistrée dans le projet propriétaire ; ainsi, `save_project` l'enregistre et l'application la rouvre sous forme d'onglet de comparaison. `open_project_window` ouvre une référence dans une deuxième fenêtre lorsque vous souhaitez observer une comparaison en temps réel.

## Depuis la ligne de commande

```sh
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum \
  --a-start 52 --a-end 83.2 --b-start 3.44 --b-end 26.42 --b-offset 0.12
hey-listen-cli compare a.heyl b.heyl -t spectrum --save out.heyl --open-tool spectrum
```

`--overlap` découpe les deux côtés à leur point d’intersection en temps absolu au lieu d’effectuer une comparaison sur l’axe relatif. `--save` enregistre le projet propriétaire avec les instantanés de référence ajoutés ; c’est ainsi qu’un lot laisse derrière lui une comparaison que l’application peut rouvrir.

Suivant : [Écouter et piloter au clavier](008_preview.md)
