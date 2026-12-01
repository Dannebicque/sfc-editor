/**
 * Plan de la documentation (/docs/). Ajouter une page : une entrée ici, `fr/<slug>.md`, et `docs/<slug>/index.html`
 * (copie d'un autre ; `test/docs.test.ts` signale tout oubli).
 */
export interface DocPage { slug: string; title: string; description: string }
export interface DocGroup { title: string; pages: DocPage[] }

export const DOC_GROUPS: DocGroup[] = [
  { title: 'Commencer', pages: [
    { slug: '', title: 'Documentation', description: 'Guide d’utilisation de SFC Editor, l’éditeur de GRAFCET en ligne, pour les élèves, les étudiants et les enseignants.' },
    { slug: 'prise-en-main', title: 'Prise en main', description: 'Découvrir l’écran de SFC Editor et construire un premier GRAFCET en quelques minutes.' },
  ] },
  { title: 'Dessiner', pages: [
    { slug: 'construire', title: 'Construire un GRAFCET', description: 'Étapes, transitions, divergences, convergences, renvois, macro-étapes et GRAFCET multiples.' },
    { slug: 'actions-receptivites', title: 'Actions et réceptivités', description: 'Types d’actions et syntaxe des réceptivités reconnue par l’éditeur.' },
    { slug: 'verifier-simuler', title: 'Vérifier et simuler', description: 'Comprendre les problèmes signalés, simuler à jetons et donner des ordres de forçage.' },
  ] },
  { title: 'Utiliser', pages: [
    { slug: 'importer-exporter', title: 'Enregistrer, importer, exporter', description: 'Sauvegarde, formats SFCEdit et PLCopen, images, PDF et partage par lien.' },
    { slug: 'clavier-accessibilite', title: 'Clavier et accessibilité', description: 'Raccourcis clavier, lecteur d’écran, vue texte, zoom et thèmes.' },
    { slug: 'comptes-projets', title: 'Compte et projets en ligne', description: 'Créer un compte, enregistrer des projets en ligne, travailler à plusieurs et gérer ses données.' },
  ] },
  { title: 'En classe', pages: [
    { slug: 'classes-enseignant', title: 'Animer une classe', description: 'Créer une classe, ajouter des élèves, publier des sujets, suivre les rendus et commenter.' },
    { slug: 'classes-eleve', title: 'Travailler dans une classe', description: 'Activer son compte, ouvrir sa copie d’un sujet, rendre son travail et lire les commentaires.' },
  ] },
];

export const DOC_PAGES: DocPage[] = DOC_GROUPS.flatMap((g) => g.pages);
export const docPath = (slug: string): string => (slug ? `/docs/${slug}/` : '/docs/');
