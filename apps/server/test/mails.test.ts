import { describe, expect, it } from 'vitest';
import { compose, type MailKind } from '../src/mails';

const SITE = 'https://app.test';
const VARS = { name: 'Alice', who: 'Bob', project: 'Perceuse', class: 'GEII 2', role: 'viewer', date: '2027-01-05', url: SITE + '/app/#/reset/abcdefghij1234' };
const KINDS: MailKind[] = ['verify', 'exists', 'reset', 'invite', 'inactive', 'classWelcome', 'classInvite'];

describe('mails', () => {
  it.each(KINDS.flatMap((k) => ['fr', 'en'].map((l) => [k, l] as const)))('%s (%s) : texte et HTML complets', (kind, lang) => {
    const m = compose(kind, lang, 'a@ex.fr', VARS, SITE);
    expect(m.text).toContain('\n' + VARS.url + '\n');
    expect(m.html).toContain(`<html lang="${lang}">`);
    expect(m.html).toContain(`href="${VARS.url}"`);
    expect(m.html).toContain(SITE + (lang === 'en' ? '/en/legal/' : '/legal/'));
    expect(m.subject + m.text + m.html).not.toMatch(/\{(name|who|project|class|role|date|url|to)\}/);
  });

  it('traduit le rôle et écrit la date en toutes lettres', () => {
    expect(compose('invite', 'fr', 'a@ex.fr', VARS, SITE).text).toContain('« Lecteur »');
    expect(compose('inactive', 'fr', 'a@ex.fr', VARS, SITE).text).toContain('5 janvier 2027');
    expect(compose('inactive', 'en', 'a@ex.fr', VARS, SITE).text).toContain('5 January 2027');
  });

  it('échappe les valeurs saisies dans le HTML et interdit les retours à la ligne dans le sujet', () => {
    const m = compose('invite', 'fr', 'a@ex.fr', { ...VARS, who: 'Eve\r\nBcc: x@ex.fr', project: '<a href="https://piege.test">ici</a> $& {url}' }, SITE);
    expect(m.subject).not.toMatch(/[\r\n]/);
    expect(m.html).not.toContain('<a href="https://piege.test"');
    expect(m.html).toContain('&lt;a href=&quot;https://piege.test&quot;&gt;');
    expect(m.html).toContain('$&amp; {url}');
  });
});
