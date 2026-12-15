---
slug: 009-projects
locale: fr
sourceCommit: ce35021
status: machine-translated
---

# 009 — Conserver, annuler et extraire les données

**En bref.** Un projet, c'est une fenêtre, une source, un espace de travail, et un fichier `.heyl` qui regroupe tout cela. La fonction « Annuler » permet de revenir en arrière dans l'historique des modifications ; les exportations extraient ces données sous une forme qui indique toujours leur provenance.

![La barre d'outils : le nom du projet et l'icône indiquant qu'il n'a pas été enregistré](../assets/009-project.png)

## Enregistrer et revenir en arrière

1. **Enregistrer** (`Cmd/Ctrl+S`) enregistre le projet ; **Enregistrer sous…** (`Shift+Cmd/Ctrl+S`) enregistre une copie. Le nom affiché dans la barre d'outils est suivi d'un point tant qu'il reste du travail non enregistré.
2. **Ouvrir un projet…** (`Cmd/Ctrl+O`), **Ouvrir les fichiers récents**, ou ouvrez le fichier à partir de votre système d'exploitation. **Nouveau projet** (`Cmd/Ctrl+N`) ouvre une page vierge ; **Nouvelle fenêtre** (`Shift+Cmd/Ctrl+N`) ouvre un deuxième projet indépendant.
3. Les flèches situées à côté du nom du projet permettent de passer au projet précédent ou suivant dans le même dossier (`Alt+Cmd/Ctrl+←/→`).
4. Les commandes **Annuler** (`Cmd/Ctrl+Z`) et **Rétablir** (`Shift+Cmd/Ctrl+Z`) permettent de parcourir les modifications apportées au projet. Dans un champ de texte, c'est la fonction d'annulation propre à ce champ qui s'applique.

Un fichier `.heyl` contient la source (avec son mode de stockage), les graphiques de filtrage et de synthèse, les paramètres partagés et les options propres à chaque outil, la fenêtre d'analyse, vos annotations, les onglets du Workbench, ainsi que toutes les comparaisons enregistrées — y compris l'audio de référence nécessaire à ces comparaisons.

## Extraire les données

**Une analyse.** La fenêtre contextuelle **Exporter** disponible dans n'importe quel onglet d'analyseur, ainsi que les mêmes actions dans le menu de cet onglet :

![Le menu d'exportation propre à chaque onglet](../assets/009-export-menu.png)

- **Données → JSON…** — une enveloppe auto-descriptive : ce qui a été exécuté, sur quelle fenêtre, avec quels paramètres.
- **Données → CSV…** — une matrice large, accompagnée d'un fichier de métadonnées (la case à cocher permet de l'activer ou de le désactiver).
- **Graphique → PNG…** — le graphique tel qu'il a été tracé, avec son thème et son niveau de zoom.
- **Copier le fichier CSV** — copier cette même matrice dans le presse-papiers.
- **Exporter toutes les analyses ouvertes…** — un fichier par outil ouvert, dans un dossier.

**Le contenu audio de la fenêtre.** L'onglet **Exporter** de l'activité permet d'enregistrer la fenêtre d'analyse sous forme de fichier.

![La piste d'exportation audio](../assets/009-export.png)

Choisissez le **format** (WAV, FLAC, AIFF), la **profondeur** (toutes les profondeurs prises en charge par le format) et les **canaux** (tous, un mixage mono ou un seul canal — avec le filtre appliqué, les sorties du graphique). **Appliquer le graphe de filtrage** traite l'exportation via votre filtre, indépendamment du commutateur de filtre de la timeline. L'exportation ne modifie jamais la source, le commutateur ni la fenêtre, et votre dernier format et votre dernière profondeur sont mémorisés.

L'exportation des données fonctionne également sans fenêtre ; l'application est nécessaire pour l'image du graphique et le fichier audio.

## Avancé — versions, liens et deux fenêtres

- **Les fichiers plus anciens** s'ouvrent normalement et sont mis à jour lors de leur ouverture ; la barre d'outils affiche `upgraded from vN` jusqu'à ce que vous enregistriez le fichier, ce qui permet d'enregistrer la version actuelle.
- **Un lien manquant** ouvre le projet avec une timeline vide et une boîte de dialogue permettant de localiser à nouveau le fichier ; l'enregistrement d'un lien irrécupérable propose d'intégrer le fichier audio encore présent en mémoire.
- **Deux projets simultanés** sont totalement indépendants : ils disposent chacun de leur propre fichier source, de leur propre fenêtre, de leurs propres onglets et de leurs propres fenêtres contextuelles. Un outil affiché dans une fenêtre contextuelle appartient au projet qui l'a ouvert.
- **Le remplacement de la source** entraîne la création d'un nouvel historique d'annulation, car les anciennes modifications concernent un fichier audio qui n'existe plus.
- Avant de fermer un projet contenant des modifications non enregistrées, le système vous demande d'abord votre confirmation.

| Clé | Est-ce que |
| --- | --- |
| `Cmd/Ctrl+S` / `Shift+Cmd/Ctrl+S` | Enregistrer / Enregistrer sous |
| `Cmd/Ctrl+O` / `Cmd/Ctrl+N` | Ouvrir un projet / Nouveau projet |
| `Shift+Cmd/Ctrl+N` | Nouvelle fenêtre |
| `Alt+Cmd/Ctrl+←` / `→` | Projet précédent / suivant dans le dossier |
| `Cmd/Ctrl+Z` / `Shift+Cmd/Ctrl+Z` | Annuler / Refaire |

## Avec un agent

```text
save_project   { path, storage: "embedded" | "linked", openTools: ["spectrum"], annotations: [] }
open_project   { path }
new_project    { }
export_analysis { tool: "spectrum", format: "csv", path }
export_all      { dir, tools: ["spectrum", "pitchYin"] }    # headless takes the list
export_chart    { tool: "spectrum", path }                  # app only: needs the canvas
```

Une commande interactive **Enregistrer** conserve les onglets ouverts et les comparaisons enregistrées. Une commande sans interface `save_project` écrit les données que vous lui transmettez : la source et son emplacement de stockage, la configuration, les annotations et les onglets à restaurer — il n'y a pas de mise en page à écrire sans fenêtre.

## Depuis la ligne de commande

```sh
hey-listen-cli project out.heyl --source song.wav --storage embedded \
  --start 52 --end 83.2 --open-tool spectrum --annotations notes.json
hey-listen-cli analyze song.heyl -t spectrum --out analysis/ --format json
hey-listen-cli migrate old.heyl              # upgrade one file in place (keeps a .bak)
```

L'interface CLI écrit dans le même conteneur que celui lu par l'application, et `migrate` met à jour un fichier sur place (de manière incrémentielle, atomique, avec une sauvegarde sauf si `--no-backup`). Un lot peut donc compiler des projets, les analyser et les transmettre à un utilisateur pour qu'il les ouvre.

Suivant : [Modifier l'apparence, mettre à jour, consulter le journal](010_appearance_and_log.md)
