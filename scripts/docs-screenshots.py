"""Captures d'écran de la documentation (apps/web/public/docs-img/).

Rejoue les manipulations décrites dans le guide : si l'une d'elles ne fonctionne plus, le script échoue.
Usage, depuis la racine du dépôt :
    VITE_ACCOUNTS=1 VITE_SHARE_URL=http://localhost:8795 pnpm --filter ./apps/web build
    pip install playwright && playwright install chromium
    python3 scripts/docs-screenshots.py
Le script lance son propre serveur, avec une base temporaire et des comptes fictifs. Relancer le build ensuite.
"""
import os, re, signal, subprocess, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'apps/web/public/docs-img'
PORT = int(os.environ.get('DOCS_PORT', '8795'))
BASE = f'http://localhost:{PORT}'
PASSWORD = 'phrase de passe fictive'
TEACHER = ('Dominique Martin', 'dominique.martin@exemple.fr')
STUDENTS = [('Camille Durand', 'camille.durand@exemple.fr'), ('Sacha Petit', 'sacha.petit@exemple.fr')]

tmp = Path(tempfile.mkdtemp(prefix='docs-shots-'))
log = tmp / 'server.log'
env = {**os.environ, 'PUBLIC_URL': BASE, 'PORT': str(PORT), 'DATA_DIR': str(tmp / 'data'),
       'STATIC_DIR': str(ROOT / 'apps/web/dist'), 'COLLAB_REQUIRES_PLAN': '1'}
env.pop('SMTP_URL', None)


def mail_link(email: str, kind: str) -> str:
    """Dernier lien à usage unique envoyé à cette adresse (le serveur de développement écrit les mails sur sa sortie)."""
    for _ in range(50):
        found = None
        for block in log.read_text().split('--- mail à ')[1:]:
            if block.startswith(email):
                m = re.search(r'#/' + kind + r'/([\w-]+)', block)
                found = m.group(1) if m else found
        if found:
            return found
        time.sleep(0.1)
    raise RuntimeError(f'aucun lien « {kind} » pour {email}')


def new_page(browser, width=1440, height=900):
    ctx = browser.new_context(locale='fr-FR', timezone_id='Europe/Paris', viewport={'width': width, 'height': height},
                              device_scale_factor=2, color_scheme='light', service_workers='block')
    page = ctx.new_page()
    page.goto(BASE + '/app/')
    page.wait_for_selector('#canvas')
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(500)
    return page


def api(page, path: str, body=None, method='POST'):
    status = page.evaluate("""async ([path, body, method]) => (await fetch(path, { method,
        headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })).status""",
                           [path, body, method])
    assert status < 300, f'{path} : {status}'


def button(scope, name):
    return scope.get_by_role('button', name=name, exact=True)


def press(page, *keys):
    for k in keys:
        page.keyboard.press(k)
        page.wait_for_timeout(150)


def shot(target, name: str, **kw):
    target.screenshot(path=str(OUT / f'{name}.png'), animations='disabled', **kw)
    print('  ', name)


def drawing(page, name: str, pad=28):
    """Recadre sur le dessin seul, sans sélection ni aide clavier."""
    page.focus('#canvas')
    press(page, 'Escape', '0')
    # La mise en valeur d'un numéro présent dans un autre GRAFCET n'a pas sa place sur une figure.
    page.evaluate("() => { document.activeElement.blur(); document.querySelectorAll('#canvas .linked').forEach(e => e.classList.remove('linked')) }")
    hide = page.add_style_tag(content='#canvas ~ *, .stage > :not(#canvas), #canvas > :not(svg) { visibility: hidden !important }')
    page.wait_for_timeout(300)
    box = page.locator('#canvas svg.cv > g').first.bounding_box()
    shot(page, name, clip={'x': box['x'] - pad, 'y': box['y'] - pad, 'width': box['width'] + 2 * pad, 'height': box['height'] + 2 * pad})
    hide.evaluate('e => e.remove()')


def panel(page, name: str):
    """Panneau de droite, limité à la hauteur de son contenu."""
    side = page.locator('aside.side.right')
    box = side.bounding_box()
    bottom = side.evaluate("""e => Math.max(...[...e.querySelectorAll('.panel')].filter(p => p.offsetParent)
        .flatMap(p => [...p.children]).map(c => c.getBoundingClientRect().bottom))""")
    shot(page, name, clip={'x': box['x'], 'y': box['y'], 'width': box['width'], 'height': min(bottom + 14, box['y'] + box['height']) - box['y']})


def draft(page):
    page.locator('.gitem', has_text='Brouillon').click()
    page.wait_for_timeout(300)
    page.focus('#canvas')


def editor_shots(browser):
    page = new_page(browser, 1360, 840)
    shot(page, 'interface')
    page.context.close()

    # Prise en main : le premier GRAFCET, comme dans le guide (fenêtre étroite pour un cadrage lisible).
    page = new_page(browser, 1180, 760)
    draft(page)
    press(page, 't', 'e', 't', 'r')
    text_tab = page.locator('#tab-text')
    for label, value in (('Transition (1)', 'dcy'), ('Transition (2)', 'fc')):
        text_tab.click()
        page.locator('#pan-text .ol-btn', has_text=label).click()
        page.locator('#tab-props').click()
        page.get_by_label('Réceptivité', exact=True).fill(value)
    text_tab.click()
    page.locator('#pan-text .ol-btn', has_text='Étape 1').click()
    page.locator('#tab-props').click()
    button(page, 'Ajouter une action').click()
    page.get_by_label('Action (affectation ou libellé)').fill('KM1')
    expect(page.locator('.gitem', has_text='Brouillon').locator('.badge')).to_have_text('OK')
    drawing(page, 'premier-grafcet')

    button(page, 'Simulation').click()
    page.locator('#canvas g.el.enabled').first.click()
    page.wait_for_timeout(300)
    shot(page.locator('section.stage'), 'simulation')
    page.locator('#canvas g.el.enabled').first.click()
    button(page, 'Arrêter la simulation').click()
    page.context.close()

    # Réceptivité et vue texte, sur les exemples.
    page = new_page(browser)
    text_tab = page.locator('#tab-text')
    page.locator('.gitem', has_text='Station de tri').click()
    page.wait_for_timeout(300)
    text_tab.click()
    page.locator('#pan-text .ol-btn', has_text='Transition (3)').click()
    page.locator('#tab-props').click()
    panel(page, 'receptivite')
    page.locator('.gitem', has_text='Cycle vérin A').click()
    page.wait_for_timeout(300)
    text_tab.click()
    panel(page, 'vue-texte')
    page.context.close()

    # Divergence en OU, fermée par « Fusionner les fins ».
    page = new_page(browser)
    draft(page)
    press(page, 'o', 'e', 't', 'ArrowUp', 'ArrowUp', 'ArrowRight', 'e', 't')
    button(page, 'Fusionner les fins').click()
    press(page, 'ArrowLeft', 'Enter')
    expect(page.locator('.status')).to_contain_text('4 étapes')
    drawing(page, 'divergence-ou')
    page.locator('#tab-issues').click()
    panel(page, 'problemes')
    page.context.close()

    # Divergence en ET, synchronisée.
    page = new_page(browser)
    draft(page)
    press(page, 't', 'a')
    button(page, 'Fusionner les fins').click()
    press(page, 'ArrowRight', 'Enter')
    expect(page.locator('.status')).to_contain_text('2 transitions')
    drawing(page, 'divergence-et')
    page.context.close()


def class_shots(browser):
    teacher = new_page(browser, 1280, 900)
    name, email = TEACHER
    api(teacher, '/api/auth/register', {'name': name, 'email': email, 'password': PASSWORD, 'locale': 'fr'})
    api(teacher, '/api/auth/verify', {'token': mail_link(email, 'verify')})
    subprocess.run(['pnpm', '--filter', '@grafcet/server', 'plan', email, 'teacher'], cwd=ROOT, env=env, check=True, capture_output=True)
    api(teacher, '/api/auth/login', {'email': email, 'password': PASSWORD})
    teacher.reload()
    teacher.wait_for_selector('#canvas')

    button(teacher, 'Exporter').click()
    dialog = teacher.locator('dialog[open]')
    dialog.wait_for()
    teacher.wait_for_timeout(400)
    shot(dialog, 'exporter')
    teacher.keyboard.press('Escape')

    button(teacher, 'Classes').click()
    dialog = teacher.locator('dialog[open]')
    dialog.get_by_label('Nom de la classe').fill('BUT GEII 2 — groupe A')
    button(dialog, 'Créer la classe').click()
    opener = dialog.get_by_role('button', name='Ouvrir BUT GEII 2 — groupe A')
    if opener.count():
        opener.click()
    dialog.get_by_label('Liste des élèves').fill('\n'.join(f'{n}, {e}' for n, e in STUDENTS))
    button(dialog, 'Ajouter ces élèves').click()
    expect(dialog).to_contain_text("compte créé, lien d'activation envoyé")
    dialog.get_by_label('Titre du sujet').fill('TP 1 — Station de tri')
    dialog.get_by_label('Consignes (facultatif)').fill('Complétez le GRAFCET de la station de tri, puis simulez-le avant de rendre.')
    dialog.get_by_label('Date à rendre, à titre indicatif (facultatif)').fill('2027-01-15')
    button(dialog, 'Publier le sujet').click()
    expect(button(dialog, 'Ouvrir TP 1 — Station de tri')).to_be_visible()

    student = new_page(browser, 1280, 900)
    email = STUDENTS[0][1]
    api(student, '/api/auth/reset', {'token': mail_link(email, 'reset'), 'password': PASSWORD})
    api(student, '/api/auth/login', {'email': email, 'password': PASSWORD})
    student.reload()
    student.wait_for_selector('#canvas')

    def open_assignment(page):
        button(page, 'Classes').click()
        d = page.locator('dialog[open]')
        d.get_by_role('button', name='Ouvrir BUT GEII 2 — groupe A').click()
        d.get_by_role('button', name='Ouvrir TP 1 — Station de tri').click()
        return d

    d = open_assignment(student)
    button(d, 'Rendre mon travail').click()
    expect(d).to_contain_text('Reprendre mon travail')
    button(d, 'Fermer').click()

    button(teacher.locator('dialog[open]'), 'Fermer').click()
    d = open_assignment(teacher)
    d.get_by_role('button', name=re.compile(r'^Commenter.*Camille')).click()
    d.get_by_label('Nouveau commentaire').fill('Bon travail. Vérifiez l’exclusivité des deux premières branches.')
    button(d, 'Publier le commentaire').click()
    expect(d.locator('p, li').filter(has_text='Bon travail').first).to_be_visible()
    teacher.wait_for_timeout(300)
    teacher.evaluate("document.querySelector('dialog[open] .share-body').scrollTop = 0")
    shot(d, 'classe-rendus')

    button(student, 'Classes').click()
    d = student.locator('dialog[open]')
    d.get_by_role('button', name='Ouvrir BUT GEII 2 — groupe A').click()
    d.get_by_role('button', name='Ouvrir TP 1 — Station de tri').click()
    expect(d).to_contain_text('Bon travail')
    student.wait_for_timeout(300)
    shot(d, 'classe-sujet')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with log.open('w') as out:
        server = subprocess.Popen(['pnpm', '--filter', '@grafcet/server', 'start'], cwd=ROOT, env=env, stdout=out, stderr=subprocess.STDOUT, start_new_session=True)
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(BASE + '/api/health', timeout=1)
                break
            except OSError:
                time.sleep(0.2)
        else:
            raise RuntimeError('serveur non démarré :\n' + log.read_text())
        with sync_playwright() as p:
            browser = p.chromium.launch()
            editor_shots(browser)
            class_shots(browser)
            browser.close()
    finally:
        os.killpg(server.pid, signal.SIGTERM)


if __name__ == '__main__':
    main()
