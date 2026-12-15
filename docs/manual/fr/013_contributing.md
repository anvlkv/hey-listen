---
slug: 013-contributing
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 013 — Partagez vos idées, signalez des problèmes et contribuez au code

**En bref.** Hey Listen est gratuit et appartient au domaine public, et toutes les contributions, quelle que soit leur ampleur, sont les bienvenues : qu'il s'agisse d'un rapport de bug, d'une suggestion de fonctionnalité ou d'une modification du code sous forme de pull request. Vous pouvez travailler manuellement ou confier la tâche à un agent IA — le dépôt est conçu pour les deux cas de figure.

## Signaler un problème ou proposer une fonctionnalité

Ouvrez un [ticket](https://github.com/anvlkv/hey-listen/issues). Un rapport utile doit indiquer ce que vous avez fait, ce à quoi vous vous attendiez, ce qui s'est passé, ainsi que la version de l'application accessible via **Aide → À propos**. Un court fichier audio ou un projet `.heyl` ([009](009_projects.md)) permet souvent d'expliquer le problème plus rapidement que des mots.

Pour une fonctionnalité, décrivez d'abord le problème avant de proposer la solution. Les éléments à développer et les contraintes de conception qui s'y rapportent figurent dans la [feuille de route](../development/000_roadmap.md) et dans les notes de conception qui l'accompagnent ; ainsi, une proposition qui s'inscrit dans un jalon ouvert sera plus facile à accepter.

## Envoyer une modification de code

Créez une [pull request](https://github.com/anvlkv/hey-listen/pulls). Les petites corrections — une faute de frappe, un lien rompu, un bug évident — peuvent être directement intégrées dans une PR. Pour tout changement plus important, ou pour une modification du comportement, ouvrez d'abord un ticket afin que la conception puisse être validée avant le début des travaux.

Dans le rapport de progression, décrivez le problème, la modification apportée et précisez exactement ce que vous avez testé. Indiquez ce que vous n'avez pas validé. Une modification de l'interface utilisateur sans capture d'écran « avant/après » est difficile à évaluer.

## Faire appel à un agent

Le référentiel est conçu pour être modifié par des agents IA, et les responsables de sa maintenance travaillent de cette manière.

1. Attribuez à votre agent [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Il contient les règles du projet, la structure des fichiers et la table de validation.
2. Les compétences disponibles dans le référentiel se trouvent sous [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills) : `audio-analysis` (la couche « agent » de ce manuel), `i18n` et les compétences vidéo `remotion-*`. Les compétences de bibliothèque répertoriées sous `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` — sont installées globalement.
3. Un bon agent suit le cycle propre au projet : il lit la feuille de route et la note de conception relatives au domaine concerné, charge la compétence correspondante **avant** d'intervenir dans ce domaine, effectue la modification minimale, lance la validation des changements apportés, puis rend compte du résultat.
4. Vérifiez le résultat obtenu comme vous le feriez pour n'importe quel patch. Vous êtes responsable de ce que vous envoyez.

## Travailler manuellement

1. Créez une branche du dépôt à partir de `main`.
2. Suivez [000](000_install.md) pour la configuration et la compilation. Pour les travaux sur l'interface utilisateur dans le navigateur uniquement, il suffit de suivre `npm run dev`, puis `http://localhost:1420/preview.html`.
3. Apportez des modifications ciblées à la structure et au style existants — pas de refactorisations à la va-vite, et pas de nouvelle dépendance à moins que la tâche ne le justifie.
4. Vérifiez que la portée a bien été modifiée, puis ouvrez la demande de pull.

## Conventions

Ces règles sont appliquées par CI et résumées à partir de `AGENTS.md` :

- **Veillez à ce que le fichier reste « vert ».** Les fichiers sources doivent rester en dessous de 400 lignes ; le budget défini dans [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) ne fait que diminuer progressivement, il vaut donc mieux diviser un fichier plutôt que de le faire dépasser cette limite.
- **Pas de blocs copiés.** Une deuxième copie implique d'extraire un élément auxiliaire. La porte de clonage fonctionne comme un cliquet : corrigez le clone et réduisez `threshold` dans [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) au cours de la même modification.
- **Une seule liste, un seul endroit.** Choisissez l'élément de référence — une énumération, un document, un type — et faites en sorte que tout le reste y fasse référence ou l'importe. Lorsque deux interfaces doivent être cohérentes, ajoutez un test plutôt qu'un commentaire.
- **Des identifiants de type, pas des chaînes de caractères.** Analysez un identifiant une seule fois à la limite, puis utilisez l'énumération partout en interne ; n'ajoutez jamais un `String` parallèle.
- **Les fichiers générés sont créés automatiquement.** `src/bindings/` provient de `cargo test` (ts-rs) — ne le modifiez jamais manuellement, et validez le résultat régénéré lorsqu'un type de limite change.
- **Traduire le nouveau texte.** Chaque chaîne visible par l'utilisateur suit la compétence `i18n`.

## Que faire avant de battre son record personnel ?

Exécutez la commande la plus restrictive qui couvre la modification, puis arrêtez-vous. Une commande par problème : ne réexécutez pas la même étape.

| Tu as changé | Courir |
| --- | --- |
| Types ou logique du front-end | `npm run typecheck` ; une fonction d'aide pure prend également la valeur `npm run test:unit -- src/tests/<suite>.test.ts` |
| Logique Rust | `cargo check` sur `src-tauri/` ; ajouter `cargo test -p <crate> <filter>` pour les tests réussis |
| Un type de limite (IPC / projet) | `cargo test` — cela génère `src/bindings/` ; enregistrer le résultat |
| Uniquement l'interface utilisateur, la mise en page ou le CSS | `npm run dev`, puis `http://localhost:1420/preview.html` |
| Page d'accueil, pages de manuel, feuille de route, remerciements | `npm run check:landing`; `npm run build:landing` |
| Comportement visible de bout en bout | `npm run test:e2e -- --spec e2e/specs/<file>.spec.ts` |
| Lint / format / doublons / taille | le script correspondant `maid:*` ; `npm run maid` une fois avant le transfert |

N'exécutez `npm run build` que lorsque le faisceau lui-même est pertinent ; l'absence de `dist/` bloque `cargo check`.

## Licence des contributions

« Hey Listen » est publié sous la licence [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE), une licence de mise au domaine public. En contribuant, vous acceptez que votre contribution soit mise au domaine public selon les mêmes conditions.
