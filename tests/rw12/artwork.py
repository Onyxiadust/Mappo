"""Measure successive High Pass redraws and compare settled RGBA with RW-14.

Use --baseline with the original RW-14 HTML and --reference REPORT with
RDG-06B. Add --rw12 through --rw15 to both commands for an archived comparison.
Time from wheel delivery or pan release to the settled draw callback.
Pixel reads are outside the measured interval. Speed is reported separately
from the correctness checks.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parents[1]
PRIORITY = runpy.run_path(str(TESTS / 'rw11/priority.py'))
MOTION = PRIORITY['MOTION']
BROWSER = MOTION['BROWSER']
require = MOTION['require']


def pin(tag):
    return json.loads((TESTS / tag / 'reference.json').read_bytes())['sha256']


def measure(page, gesture, index, engine):
    if index == 3:
        page.wait_for_function(PRIORITY['READY'], timeout=90000)
    mark = page.evaluate('cameraTrace.length')
    run = MOTION['exercise'](page, 'High Pass', gesture, False)
    events = page.evaluate('i=>cameraTrace.slice(i)', mark)
    first, last = run['initial'], run['final']
    warm = first['rwReady'] == 'true'
    require(first['rwSource'] == 'worker' and max(map(int, first['rwBase'].split('x'))) == 8192,
            'Lost the map overview')
    require((index > 0 or not warm) and (index < 3 or warm), 'Unexpected overview state')
    require(last['rwRestore'] == 'ready' and int(last['rwApplied']) == index + 1 and
            int(last.get('rwDiscarded', 0)) == 0, 'Expected one new full-detail view')
    backend = last['rwBackend']
    require(backend == ('worker' if engine == 'firefox' else 'document'), 'Unexpected redraw backend')

    def one(kind):
        rows = [e for e in events if e['kind'] == kind]
        require(len(rows) == 1, 'Expected a single ' + kind + ' in ' + str(events))
        return rows[0]

    anchor = one('pointerup' if gesture == 'pan' else 'wheel')['at']
    request = one('pending')['at']
    end = run['input'] + run['settled']['endMs']
    timing = {}
    if backend == 'worker':
        sent, reply = one('dispatch'), one('reply')
        require(sent['id'] == reply['id'] and sent['applied'] == index and
                abs(sent['zoom'] - last['zoom']) < .006 and
                (reply['w'], reply['h']) == (last['width'], last['height']),
                'Wrong worker response')
        request = min(request, sent['at'])
        require(request <= sent['at'] <= reply['at'] <= end, 'Unexpected worker order')
        require(not any(e['kind'] == 'tile' and run['input'] < e['at'] < reply['at'] for e in events),
                'Background work took priority over the camera')
        timing.update(queueMs=sent['at']-request, workerMs=reply['at']-sent['at'],
                      presentationMs=end-reply['at'])
    else:
        require(not any(e['kind'] in ('dispatch', 'reply') for e in events),
                'Unexpected foreground worker job')
    require(anchor <= request <= end, 'Unexpected request timing')
    timing.update(totalMs=end-anchor, pendingToPresentMs=end-request)
    frame = page.locator('#nw-map').evaluate(BROWSER['FRAME'])
    require((frame['width'], frame['height']) == (3840, 1357), 'Unexpected map size')
    print(index, gesture, 'warm', warm, backend, frame['rgba'][:14],
          {k: round(v, 1) for k, v in timing.items()}, flush=True)
    return dict(gesture=gesture, warm=warm, backend=backend, zoom=last['zoom'], timing=timing, frame=frame)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=['firefox', 'chromium'])
    parser.add_argument('html', type=Path)
    parser.add_argument('output', type=Path)
    archived = parser.add_mutually_exclusive_group()
    archived.add_argument('--rw12', action='store_true', help='Compare archived RW-12 against RW-11')
    archived.add_argument('--rw13', action='store_true', help='Compare archived RW-13 against RW-12')
    archived.add_argument('--rw14', action='store_true', help='Compare archived RW-14 against RW-13')
    archived.add_argument('--rw15', action='store_true', help='Compare archived RW-15 against RW-14')
    parser.add_argument('--extended', action='store_true', help='Measure ten consecutive warm pans')
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--baseline', action='store_true')
    mode.add_argument('--reference', type=Path)
    args = parser.parse_args()
    digest = sha256(args.html.read_bytes()).hexdigest()
    candidate = next((tag for tag in ('rw12', 'rw13', 'rw14', 'rw15') if getattr(args, tag)), 'rdg06b')
    prior = {'rw12':'rw11', 'rw13':'rw12', 'rw14':'rw13', 'rw15':'rw14', 'rdg06b':'rw14'}[candidate]
    require(digest == pin(prior if args.baseline else candidate), 'Wrong HTML')
    require(not args.output.exists(), 'Use a fresh output path')
    errors = []
    with sync_playwright() as pw:
        browser = BROWSER['launch'](pw, args.engine)
        report = dict(browser=args.engine, version=browser.version, baseline=args.baseline,
                      sha256=digest, viewport=MOTION['VIEWPORT'])
        try:
            with browser.new_context(offline=True, service_workers='block',
                                     viewport=MOTION['VIEWPORT'], device_scale_factor=1) as ctx:
                page = ctx.new_page()
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.add_init_script(script=MOTION['PROBE'] + PRIORITY['OBSERVE'])
                page.goto(args.html.resolve().as_uri(), timeout=60000)
                page.locator('#nw-startup').wait_for(state='detached', timeout=60000)
                require(page.locator('#nw-map-name').inner_text().strip() == 'High Pass', 'Wrong map')
                page.wait_for_function("document.querySelector('#nw-map').dataset.rwPrimed==='true'",
                                       timeout=60000)
                before = page.evaluate('Mappo.world.getSnapshot()')
                gestures = ('zoom', 'pan', 'zoom') + ('pan',) * (10 if args.extended else 2)
                rows = report['results'] = [measure(page, g, i, args.engine)
                                            for i, g in enumerate(gestures)]
                require(len({r['frame']['rgba'] for r in rows}) == len(gestures), 'Repeated frame')
                require(before == page.evaluate('Mappo.world.getSnapshot()'), 'Map changed on movement')
                require(not errors, str(errors))
        finally:
            browser.close()
    if args.reference:
        ref = json.loads(args.reference.read_bytes())
        require(ref['passed'] and ref['baseline'] and ref['sha256'] == pin(prior) and
                all(ref[k] == report[k] for k in ('browser', 'version', 'viewport')) and
                len(ref['results']) == len(rows), 'Invalid ' + prior + ' reference')
        for i, (old, new) in enumerate(zip(ref['results'], rows)):
            require(all(old[k] == new[k] for k in ('frame', 'gesture', 'zoom', 'backend')),
                    prior + ' comparison failed at step ' + str(i) + ' ' + str((old, new)))
        report['reference'] = sha256(args.reference.read_bytes()).hexdigest()
    report['passed'] = True
    with args.output.open('x') as output:
        json.dump(report, output, indent=2)
    print('PASS', args.output)


if __name__ == '__main__':
    main()
