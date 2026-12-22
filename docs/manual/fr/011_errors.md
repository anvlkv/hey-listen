---
slug: 011-errors
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 011 — Lorsqu’un problème survient

**En bref.** Hey Listen signale une erreur à l’endroit même où elle s’est produite, tout en conservant le reste de la fenêtre utilisable. Rien n’est chargé à moitié : un fichier qui ne s’ouvre pas laisse une chronologie vide et un message, et non un silence qui ressemble à un enregistrement silencieux.

![Un fichier qui n’a pas pu être décodé](../assets/011-error.png)

## Lisez le message là où il apparaît

1. Lisez le message là où il est apparu : dans la barre d’outils, le volet « Sources », l’onglet « Analyseur » ou l’éditeur de graphiques.
2. Corrigez la cause du problème et réessayez. La plupart des erreurs disparaissent dès la prochaine action réussie.
3. Si une modification a mal tourné, annulez-la. Si toute une session a mal tourné, rouvrez le fichier `.heyl` enregistré — un fichier est un point de départ reproductible.

La règle est la suivante : un seul message par interface. Une source défaillante n’assombrit pas pour autant un analyseur, et l’échec d’une exécution d’analyseur ne ferme pas son onglet. Ainsi, le message que vous voyez identifie précisément ce qui doit être corrigé.

## Avancé — chaque message, sa signification

| Ce que vous voyez | Ce que cela signifie |
| --- | --- |
| Une erreur dans la barre d’outils, une chronologie vide, `Source failed — see Sources` | Le fichier n’a pu être analysé ni décodé. Aucune partie de celui-ci n’a été conservée. |
| Une erreur dans un onglet d’analyseur | Cette exécution a échoué. L’onglet reste ouvert ; ajustez la fenêtre ou les options, puis relancez l’opération. |
| Une erreur de graphique, le graphique précédent a été conservé | Le graphique a été rejeté. Son état (appliqué/contourné) reste inchangé jusqu’à ce que vous le corrigiez. |
| Avertissement concernant le graphique : *La sortie n’est pas connectée* | Le graphique ne produit aucun résultat ; il n’y a donc rien à entendre ni à mesurer. |
| Un rendu ayant échoué | L’éditeur de graphiques ou le volet « Sources » le signale ; la fonction **Rendu** redevient disponible. |
| Une bannière concernant le périphérique de sortie | L’appareil a disparu ou est occupé. Ce message disparaît dès qu’un appareil est à nouveau disponible. |
| Un aperçu qui ne démarre pas | La barre d’outils signale le problème ; une nouvelle tentative efface le message dès que la lecture fonctionne à nouveau. |
| Un projet qui ne s'ouvre pas | La barre d’outils le signale. Un *lien manquant* est différent : le projet s’ouvre sans l’audio. |
| Une barre d’outils marquée comme « en échec » dans le chat | L'appel de l'agent a échoué ; la ligne affiche l'erreur et l'exécution peut se poursuivre ou être interrompue à l'aide de **Stop**. |

Le journal de l’application enregistre ces mêmes erreurs avec des horodatages. *Aide → Afficher le journal…* permet de l’ouvrir ; *Ouvrir le dossier du journal* affiche le fichier. Une analyse lente y apparaît également, avec des répétitions tant qu’elle est en cours d’exécution, ce qui vous permet de distinguer « toujours en cours » de « bloqué ».

## Avec un agent

Un appel ayant échoué renvoie une erreur, et non un résultat vide ; un agent doit donc signaler l’échec plutôt que de s’interroger sur la signification des zéros :

- Un chemin d’accès incorrect ou un fichier indécodable génère l’erreur `open_audio_file`.
- Un outil ou une touche d’option inconnu(e) entraîne l’échec de l’appel au lieu d’être ignoré(e) (les touches d’option sont validées par rapport au catalogue).
- `compare_analysis` renvoie les faits de comparabilité même lorsque le delta est limité ; veuillez lire les sections `mismatches` et `alignment.common` avant de signaler une différence.

En mode « headless », il n’y a pas de barre d’outils : l’erreur est la réponse. Sur le « bridge », la fenêtre l’affiche également, ce qui vous permet de voir ce que l’agent voit. Dans la barre de discussion intégrée de l’agent, un appel ayant échoué apparaît dans sa ligne d’outils, et le bouton **Stop** met fin à l’exécution et à tout calcul encore en cours ; les messages en file d’attente sont envoyés une fois l’exécution annulée terminée.

## Depuis la ligne de commande

L’interface en ligne de commande (CLI) génère une ligne JSON par résultat, et un fichier ou un outil défaillant est signalé dans cette ligne plutôt que d’interrompre le traitement par lots :

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Codes de sortie :

- `0` — tous les fichiers et outils ont fonctionné correctement.
- `1` — au moins un échec, ou la sortie n’a pas pu être écrite.
- `2` — une erreur d’utilisation (un argument incorrect, une option inconnue, un `--filter` inutilisable).

Sans `--fail-fast`, un fichier défectueux ne masque pas les bons résultats qui se trouvent à côté.

Suivant : [Effectuer une analyse de bout en bout](012_tutorial.md)
