---
slug: readme
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# Hey Listen — manuel d’utilisation

Hey Listen mesure un son et conserve ce que vous apprenez à côté. Ce manuel suit l’application que vous pouvez ouvrir dès aujourd’hui, à raison d’une tâche par chapitre.

## Commencez par la question

| Vous souhaitez… | Lire |
| --- | --- |
| Installez Hey Listen ou compilez-le à partir du code source | [000](000_install.md) |
| Consultez une analyse complète, du début à la fin | [012](012_tutorial.md) |
| Séparer les bandes à l’aide d’un filtre à sorties multiples et les représenter sous forme de graphique | [015](015_advanced_analysis.md) |
| Identifier l’endroit où un événement se produit dans un enregistrement | [001](001_shell.md), puis [003](003_timeline.md) |
| Découvrez à quoi ressemble un moment à travers les chiffres | [005](005_analyzers.md) |
| Nettoyer ou isoler une partie du signal | [004](004_graphs.md) |
| Intégrez les analyseurs, le code et les graphiques dans un seul graphique | [014](014_analysis-graphs.md) |
| Conservez une décision que vous avez prise, accompagnée de ses justifications | [006](006_annotations.md) |
| Comparez un enregistrement à un autre | [007](007_compare.md) |
| Écoutez la fenêtre et travaillez sans souris | [008](008_preview.md) |
| Enregistrez le projet ou transférez les données ailleurs | [009](009_projects.md) |
| Intégrez l’audio, ou créez-le | [002](002_sources.md) |
| Confiez la première révision à un agent | [l’agent intégré](016_agent.md), la section *Avec un agent* dans chaque chapitre, puis [la référence de l’agent](audio-analysis/SKILL.md) |
| Signalez un bug, proposez une fonctionnalité ou envoyez un correctif | [013](013_contributing.md) |

## Comment chaque chapitre est structuré

Lisez l’introduction une première fois ; ensuite, passez directement à la partie qui vous intéresse. La section centrale porte le nom de la tâche qu’elle accomplit, et non celui d’une étape fixe.

| Couche | Ce que cela vous apporte |
| --- | --- |
| **En bref** | La question à laquelle le chapitre répond, en quelques phrases. |
| **La tâche** (nom du chapitre) | Les étapes à suivre pour mener à bien cette tâche, dans l’ordre où vous les effectuez. |
| **Avancé — options et raccourcis clavier** | Chaque élément de commande de cette zone, et uniquement les raccourcis qui lui appartiennent. |
| **Avec un agent** | L’agent intégré et les outils du Model Context Protocol (MCP) qui effectuent le même travail. |
| **Depuis la ligne de commande** | La commande `hey-listen-cli` pour un traitement par lots, un script ou un environnement d’intégration continue (CI). |

L’agent est facultatif : un client MCP externe peut piloter l’application, ou l’**agent intégré** peut discuter à vos côtés dans la fenêtre d’un espace de travail de votre choix ([016](016_agent.md)). L’utilisation manuelle de la fenêtre et de la CLI est complète en soi. Lorsqu’un modèle est impliqué — les analyseurs psychoacoustiques —, le manuel l’indique et précise de quoi dépend la valeur chiffrée.

## Chapitres

| Chapitre | Réponses |
| --- | --- |
| [000 — Installation et compilation à partir du code source](000_install.md) | Où se procurer l’application et comment la créer soi-même |
| [001 — Découvrir la fenêtre](001_shell.md) | Ce que contient chaque zone et comment fonctionnent les onglets |
| [002 — Ouvrir, enregistrer ou synthétiser une source](002_sources.md) | D'où provient l'audio et où est-il stocké ? |
| [003 — Formuler la question sur la chronologie](003_timeline.md) | Qu’est-ce que la fenêtre d’analyse ? Zoom, canaux, alignement |
| [004 — Façonner le son](004_graphs.md) | Filtre, Synth, sous-systèmes et interchange DOT |
| [005 — Mesurer le contenu de la fenêtre](005_analyzers.md) | Quel outil répond à quelle question, et comment l’interpréter |
| [006 — Conservez ce que vous découvrez](006_annotations.md) | Annotations : la note, les valeurs figées, la trace |
| [007 — Comparer deux projets](007_compare.md) | A/B et Δ, l’alignement, et quand un delta n’est pas fiable |
| [008 — Écoutez et naviguez à l’aide du clavier](008_preview.md) | Transport, vitesse, raccourcis et reconfiguration des raccourcis |
| [009 — Conserver, annuler et extraire les données](009_projects.md) | Le fichier `.heyl`, annulation, exportation au format JSON/CSV/PNG/audio |
| [010 — Modifier l’apparence, mettre à jour, consulter le journal](010_appearance_and_log.md) | Thèmes, mises à jour, installation via l’interface CLI, journal de l’application |
| [011 — En cas de problème](011_errors.md) | Où une erreur apparaît-elle, et comment y remédier ? |
| [012 — Effectuez une analyse de bout en bout](012_tutorial.md) | Les chapitres dans l’ordre : un enregistrement, une question, un passage |
| [013 — Partagez vos idées, signalez des problèmes et contribuez au code](013_contributing.md) | Tickets, demandes de modification et collaboration avec un agent |
| [014 — Créer des analyseurs, du code et des graphiques](014_analysis-graphs.md) | Un graphe typé : nœuds d’analyse, code Rhai, graphique et récepteurs d’exportation |
| [015 — Analyse avancée : divisez les bandes et représentez l’appel sous forme de graphique](015_advanced_analysis.md) | Un cas concret : un filtre à sorties multiples et un graphique d’analyse sur un enregistrement d’oiseau |
| [016 — Utiliser l’agent intégré](016_agent.md) | Mode agent : fournisseur, modèle, espace de travail, Chat et Historique, mode coopératif |

Le chapitre 012 constitue un aboutissement, et non une nouvelle section : il retrace un parcours d’analyse unique, de « quel est ce son » à « voici le fichier », et renvoie vers le chapitre correspondant à chaque étape.

## Un projet à suivre

Les chapitres consacrés à la fenêtre sont également disponibles sous forme de guide vidéo commenté : chacun est reproduit en synchronisation avec l’application en cours d’exécution, avec des sous-titres, des raccourcis clavier et le curseur réel. L’enregistrement est réalisé à partir de l’application elle-même, il ne peut donc pas s’écarter de la page écrite. Il existe également deux vidéos plus longues : [Réaliser une analyse de bout en bout](012_tutorial.md), qui passe en revue les chapitres dans l’ordre, et [Séparer les bandes et représenter l’appel sous forme de graphique](015_advanced_analysis.md), un cas avancé portant sur un enregistrement d’oiseau ; les deux sont également transcrits, ce qui vous permet de les suivre sans le son.

Les exemples proviennent d’un seul enregistrement : un prélude de Grieg avec une boucle de 31 secondes définissant la fenêtre d’analyse, ainsi que les annotations expliquant pourquoi cette boucle a été choisie. Lorsque vous ouvrez ce projet et suivez un chapitre, les numéros d’une image correspondent à ceux de la suivante. Le chapitre de comparaison ajoute un deuxième projet, plus court, afin de disposer d’un élément de comparaison.

## Le même travail, pour un agent

Un agent pilote le même moteur via le Model Context Protocol (MCP) ou l’interface CLI par lots. La référence relative à cette interface figure dans ce manuel, de sorte que les deux ne présentent jamais de divergence :

| Page | Contenu |
| --- | --- |
| [Fonctionnement du moteur d’analyse](audio-analysis/SKILL.md) | Quelle interface utiliser, et le flux de travail commun aux deux |
| [Serveur MCP](audio-analysis/mcp.md) | Outils, onglets, fenêtres, projets, annotations, exportation |
| [CLI par lots](audio-analysis/cli.md) | `analyze`, `nodes`, `synth`, `compare`, `project`, `annotations` |
| [Analyseurs](audio-analysis/analyzers.md) | À quoi sert chaque outil, et dans quels cas il n’est pas adapté |
| [Graphiques de filtrage et de synthèse](audio-analysis/graphs.md) | Catalogue des nœuds, DOT, sous-systèmes, conception sonore |
| [Graphiques d'analyse](audio-analysis/analysis-graphs.md) | Analyseur → Rhai → nœuds `viz:*` / `export`, DOT, `get_graph` / `set_analysis_graph` / `run_analysis_graph` |
| [Agent intégré](016_agent.md) | L’agent intégré à l’application : paramètres, Chat/Historique, bac à sable, délégation coopérative |

Chaque chapitre ci-dessous se termine par un ou deux appels qui exécutent la tâche correspondante ; ainsi, la couche d’agent n’est jamais très éloignée de l’endroit où vous avez appris la tâche.
