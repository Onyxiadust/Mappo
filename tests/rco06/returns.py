"""Replay two Chromium round trips with strict cross-build image comparisons."""
import base64
from hashlib import sha256
from io import BytesIO
import json
import os
from pathlib import Path
import runpy
import sys
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright, expect

TESTS = Path(__file__).resolve().parents[1]
hill = runpy.run_path(str(TESTS/'rco03/browser.py'))
land = runpy.run_path(str(TESTS/'rco05/browser.py'))
REFERENCE = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'


def compare(a, b):
    assert a.size == b.size
    diff = ImageChops.difference(a, b)
    extrema = diff.getextrema()
    channels = [sum(layer.histogram()[1:]) for layer in diff.split()]
    return dict(pixels=sum(1 for p in diff.get_flattened_data() if any(p)),
                channels=channels, maximum=max(pair[1] for pair in extrema))


def scenario(browser, path, case):
    ctx = browser.new_context(offline=True, service_workers='block',
                              viewport=dict(width=1432, height=1000), device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    url = path.resolve().as_uri()
    ctx.on('request', lambda r: errors.append(r.url) if r.url != url and
           not r.url.startswith(('blob:', 'data:')) else None)
    page.set_default_timeout(90000)
    assert page.goto(url).body() == path.read_bytes()
    ui = lambda key: page.locator('#nw-'+key)

    def open_map(data):
        ui('open').set_input_files(dict(name='Map.mappo.json', mimeType='application/json', buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        expect(ui('map-name')).to_have_text(json.loads(data)['project']['world']['name'])
    def frame():
        image = ui('map').evaluate("""async c=>{
          for(let n=0;n<4;n++)await new Promise(requestAnimationFrame);
          return c.toDataURL().split(',')[1];
        }""")
        return Image.open(BytesIO(base64.b64decode(image))).convert('RGBA')
    def save():
        with page.expect_download() as event:
            ui('save').click()
        return event.value.path().read_bytes()
    if case == 'slope':
        initial = json.dumps(hill['fixture']()).encode()
        open_map(initial)
        ui('view-display').click()
        visible = ui('display-elevation-bands')
        frame()
        visible.uncheck()
        frame()
        visible.check()
        frame()
        for mode in ('cartographic','elevation','relief'):
            ui('display-terrain').select_option(mode)
            frame()
        ui('display-close').click()
        ui('map').click()
        frame()
        texture = page.locator('select[aria-label="Mountain texture"]')
        for mode in ('highlands','sandstone'):
            texture.select_option(mode)
            frame()
        page.locator('input[aria-label="Weathering"]').fill('74')
        frame()
        slope = page.locator('input[aria-label="Slope"]')
        slope.fill('35')
        first = frame()
        saved = save()
        open_map(initial)
        ui('map').click()
        expect(slope).to_have_value('100')
        open_map(saved)
        ui('map').click()
        expect(slope).to_have_value('35')
        last = frame()
        reopened = json.loads(save())
        for key in ('project','canvas'):
            assert json.loads(saved)[key] == reopened[key]
    else:
        doc = json.loads(land['SOURCE'].read_bytes())
        doc['workspace']['view']['camera'] = land['CAMERA']
        ui('adaptive-navigation').evaluate('e=>{if(e.checked)e.click()}')
        open_map(json.dumps(doc,separators=(',',':')).encode())
        save()
        frame()
        ui('view-display').click()
        coverage = ui('display-coverage')
        textures = ui('display-ground-detail')
        coverage.press('Home')
        frame()
        coverage.press('End')
        first = frame()
        textures.uncheck()
        expect(coverage).to_be_disabled()
        assert frame().tobytes() != first.tobytes()
        textures.check()
        expect(coverage).to_be_enabled()
        last = frame()
        expect(ui('adaptive-navigation')).not_to_be_checked()
    assert not errors, errors
    ctx.close()
    return first, last


def run(ref, candidate, digest):
    assert sha256(ref.read_bytes()).hexdigest() == REFERENCE
    assert sha256(candidate.read_bytes()).hexdigest() == digest != REFERENCE
    report = dict(reference=REFERENCE, candidate=digest)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                     args=['--disable-gpu','--disable-dev-shm-usage'])
        report['chromium'] = browser.version
        for case in ('slope','nonAdaptiveTextures'):
            pairs = [scenario(browser, path, case) for path in (ref, candidate)]
            # RRS-05 can disagree with its own round trip. The full restored
            # frame is the common target. Neither direct frame gets a tolerance.
            (initial, restored), (first, last) = pairs
            for a in (first,last):
                assert a.size == restored.size and a.tobytes() == restored.tobytes(), (case, compare(a,restored))
            def digest(im):
                return sha256(im.tobytes()).hexdigest()
            report[case] = dict(referenceBefore=digest(initial), referenceAfter=digest(restored),
                                referenceDelta=compare(initial,restored), directBefore=digest(first),
                                directAfter=digest(last), directDelta=compare(first,last))
            print('PASS', case, report[case], flush=True)
        browser.close()
    return report


if __name__=='__main__':
    if len(sys.argv) != 5 or not __debug__:
        raise SystemExit('Enable assertions. Supply reference, candidate, digest and output.')
    result = run(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
    with open(sys.argv[4], 'x') as f:
        json.dump(result,f,indent=2)
        f.write('\n')
