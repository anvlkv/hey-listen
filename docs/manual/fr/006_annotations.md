---
slug: 006-annotations
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 006 — Garde ce que tu trouves

**En bref.** Une **annotation** est une note que vous ajoutez à un instant ou à un intervalle. Elle conserve ce que vous avez observé — les chiffres et les paramètres — afin qu'une modification ultérieure de l'analyse ne puisse pas altérer vos données. Les notes détectées dans un résultat de hauteur ou de mélodie sont des **segments de notes**, et non des annotations ; il s'agit du résultat de l'analyseur, et non de ce que vous avez écrit.

![Une annotation sélectionnée, dessinée dans la barre et sur la timeline](../assets/006-annotations.png)

## Marquer un moment

1. Ajouter un élément : le **+** dans la barre « Annotations », **Ajouter une annotation ici** dans le menu contextuel de la timeline, le **+** dans la barre d'outils de la timeline (au niveau de la tête de lecture), ou la même commande dans le menu contextuel d'un graphique.
2. Écrivez-le en Markdown. La **première ligne devient le titre**, ce qui permet de conserver une lecture fluide.
3. Appuyez sur **Enregistrer** (ou `Cmd/Ctrl+Enter`). La saisie d'une note ne déplace jamais la fenêtre ni la tête de lecture ; vous enregistrez ce que vous voyez, sans le modifier.
4. Cliquez sur le titre d'une annotation pour la **sélectionner**. Elle est alors mise en surbrillance dans la barre latérale, sur la piste d'annotations de la chronologie et sur tous les graphiques temporels, ce qui permet de retrouver facilement ce moment partout.

![Modification d'une annotation existante sur place](../assets/006-editor.png)

Chaque carte contient les informations auxquelles la note est associée : l'outil (ou *Timeline*) et l'heure ou la période. Une annotation comportant une plage peut être analysée en un seul clic, comme s'il s'agissait d'une fenêtre.

## Avancé — valeurs figées, plages et piste

- **Valeurs figées.** Une annotation sur le graphique enregistre la mesure et les paramètres qui l'ont générée. Que vous modifiiez les paramètres de la FFT ou que vous relanciez l'analyse ultérieurement, la carte conserve votre instantané ; lorsque la valeur en temps réel diffère, elle s'affiche barrée à côté de la valeur figée, ce qui permet de visualiser la dérive au lieu de la laisser passer inaperçue.
- **Plages.** Faites glisser le curseur sur la piste d'annotation de la timeline ou sur la piste d'un graphique pour sélectionner une plage. Ses limites sont déplaçables ; **Analyze** utilise alors cette plage comme fenêtre.
- La fonction **Analyser** déplace la fenêtre d'analyse sur l'annotation lorsque vous le souhaitez ; la navigation dans la barre ne modifie jamais le cadrage de l'analyse.
- **Ouvrir le graphique** permet d'afficher l'outil d'où provient l'annotation.
- L'option **« Ouvrir dans une fenêtre séparée »** permet d'afficher une note longue à côté des graphiques pendant que vous effectuez des modifications.
- **Suivant** / **Précédent** : parcourez les notes dans l'ordre chronologique.
- Si vous réduisez la barre latérale, la barre d'outils en garde la trace ; la commande **Supprimer** supprime la note partout en même temps.

| Clé | Est-ce que |
| --- | --- |
| `N` | Ajouter une annotation au niveau de la tête de lecture |
| `Cmd/Ctrl+Shift+A` | Afficher ou masquer la barre « Annotations » |
| `Cmd/Ctrl+Enter` | Analyser l'annotation sélectionnée |
| `E` | Modifier l'annotation sélectionnée |
| `Cmd/Ctrl+Backspace` | Supprimer l'annotation sélectionnée |

## Avec un agent

Les annotations correspondent à la partie d'un projet qu'un agent doit considérer comme **appartenant à l'utilisateur** ; elles sont donc rédigées sous forme d'enregistrements, et non de conversation :

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

Dans le bridge, une nouvelle annotation capture une image de la carte en temps réel lorsque celle-ci est ouverte. En mode « headless », `save_project` écrit les annotations que vous lui transmettez ; c'est ainsi qu'un script quitte un projet en y joignant ses conclusions.

`create_annotation`, `update_annotation`, `delete_annotation` et `set_selected_annotation` sont réservés à l'application ; la lecture (`list_annotations`, `get_annotation`) et l'écriture de projets complets fonctionnent en mode « headless ».

## Depuis la ligne de commande

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` prend un tableau JSON d'objets d'annotation — de la même structure que celle affichée par `--json` — et `--to` écrit une copie modifiée au lieu de modifier le fichier en place, ce qui est une pratique sûre dans un script. Les valeurs figées d’une annotation sont conservées, de sorte qu’une note créée dans l’application reste lisible à partir du fichier seul.

Suivant : [Comparer deux projets](007_compare.md)
