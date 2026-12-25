"""Trace real Firefox camera gestures while the 8192-pixel base is building and after it finishes.

The timing breakdown starts at the wheel event or middle-button release.
Elapsed time is diagnostic. Event ordering and the finished view determine success.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
MOTION = runpy.run_path(str(HERE.parent / 'rw09/first-motion.py'))
require = MOTION['require']
READY = "document.querySelector('#nw-map').dataset.rwReady==='true'"
OBSERVE = r"""
(() => {
  const trace = window.cameraTrace = [];
  const note = (kind, data={}) => trace.push({kind, at:performance.now(), ...data});
  const map = () => document.getElementById('nw-map');
  const workers = new WeakSet(), post = Worker.prototype.postMessage;
  Worker.prototype.postMessage = function(data, ...args) {
    if (data?.part || data?.restore) {
      if (!workers.has(this)) {
        workers.add(this);
        // Capture incoming messages before the editor can issue the next job.
        this.addEventListener('message', ({data:r}) => {
          note(r.id == null ? 'tileDone' : 'reply', {id:r.id, w:r.bitmap?.width, h:r.bitmap?.height});
        }, true);
      }
      const v = data.restore || data.part;
      note(data.restore ? 'dispatch' : 'tile', {id:v.id, w:v.w, h:v.h, span:v.span,
        zoom:v.view?.camera.zoom, applied:Number(map()?.dataset.rwApplied || 0)});
    }
    return post.call(this, data, ...args);
  };
  for (const name of ['wheel','pointermove','pointerup']) {
    addEventListener(name, e => {
      if (e.target===map() && e.isTrusted && (name!=='pointermove' || (e.buttons & 4))) note(name);
    }, true);
  }
  new MutationObserver(() => {
    if (map()?.dataset.rwRestore==='pending') note('pending');
  }).observe(document, {subtree:true, attributes:true, attributeFilter:['data-rw-restore']});
})();
"""


def check(events, run, warm):
    initial, final = run['initial'], run['final']
    require(initial['rwReady'] == str(warm).lower() and initial['rwSource'] == 'worker',
            'Wrong base state for this sample')
    require(max(map(int, initial['rwBase'].split('x'))) == 8192, 'Lost the 8192-pixel base')
    require(final['rwRestore'] == 'ready' and final['rwBackend'] == 'worker'
            and final['rwApplied'] == '1' and int(final.get('rwDiscarded', 0)) == 0,
            'Expected exactly one successful foreground redraw')
    pan = run['gesture'] == 'pan'
    start = next(i for i, e in enumerate(events) if e['kind'] == ('pointermove' if pan else 'wheel'))
    active = events[start:]

    def one(kind):
        matches = [e for e in active if e['kind'] == kind]
        require(len(matches) == 1, 'Expected one '+kind+' in '+str(active))
        return matches[0]

    anchor = one('pointerup' if pan else 'wheel')['at']
    sent, reply = one('dispatch'), one('reply')
    require(sent['id'] == reply['id'] and abs(sent['zoom'] - final['zoom']) < .006
            and (reply['w'], reply['h']) == (initial['width'], initial['height']),
            'The worker did not return the requested full-size view')
    require(not any(e['kind'] == 'tile' for e in active[:active.index(reply)]),
            'Background tile launched while the camera needed the worker')
    tiles = [e for e in active if e['kind'] == 'tile']
    require(bool(tiles) == (not warm), 'Unexpected background work or base failed to resume')
    if tiles:
        require(tiles[0]['applied'] == 1, 'Base resumed before the new artwork was applied')
    # An idle worker can receive the request synchronously, before DOM observers run.
    requested = min(one('pending')['at'], sent['at'])
    end = run['input'] + run['settled']['endMs']
    require(anchor <= requested <= sent['at'] <= reply['at'] <= end, 'Unexpected camera event order')
    return dict(input=run['input'], anchor=anchor, request=requested, dispatch=sent['at'],
                reply=reply['at'], completed=end, settleMs=requested-anchor,
                queueMs=sent['at']-requested, workerMs=reply['at']-sent['at'],
                presentMs=end-reply['at'], totalMs=end-anchor)


def sample(browser, url, gesture, warm, quick):
    with browser.new_context(offline=True, service_workers='block', viewport=MOTION['VIEWPORT'],
                             device_scale_factor=1) as context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script(script=MOTION['PROBE'] + OBSERVE)
        page.goto(url, timeout=60000)
        page.locator('#nw-startup').wait_for(state='detached', timeout=60000)
        require(page.locator('#nw-map-name').inner_text().strip() == 'High Pass', 'Wrong fixture')
        if warm:
            page.wait_for_function(READY, timeout=90000)
        run = MOTION['exercise'](page, 'High Pass', gesture, False)
        if not warm:
            # The quick diagnostic checks resumption but skips waiting for every tile.
            condition = "cameraTrace.some(e=>e.kind==='tile' && e.applied===1)" if quick else READY
            page.wait_for_function(condition, timeout=90000)
        events = page.evaluate('cameraTrace')
        require(not errors, str(errors))
        timing = check(events, run, warm)
        if not quick:
            width, height = map(int, run['initial']['rwBase'].split('x'))
            parts = [e for e in events if e['kind'] == 'tile' and e['span'] == 8192]
            require(sum(e['w'] * e['h'] for e in parts) == width * height,
                    'Incomplete or repeated work on the full-resolution base')
        return dict(timing=timing, events=events, motion=run, baseReady=page.evaluate(READY))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('html', type=Path)
    parser.add_argument('output', type=Path)
    archived = parser.add_mutually_exclusive_group()
    archived.add_argument('--rw11', action='store_true', help='Check the archived RW-11 build')
    archived.add_argument('--rw12', action='store_true', help='Check the archived RW-12 build')
    archived.add_argument('--rw13', action='store_true', help='Check the archived RW-13 build')
    archived.add_argument('--rw14', action='store_true', help='Check the archived RW-14 build')
    parser.add_argument('--cold-only', action='store_true',
                        help='Check both first gestures through base resumption without the warm case')
    args = parser.parse_args()
    version = next((tag for tag in ('11', '12', '13', '14') if getattr(args, 'rw'+tag)), '15')
    checkpoint = HERE.parent / ('rw' + version)
    pin = json.loads((checkpoint / 'reference.json').read_bytes())
    digest = sha256(args.html.read_bytes()).hexdigest()
    require(pin['milestone'] == 'RW-' + version and digest == pin['sha256'], 'Wrong editor')
    require(not args.output.exists(), 'Use a fresh output path')
    cases = [('zoom', False), ('pan', False)]
    if not args.cold_only:
        cases.append(('zoom', True))
    with sync_playwright() as pw:
        browser = MOTION['BROWSER']['launch'](pw, 'firefox')
        report = dict(browser='firefox', version=browser.version, sha256=digest,
                      viewport=MOTION['VIEWPORT'], coldOnly=args.cold_only, results={})
        try:
            for gesture, warm in cases:
                key = ('warm-' if warm else 'cold-') + gesture
                result = sample(browser, args.html.resolve().as_uri(), gesture, warm, args.cold_only)
                report['results'][key] = result
                print(key, {k:round(v,1) for k,v in result['timing'].items() if k.endswith('Ms')}, flush=True)
        finally:
            browser.close()
    report['passed'] = True
    with args.output.open('x') as output:
        json.dump(report, output, indent=2)
    print('PASS', args.output)


if __name__ == '__main__':
    main()
