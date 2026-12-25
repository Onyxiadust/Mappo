"""Exercise real offline zoom reversals, including the live Firefox camera layer.

Usage: python3 tests/rw02/zoom.py firefox EDITOR.html SHA256 NEW_REPORT.json
Use --baseline to measure the frozen RCO-08 editor, then pass that report
with --reference to check the new editor's settled pixels in the same browser.
"""
import argparse
from hashlib import sha256
import json
from math import exp
from pathlib import Path
import runpy

from playwright.sync_api import expect, sync_playwright

TESTS = Path(__file__).resolve().parents[1]
browser = runpy.run_path(str(TESTS / 'rco08/browser.py'))
require = browser['require']
PRIOR = 'c4ce3de48f1e5279bd4d27304b3944c320c74592e9f271e012eaca14b83ce09d'
FERNFORD = '9b4839a1a06e85408f759d56f7c1ca04c756369208a23133a4fe1b9964e5bfb6'
# Fixed map, centered camera and viewport. Even at the widest zoom, the
# measured region lies inside Fernford. Do not treat off-map paper as a gap.
CAMERA = dict(x=0, y=0, zoom=20)
STEPS = (-385, 385, 385, -385, -385, 385)

# Zoom readout updates at the end of paint. Observe rather than pausing
# animation or instrumenting the editor script. Firefox paints underneath
# the transparent map, while Chromium normally presents directly to it.
OBSERVE = r"""() => {
  const map = document.querySelector('#nw-map'), zoom = document.querySelector('#nw-zoom');
  const small = document.createElement('canvas');
  const w = small.width = 232, h = small.height = 144;
  const c = small.getContext('2d', {willReadFrequently:true});
  const state = () => ({
    zoom:parseFloat(zoom.textContent),
    moving:map.dataset.rwMotion,
    base:map.dataset.rwBase, ready:map.dataset.rwReady === 'true',
    source:map.dataset.rwSource, reuse:Number(map.dataset.rwReuse || 0)
  });
  function sample() {
    const outer = map.getBoundingClientRect();
    c.setTransform(w / outer.width, 0, 0, h / outer.height, 0, 0);
    c.clearRect(0, 0, outer.width, outer.height);
    const layers = document.querySelectorAll('.nw-camera-layer canvas');
    for (const source of layers) {
      const box = source.getBoundingClientRect();
      c.drawImage(source, box.x - outer.x, box.y - outer.y, box.width, box.height);
    }
    c.drawImage(map, 0, 0, outer.width, outer.height);
    const pixels = c.getImageData(0, 0, w, h).data;
    let blank = 0, gaps = 0;
    // A naturally occurring single pixel can match the matte. A whole
    // 8x8 thumbnail block corresponds to roughly 50x50 blank screen pixels.
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      let count = 0;
      for (let j = y; j < y+8; j++) for (let i = x; i < x+8; i++) {
        const k = (j*w + i)*4;
        if (pixels[k+3] < 255 ||
            (pixels[k] === 228 && pixels[k+1] === 220 && pixels[k+2] === 192)) count++;
      }
      blank += count;
      if (count === 64) gaps++;
    }
    return {...state(), layers:layers.length, blankFraction:blank/(w*h), gaps};
  }
  const frames = [], wheels = [];
  map.addEventListener('wheel', e => {
    if (e.isTrusted) wheels.push(e.deltaY);
  }, {passive:true});
  new MutationObserver(() => frames.push(sample())).observe(zoom,
      {characterData:true, childList:true, subtree:true});
  window.zoomProbe = {sample, frames, wheels, state};
}"""


def open_fernford(page):
    doc = (TESTS / 'rrs/fixtures/Fernford-RDA-20.mappo.json').read_bytes()
    require(sha256(doc).hexdigest() == FERNFORD, 'Fernford changed')
    world = json.loads(doc)
    world['workspace'] = dict(schemaVersion=2, view=dict(camera=CAMERA, fitOnLoad=False))
    page.mouse.move(4, 4)
    page.locator('#nw-open').set_input_files(dict(
        name='Fernford.mappo.json', mimeType='application/json', buffer=json.dumps(world).encode()))
    page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
    discard = page.locator('#nw-replace-discard')
    if discard.is_visible():
        discard.click()
    expect(page.locator('#nw-map-name')).to_have_text(world['project']['world']['name'])
    expect(page.locator('#nw-adaptive-navigation')).to_be_checked()
    expect(page.locator('#nw-display-mode')).to_have_value('artistic')
    before = page.evaluate('Mappo.world.getSnapshot()')
    require(before['project'] == world['project'], 'Unexpected project on load')
    return before


def cycle(page, label):
    canvas = page.locator('#nw-map')
    start = page.evaluate('zoomProbe.state()')
    require(start['zoom'] == CAMERA['zoom'], 'Unexpected start pose')
    steps = []
    delta = 0
    for dy in STEPS:
        delta += dy
        target = CAMERA['zoom'] * exp(-delta * .002)
        page.mouse.wheel(0, dy)
        # The readout rounds to two decimals. Reaching the target by itself
        # does not mean the full-detail redraw has replaced the preview.
        page.wait_for_function('target => Math.abs(zoomProbe.state().zoom-target) < .006',
                               arg=target, timeout=15000)
        if label == 'baseline':
            # Historical RCO-08 has no motion flag. Its wheel quiet period
            # is at most 600 ms; also require Firefox layer removal below.
            page.wait_for_timeout(650)
        else:
            page.wait_for_function("zoomProbe.state().moving === 'false'", timeout=15000)
        page.wait_for_function('!document.querySelector(".nw-camera-layer")', timeout=15000)
        frame = canvas.evaluate(browser['FRAME'])
        samples = page.evaluate('zoomProbe.frames.splice(0)')
        settled = page.evaluate('zoomProbe.sample()')
        require(samples and abs(settled['zoom'] - target) < .006, 'Missing wheel paint')
        require(not settled['gaps'], 'Gaps in settled view')
        if label != 'baseline':
            require(settled['moving'] == 'false', 'Preview still active')
        steps.append(dict(dy=dy, motion=samples, settled=settled, frame=frame))
    require(page.evaluate('zoomProbe.wheels.splice(0)') == list(STEPS), 'Missing real wheel input')
    require(any(9.25 <= f['zoom'] < 16 for f in steps[2]['motion']),
            'Never crossed the original view boundary')
    require(steps[0]['frame'] == steps[4]['frame'], 'Changed sharp pixels after returning to detail')
    require(steps[1]['frame'] == steps[3]['frame'] == steps[5]['frame'], 'Changed center view')
    require(len({s['frame']['rgba'] for s in steps}) == 3, 'Zoom did not render three distinct views')
    samples = [f for s in steps for f in s['motion']]
    if label != 'baseline':
        require(any(f.get('moving') == 'true' for f in samples), 'Missing live zoom samples')
    result = dict(start=start, steps=steps, frames=len(samples),
                  maxBlank=max(f['blankFraction'] for f in samples),
                  maxGaps=max(f['gaps'] for f in samples),
                  reuse=steps[-1]['settled']['reuse']-start['reuse'])
    print(label, len(samples), 'samples, max matte %.3f%%' % (100*result['maxBlank']),
          'gaps', result['maxGaps'], 'reuse', result['reuse'],
          'settled', [s['frame']['rgba'][:12] for s in steps], flush=True)
    return result


def exercise(page, report, baseline, compare=False):
    before = open_fernford(page)
    if compare and (TESTS/'rw06/reference.json').is_file():
        runpy.run_path(str(TESTS/'rw06/reference_view.py'))['reference_view'](page, report['sha256'])
    page.evaluate(OBSERVE)
    box = page.locator('#nw-map').bounding_box()
    page.mouse.move(box['x']+box['width']/2, box['y']+box['height']/2)
    report['fixture'] = FERNFORD
    if not baseline and not page.evaluate('zoomProbe.state().ready'):
        report['preparing'] = cycle(page, 'preparing')
    if not baseline:
        try:
            page.wait_for_function('zoomProbe.state().ready', timeout=90000)
        except Exception:
            print('Waiting for 8192 base:', page.evaluate('zoomProbe.state()'), flush=True)
            raise
    final = report['zoom'] = cycle(page, 'baseline' if baseline else 'ready')
    require(page.evaluate('Mappo.world.getSnapshot()') == before, 'Zoom changed project state')
    if not baseline:
        ready = final['start']
        require(ready.get('source') == 'worker', 'No worker-rendered base')
        dims = list(map(int, ready.get('base', '').split('x')))
        require(len(dims) == 2 and max(dims) == 8192 and min(dims) > 0, 'Wrong base dimensions')
        require(all(f['ready'] and f.get('base') == ready['base']
                    for s in final['steps'] for f in s['motion']), 'Lost base during wheel input')
        require(final['reuse'] > 0, 'No cached detail reused')
        require(final['maxGaps'] == 0, 'Blank region during zoom')
        if 'preparing' in report:
            cold = report['preparing']
            require(cold['maxGaps'] == 0, 'Blank region while preparing')
            require([s['frame'] for s in cold['steps']] == [s['frame'] for s in final['steps']],
                    'Worker changed settled artwork')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('engine', choices=('firefox','chromium'))
    parser.add_argument('html', type=Path)
    parser.add_argument('sha256')
    parser.add_argument('report', type=Path)
    comparison = parser.add_mutually_exclusive_group()
    comparison.add_argument('--baseline', action='store_true')
    comparison.add_argument('--reference', type=Path)
    args = parser.parse_args()
    require(not args.report.exists(), 'Use a new report path')
    require(not args.baseline or args.sha256 == PRIOR, 'Unexpected baseline')
    with sync_playwright() as pw:
        app = browser['launch'](pw, args.engine)
        try:
            result = browser['visit'](app, args.engine, args.html, args.sha256,
                                      lambda page, row: exercise(page, row, args.baseline, bool(args.reference)))
        finally:
            app.close()
    result['baseline'] = args.baseline
    if args.reference:
        source = args.reference.read_bytes()
        previous = json.loads(source)
        require(previous['passed'] and previous['baseline'] and previous['sha256'] == PRIOR
                and all(previous[k] == result[k] for k in ('browser', 'version', 'fixture')),
                'Reference must be the same browser and fixture on RCO-08')
        frames = [(s['dy'], s['frame']) for s in result['zoom']['steps']]
        require(frames == [(s['dy'], s['frame']) for s in previous['zoom']['steps']],
                'Settled artwork differs from the original editor')
        result['matchedReference'] = sha256(source).hexdigest()
    with args.report.open('x') as target:
        json.dump(result, target, indent=2)
    print('PASS', args.engine, result['zoom']['start'], flush=True)


if __name__ == '__main__':
    main()
