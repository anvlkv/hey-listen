---
slug: readme
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# Hey Listen — mode d'emploi

« Hey Listen » analyse un son et vous permet de conserver ce que vous apprenez à côté. Ce manuel accompagne l'application que vous pouvez ouvrir dès aujourd'hui, avec une activité par chapitre.

## Commencez par la question

| Tu veux… | Lire |
| --- | --- |
| Installez Hey Listen ou compilez-le à partir du code source | [000](000_install.md) |
| Découvrez une analyse complète, du début à la fin | [012](012_tutorial.md) |
| Localiser un événement dans un enregistrement | [001](001_shell.md), puis [003](003_timeline.md) |
| Découvrez à quoi ressemble un moment à travers les chiffres | [005](005_analyzers.md) |
| Nettoyer ou isoler une partie du signal | [004](004_graphs.md) |
| Conservez la trace d'une décision que vous avez prise, accompagnée des pièces justificatives correspondantes | [006](006_annotations.md) |
| Comparer deux enregistrements entre eux | [007](007_compare.md) |
| Écoutez la fenêtre et travaillez sans souris | [008](008_preview.md) |
| Enregistrez le projet ou transférez les données ailleurs | [009](009_projects.md) |
| Importez un fichier audio ou créez-en un | [002](002_sources.md) |
| Confiez la première étape à un agent | la couche *Avec un agent* dans n'importe quel chapitre, puis [la référence à l'agent](audio-analysis/SKILL.md) |
| Signaler un bug, proposer une fonctionnalité ou envoyer un correctif | [013](013_contributing.md) |

## Comment chaque chapitre est structuré

Lisez d'abord l'introduction ; ensuite, passez directement à la partie qui vous intéresse. La section centrale porte le nom de la tâche qu'elle accomplit, et non celui d'une étape fixe.

| Couche | Ce que cela vous apporte |
| --- | --- |
| **En bref** | La question à laquelle ce chapitre répond, en quelques phrases. |
| **La tâche** (titre du chapitre) | Les étapes à suivre pour mener à bien cette tâche, dans l'ordre où vous les effectuez. |
| **Fonctions avancées — options et raccourcis clavier** | Tous les éléments de contrôle de cette zone, et uniquement les raccourcis qui lui sont associés. |
| **Avec un agent** | Les outils du protocole MCP (Model Context Protocol) qui remplissent la même fonction. |
| **Depuis la ligne de commande** | La commande `hey-listen-cli` pour un traitement par lots, un script ou l'intégration continue (CI). |

L'agent est un collaborateur externe facultatif ; il ne s'agit pas d'un élément intégré à l'application qui connaît la réponse. L'utilisation manuelle de la fenêtre et de la CLI est suffisante en soi. Lorsqu'un modèle est impliqué — les analyseurs psychoacoustiques —, le manuel le précise et indique de quoi dépend la valeur.

## Chapitres

| Chapitre | Réponses |
| --- | --- |
| [000 — Installation et compilation à partir du code source](000_install.md) | Où trouver l'application et comment la créer soi-même |
| [001 — Découvrir les différentes fonctionnalités de la fenêtre](001_shell.md) | Ce que contient chaque région et comment fonctionnent les onglets |
| [002 — Ouvrir, enregistrer ou synthétiser une source](002_sources.md) | D'où provient le son et où est-il stocké ? |
| [003 — Placer la question dans la chronologie](003_timeline.md) | Qu'est-ce que la fenêtre d'analyse ? Zoom, canaux, alignement |
| [004 — Façonner le son](004_graphs.md) | Filtre, synthétiseur, sous-systèmes et échange DOT |
| [005 — Mesurer le contenu de la fenêtre](005_analyzers.md) | Quel outil répond à quelle question, et comment l'interpréter ? |
| [006 — Garde ce que tu trouves](006_annotations.md) | Annotations : la note, les valeurs figées, la trace |
| [007 — Comparer deux projets](007_compare.md) | A/B et Δ, alignement, et dans quels cas un delta n'est pas fiable |
| [008 — Écouter et conduire à l'aide du clavier](008_preview.md) | Déplacement, vitesse, raccourcis et reconfiguration des touches |
| [009 — Conserver, annuler et extraire les données](009_projects.md) | Le fichier `.heyl`, annulation, exportation au format JSON/CSV/PNG/audio |
| [010 — Modifier l'apparence, mettre à jour, consulter le journal](010_appearance_and_log.md) | Thèmes, mises à jour, installation via l'interface CLI, journal de l'application |
| [011 — Quand quelque chose ne va pas](011_errors.md) | Quand un problème survient, et comment s'en sortir |
| [012 — Effectuer une analyse de bout en bout](012_tutorial.md) | L'ordre des chapitres : un enregistrement, une question, un passage |
| [013 — Partagez vos idées, signalez des problèmes et contribuez au code](013_contributing.md) | Problèmes, demandes de modification et collaboration avec un agent |

Le chapitre 012 est un chapitre de synthèse, et non une nouvelle section : il présente un parcours analytique unique, allant de « quel est ce son ? » à « voici le fichier », et renvoie au chapitre correspondant à chaque étape.

## Un projet à suivre

Les chapitres consacrés à cette fenêtre sont également disponibles sous forme de guide vidéo commenté : chacun d'entre eux est diffusé en parallèle de l'application en cours d'exécution, avec des sous-titres, les raccourcis clavier et le curseur réel. L'enregistrement est réalisé directement depuis l'application elle-même, ce qui garantit qu'il ne s'écarte pas du contenu écrit. Il existe également une vidéo plus longue, [Réaliser une analyse de bout en bout](012_tutorial.md), qui présente les chapitres dans l'ordre ; elle est également transcrite, ce qui vous permet de la suivre sans le son.

Les exemples proviennent d'un seul enregistrement : un prélude de Grieg dont une boucle de 31 secondes sert de fenêtre d'analyse, accompagnée d'annotations expliquant pourquoi cette boucle a été choisie. Lorsque vous ouvrez ce projet et suivez un chapitre, les numéros d'une image correspondent à ceux de la suivante. Le chapitre consacré à la comparaison ajoute un deuxième projet, plus court, afin de disposer d'un élément de comparaison.

## Le même travail, pour un agent

Un agent pilote le même moteur via le protocole MCP (MCP) ou l'interface CLI par lots. La documentation de référence relative à cette interface figure dans le présent manuel ; il n'y a donc jamais de divergence entre les deux :

| Page | Couverture |
| --- | --- |
| [Utilisation du moteur d'analyse](audio-analysis/SKILL.md) | Quelle surface utiliser, et le flux de travail commun aux deux |
| [Serveur MCP](audio-analysis/mcp.md) | Outils, onglets, fenêtres, projets, annotations, exportation |
| [Interface CLI par lots](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analyseurs](audio-analysis/analyzers.md) | À quoi sert chaque outil, et dans quels cas il n'est pas adapté |
| [Graphiques des filtres et des synthétiseurs](audio-analysis/graphs.md) | Catalogue de nœuds, DOT, sous-systèmes, conception sonore |

Chaque chapitre ci-dessous se termine par un ou deux appels qui permettent d'effectuer l'opération, de sorte que la couche d'agent n'est jamais très éloignée de l'endroit où vous avez appris la tâche.
