---
slug: 014-analysis-graphs
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 014 — Composez des analyseurs, du code et des graphiques

**En résumé.** Un **graphe d’analyse** rassemble les outils de ce manuel en un flux de données typé : les nœuds d’analyse lisent la source et la fenêtre, un nœud de code Rhai transforme leurs résultats, puis un nœud de sortie de graphique affiche une valeur ou un nœud de sortie `export` écrit un fichier. Un seul graphe s’exécute dans son intégralité, est enregistré avec le projet et correspond au même graphe qu’un agent pilote sous DOT.

![Le graphe d’analyse : nœuds d’analyse, de code Rhai et de sortie graphique](../assets/014-graph.png)

## Construisez un graphe

1. Ouvrez **Graphes** dans la barre d’activités et sélectionnez **Graphique d’analyse**. Un nouveau projet s’ouvre sur l’exemple par défaut : un nœud d’analyse *Spectrum* alimentant une transformation de gain Rhai qui alimente à son tour un nœud de sortie *Spectrum chart*.
2. Ajoutez un nœud à partir de l’une des palettes à onglets : **Analyseurs** (regroupés par sections de la barre latérale), **Code** (du type `rhai` ainsi que ses extraits, regroupés par catégorie) ou **Résultats** (tous les nœuds de sortie de graphique, puis le nœud de sortie *Exporter vers un fichier*). Cliquez sur une entrée ou faites-la glisser sur le canevas.
3. Connectez les nœuds en faisant glisser un port de sortie vers un port d’entrée. Chaque port est identifié par sa **famille** (`spectrum`, `series`, `notes`, `scalar`, …) ; la légende en bas à gauche associe la famille à une couleur et l’axe à un motif de ligne. Un récepteur de graphique vérifie la famille et refuse tout port incompatible ; une entrée `rhai` ou `export` accepte n’importe quelle famille.
4. Ouvrez les **Paramètres** d’un nœud sur sa fiche pour définir la fenêtre **Début** / **Fin** facultative, les paramètres d’analyse partagés, les options propres à l’outil et le formatage des résultats. Les valeurs d’un nœud remplacent les valeurs par défaut du projet pour ce nœud uniquement.
5. Cliquez sur **Exécuter** dans la barre d’outils. Le graphe effectue des calculs sur la source et la fenêtre d’analyse actuelles ; un graphe sans collecteur de graphique s’exécute tout de même, ce qui permet d’utiliser un graphe dédié uniquement au calcul. **Effacer** (le bouton « corbeille ») réinitialise le graphe à l’exemple par défaut.
6. Ouvrez un graphique à partir de la section **Résultats** dans la barre latérale des graphes — ou à partir du bouton **Ouvrir le graphique** sur un nœud de sortie. Run n’ouvre pas les graphiques à votre place.

![L'onglet « Code Rhai », avec son bouton « Exécuter » et sa console](../assets/014-rhai.png)

## Écrivez un nœud Rhai

Un nœud `rhai` constitue la couche de transformation en bac à sable : il filtre, remodèle et dérive des valeurs à partir de ce que produit un analyseur. Sa fiche gère les ports et ouvre l’onglet « Code ».

- Les **ports** se trouvent sur la carte. Ajoutez, renommez et supprimez des **entrées** ; ajoutez, renommez et supprimez des **sorties**, en choisissant la **famille** et l’**axe** de chaque sortie. L’ordre des entrées correspond à l’ordre des paramètres du script ; les indices des ports de sortie suivent l’ordre alphabétique de leurs noms.
- **Modifier** (le bouton en forme de crayon) ouvre l’onglet **Code Rhai** du nœud dans le Workbench. Il contient un éditeur en pleine hauteur qui propose les ports d’entrée déclarés comme suggestions de complétion, son propre bouton **Exécuter**, un lien **Documentation Rhai** vers [`https://rhai.rs/book/`](https://rhai.rs/book/), ainsi que la **Console** en dessous.
- **Fichier de script.** Par défaut, un nœud exécute un `script` intégré. Le bouton « dossier » permet de sélectionner un fichier `.rhai` à la place (par rapport au répertoire du projet) ; seul un nœud s’appuyant sur un fichier affiche le champ « fichier », avec des boutons permettant de parcourir les fichiers ou de revenir à un script intégré. Les options `script` et `scriptFile` s’excluent mutuellement.
- **Exécution et console.** Les sorties `print` et `debug` sont capturées (délimitées) et renvoyées avec l’exécution : la **Console** de l’onglet « Code » affiche chaque ligne, et la fiche du nœud affiche la dernière.
- **Sandbox.** Le moteur désactive `import` et `eval` et n’enregistre aucune fonction hôte — un script ne peut pas lire de fichiers. Chaque exécution est soumise à des limites concernant les opérations, la profondeur, les chaînes de caractères, les tableaux et les cartes. Les paquets intégrés **rhai-sci** (statistiques et algèbre linéaire) et **rhai-rand** (nombres aléatoires) sont disponibles en plus du noyau du langage. Le sous-ensemble restreint, les règles relatives aux fonctions d’entrée et la forme de retour acceptée par famille figurent dans la compétence `rhai` : [`.agents/skills/rhai/SKILL.md`](https://github.com/anvlkv/hey-listen/blob/main/.agents/skills/rhai/SKILL.md).

## Écrivez ou tracez un résultat

- **Puits de graphiques** — chaque moteur de rendu de graphique dispose d’un puits `viz:<kind>` (`viz:series`, `viz:spectrum`, `viz:spectrogram`, `viz:matrix`, `viz:events`, `viz:notes`, `viz:modulation`, `viz:waveform`, `viz:scalar`). Il affiche la valeur calculée dans son propre onglet, accessible via le nœud correspondant au récepteur. Double-cliquez sur le titre d’un récepteur pour le nommer ; ce nom correspond à son entrée **Résultats** et au titre de son graphique. Ses paramètres `xField` / `yField` / `colorField` remplacent le mappage par défaut du moteur de rendu. Un graphique directement relié à un analyseur reçoit le résultat complet, même lorsque la mise en forme propre à l’analyseur est compacte.
- **Export** (l’entrée *Exporter vers un fichier* dans la palette Résultats) écrit son entrée dans un fichier au lieu de l’afficher : `path` est un chemin absolu ou relatif au répertoire du projet (les dossiers manquants sont créés), et `format` correspond à `json` ou `csv`. Son entrée n’est pas typée ; elle accepte donc le résultat structuré d’un analyseur ou la valeur d’un port Rhai.

## Avancé — mise en forme, texte et enregistrement

**Paramètres des nœuds d’analyse.** Chaque nœud d’analyse comporte, outre ses propres options d’outil : `start` / `end` (durée de la source en secondes ; si ce champ est vide, la fenêtre du projet est utilisée), les paramètres partagés (`fftSize`, `hop` sous forme de fraction de `fftSize`, `randomizedOverlap`, `windowFn`, `channel`, `resampleTo`, `freqMinHz`, `freqMaxHz`), ainsi que les paramètres de mise en forme qu’un appel MCP `run_analysis` requiert :

- **Résumé uniquement** (`summaryOnly`) alimente la carte de résumé canonique à la place des données.
- **Inclure les données** (`includeData`) renvoie les tableaux de résultats bruts au lieu de l’aperçu condensé. Cette option est désactivée par défaut ; ainsi, un nœud Rhai alimenté par un analyseur voit les statistiques, et non les tableaux — activez-la (et définissez **Nombre maximal de points** pour alléger les données) avant qu’un script ne lise `magDb` ou `values`.
- **Nombre maximal de points** (`maxPoints`) allège les séries et les tableaux matriciels lorsque des données sont incluses.
- **Axe** (`array` ou `compact`) désigne un axe temporel uniforme, tel que « à chaque fois » ou `{ start, hop, length, end }`.

**Valeurs Rhai.** Le résultat structuré d’un analyseur est fourni sous la forme d’une carte ou d’un tableau Rhai simple ; une entrée non connectée est fournie sous la forme de l’unité `()`. Une sortie renvoie la valeur directement ; plusieurs sorties renvoient une carte dont les clés correspondent aux noms de ports. La valeur renvoyée est vérifiée structurellement par rapport à la famille déclarée.

**DOT et le fichier de projet.** Le graphe fait partie du contenu du projet : il est enregistré dans le fichier `.heyl` (`LAYOUT.graphs.analysis`) avec les positions de ses nœuds, ainsi que l’historique des actions « annuler/rétablir » correspondant à ses modifications, avec le reste du projet. Le format DOT est la forme textuelle canonique pour l’échange de données et pour un agent : `get_graph { graph: "analysis" }` le lit et `set_analysis_graph` envoie un graphe modifié. Contrairement à Filter et Synth, l’éditeur d’analyse ne dispose pas de son propre bouton d’importation/exportation au format DOT. L'étiquette d'un nœud à plusieurs ports doit énumérer ses ports dans l'ordre « entrées puis sorties », et le nom d'un port commençant par une lettre cardinale doit être placé entre guillemets ; reprenez le modèle de `get_node` plutôt que de deviner l'un ou l'autre.

**Installez les compétences de l’agent.** Dans la fenêtre contextuelle **AI** de la barre d’outils (avec **MCP** sélectionné), l’option **Installer les compétences** copie les compétences `audio-analysis` et `rhai` fournies dans un dossier de votre choix, afin que votre agent dispose du même catalogue, des mêmes conventions DOT et du même contrat Rhai que ceux décrits dans ce chapitre. L’agent intégré les contient déjà : en mode **Agent**, il construit, valide et exécute le même graphe que celui de [Chat](016_agent.md).

## Avec un agent

```text
get_graph          { graph: "analysis" }                  # canonical DOT, layout and spec
list_nodes         { graph: "analysis" }                  # analyzers, viz:* sinks, rhai, export
get_node           { graph: "analysis", kind: "rhai" }    # one kind and its DOT skeleton
set_analysis_graph { graphFile: "graph.dot" }             # install and validate (or graph: null)
run_analysis_graph { summaryOnly: true }                  # compute the installed graph
run_analysis_graph { graphFile: "graph.dot", includeData: true, maxPoints: 256 }
```

- `get_graph` renvoie DOT, `spec` la structure et `layout` l’éditeur (dans l’application). `set_analysis_graph` valide les types, les paramètres, les ports et les types d’arêtes lors de l’installation ; ainsi, un graphe non valide est rejeté avant même que le calcul ne commence.
- `run_analysis_graph` répond à `{ graph, window, params, nodes, rhai, visualizers, exports }`. `nodes` associe chaque identifiant d’analyseur à son résumé (et à son résultat sur demande), `rhai` associe chaque identifiant de nœud à ses ports et à la valeur `console` capturée, `visualizers` associe chaque identifiant de récepteur à sa valeur, et `exports` indique le chemin d’accès, le format et le nombre d’octets de chaque exportation.
- Les indicateurs `summaryOnly` / `includeData` / `maxPoints` / `axis` de l’appel délimitent la réponse, indépendamment de la mise en forme propre à chaque nœud. Sur le pont, l’exécution d’un graphe installé affiche également ses graphiques dans la fenêtre ; un `graph` à exécution unique n’affecte aucun onglet.
- Privilégiez le passage de `graphFile` pour un graphe DOT sur plusieurs lignes : un argument de type chaîne JSON peut perdre ses sauts de ligne avant que l’analyseur ne le détecte.
- L’agent intégré exécute les mêmes appels — nœuds d’analyse, transformations `rhai`, récepteurs `viz:*` et `export` — à partir du rail Chat ; voir [016](016_agent.md).

L’ensemble des fonctionnalités — types de nœuds, règles relatives aux ports et aux étiquettes d’enregistrement, l’enveloppe et les pièges à éviter — est présenté dans la documentation de référence de l’agent : [Pilotage du moteur d’analyse](audio-analysis/SKILL.md), [Graphes d’analyse](audio-analysis/analysis-graphs.md), [Serveur MCP](audio-analysis/mcp.md) et [Graphes de filtrage et de synthèse](audio-analysis/graphs.md) pour les conventions DOT communes.

## Depuis la ligne de commande

L’interface CLI en mode batch ne dispose pas encore de commande dédiée aux graphes d’analyse : `hey-listen-cli` exécute un analyseur à la fois (`analyze`), et sa commande `nodes` répertorie le catalogue des filtres et des synthétiseurs. Pour un graphe d’analyse dans un script ou un environnement de CI, utilisez le serveur MCP sans interface graphique (`hey-listen-cli --mcp`) avec `set_analysis_graph` et `run_analysis_graph`.

## Contexte

Le graphe d’analyse réutilise les mêmes analyseurs, la même fenêtre et les mêmes paramètres partagés que le reste de l’application — voir [Mesurer le contenu de la fenêtre](005_analyzers.md), [Effectuer une analyse de bout en bout](012_tutorial.md) et [Analyse avancée : diviser les bandes et représenter l’appel sous forme de graphique](015_advanced_analysis.md) pour un exemple concret. Pour les graphiques audio, consultez [Façonner le son](004_graphs.md).

Retour à [l’index du manuel](README.md)
