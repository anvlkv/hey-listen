---
slug: 013-contributing
locale: fr
sourceCommit: 028fffc
status: machine-translated
---

# 013 — Apportez vos idées, signalez des problèmes et contribuez au code

**En bref.** Hey Listen est gratuit et relève du domaine public, et toutes les contributions, quelle que soit leur ampleur, sont les bienvenues : un rapport de bogue, une idée de fonctionnalité ou une modification du code sous forme de pull request. Vous pouvez travailler manuellement ou confier la tâche à un agent IA — le dépôt est conçu pour les deux cas.

## Signalez un problème ou proposez une fonctionnalité

Ouvrez un [ticket](https://github.com/anvlkv/hey-listen/issues). Un rapport utile précise ce que vous avez fait, ce à quoi vous vous attendiez, ce qui s’est produit, ainsi que la version de l’application indiquée dans **Aide → À propos**. Un court fichier audio ou un projet `.heyl` ([009](009_projects.md)) permet souvent d’expliquer le problème plus rapidement que des mots.

Pour une fonctionnalité, décrivez le problème avant la solution. Ce qui est développé, ainsi que les contraintes de mise en page associées, figurent dans la [feuille de route](../development/000_roadmap.md) et les notes de conception qui l’accompagnent ; une proposition correspondant à un jalon ouvert sera donc plus facile à accepter.

## Envoyez une modification du code

Ouvrez une [pull request](https://github.com/anvlkv/hey-listen/pulls). Les petites corrections — une faute de frappe, un lien rompu, un bug évident — peuvent être directement intégrées à une PR. Pour tout travail plus important, ou pour une modification du comportement, ouvrez d’abord un ticket afin que la conception puisse être validée avant le début des travaux.

Dans la pull request, décrivez le problème, la modification et précisez exactement ce que vous avez exécuté. Indiquez ce que vous n’avez pas validé. Une modification de l’interface utilisateur sans capture d’écran « avant/après » est difficile à examiner.

## Travailler avec un agent

Le dépôt est conçu pour être modifié par des agents IA, et les responsables du projet travaillent de cette manière.

1. Fournissez à votre agent [`AGENTS.md`](https://github.com/anvlkv/hey-listen/blob/main/AGENTS.md). Il contient les règles du projet, la structure des fichiers et le tableau de validation.
2. Les compétences disponibles dans le dépôt se trouvent sous [`.agents/skills/`](https://github.com/anvlkv/hey-listen/tree/main/.agents/skills) : `audio-analysis` (la couche « agent » de ce manuel), `i18n` et les compétences vidéo `remotion-*`. Les compétences de bibliothèque répertoriées dans `AGENTS.md` — `tauri-2`, `solid-ts`, `solid-flow`, `solid-uplot`, `flexaudio`, `fundsp-audio`, `oxiaudio`, `symphonia`, `dockview-vanilla`, `astro`, `tauri-webdriver-e2e` — sont installées globalement.
3. Un bon agent suit la boucle propre au projet : lisez la feuille de route et la note de conception relative au domaine concerné, chargez la compétence correspondante **avant** d’intervenir sur ce domaine, effectuez la modification minimale, lancez la validation des modifications apportées, puis communiquez le résultat.
4. Vérifiez le résultat obtenu comme vous le feriez pour n’importe quel correctif. Vous êtes responsable de ce que vous envoyez.

## Travailler manuellement

1. Créez une branche du dépôt à partir de `main`.
2. Suivez [000](000_install.md) pour la configuration et la compilation. Le travail sur l’interface utilisateur (uniquement dans le navigateur) ne nécessite que `npm run dev`, puis `http://localhost:1420/preview.html`.
3. Apportez une modification ciblée à la structure et au style existants — pas de refactorisations aléatoires, et pas de nouvelle dépendance à moins que la tâche ne le justifie.
4. Vérifiez les modifications apportées, puis ouvrez la pull request.

## Conventions

Ces règles sont appliquées par l’intégration continue (CI) et résumées à partir de `AGENTS.md` :

- **Veillez à ce que la « maid » reste verte.** Les fichiers sources doivent rester en dessous de 400 lignes ; le budget indiqué dans [`fileSizes.json`](https://github.com/anvlkv/hey-listen/blob/main/scripts/maid-baseline/fileSizes.json) ne fait que diminuer progressivement, alors divisez un fichier plutôt que de le faire dépasser cette limite.
- **Pas de blocs copiés.** Une deuxième copie implique l’extraction d’une fonction d’aide. Le contrôle des clones fonctionne comme un mécanisme à cliquet : corrigez le clone et réduisez la valeur de `threshold` dans [`.jscpd.json`](https://github.com/anvlkv/hey-listen/blob/main/.jscpd.json) au cours de la même modification.
- **Une liste, un seul emplacement.** Choisissez le propriétaire — une énumération, un document, un type — et faites en sorte que tout le reste y renvoie ou l’importe. Lorsque deux interfaces doivent être cohérentes, ajoutez un test plutôt qu’un commentaire.
- **Des identifiants de type, pas des chaînes de caractères.** Analysez un identifiant une seule fois à la limite, puis réutilisez l’énumération partout en interne ; n’ajoutez jamais un `String` parallèle.
- **Les fichiers sont générés automatiquement.** `src/bindings/` provient de `cargo test` (ts-rs) — ne le modifiez jamais manuellement, et validez le résultat régénéré lorsqu’un type de délimiteur change.
- **Traduisez le nouveau texte.** Chaque chaîne de caractères visible par l’utilisateur suit la compétence `i18n`.

## Ce qu’il faut faire avant d’envoyer une pull request

Exécutez la commande la plus ciblée qui couvre la modification, puis arrêtez-vous. Une commande par modification — ne réexécutez pas la même commande.

| Vous avez modifié | Exécuter |
| --- | --- |
| Types ou logique du front-end | `npm run typecheck` ; une fonction d'aide pure reçoit également `npm run test:unit -- src/tests/<suite>.test.ts` |
| Logique Rust | `cargo check` en `src-tauri/` ; ajoutez `cargo test -p <crate> <filter>` pour les tests modifiés |
| Un type de limite (IPC / projet) | `cargo test` — cela génère `src/bindings/` ; validez le résultat |
| Interface utilisateur, mise en page ou CSS uniquement | `npm run dev`, puis `http://localhost:1420/preview.html` |
| Page d’accueil, pages de manuel, feuille de route, remerciements | `npm run check:landing`; `npm run build:landing` |
| Comportement visible de bout en bout | `npm run test:e2e -- --spec tests/tests/e2e/specs/<file>.spec.ts` |
| Lint / format / doublons / taille | le script `maid:*` correspondant ; `npm run maid` une fois avant de passer le relais |

N’exécutez `npm run build` que lorsque le bundle lui-même est pertinent ; un `dist/` manquant bloque `cargo check`.

## Licence des contributions

Hey Listen est publié sous la licence [Unlicense](https://github.com/anvlkv/hey-listen/blob/main/LICENSE), une dédicace au domaine public. En contribuant, vous acceptez que votre contribution soit dédicacée au domaine public selon les mêmes conditions.
