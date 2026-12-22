---
slug: 015-advanced-analysis
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 015 — Analyse avancée : divisez les bandes et représentez graphiquement le cri

**En résumé.** Un deuxième cas sur un enregistrement différent : un **filtre à sorties multiples** divise un enregistrement d'oiseau bruyant en trois bandes sur trois canaux de sortie, et un **graphique d'analyse** associe ses analyseurs et une transformée de Rhai à la bande qui nous intéresse, puis affiche le spectre, la fréquence de crête et la courbe de hauteur tonale sous forme de résultats nommés.

## Le cas

L’enregistrement est un fichier audio mono de 25,2 secondes à 22,05 kHz (un chant d’oiseau capté dans un environnement bruyant). La question est concrète :

- Quelle bande porte le cri ?
- À quelle fréquence le cri atteint-il son pic, parmi les cris les plus forts ?
- Quelle est la hauteur du cri — et à quel endroit le traceur n’entend-il rien ?

Définissez la plage **de 10,0 à 16,0 secondes** sur la timeline : c’est là que les cris sont les plus clairs. Tout ce qui se trouve en dessous ne concerne que cette fenêtre ; saisissez les limites à l’aide du crayon situé à côté de l’affichage de la fenêtre afin que les valeurs Début, Fin et Durée soient enregistrées simultanément.

## 1. Divisez l’enregistrement en bandes

Ouvrez **Graphiques → Graphique de filtrage**. Le graphique de filtrage consiste en une entrée acheminée vers **plusieurs nœuds `output`**, chacun sur son propre canal :

```text
digraph {
    node [shape=record];
    in   [kind="input"];
    low  [kind="lowpass", freq=800, q=0.8];
    high [kind="highpass", freq=2500, q=0.8];
    top  [kind="lowpass", freq=8000, q=0.8];
    air  [kind="highpass", freq=9000, q=0.8];
    rumble [kind="output", channel=0];
    call   [kind="output", channel=1];
    hiss   [kind="output", channel=2];
    in -> low; low -> rumble;
    in -> high; high -> top; top -> call;
    in -> air; air -> hiss;
}
```

Les trois sorties correspondent à des **bandes** : le canal 0 correspond aux grondements inférieurs à 800 Hz, le canal 1 à la bande des cris (2,5–8 kHz) et le canal 2 aux fréquences supérieures à 9 kHz. Importez le graphique à partir d’un fichier `.dot` à l’aide du bouton « dossier », ou connectez les ports manuellement — les ports sont typés et toute connexion incompatible est refusée. Consultez la section [Façonner le son](004_graphs.md) pour découvrir l’éditeur de graphes et le catalogue de nœuds.

**Activez le filtre** dans la barre d’outils de la timeline afin que chaque analyseur, l’aperçu et la forme d’onde lisent la sortie du graphique. Le graphique déclarant plusieurs sorties, l’onglet du filtre propose un sélecteur **Sortie** ; celui-ci définit l’analyse partagée `channel` :

| Résultat | Bande | Ce que montre un spectre |
| --- | --- | --- |
| Sortie 1 (canal 0) | gronde, en dessous de 800 Hz | un pic faible vers 86 Hz, avec une atténuation d’environ 32 dB |
| Sortie 2 (canal 1) | bande d’appel, 2,5–8 kHz | Le chant d’oiseau — un pic proche de 5,37 kHz |
| Sortie 3 (canal 2) | air, au-dessus de 9 kHz | presque rien |

Analysez une bande à la fois en sélectionnant sa sortie : le même onglet « Spectre » s’exécute à nouveau sur un autre canal sans modifier la source, la fenêtre ni le graphique. C’est là tout l’intérêt d’un filtre à sorties multiples : une séparation que vous pouvez mesurer, et non un mélange que vous devez deviner.

## 2. Représentez la bande de cri dans un seul graphique

Ouvrez **Graphiques → Graphique d’analyse**. Le graphique enregistré suit le même parcours qu’un flux de données saisi manuellement ([Composer des analyseurs, du code et des graphiques](014_analysis-graphs.md)) :

```text
digraph {
    node [shape=record];
    spectrum [kind="spectrum", channel=1, includeData=true, maxPoints=512];
    peak [kind="rhai", inputs="[\"spec\"]",
          outputs="{\"peakHz\": {\"family\": \"scalar\", \"axis\": \"scalar\"}}",
          script="fn main(spec) { ... }"];
    band_spectrum [kind="viz:spectrum", label="Call band spectrum"];
    call_peak [kind="viz:scalar", label="Call peak (Hz)"];
    pitch [kind="pitchYin", channel=1];
    pitch_track [kind="viz:series", label="Call band pitch"];
    spectrum -> band_spectrum;
    spectrum -> peak;
    peak -> call_peak;
    pitch -> pitch_track;
}
```

Le script du nœud `rhai` correspond à l’exemple *Fréquence de crête* de la palette Code (`fn main(spec)` au-dessus de `freqs` et `magDb` ; le script complet se trouve dans l’onglet « Code » du nœud).

- **Les nœuds d’analyse sont associés à leur propre canal.** Les canaux `spectrum` et `pitchYin` transmettent tous deux le canal `channel: 1` (la bande de cri), de sorte que le graphique ne dépend pas de la sortie affichée par l’onglet « Filtre ». Les paramètres partagés d’un nœud prévalent sur ceux du projet pour ce nœud uniquement.
- **La mise en forme est un paramètre du nœud.** `spectrum` définit `includeData: true` (et `maxPoints` sur « thin ») car le nœud Rhai lit ses tableaux `magDb` et `freqs` ; `pitchYin` alimente directement son récepteur de graphique, de sorte que celui-ci reçoit le résultat complet, quelle que soit la mise en forme.
- **Rhai constitue la couche d’intégration.** Son script renvoie la fréquence du bin le plus puissant sous la forme d’un `scalar` typé ; la sortie `print` s’affiche dans la **Console** de l’onglet « Code » et sur la fiche du nœud. Le contrat exact se trouve dans la compétence `rhai` (`skills/rhai/SKILL.md`).
- **Les collecteurs sont des résultats nommés.** Double-cliquez sur le titre d’un collecteur pour le nommer ; ce nom correspond à l’entrée **Résultats** dans la barre latérale des graphiques et au titre du graphique. L’exécution du graphique n’ouvre pas les graphiques — ouvrez un résultat depuis la barre latérale, ou à l’aide de la commande **Ouvrir le graphique** sur le nœud.

Cliquez sur **Exécuter** dans la barre d’outils du graphique (ou dans l’onglet de code Rhai — les deux options exécutent l’ensemble du graphique). Les trois mesures correspondent à un passage sur une fenêtre :

| Résultat | Valeur comprise entre 10,0 et 16,0 s | Pourquoi ce système est-il fiable ? |
| --- | --- | --- |
| *Fréquence maximale du cri (Hz)* | 5372.53 | le bin le plus intense du spectre de la bande de cri, lu par Rhai |
| *Spectre de la bande de cri* | crête −32,07 dBFS | le spectre complet du canal 1, tracé par le « spectrum sink » |
| *Hauteur tonale de la bande de cri* | médiane de 889,31 Hz, 42,75 % de sons voisés | YIN ne signale une fondamentale que pour les cris voisés |

Les lacunes de la courbe de hauteur font partie de la réponse : sur une source polyphonique ou bruyante, une fraction de sons voisés bien inférieure à 100 % constitue une lecture fidèle, et non un échec. Vérifiez la fenêtre et le canal avant de vous fier aux chiffres — le graphique affiche ces deux éléments.

## Avancé — ce qu’il faut surveiller

- **La règle des canaux.** Le paramètre **Sortie** de l’onglet « Filtre » définit le `channel` partagé ; le `channel` propre à un nœud d’analyse le remplace pour ce nœud. Un graphique qui fixe ses canaux donne toujours le même résultat lorsque la sortie de l’onglet « Filtre » change — et c’est la raison pour laquelle il faut les fixer.
- **`includeData` correspond à Rhai, et non aux récepteurs.** Un récepteur de graphique directement relié à un analyseur reçoit toujours le résultat complet ; un nœud Rhai ne voit que l’aperçu condensé (statistiques, pas de tableaux) sauf si `includeData` est activé.
- **Un filtre, trois vues.** Le graphique du filtre s’exécute en amont de l’aperçu et de tous les analyseurs ; les pistes de la chronologie affichent une piste par canal de sortie, ce qui vous permet de visualiser les bandes produites par le graphique.
- **Enregistrez-le.** Le graphique du filtre et le graphique d’analyse se trouvent tous deux dans le fichier `.heyl` avec la fenêtre, les paramètres et les annotations — rouvrez le projet et le passage se trouve là où vous l’avez laissé.

## Le film, de Mark

| Marquer | Contenu |
| --- | --- |
| 0:06 | L'enregistrement, la barre « Sources », la fenêtre de 10 à 16 s |
| 0:18 | Saisie de « Début » / « Fin » / « Durée » |
| 0:27 | Le graphique du filtre à trois bandes : une entrée, trois sorties |
| 0:38 | Activez le filtre, sélectionnez la sortie 2 (la bande de chant) |
| 0:49 | Le spectre de la bande de chant présente un pic proche de 5,4 kHz |
| 0:59 | Sortie 1 — le grondement — dans le même onglet « Spectre » |
| 1:09 | Le graphique d’analyse de la bande de cri : analyseurs associés à un canal, transformée de Rhai, récepteurs |
| 1:21 | L’onglet de code Rhai : entrées magDb et freqs, sortie peakHz |
| 1:33 | Exécutez l’ensemble du graphe ; trois résultats nommés s’affichent dans la barre latérale. |
| 1:43 | Lecture de la fréquence de crête du cri : 5 372,5 Hz |
| 1:51 | Le graphique du spectre de la bande de chant |
| 2:01 | La courbe de hauteur tonale par bande de fréquences, les silences et tout le reste |

## Avec un agent

Même cas, un appel par mouvement :

```text
open_audio_file     { path: "tests/reference/recordings/bird.wav" }
set_analysis_window { start: 10.0, end: 16.0 }
set_filter_graph    { graphFile: "tests/e2e/fixtures/bird-bands.dot", enabled: true }
set_analysis_graph  { graphFile: "tests/e2e/fixtures/bird-analysis.dot" }
run_analysis_graph  { summaryOnly: true }
run_analysis        { tool: "spectrum", params: { channel: 1 }, summaryOnly: true }
run_analysis        { tool: "pitchYin", params: { channel: 1 }, summaryOnly: true }
```

`set_analysis_graph` valide les types, les paramètres, les ports et les types d’arêtes lors de l’installation ; ainsi, un graphe non valide est rejeté avant tout calcul. `run_analysis_graph` fournit le résumé de chaque nœud et la valeur de chaque collecteur ; l’ensemble complet constitue la référence des agents : [Graphes d’analyse](audio-analysis/analysis-graphs.md) et [Graphes de filtrage et de synthèse](audio-analysis/graphs.md).

## Depuis la ligne de commande

L’interface CLI par lots effectue le même traitement en mode sans interface graphique :

```sh
hey-listen-cli analyze tests/reference/recordings/bird.wav \
  --start 10 --end 16 --filter tests/e2e/fixtures/bird-bands.dot \
  -p channel=1 -t spectrum -t pitchYin --summary
```

`channel=0` correspond au grondement et `channel=1` à la bande de cri ; les canaux de sortie sont les nœuds `output` du graphique de filtrage, exactement tels que l’application les lit.

## Là où cela s’applique

Ce cas associe [Façonner le son](004_graphs.md) et [Composer des analyseurs, du code et des graphiques](014_analysis-graphs.md) à partir d’un enregistrement réel ; [Effectuer une analyse de bout en bout](012_tutorial.md) correspond au premier passage sur ce même environnement de travail.

Retour à [l’index du manuel](README.md)
