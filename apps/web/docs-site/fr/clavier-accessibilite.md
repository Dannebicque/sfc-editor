## Dans le dessin

Placez le focus sur le dessin (touche <kbd>Tab</kbd> ou clic). Les raccourcis ci-dessous n'agissent que dans ce cas, pour ne pas gêner la saisie ailleurs.

| Touche | Effet |
|---|---|
| Flèches | Déplacer le curseur d'élément en élément |
| <kbd>Début</kbd> / <kbd>Fin</kbd> | Premier / dernier élément |
| <kbd>E</kbd> / <kbd>T</kbd> | Insérer une étape / une transition |
| <kbd>Maj</kbd> + <kbd>E</kbd> ou <kbd>T</kbd> | Insérer du côté opposé |
| <kbd>O</kbd> / <kbd>A</kbd> | Divergence en OU / en ET après l'élément |
| <kbd>Maj</kbd> + <kbd>O</kbd> ou <kbd>A</kbd> | Convergence en OU / en ET sous l'élément |
| <kbd>R</kbd> | Renvoi |
| <kbd>L</kbd> | Relier à un autre élément (puis <kbd>Entrée</kbd> sur la cible) |
| <kbd>Suppr</kbd> ou <kbd>Retour arrière</kbd> | Supprimer |
| <kbd>Entrée</kbd> | Aller au champ principal des propriétés |
| <kbd>Échap</kbd> | Annuler une commande en attente, arrêter la simulation ou désélectionner |
| <kbd>Ctrl</kbd>+<kbd>Z</kbd> | Annuler (<kbd>⌘</kbd> sur Mac) |
| <kbd>Ctrl</kbd>+<kbd>Y</kbd> ou <kbd>Ctrl</kbd>+<kbd>Maj</kbd>+<kbd>Z</kbd> | Rétablir |
| <kbd>+</kbd> / <kbd>-</kbd> | Zoomer / dézoomer |
| <kbd>0</kbd> | Voir tout le GRAFCET |
| <kbd>?</kbd> | Légende des symboles |

En anglais, trois lettres changent : <kbd>S</kbd> pour une étape (*step*) et <kbd>J</kbd> pour un renvoi (*jump*) ; <kbd>T</kbd>, <kbd>O</kbd>, <kbd>A</kbd> et <kbd>L</kbd> sont identiques.

## Dans le reste de l'interface

- Dans les propriétés, <kbd>Échap</kbd> ramène le focus au dessin.
- Dans la barre de commandes, les flèches gauche et droite passent d'un bouton à l'autre.
- Les onglets **Propriétés**, **Problèmes** et **Texte** se parcourent avec <kbd>Tab</kbd>.
- Les fenêtres se ferment avec <kbd>Échap</kbd>.

## Lecteur d'écran et vue texte

La sélection et le résultat des commandes sont annoncés aux lecteurs d'écran.

L'onglet **Texte** donne l'équivalent textuel du schéma : les séquences, leurs éléments dans l'ordre, les divergences, convergences et renvois. Activer une ligne sélectionne l'élément correspondant, dont les propriétés s'affichent dans l'onglet voisin.

![Onglet Texte : liste des séquences du GRAFCET avec leurs étapes, transitions et barres.](/docs-img/vue-texte.png "La vue texte décrit le même GRAFCET que le dessin.")

Si votre lecteur d'écran intercepte les lettres, passez en mode « formulaire » ou « focus » sur le dessin pour que les raccourcis lui parviennent. La vue texte et les boutons permettent aussi de consulter et de modifier le schéma.

## Affichage

- **Thème** : automatique (selon le système), clair ou sombre.
- **Zoom** : boutons de la barre du haut, touches <kbd>+</kbd> et <kbd>-</kbd>, ou <kbd>Ctrl</kbd> + molette sur le dessin. La molette seule déplace le dessin.
- **Langue** : français ou anglais.

## Signaler un obstacle

L'accessibilité est une priorité du projet, et son audit complet reste à mener. Si quelque chose vous bloque, [signalez-le](https://github.com/Dannebicque/sfc-editor/issues) en précisant votre navigateur, votre technologie d'assistance et ce que vous essayiez de faire.
