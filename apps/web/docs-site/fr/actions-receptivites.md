## Les actions d'une étape

Sélectionnez une étape, puis **Ajouter une action** dans les propriétés. Une étape peut avoir plusieurs actions, ou aucune (étape d'attente).

| Type | Quand l'action est exécutée | Exemple |
|---|---|---|
| **Continue** | Tant que l'étape est active | `KM1` |
| **Conditionnelle** | Tant que l'étape est active **et** que la condition est vraie | `V1`, condition `niveau_bas` |
| **À l'activation** ↑ | Une fois, quand l'étape devient active | `C := 0` |
| **À la désactivation** ↓ | Une fois, quand l'étape est désactivée | `C := C + 1` |
| **Sur événement** | Quand l'événement indiqué se produit | `C := C + 1`, événement `↑a` |

Une affectation (`:=`) est une action **mémorisée** : utilisez « À l'activation », « À la désactivation » ou « Sur événement ». Sur une action continue ou conditionnelle, l'éditeur affiche un avertissement.

La condition d'une action conditionnelle suit la même syntaxe qu'une réceptivité. L'événement d'une action sur événement contient en principe un front.

## Les actions d'une transition

Une transition peut aussi porter des actions, exécutées à son franchissement, avec une condition facultative.

## La réceptivité

La réceptivité est la condition de franchissement d'une transition. L'éditeur analyse sa syntaxe pendant la saisie et indique les variables utilisées.

![Panneau des propriétés d'une transition : réceptivité saisie, message de syntaxe valide avec la liste des variables et boutons d'insertion des opérateurs.](/docs-img/receptivite.png "La réceptivité est vérifiée pendant la saisie.")

| Notation | Signification | Exemple |
|---|---|---|
| `.` ou `·` ou `*` | ET | `dcy . capteur` |
| `+` | OU | `a + b` |
| `/` | NON | `/arret` |
| `↑` | Front montant | `↑bp` |
| `↓` | Front descendant | `↓bp` |
| `X` suivi d'un numéro | L'étape est active | `X3` |
| `t1/X2/3s` ou `3s/X2` | Temporisation : 3 s après l'activation de l'étape 2 | `5s/X4` |
| `<` `>` `<=` `>=` `=` `!=` | Comparaison | `temp >= 80` |
| `( )` ou `[ ]` | Groupement | `a . (b + c)` |
| `1` et `0` | Toujours vraie, jamais vraie | `1` |

Les durées s'écrivent avec `ms`, `s` ou `min`.

Les symboles difficiles à saisir, comme `↑` et `↓`, s'insèrent avec les **boutons placés sous le champ**.

> Le bouton **Symboles** de la barre du haut (touche <kbd>?</kbd> dans le dessin) affiche à tout moment la légende des éléments du GRAFCET et cette notation.

## Les noms des variables

Un nom de variable commence par une lettre ou `_`, suivie de lettres, de chiffres ou de `_`. Pas d'espace : écrivez `capt_entree`, pas « capteur entrée ». Les accents sont acceptés en GRAFCET, mais le profil [SFC d'automate](/docs/verifier-simuler/) signale les actions dont le nom n'est pas un identifiant utilisable dans un automate.

La liste des variables du GRAFCET ouvert s'affiche dans ses propriétés quand rien n'est sélectionné.
