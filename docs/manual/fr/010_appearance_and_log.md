---
slug: 010-appearance-and-log
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 010 — Modifier l'apparence, mettre à jour, consulter le journal

**En bref.** L'apparence est un paramètre personnel, et non un paramètre de projet : elle est enregistrée pour l'application et définit la mise en forme des graphiques et des éditeurs de graphiques, ainsi que celle de l'interface. C'est depuis ce même coin des menus que l'on peut lancer la CLI et ouvrir le journal lorsque l'on souhaite voir ce que faisait l'application.

![La fenêtre contextuelle « Apparence »](../assets/010-appearance.png)

## Changer l'apparence

1. Ouvrez **Apparence** dans la barre d'outils.
2. Réglez la **taille du texte** si tout vous semble trop petit ou trop grand.
3. Choisissez le **mode** : *Auto*, *Sombre* ou *Clair*. Le mode *Auto* s'adapte à votre système.
4. Choisissez séparément un **thème sombre** et un **thème clair**, afin que chaque mode conserve son propre aspect.

Les thèmes s'appliquent instantanément au Workbench et aux graphiques qui y sont tracés.

## Accédez à l'aide, aux mises à jour et au journal

- *Aide → Manuel « Hey Listen »* (`F1`) ouvre ce manuel dans une fenêtre distincte. Il s'agit de la version fournie avec l'application ; chaque chapitre est donc accessible hors ligne. Les liens vers des pages Web s'ouvrent dans votre navigateur au lieu de remplacer la page actuelle.
- *Aide → Rechercher les mises à jour…* effectue la recherche et affiche le résultat dans la boîte de dialogue « À propos ».
- *Aide → Installer l'outil en ligne de commande…* détecte l'état réel de l'installation et propose l'action correspondante : **Installer** si le logiciel n'est pas installé, **Mettre à jour** s'il est obsolète, **Réparer** dans les autres cas, ainsi que **Désinstaller**. La version de la copie installée suit celle de l'application.
- *Aide → Afficher le journal…* ouvre une fenêtre contenant le journal de l'application ; *Ouvrir le dossier du journal* affiche le fichier.

![La fenêtre du journal, avec son filtre et son bouton « Suivre »](../assets/010-log.png)

Chaque analyse et chaque comparaison sont consignées dès leur lancement et jusqu'à leur achèvement, avec la durée écoulée et le résultat obtenu, et ces informations sont mises à jour en continu tant que le processus est en cours — ce qui permet d'identifier un traitement lent plutôt que de le laisser passer inaperçu.

Le journal est constitué d'un seul fichier, dont la taille est plafonnée à environ 2 Mo : lorsqu'il atteint cette taille, il recommence à zéro au lieu de conserver des archives datées, ce qui évite qu'il ne grossisse indéfiniment.

## Avancé — les thèmes sous forme de fichiers

- **Importez** un fichier `.heyltheme` pour en ajouter un, **exportez** le thème actuel pour le partager, **supprimez** un thème dont vous ne voulez plus, ou affichez le dossier des thèmes pour modifier un fichier manuellement.
- **Les graphiques sont eux aussi adaptés au thème.** Les couleurs d'un graphique proviennent du thème ; ainsi, une capture d'écran réalisée avec un thème donné correspondra à l'application dans ce thème.
- Un thème est exclusivement lié à Chrome : il ne modifie en aucun cas un projet, une mesure ou une valeur exportée.
- La préférence relative au thème est enregistrée au niveau de l'application, et non dans le fichier `.heyl`.

## Avec un agent

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

La préférence de thème s'applique au niveau de l'application et n'est pas enregistrée dans un projet ; par conséquent, un agent qui la configure modifie votre fenêtre, et non le fichier. En mode « headless », seuls les thèmes intégrés sont répertoriés.

Le journal d'analyse est un fichier, et non une ressource MCP : lisez-le à partir du disque si vous devez expliquer un ralentissement.

## Depuis la ligne de commande

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

L'interface en ligne de commande (CLI) n'a pas de thème : elle affiche des données, pas une fenêtre. Elle utilise le même noyau ; ainsi, un résultat calculé par un script et un résultat affiché à l'écran présentent les mêmes chiffres et la même mise en page.

Suivant : [Quand quelque chose ne va pas](011_errors.md)
