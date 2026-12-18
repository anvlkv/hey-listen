---
slug: 010-appearance-and-log
locale: fr
sourceCommit: 58098e1
status: machine-translated
---

# 010 — Modifiez l’apparence, mettez à jour, consultez le journal

**En bref.** L’apparence est un paramètre personnel, et non un paramètre de projet : elle est enregistrée pour l’application et définit le style des graphiques et des éditeurs de graphiques ainsi que celui de l’interface. Le même coin des menus permet d’installer l’interface de ligne de commande (CLI) et d’ouvrir le journal lorsque vous avez besoin de voir ce que l’application était en train de faire.

![La fenêtre contextuelle « Apparence »](../assets/010-appearance.png)

## Modifier l’apparence

1. Ouvrez **Apparence** dans la barre d’outils.
2. Réglez la **taille du texte** si tout vous semble trop petit ou trop grand.
3. Choisissez le **Mode** — *Auto*, *Sombre* ou *Clair*. Le mode *Auto* suit les paramètres de votre système.
4. Choisissez séparément un **thème sombre** et un **thème clair**, afin que chaque mode conserve son propre aspect.

Les thèmes s’appliquent instantanément, tant à Workbench qu’aux graphiques qui y sont tracés.

## Trouvez de l’aide, les mises à jour et le journal

- *Aide → Hey Listen Manuel* (`F1`) ouvre ce manuel dans une fenêtre distincte. Il s’agit de la version fournie avec l’application ; chaque chapitre est donc accessible hors ligne. Un lien vers le Web s’ouvre dans votre navigateur au lieu de remplacer la page.
- *Aide → Vérifier les mises à jour…* effectue la vérification et affiche le résultat dans la boîte de dialogue « À propos ».
- *Aide → Installer l’outil en ligne de commande…* lit l’état réel de l’installation et propose l’action correspondante : **Installer** si l’outil est absent, **Mettre à jour** s’il est obsolète, **Réparer** dans les autres cas, ainsi que **Désinstaller**. La version de la copie installée suit celle de l’application.
- *Aide → Afficher le journal…* ouvre une fenêtre sur le journal de l’application ; *Ouvrir le dossier du journal* affiche le fichier.

![La fenêtre de journal, avec son filtre et son bouton « Suivre »](../assets/010-log.png)

Chaque analyse et comparaison est décrite dès son lancement et à sa fin, avec la durée écoulée et le résultat, et cette description se répète tant que le processus est en cours — ce qui permet d’identifier un traitement lent plutôt que de le laisser passer inaperçu.

Le journal est constitué d’un seul fichier, dont la taille est plafonnée à environ 2 Mo : lorsqu’il atteint cette taille, il recommence à zéro plutôt que de conserver des archives datées, de sorte qu’il ne grossit jamais sans limite.

## Avancé — les thèmes sous forme de fichiers

- **Importez** un fichier `.heyltheme` pour en ajouter un, **exportez** le thème actuel pour le partager, **supprimez** un thème dont vous ne voulez plus, ou affichez le dossier des thèmes pour modifier un fichier manuellement.
- **Les graphiques sont également personnalisés selon le thème.** Les couleurs d’un graphique proviennent du thème ; ainsi, une capture d’écran réalisée avec un thème donné correspond à l’application dans ce même thème.
- Un thème concerne uniquement l’interface utilisateur : il ne modifie jamais un projet, une mesure ou une valeur exportée.
- La préférence de thème est enregistrée pour l’application, et non dans le fichier `.heyl`.

## Avec un agent

```text
list_themes  { }
get_theme    { id: "retrowave-neon" }     # the full palette
set_theme    { mode: "dark", darkThemeId: "…", lightThemeId: "…" }
import_theme { path: "/themes/mine.heyltheme" }
export_theme { path: "/themes/mine.heyltheme", id: "…" }
```

La préférence de thème s’applique au niveau de l’application et n’est pas enregistrée dans un projet ; par conséquent, un agent qui la définit modifie votre fenêtre, et non le fichier. En mode « headless », seuls les thèmes intégrés sont répertoriés.

Le journal d’analyse est un fichier, et non une ressource MCP : lisez-le à partir du disque si vous devez expliquer un exécution lente.

## Depuis la ligne de commande

```sh
hey-listen-cli --version     # the CLI's version follows the app's
hey-listen-cli --help
```

L’interface en ligne de commande (CLI) n’a pas de thème : elle affiche des données, pas une fenêtre. Elle est liée au même noyau ; ainsi, un résultat calculé par un script et un résultat affiché à l’écran présentent les mêmes chiffres et la même mise en page.

Suivant : [En cas de problème](011_errors.md)
