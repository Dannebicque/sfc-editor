## La sauvegarde automatique

Sans compte, ou tant que vous travaillez sur votre projet local, tout est enregistré automatiquement **dans le navigateur de cet appareil**.

> **Attention.** Ce n'est pas une sauvegarde durable : effacer les données du navigateur, utiliser la navigation privée ou changer d'ordinateur fait perdre ou laisse le projet sur place. Sur un ordinateur partagé, la personne suivante qui utilise la même session voit votre projet. Exportez un fichier à la fin de chaque séance.

Le navigateur conserve **un seul projet local** à la fois (avec autant de GRAFCET que nécessaire). Pour en garder plusieurs, exportez-les dans des fichiers ou utilisez des [projets en ligne](/docs/comptes-projets/).

## Exporter

Ouvrez le menu **Projet**, puis **Exporter**, cochez les GRAFCET à inclure, choisissez un format puis téléchargez.

![Fenêtre d'export : formats proposés (fichiers, images et PDF, autres), choix des GRAFCET et aperçu.](/docs-img/exporter.png "La fenêtre d'export.")

| Format | À utiliser pour |
|---|---|
| **Projet (.grafcet)** | Sauvegarder et reprendre le travail sans aucune perte. Le fichier téléchargé se termine par `.grafcet.json` |
| **Archive ZIP** | Le projet entier, un fichier par GRAFCET |
| **Dossier** | Enregistrer le projet dans un dossier de l'ordinateur (proposé seulement par certains navigateurs) |
| **SFCEdit (XML)** | Ouvrir le travail dans SFCEdit |
| **PLCopen (XML)** | Outils d'automatisme compatibles PLCopen |
| **Image SVG** / **PNG** | Insérer un schéma dans un document (un fichier par GRAFCET) |
| **PDF** | Imprimer ou rendre un travail : dans la boîte d'impression, choisissez « Enregistrer au format PDF » |

Pour les formats SFCEdit et PLCopen, lisez le **rapport de conversion** affiché : il signale ce qui n'a pas d'équivalent (macro-étapes, certaines actions, fronts, renvois vers une transition…).

## Importer

Ouvrez le menu **Projet**, puis **Importer**, puis :

- **Ouvrir un fichier…** pour un projet SFC Editor (`.json`), un export SFCEdit ou PLCopen (`.xml`) ou une archive (`.zip`). Le format XML est reconnu automatiquement ;
- **Ouvrir un dossier…** pour un projet enregistré dans un dossier ;
- ou collez du JSON dans le champ : un projet complet remplace le projet, un seul GRAFCET est ajouté.

> Importer un projet **remplace le projet affiché**. Exportez d'abord ce que vous voulez garder. Juste après l'import, **Annuler** revient au projet précédent.

Vous venez de SFCEdit ? Importez votre fichier XML, puis contrôlez le dessin, le rapport de conversion et l'onglet **Problèmes**.

## Partager par un lien

Si l'installation le propose, **Partager** (menu **Projet**) publie une **copie figée** du projet et donne un lien à communiquer.

- Toute personne qui a le lien peut lire le projet : il n'y a pas de mot de passe. N'y mettez pas de données personnelles.
- Vos modifications ultérieures ne changent pas la copie publiée.
- Le lien expire à la date affichée. Vous pouvez le supprimer avant, depuis le même appareil, dans la fenêtre **Exporter**, au format **Lien de partage**.
- Ouvrir un lien reçu propose d'**ouvrir une copie**, qui remplace le projet affiché (**Annuler** revient en arrière).

Pour travailler à plusieurs sur un même projet, voyez les [projets en ligne](/docs/comptes-projets/).

## Les limites de l'essai sans compte

Quand l'installation propose des comptes et que vous n'êtes pas connecté :

- un projet est limité à **{{guestGrafcets}} GRAFCET** de **{{guestSteps}} étapes** chacun ;
- les formats SFCEdit, PLCopen, ZIP, Dossier et le partage par lien sont réservés aux comptes ;
- le fichier de projet, les images et le PDF restent disponibles.

Le projet de démonstration contient déjà {{guestGrafcets}} GRAFCET : pour en créer un nouveau sans compte, supprimez-en un ou utilisez « Brouillon ». Ces limites empêchent d'ajouter ; elles ne suppriment rien de ce qui existe.
