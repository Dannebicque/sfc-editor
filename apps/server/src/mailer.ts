/** `text` : version de repli obligatoire ; `html` : version mise en forme (voir `mails.ts`). */
export interface Mail { to: string; subject: string; text: string; html?: string }
export interface Mailer { send(m: Mail): Promise<void> }

/** Développement : écrit le mail sur la sortie standard (contient des liens à usage unique : ne pas l'utiliser en production). */
export class ConsoleMailer implements Mailer {
  async send(m: Mail): Promise<void> { console.log(`\n--- mail à ${m.to} ---\n${m.subject}\n\n${m.text}\n---`); }
}

/** Tests : garde les mails en mémoire. */
export class MemoryMailer implements Mailer {
  sent: Mail[] = [];
  async send(m: Mail): Promise<void> { this.sent.push(m); }
  last(to?: string): Mail | undefined { return [...this.sent].reverse().find((m) => !to || m.to === to); }
}

/** Production : SMTP (nodemailer). `url` : `smtps://utilisateur:motdepasse@hote:465`. */
export async function smtpMailer(url: string, from: string): Promise<Mailer> {
  const { createTransport } = await import('nodemailer');
  const transport = createTransport(url);
  // `Auto-Submitted` : évite les réponses automatiques (absences) à ces messages.
  const headers = { 'Auto-Submitted': 'auto-generated' };
  return { send: async (m) => { await transport.sendMail({ from, to: m.to, subject: m.subject, text: m.text, html: m.html, headers }); } };
}
