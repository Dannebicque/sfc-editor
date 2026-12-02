## Ouvrir l'éditeur

Ouvrez [l'éditeur](/app/). Au premier lancement, un **projet de démonstration** est chargé : il contient deux exemples et un GRAFCET vide nommé « Brouillon », idéal pour s'entraîner.

Après une première visite, l'éditeur fonctionne aussi sans connexion. Votre navigateur peut vous proposer de l'installer comme une application.

## Découvrir l'écran

![Écran de l'éditeur avec le projet de démonstration : barre du haut, liste des GRAFCET à gauche, dessin au centre avec sa barre de commandes en bas, panneau des propriétés à droite et barre d'état.](/docs-img/interface.png "Le projet de démonstration à l'ouverture.")

| Zone | À quoi elle sert |
|---|---|
| Barre du haut | Annuler et rétablir, zoom, menu **Projet** (nouveau projet vierge, importer, exporter, partager), **Simulation**, compte, légende des symboles (**?**), langue et thème |
| Colonne de gauche | Nom du projet et liste de ses GRAFCET, avec leur état : « OK », avertissements (« av. ») ou erreurs (« err. ») |
| Dessin, au centre | Le GRAFCET ouvert. Cliquez un élément pour le sélectionner, faites glisser le fond pour vous déplacer |
| Barre de commandes, sous le dessin | Les actions **possibles** sur l'élément sélectionné : insérer, diverger, converger, relier, supprimer |
| Panneau de droite | Trois onglets : **Propriétés**, **Problèmes** et **Texte** |
| Barre d'état | L'élément sélectionné, le nombre d'étapes et de transitions, les problèmes |

Vous ne placez jamais les éléments à la main : le dessin est recalculé à partir de la structure. Insérer une étape au milieu ne demande aucun réajustement.

## Votre premier GRAFCET

Objectif : un cycle à deux étapes. Au départ, le système attend. Quand on appuie sur le départ cycle `dcy`, un moteur `KM1` tourne jusqu'à ce que le capteur `fc` soit atteint, puis le système revient à l'attente.

### 1. Poser la structure

1. Dans la colonne de gauche, cliquez sur **Brouillon**. S'il n'existe pas (vous avez déjà votre propre projet), cliquez sur **Nouveau**. Dans les deux cas, le GRAFCET contient une étape initiale numérotée 0, reconnaissable à son double carré.
2. Cliquez sur l'étape 0 pour la sélectionner.
3. Dans la barre de commandes, cliquez sur **Transition** (ou appuyez sur <kbd>T</kbd>).
4. Cliquez sur **Étape** (ou <kbd>E</kbd>).
5. Cliquez à nouveau sur **Transition** (ou <kbd>T</kbd>).
6. Cliquez sur **Renvoi** (ou <kbd>R</kbd>). Le renvoi ramène à l'étape initiale : le cycle est bouclé.

Les raccourcis clavier agissent quand le dessin a le focus, c'est-à-dire après un clic dans le dessin.

### 2. Écrire les conditions

1. Cliquez sur la transition (1). Dans l'onglet **Propriétés**, saisissez `dcy` dans le champ **Réceptivité**. Un message confirme que la syntaxe est valide.
2. Cliquez sur la transition (2) et saisissez `fc`.

### 3. Ajouter une action

1. Cliquez sur l'étape 1.
2. Dans **Propriétés**, cliquez sur **Ajouter une action**.
3. Dans le champ **Action**, saisissez `KM1`. Gardez le type **Continue** : le moteur est commandé tant que l'étape 1 est active.

![Le GRAFCET obtenu : étape initiale 0, transition dcy, étape 1 avec l'action KM1, transition fc, renvoi vers l'étape 0.](/docs-img/premier-grafcet.png "Le résultat attendu.")

Le GRAFCET doit maintenant afficher « OK » dans la colonne de gauche. Sinon, ouvrez l'onglet [**Problèmes**](/docs/verifier-simuler/).

### 4. Simuler

1. Cliquez sur **Simulation** dans la barre du haut. L'étape 0 devient active.
2. Cliquez sur la transition en surbrillance pour la franchir : l'étape 1 devient active.
3. Franchissez la transition (2) : vous revenez à l'étape 0.
4. Cliquez sur **Arrêter la simulation**.

### Une erreur ?

Utilisez **Annuler** (<kbd>Ctrl</kbd>+<kbd>Z</kbd>, ou <kbd>⌘</kbd>+<kbd>Z</kbd> sur Mac). Votre travail est enregistré automatiquement dans le navigateur ; pensez tout de même à l'[exporter dans un fichier](/docs/importer-exporter/).
