---
slug: 011-errors
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 011 — Quand quelque chose tourne mal

**En bref.** Hey Listen signale l'erreur là où elle s'est produite, tout en permettant de continuer à utiliser le reste de la fenêtre. Rien n'est chargé à moitié : un fichier qui ne s'ouvre pas affiche une timeline vide et un message d'erreur, et non un silence qui ressemble à un enregistrement sans son.

![Fichier impossible à décoder](../assets/011-error.png)

## Lisez le message là où il apparaît

1. Lisez le message là où il s'est affiché : dans la barre d'outils, dans le volet « Sources », dans l'onglet « Analyseur » ou dans l'éditeur de graphiques.
2. Corrigez la cause du problème, puis réessayez. La plupart des erreurs disparaissent dès la prochaine action réussie.
3. Si une modification ne vous convient pas, annulez-la. Si toute une session ne vous convient pas, rouvrez le fichier enregistré `.heyl` : un fichier constitue un point de départ reproductible.

La règle est la suivante : un message par interface. Une source défaillante n'entraîne pas la désactivation d'un analyseur, et un analyseur qui échoue ne ferme pas son onglet. Ainsi, le message qui s'affiche indique précisément ce qui doit être corrigé.

## Avancé — chaque message, ce qu’il signifie

| Ce que vous voyez | Ce que cela signifie |
| --- | --- |
| Erreur dans la barre d'outils, timeline vide, `Source failed — see Sources` | Le fichier n'a pas pu être analysé ni décodé. Aucune information issue de ce fichier n'a été conservée. |
| Une erreur dans l'onglet d'un analyseur | Cette exécution a échoué. L'onglet reste ouvert ; modifiez la fenêtre ou les options, puis relancez l'opération. |
| Erreur de graphique, le graphique précédent a été conservé | Le graphique a été rejeté. Son état (appliqué/contourné) reste inchangé jusqu'à ce que vous le corrigiez. |
| Avertissement concernant le graphique : *La sortie n'est pas connectée* | Le graphique ne génère aucun signal de sortie ; il n'y a donc rien à entendre ni à mesurer. |
| Un rendu qui a échoué | L'éditeur de graphiques ou le volet « Sources » l'indique ; l'option **Render** redevient disponible. |
| Une bannière concernant le périphérique de sortie | L'appareil a disparu ou est occupé. Ce message disparaît dès qu'un appareil est à nouveau disponible. |
| Un aperçu qui ne démarre pas | La barre d'outils affiche ce message ; une nouvelle tentative permet de le faire disparaître dès que la lecture fonctionne. |
| Un projet qui ne verra pas le jour | La barre d'outils le signale. Un *lien manquant* est différent : le projet s'ouvre sans le fichier audio. |

Le journal de l'application enregistre ces mêmes échecs avec leur horodatage. L'option *Aide → Afficher le journal…* permet de l'ouvrir ; *Ouvrir le dossier du journal* permet d'accéder au fichier. Une analyse lente y apparaît également, avec des répétitions tant qu'elle est en cours ; c'est ainsi que l'on distingue une analyse « toujours en cours » d'une analyse « bloquée ».

## Avec un agent

Un appel ayant échoué renvoie une erreur, et non un résultat vide ; un agent doit donc signaler l'échec plutôt que de se poser des questions sur la présence de zéros :

- Un chemin incorrect ou un fichier indécodable entraîne un échec `open_audio_file`.
- Un outil ou une clé d'option inconnu(e) entraîne l'échec de l'appel au lieu d'être ignoré(e) (les clés d'option sont validées par rapport au catalogue).
- `compare_analysis` renvoie les informations de comparabilité même lorsque le delta est limité ; lisez les sections `mismatches` et `alignment.common` avant de signaler une différence.

En mode « headless », il n'y a pas de barre d'outils : l'erreur est la réponse. Sur le pont, la fenêtre l'affiche également, ce qui vous permet de voir ce que voit l'agent.

## Depuis la ligne de commande

L'interface CLI génère une ligne JSON par résultat, et tout fichier ou outil présentant un problème est signalé dans cette ligne plutôt que d'entraîner l'interruption du traitement par lots :

```sh
hey-listen-cli analyze *.heyl -t spectrum --fail-fast   # stop at the first failure
```

Codes de sortie :

- `0` — tous les fichiers et outils ont été traités avec succès.
- `1` — au moins une opération a échoué, ou la sortie n'a pas pu être enregistrée.
- `2` — une erreur d'utilisation (un argument incorrect, une option inconnue, un `--filter` inutilisable).

Sans `--fail-fast`, un fichier de mauvaise qualité ne masque pas les bons résultats qui l'entourent.

Suivant : [Effectuer une analyse de bout en bout](012_tutorial.md)
