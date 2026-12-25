"""Apply a mixed Forest stroke and edit its new shrub independently of its oak."""
import argparse
import json
from pathlib import Path
import runpy

from playwright.sync_api import expect, sync_playwright

HERE = Path(__file__).resolve().parent
BROWSER = runpy.run_path(str(HERE.parent / 'rco08/browser.py'))
require = BROWSER['require']


def check(page, report):
    ui = lambda key: page.locator('#nw-' + key)
    panel = ui('scatter-panel')
    card = ui('yard-card')
    page.set_default_timeout(18000)
    counts = report['counts'] = {}

    def save(label):
        with page.expect_download() as event:
            ui('save').click()
        doc = json.loads(event.value.path().read_bytes())
        require(doc['project']['world']['name'] == 'High Pass', 'Wrong starter')
        counts[label] = len(doc['canvas']['decorations'])
        print(label, counts[label], flush=True)
        return doc

    def unchanged(doc, reference):
        for key in ('project', 'canvas', 'palette', 'scatter'):
            require(doc.get(key) == reference.get(key), 'Changed ' + key)

    before = save('before')
    pose = before['workspace']['view']['camera']

    def pos(x, y):
        box = ui('map').bounding_box()
        return (round(box['x'] + box['width']/2 + (x-pose['x'])*pose['zoom']),
                round(box['y'] + box['height']/2 - (y-pose['y'])*pose['zoom']))

    ui('add').click()
    ui('add-forest').click()
    expect(panel).to_be_visible()
    ui('scatter-new').click()
    source = ui('scatter-source').input_value()
    expect(ui('scatter-shape')).to_have_value('brush')
    ui('scatter-variant-1').select_option('shrub')
    expect(ui('scatter-variant-0')).to_have_value('oak')
    ui('scatter-paint').click()
    page.mouse.move(*pos(-282, 60))
    page.mouse.down()
    page.mouse.move(*pos(-241, 60), steps=8)
    page.mouse.up()
    ui('scatter-review').click()
    report['preview'] = ui('scatter-message').text_content()
    expect(ui('scatter-apply')).to_be_enabled()
    ui('scatter-apply').click()
    expect(ui('scatter-apply')).to_be_disabled()
    report['afterApply'] = ui('scatter-message').text_content()
    stale = ui('scatter-review').is_enabled() or ui('scatter-source').input_value() == source
    print('After Apply', report['afterApply'], 'pending', stale, flush=True)
    ui('scatter-close').click()
    expect(panel).to_be_hidden()
    after = save('planted')
    for key in ('project', 'palette', 'scatter'):
        require(before.get(key) == after.get(key), 'A tree and shrub brush changed ' + key)
    original = before['canvas']['decorations']
    rows = after['canvas']['decorations']
    new = report['newPlants'] = rows[len(original):]
    require(rows[:len(original)] == original, 'Brush altered pre-existing trees')
    require({r['kind'] for r in new} == {'oak', 'shrub'}, 'Expected both an oak and a shrub')
    require(len({(r['x'], r['y']) for r in new}) == len(new), 'Duplicate trees')
    require(all(-293 <= r['x'] <= -230 and 49 <= r['y'] <= 71 for r in new),
            'Trees outside the brush stroke')

    ui('undo').click()
    unchanged(save('undoGrove'), before)
    ui('redo').click()
    unchanged(save('redoGrove'), after)
    for kind, title in [('oak', 'Tree'), ('shrub', 'Shrub')]:
        row = next(r for r in new if r['kind'] == kind)
        page.mouse.click(*pos(row['x'], row['y']))
        expect(card).to_be_visible()
        expect(card.locator('#yard-title')).to_have_text(title)
        if kind == 'oak':
            card.locator('[data-action=close]').click()
        else:
            card.locator('[data-action=delete]').click()
        expect(card).to_be_hidden()
    edited = save('deleted')
    require(edited['canvas']['decorations'] == [r for r in rows if r != row],
            'Deleting a painted shrub changed the rest of the grove')
    ui('undo').click()
    unchanged(save('undoDelete'), after)
    ui('redo').click()
    unchanged(save('redoDelete'), edited)
    require(not stale, 'Apply retained the painted source as an uncommitted draft')
    report['clearedDraft'] = True


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=['chromium', 'firefox'])
    parser.add_argument('html', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    pin = json.loads((HERE.parent/'rdg06b/reference.json').read_bytes())['sha256']
    with sync_playwright() as pw:
        browser = BROWSER['launch'](pw, args.engine)
        try:
            result = BROWSER['visit'](browser, args.engine, args.html, pin, check)
        finally:
            browser.close()
    with args.output.open('x') as out:
        json.dump(result, out, indent=2)
        out.write('\n')
    print('PASS Forest brush', args.engine)
