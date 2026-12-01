/**
 * Modèles des mails (fr / en). Chaque mail a la même structure : titre, salutation, texte, bouton d'action, précisions,
 * pied de page. Elle produit à la fois la version texte et la version HTML.
 * HTML : tableaux de présentation et styles en ligne (clients mail), aucune image ni ressource distante.
 */
import type { Mail } from './mailer';

type Locale = 'fr' | 'en';
interface Template { subject: string; title: string; greeting: string; intro: string[]; action: string; notes: string[] }

const T = {
  verify: {
    fr: { subject: 'Confirmez votre adresse email', title: 'Confirmez votre adresse email', greeting: 'Bonjour {name},',
      intro: ['Confirmez votre adresse pour finaliser votre compte SFC Editor.'], action: 'Confirmer mon adresse',
      notes: ['Ce lien est valable 24 heures et ne sert qu\'une fois.', 'Si vous n\'avez pas créé de compte, ignorez ce message.'] },
    en: { subject: 'Confirm your email address', title: 'Confirm your email address', greeting: 'Hello {name},',
      intro: ['Confirm your address to finish setting up your SFC Editor account.'], action: 'Confirm my address',
      notes: ['This link is valid for 24 hours and can only be used once.', 'If you did not create an account, ignore this message.'] },
  },
  exists: {
    fr: { subject: 'Vous avez déjà un compte', title: 'Vous avez déjà un compte', greeting: 'Bonjour,',
      intro: ['Quelqu\'un a tenté de créer un compte SFC Editor avec cette adresse, mais un compte existe déjà.', 'Connectez-vous comme d\'habitude. Mot de passe oublié ? Vous pouvez le réinitialiser.'],
      action: 'Réinitialiser mon mot de passe', notes: ['Si ce n\'était pas vous, ignorez ce message : votre compte reste inchangé.'] },
    en: { subject: 'You already have an account', title: 'You already have an account', greeting: 'Hello,',
      intro: ['Someone tried to create an SFC Editor account with this address, but one already exists.', 'Sign in as usual. Forgotten your password? You can reset it.'],
      action: 'Reset my password', notes: ['If this was not you, ignore this message: your account is unchanged.'] },
  },
  reset: {
    fr: { subject: 'Réinitialisation de votre mot de passe', title: 'Réinitialisation du mot de passe', greeting: 'Bonjour {name},',
      intro: ['Vous avez demandé à réinitialiser le mot de passe de votre compte SFC Editor.'], action: 'Choisir un nouveau mot de passe',
      notes: ['Ce lien est valable 1 heure et ne sert qu\'une fois.', 'Si vous n\'avez rien demandé, ignorez ce message : votre mot de passe reste inchangé.'] },
    en: { subject: 'Reset your password', title: 'Password reset', greeting: 'Hello {name},',
      intro: ['You asked to reset the password of your SFC Editor account.'], action: 'Choose a new password',
      notes: ['This link is valid for 1 hour and can only be used once.', 'If you did not ask for this, ignore this message: your password is unchanged.'] },
  },
  invite: {
    fr: { subject: '{who} vous invite sur un GRAFCET', title: 'Invitation à collaborer', greeting: 'Bonjour,',
      intro: ['{who} vous invite à collaborer sur le projet « {project} » avec le rôle « {role} ».'], action: 'Voir l\'invitation',
      notes: ['Connectez-vous avec cette adresse email (ou créez un compte avec elle), puis acceptez l\'invitation.', 'Si vous ne connaissez pas cette personne, ignorez ce message.'] },
    en: { subject: '{who} invites you to a GRAFCET', title: 'Invitation to collaborate', greeting: 'Hello,',
      intro: ['{who} invites you to collaborate on the project "{project}" with the "{role}" role.'], action: 'View the invitation',
      notes: ['Sign in with this email address (or create an account with it), then accept the invitation.', 'If you do not know this person, ignore this message.'] },
  },
  inactive: {
    fr: { subject: 'Votre compte sera supprimé faute d\'activité', title: 'Votre compte va être supprimé', greeting: 'Bonjour {name},',
      intro: ['Vous ne vous êtes pas connecté·e à SFC Editor depuis longtemps.', 'Sans connexion de votre part avant le {date}, votre compte et vos projets en ligne seront supprimés définitivement. Pour les conserver, connectez-vous simplement.'],
      action: 'Me connecter', notes: ['Pour garder une copie de vos projets, exportez-les avant cette date.'] },
    en: { subject: 'Your account will be deleted due to inactivity', title: 'Your account is about to be deleted', greeting: 'Hello {name},',
      intro: ['You have not signed in to SFC Editor for a long time.', 'Unless you sign in before {date}, your account and online projects will be permanently deleted. To keep them, simply sign in.'],
      action: 'Sign in', notes: ['To keep a copy of your projects, export them before that date.'] },
  },
  classWelcome: {
    fr: { subject: '{who} vous a créé un compte pour la classe « {class} »', title: 'Activez votre compte', greeting: 'Bonjour {name},',
      intro: ['{who} vous a inscrit·e à la classe « {class} » sur SFC Editor, un éditeur de GRAFCET.', 'Pour activer votre compte, choisissez votre mot de passe.'],
      action: 'Activer mon compte', notes: ['Ce lien est valable 14 jours et ne sert qu\'une fois.', 'Si vous ne connaissez pas cette personne, ignorez ce message : sans activation, le compte reste inutilisable.'] },
    en: { subject: '{who} created an account for you in the class "{class}"', title: 'Activate your account', greeting: 'Hello {name},',
      intro: ['{who} enrolled you in the class "{class}" on SFC Editor, a GRAFCET editor.', 'To activate your account, choose your password.'],
      action: 'Activate my account', notes: ['This link is valid for 14 days and can only be used once.', 'If you do not know this person, ignore this message: without activation the account stays unusable.'] },
  },
  classInvite: {
    fr: { subject: '{who} vous invite dans la classe « {class} »', title: 'Invitation dans une classe', greeting: 'Bonjour,',
      intro: ['{who} vous invite à rejoindre la classe « {class} » sur SFC Editor.'], action: 'Voir l\'invitation',
      notes: ['Connectez-vous avec cette adresse email, puis acceptez l\'invitation.', 'Si vous ne connaissez pas cette personne, ignorez ce message.'] },
    en: { subject: '{who} invites you to the class "{class}"', title: 'Class invitation', greeting: 'Hello,',
      intro: ['{who} invites you to join the class "{class}" on SFC Editor.'], action: 'View the invitation',
      notes: ['Sign in with this email address, then accept the invitation.', 'If you do not know this person, ignore this message.'] },
  },
} satisfies Record<string, Record<Locale, Template>>;

export type MailKind = keyof typeof T;

const ROLES: Record<Locale, Record<string, string>> = { fr: { editor: 'Éditeur', viewer: 'Lecteur' }, en: { editor: 'Editor', viewer: 'Viewer' } };

const L = {
  fr: { fallback: 'Le bouton ne fonctionne pas ? Copiez cette adresse dans votre navigateur :', tagline: 'Éditeur de GRAFCET (IEC 60848)', auto: 'Message automatique envoyé à {to}.', legal: 'Mentions légales et confidentialité', legalPath: '/legal/' },
  en: { fallback: 'Button not working? Copy this address into your browser:', tagline: 'GRAFCET / SFC editor (IEC 60848)', auto: 'Automated message sent to {to}.', legal: 'Legal notice and privacy', legalPath: '/en/legal/' },
};

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);

const FONT = "font-family:'IBM Plex Sans',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

function html(lang: Locale, t: Template, to: string, url: string, site: string): string {
  const l = L[lang];
  const p = (s: string, cls = 'ink', size = 16): string => `<p class="${cls}" style="margin:0 0 16px;font-size:${size}px;line-height:1.6;color:${cls === 'ink' ? '#12201d' : '#41504b'}">${esc(s)}</p>`;
  const link = (href: string, label: string): string => `<a class="link" href="${esc(href)}" style="color:#0a6f82;text-decoration:underline">${esc(label)}</a>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${esc(t.subject)}</title>
<style>
@media (prefers-color-scheme: dark) {
  .bg { background:#0a100f !important; }
  .card { background:#111a18 !important; border-color:#24332f !important; }
  .ink { color:#e3ece9 !important; }
  .soft { color:#a9b9b4 !important; }
  .link { color:#4cc7db !important; }
  .btn { background:#4cc7db !important; }
  .btn a { color:#04222a !important; }
}
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:#f3f6f5">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${esc(t.intro[0]!)}</div>
<table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f3f6f5;${FONT}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="background:#0a6f82;border-radius:12px 12px 0 0;padding:18px 28px">
<span style="font-size:20px;font-weight:600;color:#ffffff">SFC Editor</span>
</td></tr>
<tr><td class="card" style="background:#ffffff;border:1px solid #ccd5d1;border-top:0;border-radius:0 0 12px 12px;padding:28px">
<h1 class="ink" style="margin:0 0 20px;font-size:22px;line-height:1.3;color:#12201d">${esc(t.title)}</h1>
${[t.greeting, ...t.intro].map((s) => p(s)).join('\n')}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px">
<tr><td class="btn" style="background:#0a6f82;border-radius:8px;mso-padding-alt:14px 24px">
<a href="${esc(url)}" style="display:inline-block;padding:14px 24px;font-size:16px;font-weight:600;line-height:20px;color:#ffffff;text-decoration:none">${esc(t.action)}</a>
</td></tr>
</table>
${t.notes.map((s) => p(s, 'soft', 15)).join('\n')}
<p class="soft" style="margin:24px 0 0;padding-top:16px;border-top:1px solid #ccd5d1;font-size:14px;line-height:1.5;color:#41504b">${esc(l.fallback)}<br><span style="word-break:break-all">${link(url, url)}</span></p>
</td></tr>
<tr><td style="padding:16px 28px">
<p class="soft" style="margin:0;font-size:13px;line-height:1.6;color:#41504b">${link(site + '/', 'SFC Editor')} — ${esc(l.tagline)}<br>${esc(l.auto.replace('{to}', () => to))}<br>${link(site + l.legalPath, l.legal)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

/**
 * Compose un mail à partir d'un modèle. `site` : adresse publique, sans barre finale (pied de page).
 * Les valeurs fournies par les personnes (noms, titres) sont privées de retours à la ligne, et échappées dans la version HTML.
 */
export function compose(kind: MailKind, locale: string, to: string, vars: Record<string, string> & { url: string }, site: string): Mail {
  const lang: Locale = locale === 'en' ? 'en' : 'fr';
  const values: Record<string, string> = { ...vars };
  if (values.role) values.role = ROLES[lang][values.role] ?? values.role;
  // Date reçue au format ISO (AAAA-MM-JJ), affichée en toutes lettres.
  if (values.date) values.date = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(values.date));
  const fill = (s: string): string => s.replace(/\{(\w+)\}/g, (_, k: string) => (values[k] ?? '').replace(/[\r\n]+/g, ' '));
  const raw: Template = T[kind][lang];
  const t: Template = {
    subject: fill(raw.subject), title: fill(raw.title), greeting: fill(raw.greeting),
    intro: raw.intro.map(fill), action: raw.action, notes: raw.notes.map(fill),
  };
  const l = L[lang];
  const text = [
    t.greeting, ...t.intro, `${t.action}${lang === 'fr' ? ' :' : ':'}\n${vars.url}`, ...t.notes,
    `-- \nSFC Editor — ${l.tagline}\n${site}/\n${l.auto.replace('{to}', () => to)}\n${l.legal}${lang === 'fr' ? ' :' : ':'} ${site}${l.legalPath}`,
  ].join('\n\n');
  return { to, subject: t.subject, text, html: html(lang, t, to, vars.url, site) };
}
