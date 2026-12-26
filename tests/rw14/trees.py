"""Use real clicks on two known High Pass scatter trees in the offline editor."""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import runpy

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
BROWSER = runpy.run_path(str(HERE.parent / 'rco08/browser.py'))
require = BROWSER['require']

# Locations from the pinned RW-13 starter, confirmed by the wood 4 inspector.
OAK = (-314.682, 66.897)   # w1e4:596143227:-44:9
PINE = (-329.740, 81.459)  # w1e4:596143227:-46:11
# All built-in tree centers from RW-13 nwScatterPresentation on the saved
# starter. Sort by species and coordinates in metres, mapping pine to spruce.
HIGH_PASS_SITES = 'db84ac5183b2880d870203ffa75d3edc4d6cc13712e330d0d1e9b66b0e290786'


def check(page, report, baseline):
    ui = lambda k: page.locator('#nw-' + k)
    card = ui('yard-card')
    canvas = ui('map')
    page.set_default_timeout(18000)
    states = report['states'] = {}

    def save(label):
        with page.expect_download() as event:
            ui('save').click()
        doc = json.loads(event.value.path().read_bytes())
        require(doc['project']['world']['name'] == 'High Pass', 'Unexpected starter')
        data = doc.get('canvas', {})
        states[label] = dict(rows=len(data.get('decorations', [])),
                             canvas=sha256(json.dumps(data, sort_keys=True).encode()).hexdigest())
        print(label, states[label]['rows'], states[label]['canvas'][:12], flush=True)
        return doc

    original = save('starter')
    pose = report['camera'] = original['workspace']['view']['camera']
    report['sites'] = dict(oak=OAK, pine=PINE)

    def pos(site):
        box = canvas.bounding_box()
        return (round(box['x'] + box['width']/2 + (site[0]-pose['x'])*pose['zoom']),
                round(box['y'] + box['height']/2 - (site[1]-pose['y'])*pose['zoom']))

    def close():
        card.locator('[data-action=close]').click()
        expect(card).to_be_hidden()

    def site_click(site, title=None):
        page.mouse.click(*pos(site))
        page.evaluate(BROWSER['CAMERA']['RAF'])
        if title:
            expect(card).to_be_visible()
            expect(card.locator('#yard-title')).to_have_text(title)
        else:
            expect(card).to_be_hidden()
            page.keyboard.press('Escape')
        page.mouse.move(5, 5)

    if baseline:
        site_click(OAK)
        site_click(PINE)
        ui('add').click()
        ui('add-forest').click()
        ui('scatter-source').select_option('w1e4')
        ui('scatter-inspect').click()
        for site, kind in [(OAK, 'oak'), (PINE, 'pine')]:
            page.mouse.click(*pos(site))
            expect(ui('scatter-instance-name')).to_have_text('Selected visual variant: ' + kind)
        report['scatterOnly'] = True
        return

    def rows(doc):
        return doc['canvas'].get('decorations', [])

    def locate(doc, site, kind):
        found = [r for r in rows(doc) if r['kind'] == kind and math.dist((r['x'], r['y']), site) < .001]
        require(len(found) == 1, 'Expected one ' + kind + ' at ' + str(site))
        return found[0]

    locations = sorted(f"{r['kind']} {r['x']:.3f} {r['y']:.3f}"
                       for r in rows(original) if r['kind'] in ('oak', 'spruce'))
    report['trees'] = {key: sum(r['kind'] == key for r in rows(original)) for key in ('oak', 'spruce')}
    report['locations'] = sha256('\n'.join(locations).encode()).hexdigest()
    require(report['trees'] == {'oak': 141, 'spruce': 33} and report['locations'] == HIGH_PASS_SITES,
            'Changed High Pass tree locations or counts')
    require(not any(v['appearance'].get('key') in ('oak', 'pine')
                    for source in original.get('scatter', {}).get('sources', [])
                    for v in source['variants']), 'Tree recipes could redraw duplicate crowns')

    initial_tree = locate(original, OAK, 'oak')
    initial_spruce = locate(original, PINE, 'spruce')
    crowns = report['crowns'] = {}

    def capture(label):
        page.mouse.move(5, 5)
        page.evaluate(BROWSER['CAMERA']['RAF'])
        pixels = canvas.evaluate("""(canvas, sites) => {
            const rect = canvas.getBoundingClientRect(), ctx = canvas.getContext('2d');
            return sites.map(([x,y]) => Array.from(ctx.getImageData(
                Math.round((x-rect.x)*canvas.width/rect.width)-3,
                Math.round((y-rect.y)*canvas.height/rect.height)-3, 7, 7).data));
        }""", [pos(OAK), pos(PINE)])
        crowns[label] = [sha256(bytes(p)).hexdigest() for p in pixels]

    capture('starter')
    report['plainClick'] = {}
    for site, item, title in [(OAK, initial_tree, 'Tree'), (PINE, initial_spruce, 'Blue spruce')]:
        site_click(site, title)
        close()
        report['plainClick'][item['kind']] = title

    def layer(button):
        ui('view-layers').click()
        ui('layer-' + button + '-decor').click()
        ui('layers-close').click()

    layer('lock')
    site_click(OAK)
    layer('lock')
    layer('eye')
    capture('hidden')
    require(all(a != b for a, b in zip(crowns['starter'], crowns['hidden'])),
            'A crown remained visible with Decor hidden')
    site_click(PINE)
    layer('eye')
    layer('isolate')
    site_click(OAK, 'Tree')
    close()
    site_click(PINE, 'Blue spruce')
    close()
    ui('layer-restore').click()
    require(save('visibility')['canvas'] == original['canvas'], 'Layer controls edited decorations')
    report['layers'] = True

    site_click(OAK, 'Tree')
    size = card.get_by_role('slider', name='Size', exact=True)
    size.press('Home')
    expect(size).to_have_value('25')
    close()
    resized = save('resized')
    tree = locate(resized, OAK, 'oak')
    require(tree == dict(initial_tree, scale=.25) and tree != initial_tree, 'Size edit was lost')
    require(rows(resized) == [tree if r == initial_tree else r for r in rows(original)],
            'Size edit changed other decorations')
    first = pos(OAK)
    page.mouse.move(*first)
    page.mouse.down()
    page.mouse.move(first[0]+22, first[1]+12, steps=4)
    page.mouse.up()
    expect(card).to_be_visible()
    expect(card.locator('#yard-title')).to_have_text('Tree')
    close()
    moved = save('moved')
    target = (OAK[0]+22/pose['zoom'], OAK[1]-12/pose['zoom'])
    oak = locate(moved, target, 'oak')
    require(rows(moved) == [oak if r == tree else r for r in rows(resized)], 'Drag changed other trees')
    require(appearance(oak) == appearance(tree), 'Drag changed tree appearance')
    site_click(OAK)
    site_click(target, 'Tree')
    card.locator('[data-action=copy]').click()
    expect(card).to_be_visible()
    close()
    copied = save('duplicate')
    require(rows(copied)[:-1] == rows(moved) and appearance(rows(copied)[-1]) == appearance(oak),
            'Expected one duplicate with matching appearance')
    require(rows(copied)[-1] != oak, 'Duplicate tree obscures the original')
    ui('undo').click()
    require(save('undo')['canvas'] == moved['canvas'], 'Undo failed')
    ui('redo').click()
    require(save('redo')['canvas'] == copied['canvas'], 'Redo failed')

    site_click(PINE, 'Blue spruce')
    card.locator('[data-action=delete]').click()
    expect(card).to_be_hidden()
    site_click(PINE)
    deleted = save('deleted')
    capture('edited')
    require(all(a != b for a, b in zip(crowns['starter'], crowns['edited'])),
            'A tree remained at its initial location after move or deletion')
    require(rows(deleted) == [r for r in rows(copied) if r != initial_spruce], 'Incorrect tree deleted')
    require(deleted['project'] == original['project'], 'Physical world changed')
    ui('open').set_input_files(dict(name='Trees.mappo.json', mimeType='application/json',
                                    buffer=json.dumps(deleted, separators=(',', ':')).encode()))
    page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")', timeout=60000)
    if ui('replace-discard').is_visible():
        ui('replace-discard').click()
    expect(ui('undo')).to_be_disabled()
    again = save('reopened')
    for key in ('canvas', 'project', 'scatter', 'palette'):
        require(again.get(key) == deleted.get(key), 'Reopening changed ' + key)
    site_click(PINE)
    site_click(OAK)
    site_click(target, 'Tree')
    expect(size).to_have_value('25')
    close()
    report['edited'] = dict(target=target, resized=True, duplicated=True, deleted=True,
                            undo=True, redo=True, reopened=True)


def appearance(record):
    return {k: v for k, v in record.items() if k not in ('x', 'y')}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=['chromium', 'firefox'])
    parser.add_argument('html', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--rw13', action='store_true', help='Verify the historical scatter-only controls')
    args = parser.parse_args()
    checkpoint = HERE.parent/'rw13' if args.rw13 else HERE
    pin = json.loads((checkpoint/'reference.json').read_bytes())['sha256']
    with sync_playwright() as pw:
        browser = BROWSER['launch'](pw, args.engine)
        try:
            result = BROWSER['visit'](browser, args.engine, args.html, pin,
                                      lambda page, report: check(page, report, args.rw13))
        finally:
            browser.close()
    with args.output.open('x') as out:
        json.dump(result, out, indent=2)
        out.write('\n')
    print('PASS High Pass tree controls', args.engine)
