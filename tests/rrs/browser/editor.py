"""RRS-05 offline check based on the RDA-20 Wayfarers browser fixture.
Run with python -Bu editor.py <firefox|chromium> <html> <fixture directory>.
The candidate runs unmodified. Temporary file edits only set a startup camera.
"""
import hashlib
import json
import os
import sys
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect

CAMERA = {'x': 107.5, 'y': 61.75, 'zoom': 31}
PARCEL = 'e:94b39a817a5b4a1393fcc37787ccbee7:21'
STREET = (104.1, 60.8)
PRESET = Path(__file__).with_name('wildmere.json')


def exercise(page, tmp, app, source):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda request: errors.append(request.url)
            if request.url.startswith(('http:', 'https:')) else None)
    page.set_default_timeout(120000)
    page.goto(app.as_uri())

    def ui(key):
        return page.locator('#nw-' + key)

    def settle():
        page.evaluate('''new Promise(resolve => requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))))''')
        assert not errors, errors

    def replace():
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        settle()

    def open_file(path):
        ui('open').set_input_files(path)
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        replace()
        expected = json.loads(path.read_text())['project']['world']['name']
        expect(ui('map-name')).to_have_text(expected)

    def save(name, original=None):
        with page.expect_download() as event:
            ui('save').click()
        path = tmp / (name + '.mappo.json')
        event.value.save_as(path)
        result = json.loads(path.read_text())
        if original is not None:
            for key in ['project', 'scatter', 'palette', 'canvas']:
                assert result[key] == original[key], (name, key)
        return path, result

    def show(x, y):
        box = ui('map').bounding_box()
        return (round(box['x'] + box['width']/2 + (x-CAMERA['x'])*CAMERA['zoom']),
                round(box['y'] + box['height']/2 + (CAMERA['y']-y)*CAMERA['zoom']))

    def capture():
        settle()
        return ui('map').evaluate("""e=>{
          const c=e.getContext('2d');
          const digest=(x,y,w,h)=>{
            const a=c.getImageData(Math.round(e.width/2+x),Math.round(e.height/2+y),w,h).data;
            let hash=0;for(let i=0;i<a.length;i++)hash=Math.imul(hash^a[i],16777619);
            return hash>>>0;
          };
          return [digest(-260,-330,520,660),digest(-120,20,30,18)]
        }""")

    def boundary(doc):
        target = next(e for e in doc['project']['world']['entities'] if e['id'] == PARCEL)
        return target['geometry']['polygons'][0]['outer']

    assert hashlib.sha256(source.read_bytes()).hexdigest() == (
        '05cb8133297073f032d5071d04242ce094667411bd16093c9f6f6ccdd2ccec14')
    doc = json.loads(source.read_text())
    doc['workspace']['view']['camera'] = CAMERA
    fixture = tmp / 'test.mappo.json'
    fixture.write_text(json.dumps(doc, separators=(',', ':')))
    open_file(fixture)
    save('initial', doc)
    print('PASS initial Wayfarers save preserved project, scatter, palette and canvas')

    ui('view-display').click()
    detail = ui('display-verge')
    cover = ui('display-coverage')
    textures = ui('display-ground-detail')
    assert cover.input_value() == str(doc['canvas']['groundCoverage'])
    assert detail.input_value() == '100' and textures.is_checked()
    cover.press('Home')
    assert cover.input_value() == '0'
    zero = capture()
    cover.press('End')
    full = capture()
    # Require a change inside the open yard as well as across the scene.
    assert zero[0] != full[0] and zero[1] != full[1], (zero, full)
    textures.uncheck()
    assert cover.is_disabled() and capture()[0] != full[0]
    textures.check()
    assert cover.is_enabled() and capture() == full
    detail.press('Home')
    assert capture()[0] != full[0]
    detail.press('End')
    assert capture() == full
    for mode in ['hybrid', 'physical', 'artistic']:
        control = ui('display-' + mode)
        control.click()
        assert control.get_attribute('aria-pressed') == 'true'
        assert cover.is_disabled() == detail.is_disabled() == (mode == 'physical')
        assert (capture() == full) == (mode == 'artistic')
    print('PASS textures, coverage, ground detail and terrain views', zero, full)

    detail.press('ArrowLeft')
    cover.press('ArrowLeft')
    doc['canvas'].update(groundCoverage=99, groundDetail=99)
    ui('display-close').click()
    before = capture()
    path, _ = save('adjusted', doc)
    # Switch back to unmodified settings first, so an ignored upload fails.
    open_file(fixture)
    save('original-restored', json.loads(fixture.read_text()))
    open_file(path)
    ui('view-display').click()
    assert detail.input_value() == cover.input_value() == '99'
    ui('display-close').click()
    after = capture()
    assert before == after, (before, after)
    print('PASS edited settings persisted with identical scene and yard pixel digests')

    page.mouse.click(*show(*STREET))
    settle()
    assert ui('editor-card').is_visible() and 'parcel' in ui('card-title').text_content().lower()
    assert ui('entity').input_value() == PARCEL
    ring = boundary(doc)
    edges = [show(*[(a[k]+b[k])/2 for k in ['x', 'y']]) for a, b in zip(ring, ring[1:]+ring[:1])]
    for xy in edges:
        page.mouse.move(*xy)
        settle()
        assert not ui('edge-plus').is_visible()
    page.keyboard.press('v')
    settle()
    assert ui('vertex-mode').input_value() == 'points'
    assert ui('editor-card').is_visible()
    assert ui('vertex-index').locator('option').count() == len(ring)+1
    for xy in edges:
        page.mouse.move(*xy)
        settle()
        if ui('edge-plus').is_visible():
            break
    else:
        raise AssertionError('No + at any boundary midpoint in V mode')
    page.mouse.click(*xy)
    settle()
    assert ui('vertex-index').locator('option').count() == len(ring)+2
    page.keyboard.press('v')
    settle()
    assert not ui('edge-plus').is_visible()
    assert ui('vertex-mode').input_value() == 'off' and ui('editor-card').is_visible()
    ui('card-close').click()
    assert not ui('editor-card').is_visible()
    _, edited = save('inserted')
    assert len(boundary(edited)) == len(ring)+1
    assert all(point in boundary(edited) for point in ring)
    ui('undo').click()
    save('undone', doc)
    ui('redo').click()
    path, _ = save('redone', edited)
    open_file(fixture)
    save('prior-geometry', json.loads(fixture.read_text()))
    open_file(path)
    save('reopened', edited)
    print('PASS parcel selection, V-only +, vertex insertion, undo, redo and reopen')

    ui('generation-studio').click()
    page.locator('#earth-file').set_input_files(PRESET.resolve())
    use = page.locator('#earth-use:enabled')
    use.wait_for(timeout=210000)
    assert not page.locator('#studio-feedback').is_visible()
    page.locator('#earth-open-nature').click()
    slider = page.locator('#earth-decoration-density')
    assert slider.input_value() == '70'
    slider.press('End')
    assert slider.input_value() == '100'
    use.click()
    replace()
    expect(ui('map-name')).to_have_text('Wildmere', timeout=120000)
    path, world = save('generated')
    assert world['canvas']['decorationDensity'] == 100
    assert not world['canvas'].get('landscapeEdited')
    kinds = Counter(row['kind'] for row in world['project']['world']['entities'])
    assert kinds['settlement'] == 3 and kinds['building'] and kinds['parcel'] and kinds['waterBody'], kinds
    open_file(fixture)
    open_file(path)
    save('regenerated', world)
    print('PASS Studio preset, density edit, Use world, save and reopen', dict(kinds))
    assert not errors, errors


def main(engine, candidate, maps):
    if not __debug__:
        raise RuntimeError('Run with Python assertions enabled')
    app = Path(candidate).resolve()
    fixture = Path(maps).resolve() / 'Wayfarers-RDA-17.mappo.json'
    print(app.name, hashlib.sha256(app.read_bytes()).hexdigest())
    with TemporaryDirectory() as td, sync_playwright() as pw:
        if engine == 'firefox':
            browser = pw.firefox.launch(executable_path=os.environ.get('FIREFOX'))
        elif engine == 'chromium':
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                         args=['--disable-gpu', '--disable-dev-shm-usage'])
        else:
            raise ValueError('Expected firefox or chromium')
        print(engine, browser.version)
        try:
            page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1,
                                    accept_downloads=True, offline=True)
            exercise(page, Path(td), app, fixture)
        finally:
            browser.close()


if __name__ == '__main__':
    main(*sys.argv[1:])
