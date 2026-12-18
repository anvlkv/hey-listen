---
slug: 006-annotations
locale: fr
sourceCommit: 58098e1
status: machine-translated
---

# 006 — Conservez ce que vous trouvez

**En bref.** Une **annotation** est votre note, associée à un moment ou à un intervalle. Elle conserve ce que vous avez observé — les chiffres et les paramètres — afin qu’une modification ultérieure de l’analyse ne puisse pas altérer vos données. Les notes détectées dans un résultat de hauteur ou de mélodie sont des **segments de note**, et non des annotations ; il s’agit du résultat de l’analyseur, et non de votre écriture.

![Une annotation sélectionnée, dessinée dans la barre latérale et sur la timeline](../assets/006-annotations.png)

## Marquer un moment

1. Ajoutez-en un : le **+** dans le volet « Annotations », **Ajouter une annotation ici** dans le menu contextuel de la chronologie, le **+** sur la barre d’outils de la chronologie (au niveau de la tête de lecture), ou la même commande dans le menu contextuel d’un graphique.
2. Rédigez-le en Markdown. La **première ligne devient le titre**, ce qui permet de conserver la lisibilité de la barre de navigation.
3. Appuyez sur **Enregistrer** (ou `Cmd/Ctrl+Enter`). La saisie d’une note ne déplace jamais la fenêtre ni la tête de lecture ; vous enregistrez ce que vous voyez, sans le modifier.
4. Cliquez sur le titre d’une annotation pour la **sélectionner**. Elle est mise en surbrillance dans la barre latérale, sur la piste d’annotation de la chronologie et sur chaque graphique temporel, ce qui permet de retrouver un instant précis où que vous soyez.

![Modification d’une annotation existante in situ](../assets/006-editor.png)

Chaque fiche contient l’élément auquel la note est associée : l’outil (ou *Timeline*) et l’instant ou l’intervalle. Une annotation comportant une plage peut être analysée comme une fenêtre en un seul clic.

## Avancé — valeurs figées, plages et la trace

- **Valeurs figées.** Une annotation de graphique stocke la mesure et les paramètres qui l’ont générée. Modifiez la FFT ou relancez l’analyse ultérieurement : la fiche conserve votre instantané ; lorsque la valeur en temps réel diffère, elle s’affiche barrée à côté de la valeur figée, ce qui rend la dérive visible et évite qu’elle passe inaperçue.
- **Plages.** Faites glisser votre curseur sur la piste d’annotation de la chronologie ou sur la piste d’un graphique pour marquer une plage. Ses bords sont déplaçables ; la fonction **Analyser** utilise alors cette plage comme fenêtre.
- **Analyser** déplace la fenêtre d’analyse sur l’annotation lorsque vous le décidez ; la navigation dans la barre ne redéfinit jamais le cadre de l’analyse.
- **« Ouvrir le graphique »** permet d’afficher l’outil d’où provient l’annotation.
- L’option **« Ouvrir dans une fenêtre distincte »** affiche une note détaillée à côté des graphiques pendant que vous effectuez vos modifications.
- **Suivant** / **Précédent** : parcourez les notes dans l’ordre chronologique.
- Réduisez le rail et la barre d’outils en garde le compte ; **Supprimer** supprime la note partout en même temps.

| Clé | Est-ce que |
| --- | --- |
| `N` | Ajoutez une annotation au niveau de la tête de lecture |
| `Cmd/Ctrl+Shift+A` | Afficher ou masquer le volet « Annotations » |
| `Cmd/Ctrl+Enter` | Analysez l’annotation sélectionnée |
| `E` | Modifiez l’annotation sélectionnée |
| `Cmd/Ctrl+Backspace` | Supprimez l’annotation sélectionnée |

## Avec un agent

Les annotations constituent la partie d’un projet qu’un agent doit considérer comme **appartenant à l’utilisateur** ; elles sont donc rédigées sous forme d’enregistrements, et non de conversation :

```text
create_annotation { time: 58.8, tool: "spectralCentroid", title: "Brightest point",
                    body: "Centroid 549 → 1015 Hz within 0.1 s.", range: { startSecs: 58.5, endSecs: 59.5 } }
list_annotations  { }
update_annotation { id, body, recomputeValues: true }
set_selected_annotation { id }
delete_annotation { id }
```

Sur le pont, une nouvelle annotation capture un instantané du graphique en temps réel lorsque celui-ci est ouvert. En mode « headless », `save_project` écrit les annotations que vous lui transmettez ; c’est ainsi qu’un script quitte un projet en y joignant ses résultats.

`create_annotation`, `update_annotation`, `delete_annotation` et `set_selected_annotation` sont réservés à l’application ; la lecture (`list_annotations`, `get_annotation`) et l’écriture de projets entiers fonctionnent en mode « headless ».

## Depuis la ligne de commande

```sh
hey-listen-cli annotations song.heyl --json --full
hey-listen-cli annotations song.heyl --get 18c589d6-…
hey-listen-cli annotations song.heyl --add notes.json
hey-listen-cli annotations song.heyl --update 18c589d6-… --set "title=Brightest point"
hey-listen-cli annotations song.heyl --delete 18c589d6-… --to copy.heyl
```

`--add` accepte un tableau JSON d’objets d’annotation — de la même structure que celle affichée par `--json` — et `--to` écrit une copie modifiée au lieu de modifier le fichier en place, ce qui constitue une pratique sûre dans un script. Les valeurs figées d’une annotation sont conservées, de sorte qu’une note créée dans l’application reste lisible à partir du fichier seul.

Suivant : [Comparer deux projets](007_compare.md)
