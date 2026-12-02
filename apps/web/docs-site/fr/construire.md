## Le principe

Une **séquence** alterne étapes et transitions. L'éditeur ne propose que les opérations qui gardent un GRAFCET structurellement correct : si une commande n'apparaît pas dans la barre, elle n'est pas possible sur la sélection.

## Insérer et supprimer

- **Étape** (<kbd>E</kbd>) et **Transition** (<kbd>T</kbd>) insèrent un élément près de la sélection. Quand c'est nécessaire, l'éditeur ajoute aussi l'élément intercalaire pour conserver l'alternance.
- Le choix **Avant** / **Après** de la barre de commandes fixe le côté d'insertion. Au clavier, <kbd>Maj</kbd> + lettre insère du côté opposé.
- **Supprimer** (<kbd>Suppr</kbd>) retire l'élément sélectionné et recolle la séquence. Si le résultat était incohérent, la suppression est refusée.

## Divergence en OU : choisir une branche

Dans une divergence en OU (barre simple), **une seule** branche est suivie. Chaque branche commence par une transition ; leurs réceptivités doivent être exclusives.

1. Sélectionnez une étape.
2. Cliquez sur **Divergence OU** (<kbd>O</kbd>). Si aucun élément ne suit, deux branches sont créées. Sinon, les éléments qui suivent forment la première branche.
3. Construisez chaque branche avec **Étape** et **Transition**.

Pour **fermer les branches**, chacune doit se terminer par une transition :

1. Sélectionnez la dernière transition d'une branche.
2. Cliquez sur **Fusionner les fins**.
3. Cliquez sur la dernière transition de l'autre branche. L'éditeur ajoute la convergence et l'étape qui la suit.

![Divergence en OU : après l'étape 0, deux branches commençant chacune par une transition se rejoignent sur l'étape 3.](/docs-img/divergence-ou.png "Une alternative ouverte puis refermée.")

## Divergence en ET : mener des branches en parallèle

Dans une divergence en ET (double barre), **toutes** les branches démarrent ensemble. Elle suit une transition et chaque branche commence par une étape.

1. Sélectionnez une transition.
2. Cliquez sur **Divergence ET** (<kbd>A</kbd>).
3. Construisez chaque branche. Pour la synchronisation, chacune doit se terminer par une étape.
4. Sélectionnez la dernière étape d'une branche, cliquez sur **Fusionner les fins**, puis sur la dernière étape de l'autre branche. La convergence attend que toutes les branches soient terminées.

![Divergence en ET : après la transition (1), deux branches commençant chacune par une étape se synchronisent sur la transition suivante.](/docs-img/divergence-et.png "Deux branches parallèles puis synchronisées.")

## Convergence ajoutée directement

La commande **Convergence OU** ou **ET** (<kbd>Maj</kbd>+<kbd>O</kbd> ou <kbd>Maj</kbd>+<kbd>A</kbd>) place une barre de convergence **sous** l'élément sélectionné : la séquence qui précède devient la première branche, une seconde branche apparaît à côté, à construire vers le haut.

## Branche vide qui rejoint une convergence

Une branche d'une divergence en OU peut ne contenir aucun élément (un emplacement « X ») et aller directement vers une convergence en ET. C'est le cas d'une étape qui a deux transitions de sortie, dont une est partagée avec une autre étape.

**En un geste.** Sélectionnez la dernière étape d'une séquence et cliquez sur **OU + ET** : l'éditeur crée la divergence OU (une branche avec sa transition, une branche vide), la convergence ET qui joint la branche vide à une nouvelle étape, et la transition qui suit.

**À partir d'un schéma existant**, selon ce que vous avez déjà :

- **Une convergence ET existe** : sélectionnez l'étape qui l'alimente et choisissez **Divergence OU**. La divergence s'intercale ; la voie d'origine devient une branche vide qui rejoint toujours la convergence.
- **Une divergence OU existe** : sélectionnez une de ses branches et cliquez sur **Branche vide** (groupe Branches). Une branche sans élément est ajoutée à droite, sans toucher aux transitions existantes.
- **Une étape existe déjà** (par exemple l'étape 12) : sélectionnez l'emplacement vide, cliquez sur **Fusionner les fins**, puis sur cette étape. Elles se rejoignent en une convergence, ET pour une étape, OU pour une transition. Cela marche aussi dans l'autre sens, depuis l'étape vers l'emplacement vide.

On peut aussi vider une branche en supprimant sa transition (<kbd>Suppr</kbd>), puis choisir **Convergence ET** sur l'emplacement vide.

## Gérer les branches

Le sélecteur **Nouvelle branche** (◀ ▶) de la barre de commandes choisit de quel côté arrive la branche créée par une divergence, une convergence ou un bouton **Branche vide**. Par défaut, à droite.

Sélectionnez une barre ou un élément d'une branche : vous pouvez ajouter une branche à gauche ou à droite, déplacer la branche, ou la supprimer.

## Renvois et liaisons

- **Renvoi** (<kbd>R</kbd>) part de la fin d'une séquence, de préférence vers l'étape initiale. La cible se change dans les propriétés du renvoi. Après une transition il vise une étape ; après une étape, une transition.
- **Renvoi vers…** vous fait choisir la cible en cliquant.
- **Relier à…** (<kbd>L</kbd>) relie la fin d'une séquence à un élément : selon le cas, les séquences fusionnent, une branche est ajoutée à une divergence ou à une convergence, sinon un renvoi est créé.
- **Fusionner les débuts** réunit deux débuts de séquence sous une même divergence.

Pendant qu'une commande attend sa cible, cliquez l'élément voulu (ou déplacez-vous avec les flèches puis <kbd>Entrée</kbd>). <kbd>Échap</kbd> annule.

## Éléments libres

Le menu **Plus ▾** crée une **nouvelle séquence** ou une divergence ou convergence **libre**, sans lien avec la sélection. C'est utile pour construire un grand schéma par morceaux, puis le relier. Un emplacement vide est dessiné par un « X » : complétez-le ou supprimez-le.

## Plusieurs GRAFCET

Un projet peut contenir plusieurs GRAFCET. La colonne de gauche permet d'en créer (**Nouveau**), de **Dupliquer** ou de **Supprimer** celui qui est ouvert. Supprimer le dernier GRAFCET le remplace par un GRAFCET vierge. Pour repartir de zéro, menu **Projet** > **Nouveau projet vierge** (annulable avec <kbd>Ctrl</kbd>+<kbd>Z</kbd>). Son nom se modifie dans les propriétés quand rien n'est sélectionné dans le dessin (<kbd>Échap</kbd>).

Une réceptivité peut tester l'étape d'un autre GRAFCET, par exemple `X3`. L'onglet **Problèmes** liste ces synchronisations. Quand vous sélectionnez une étape, les GRAFCET qui la citent, ou qui contiennent le même numéro, sont signalés.

## Numérotation

Le numéro d'une étape se modifie dans ses propriétés. Il peut contenir des lettres, des chiffres et `_`, et doit être unique dans le GRAFCET.

Le bouton **Renuméroter** (propriétés du GRAFCET) renumérote les étapes à partir de 0 et les transitions à partir de 1, et met à jour les références `Xn` **de ce GRAFCET**. Vérifiez à la main les références écrites dans d'autres GRAFCET et les ordres de forçage.

## Macro-étapes

Une macro-étape représente une partie de traitement détaillée dans un autre GRAFCET, son **expansion**.

1. Sélectionnez une étape et cochez **Macro-étape**. Les actions de l'étape sont alors retirées (**Annuler** les rétablit).
2. Cliquez sur **Créer l'expansion** : un GRAFCET est créé avec une étape d'entrée « E » et une étape de sortie « S ».
3. Complétez l'expansion entre ces deux étapes. Elle doit avoir exactement une entrée et une sortie.

Un double-clic sur la macro-étape ouvre son expansion.

## Étapes-tâches

La case **Étape-tâche** repère l'étape par un « T » (type « task » de SFCEdit). Le GRAFCET qui exécute la tâche est celui dont la première transition, après son étape initiale, teste cette étape.
