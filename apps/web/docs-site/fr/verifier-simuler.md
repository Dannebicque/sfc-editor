## L'onglet Problèmes

La vérification est permanente. L'onglet **Problèmes** du panneau de droite liste les erreurs et les avertissements du GRAFCET ouvert ; cliquez sur une ligne pour sélectionner l'élément concerné.

![Onglet Problèmes listant des avertissements sur des réceptivités vides et un GRAFCET non bouclé.](/docs-img/problemes.png "Chaque ligne mène à l'élément à corriger.")

Une **erreur** rend le GRAFCET incorrect. Un **avertissement** signale un point à vérifier : il peut être volontaire.

## Les messages les plus fréquents

| Message | Que faire |
|---|---|
| Aucune étape initiale | Sélectionnez une étape et cochez **Étape initiale** |
| Numéro d'étape utilisé plusieurs fois | Changez un numéro, ou utilisez **Renuméroter** |
| Réceptivité vide | Saisissez la condition de la transition (`1` si elle est toujours vraie) |
| Erreur de syntaxe dans une réceptivité | Voir la [syntaxe](/docs/actions-receptivites/) : opérande manquant, parenthèse non fermée… |
| L'étape Xn n'existe pas | Corrigez le numéro testé |
| Un renvoi n'a plus de cible | Choisissez une nouvelle cible dans les propriétés du renvoi |
| Étape sans suite : le GRAFCET n'est pas bouclé | Ajoutez une transition puis un renvoi |
| Élément inaccessible depuis l'étape initiale | Reliez la séquence isolée au reste du schéma |
| Emplacement vide (X) | Complétez la branche ou supprimez-la |
| Exclusivité non démontrée (divergence en OU) | Rendez les réceptivités exclusives, par exemple `a` et `/a . b` |

## Choisir un profil de vérification

| Profil | Pour qui, et ce qu'il ajoute aux contrôles communs |
|---|---|
| **GRAFCET (IEC 60848)** | Le GRAFCET comme langage de spécification ; contrôle l'exclusivité des divergences en OU. C'est le choix par défaut |
| **SFC d'automate (CEI 61131-3)** | Programmation d'automate : renvois, fronts et noms compatibles |
| **Export PLCopen** | Les règles du SFC, plus les limites de l'export PLCopen XML |

## La simulation

Cliquez sur **Simulation** dans la barre du haut. Les étapes initiales sont activées. Il s'agit d'une **simulation à jetons** : les réceptivités ne sont pas calculées. C'est vous qui décidez qu'une condition devient vraie en franchissant la transition.

- Les transitions franchissables sont mises en surbrillance : cliquez sur l'une d'elles.
- **Réinitialiser** revient à la situation initiale.
- **Arrêter la simulation** (<kbd>Échap</kbd> dans le dessin) rend la main à l'édition.

Les expansions des macro-étapes sont simulées avec le GRAFCET qui les contient.

![Simulation en cours : l'étape active et la transition franchissable sont mises en évidence, avec les commandes de simulation sous le dessin.](/docs-img/simulation.png "En simulation, on franchit les transitions une à une.")

Au clavier : les flèches déplacent le curseur, <kbd>Entrée</kbd> ou <kbd>Espace</kbd> franchit la transition, <kbd>Maj</kbd>+<kbd>Entrée</kbd> active ou désactive une étape.

## Les forçages

Pendant la simulation, vous pouvez agir sur le GRAFCET affiché :

| Bouton | Effet |
|---|---|
| `{INIT}` | Remet le GRAFCET dans sa situation initiale |
| `{}` | Désactive toutes ses étapes |
| `{*}` | Fige le GRAFCET ; un second appui le libère |

<kbd>Maj</kbd> + clic sur une étape l'active ou la désactive.

Un ordre de forçage peut aussi être écrit dans une action continue ou à l'activation, sous la forme `Nom{…}`, où `Nom` est le nom exact du GRAFCET visé : `GP{INIT}`, `GP{}`, `GP{*}` ou `GP{X1,X3}`. Il s'applique en simulation tant que l'étape qui le porte est active.
