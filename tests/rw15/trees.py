"""Check Old Trails plant clicks, tree removal, history and reopening in the offline editor."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
BROWSER = runpy.run_path(str(HERE.parent / 'rco08/browser.py'))
require = BROWSER['require']
FIXTURE = HERE.parent/'rrs/fixtures/Old-Trails-RDA-15A.mappo.json'
DIGEST = 'daaf73310d597142d528ebf2e35e69147885fd87f6e476122d143ea1e4018611'
# RW-14 replanted a shrub at precisely this oak center. Original and
# previously saved maps have different surviving shrub coordinates.
OAK = (302.211, 156.514)
SHRUB = (315.813, 149.846)
LEGACY_SHRUB = (304.560, 170.736)
CAMERA = dict(x=OAK[0], y=OAK[1], zoom=13)


def load(page, doc):
    ui = lambda key: page.locator('#nw-'+key)
    page.set_default_timeout(25000)
    page.mouse.move(4, 4)
    ui('open').set_input_files(dict(name='Trees.mappo.json', mimeType='application/json',
                                    buffer=json.dumps(doc, separators=(',', ':')).encode()))
    page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")', timeout=60000)
    if ui('replace-discard').is_visible():
        ui('replace-discard').click()
    expect(ui('map-name')).to_have_text(doc['project']['world']['name'])
    expect(ui('undo')).to_be_disabled()
    page.wait_for_function("document.querySelector('#nw-map').dataset.rwPrimed==='true'", timeout=60000)


def save(page):
    with page.expect_download() as event:
        page.locator('#nw-save').click()
    return json.loads(event.value.path().read_bytes())


def same(a, b):
    for k in ('project', 'canvas', 'scatter', 'palette'):
        require(a.get(k) == b.get(k), 'Unexpected change to '+k)


def at(doc, site):
    return [r for r in doc['canvas']['decorations'] if (r['x'], r['y']) == site]


def exercise(page, report, doc, legacy):
    load(page, doc)
    ui = lambda key: page.locator('#nw-'+key)
    card = ui('yard-card')
    before = save(page)
    require(before['project'] == doc['project'], 'Loading changed physical objects')
    require(before['workspace']['view']['camera'] == CAMERA, 'Unexpected camera')
    site = LEGACY_SHRUB if legacy else SHRUB
    report.update(oak=OAK, shrub=site, initialRows=len(before['canvas']['decorations']))
    require([r['kind'] for r in at(before, OAK)] == ['oak'], 'A second object shares the oak center')
    require([r['kind'] for r in at(before, site)] == ['shrub'], 'Missing shrub decoration')
    require(not any(v['appearance'].get('key') in ('oak', 'pine', 'shrub')
                    for s in before.get('scatter', {}).get('sources', []) for v in s['variants']),
            'An active recipe can still regrow trees or shrubs')
    print('Old Trails', 'RW-14 save' if legacy else 'raw', report['initialRows'], flush=True)

    def pos(p):
        box = ui('map').bounding_box()
        return (round(box['x']+box['width']/2+(p[0]-OAK[0])*CAMERA['zoom']),
                round(box['y']+box['height']/2-(p[1]-OAK[1])*CAMERA['zoom']))

    def click(p, title=None):
        page.mouse.click(*pos(p))
        page.evaluate(BROWSER['CAMERA']['RAF'])
        if title:
            expect(card).to_be_visible()
            expect(card.locator('#yard-title')).to_have_text(title)
        else:
            expect(card).to_be_hidden()
            page.keyboard.press('Escape')
        page.mouse.move(4, 4)

    def action(key):
        card.locator('[data-action='+key+']').click()
        expect(card).to_be_hidden()

    def patch():
        page.mouse.move(4, 4)
        page.evaluate(BROWSER['CAMERA']['RAF'])
        data = ui('map').evaluate("""c=>Array.from(c.getContext('2d').getImageData(
                                Math.round(c.width/2)-8,Math.round(c.height/2)-8,16,16).data)""")
        return sha256(bytes(data)).hexdigest()

    def toggle():
        ui('view-layers').click()
        ui('layer-eye-decor').click()
        ui('layers-close').click()

    click(site, 'Shrub')
    action('close')
    report['withTree'] = patch()
    toggle()
    report['withoutDecor'] = patch()
    require(report['withTree'] != report['withoutDecor'], 'Tree remained with Decor hidden')
    click(site)
    toggle()
    click(OAK, 'Tree')
    action('delete')
    report['afterDelete'] = patch()
    deleted = save(page)
    require(not at(deleted, OAK), 'Another object appeared under the deleted tree')
    require(report['afterDelete'] != report['withTree'], 'Tree pixels survived deletion')
    require(deleted['canvas']['decorations'] ==
            [r for r in before['canvas']['decorations'] if r != at(before, OAK)[0]],
            'Tree deletion changed surrounding items')
    click(OAK)
    print('Tree deleted and center cleared', report['afterDelete'][:10], flush=True)
    if legacy:
        load(page, deleted)
        same(save(page), deleted)
        click(OAK)
        click(site, 'Shrub')
        action('close')
        report['reopened'] = True
        return

    ui('undo').click()
    same(save(page), before)
    click(OAK, 'Tree')
    action('close')
    ui('redo').click()
    same(save(page), deleted)
    click(OAK)
    click(site, 'Shrub')
    size = card.get_by_role('slider', name='Size', exact=True)
    size.press('Home')
    expect(size).to_have_value('25')
    action('close')
    resized = save(page)
    shrub = at(deleted, site)[0]
    require(at(resized, site) == [dict(shrub, scale=.25)] and shrub['scale'] != .25, 'Resize lost')
    click(site, 'Shrub')
    action('delete')
    removed = save(page)
    require(removed['canvas']['decorations'] ==
            [r for r in resized['canvas']['decorations'] if r != at(resized, site)[0]],
            'Shrub deletion changed other items')
    click(site)
    ui('undo').click()
    same(save(page), resized)
    click(site, 'Shrub')
    expect(size).to_have_value('25')
    action('close')
    ui('redo').click()
    same(save(page), removed)
    load(page, removed)
    same(save(page), removed)
    click(OAK)
    click(site)
    require(removed['project'] == before['project'], 'Edit changed physical objects')
    report.update(resized=True, undo=True, redo=True, reopened=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=['chromium', 'firefox'])
    parser.add_argument('html', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--rw14', type=Path, help='Also test a save from this pinned RW-14 HTML')
    args = parser.parse_args()
    raw = FIXTURE.read_bytes()
    require(sha256(raw).hexdigest() == DIGEST, 'Wrong Old Trails fixture')
    source = json.loads(raw)
    source['workspace'] = dict(schemaVersion=2, view=dict(camera=CAMERA, fitOnLoad=False))
    pin = json.loads((HERE.parent/'rdg06b/reference.json').read_bytes())['sha256']
    with sync_playwright() as pw:
        app = BROWSER['launch'](pw, args.engine)
        try:
            def run(page, report):
                exercise(page, report, source, False)
                if args.rw14:
                    exercise(page, report.setdefault('legacy', {}), saved, True)

            if args.rw14:
                prior = json.loads((HERE.parent/'rw14/reference.json').read_bytes())['sha256']

                def capture(page, row):
                    global saved
                    load(page, source)
                    saved = save(page)
                    require([r['kind'] for r in at(saved, OAK)] == ['oak'], 'RW-14 oak missing')
                    require(not at(saved, LEGACY_SHRUB), 'Expected an unconverted shrub')
                    row['priorRows'] = len(saved['canvas']['decorations'])

                historical = BROWSER['visit'](app, args.engine, args.rw14, prior, capture)
            result = BROWSER['visit'](app, args.engine, args.html, pin, run)
            if args.rw14:
                result['legacyInput'] = historical
        finally:
            app.close()
    with args.output.open('x') as out:
        json.dump(result, out, indent=2)
        out.write('\n')
    print('PASS Old Trails tree and shrub controls', args.engine)
