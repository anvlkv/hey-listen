---
slug: 016-agent
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 016 — Utilisez l’agent intégré

**En résumé.** L’agent intégré est un collaborateur au sein de la fenêtre : sélectionnez **Agent** dans l’onglet **IA** de la barre d’outils, configurez un fournisseur et un modèle, puis discutez pendant que l’agent ouvre des outils, effectue des analyses, génère des graphiques d’analyse et exporte les données — uniquement dans le dossier de votre choix et en dehors duquel rien ne sort.

![La barre de discussion : une demande de l'utilisateur, une rangée d'outils compacte et la réponse de l'agent](../assets/016-chat.png)

## Lancer une conversation

1. Ouvrez **IA** dans la barre d’outils et sélectionnez **Agent** dans le menu (**Désactivé** · **MCP** · **Agent**). La fenêtre contextuelle affiche désormais les paramètres de l’agent.
2. Sélectionnez un **fournisseur**, choisissez un **modèle** (ou saisissez un identifiant de modèle si le fournisseur n’en propose aucun), puis **enregistrez** une clé API. La clé est transmise à Stronghold et n’est plus jamais affichée ; la ligne d’état indique si une clé a été enregistrée.
3. Choisissez un dossier **Espace de travail**. Il s’agit de l’environnement de test de l’agent : tout fichier qu’il lit ou écrit doit se trouver à l’intérieur de celui-ci, et tant qu’aucun dossier n’est sélectionné, les outils de gestion de fichiers refusent toute opération.
4. Ouvrez **Chat** dans la barre d’activités. Saisissez une requête et appuyez sur `Enter` (`Shift+Enter` pour un saut de ligne). L’agent diffuse son raisonnement, exécute des outils sous forme de lignes compactes et répond dans la transcription.
5. Vérifiez le résultat : une ligne d’outil se développe pour afficher ses arguments et son résultat, un résultat d’analyse s’affiche via le même graphique que celui utilisé par l’application, et l’en-tête indique le contexte restant. Utilisez la flèche de retour située devant le titre du chat pour accéder à **Historique**, où chaque conversation passée porte le nom de son projet.

![La fenêtre contextuelle IA en mode Agent : fournisseur, modèle, clé, espace de travail et collaboration](../assets/016-settings.png)

![Historique : conversations passées, chacune portant le nom de son projet](../assets/016-history.png)

## Avancé — options et raccourcis clavier

| Contrôle | Est-ce que |
| --- | --- |
| **Modèle** (compositeur) | Changez de modèle pour le tour suivant sans quitter la conversation. |
| **Thinking** (éditeur) | Définissez le niveau d’effort de raisonnement pris en charge par le modèle : **Désactivé**, **Faible**, **Moyen**, **Élevé** ou les niveaux supplémentaires proposés par le modèle. |
| **Stop** | Met fin à l’exécution et à tout outil encore en cours de calcul. Les messages en file d’attente sont envoyés une fois l’exécution terminée. |
| **Envoyer pendant l’exécution** | Votre message est ajouté à la fin de la file d’attente ; il est envoyé dès que l’exécution en cours est terminée. Vous pouvez continuer à taper entre-temps. |
| **Contexte** | Budget de jetons restant pour la conversation, affiché sous forme de comptes compacts (`1.5k`, `1.5m`). |
| **Espace de travail** | Le seul dossier auquel l’agent est autorisé à accéder. Modifiez-le dans la fenêtre contextuelle « IA ». |
| **Coopération (MCP)** | Expose un point de terminaison MCP à outil unique (`delegate_task`) à côté du serveur principal ; voir ci-dessous. |
| **Suivez cette fenêtre** | Le traitement s'effectue en arrière-plan : les outils modifient le projet sans changer la vue. |

L’agent utilise la même interface d’outils que le serveur MCP, y compris le **graphique d’analyse** et les nœuds **Rhai** : il peut créer un graphique, l’exécuter et lire chaque résultat. Par défaut, les résultats de ses outils sont réduits grâce au mode « point d’intérêt » ; ainsi, les pics, les creux, les transitions ainsi que les trames les plus riches et les plus ternes ressortent d’un résultat volumineux.

## Avec un agent

Un client externe peut confier une tâche à cet agent intégré via le **mode coopératif**. Activez le **mode coopératif** dans les paramètres de l’agent ; la fenêtre contextuelle affiche le point de terminaison (port par défaut `47101`) et une configuration client copiable. Le point de terminaison dessert exactement un outil :

```text
delegate_task { task: "Find the loop and compare it with reference.heyl",
                project: "song", workingDirectory: "/abs/projects" }
```

- `project` est une étiquette de fenêtre ou un nom d’affichage (par défaut : le projet actif).
- `workingDirectory` correspond à la racine du bac à sable pour cette exécution (par défaut : l’espace de travail configuré) ; elle remplace l’espace de travail pour cet appel uniquement.
- L'appel crée une nouvelle session, exécute la même boucle et attend le résultat. L'appelant obtient un résultat concis — `sessionId`, `status`, un `output` final dont la longueur est limitée, `usage`, ainsi que le projet et le répertoire résolus — et non l'intégralité de la transcription.
- L'exécution reste visible dans l'application : elle s'affiche en continu dans **Chat** et est enregistrée dans **Historique** sous une nouvelle session, et le bouton **Arrêter** permet de l'annuler comme n'importe quelle autre exécution.

Connectez un client MCP externe via le pont :

```sh
heylisten-mcp --coop
```

L’ensemble de l’interface MCP pilotée par l’agent correspond à la référence de l’agent : [Pilotage du moteur d’analyse](audio-analysis/SKILL.md), [Serveur MCP](audio-analysis/mcp.md) et [Graphiques d’analyse](audio-analysis/analysis-graphs.md).

## Depuis la ligne de commande

L’agent intégré réside dans l’application ; sa boucle ne dispose donc pas d’entrée CLI ; un script lui délègue la tâche via le point de terminaison coopératif (`heylisten-mcp --coop`) ou utilise directement le moteur de traitement par lots :

```sh
hey-listen-cli analyze song.heyl -t spectrum --summary
hey-listen-cli compare a.heyl b.heyl -t spectrum --summary
```

## Contexte d’utilisation

Le bouton et les rails font partie de [la fenêtre](001_shell.md) ; ce que l’agent mesure, ce sont [les analyseurs](005_analyzers.md) et [les graphiques d’analyse](014_analysis-graphs.md). Pour un cas concret, il peut s’exécuter de bout en bout ; voir [Analyse avancée](015_advanced_analysis.md).

Retour à [l'index du manuel](README.md)
