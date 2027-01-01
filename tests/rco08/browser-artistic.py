"""Compare Chromium Artistic mode with and without idle edge preparation."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy

api = runpy.run_path(str(Path(__file__).resolve().with_name('browser.py')))
require = api['require']
DELAYS = (0, 2400, 0)
RCO08 = 'c4ce3de48f1e5279bd4d27304b3944c320c74592e9f271e012eaca14b83ce09d'
RESTORED = ('artistic', 'settled', 'pointerAway')
STEPS = ('initial', 'zeroCoverage', 'full', 'texturesOff', 'texturesOn',
         'zeroDetail', 'fullDetail', 'hybrid', 'physical', 'artistic', 'settled', 'pointerAway')

# Observe real idle callbacks. Do not invoke them early or change their deadline.
init="""
window.idleRuns=[];
window.requestIdleCallback = ((schedule) => function(fn,...args) {
 if (!String(fn).includes('renderRect')) return schedule(fn,...args);
 return schedule(deadline=>{
  const ms=deadline.timeRemaining();
  const result=fn(deadline);
  idleRuns.push({available:ms>=12,hover:document.getElementById('nw-hover')?.textContent});
  return result;
 },...args);
})(window.requestIdleCallback.bind(window));
"""
metrics="""(canvas,first)=>{
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const now=c.getImageData(0,0,w,h).data;
 if(first)window.control=new Uint8ClampedArray(now);
 const before=window.control;
 let l=w,r=-1,u=h,v=-1,n=0,max=0;
 for(let i=0;i<now.length;i+=4){
  const delta=Math.max(Math.abs(now[i]-before[i]),Math.abs(now[i+1]-before[i+1]),Math.abs(now[i+2]-before[i+2]),Math.abs(now[i+3]-before[i+3]));
  if(delta){const x=(i/4)%w,y=Math.floor(i/4/w);n++;max=Math.max(max,delta);l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);v=Math.max(v,y)}
 }
 return {different:n,max,bounds:n?[l,u,r,v]:null,idle:idleRuns.slice(),hover:document.getElementById('nw-hover').textContent};
}"""


def exercise(page, row, behavior=False, delays=DELAYS):
    ui = lambda key: page.locator('#nw-' + key)
    canvas = ui('map')
    doc = api['shared_landscape'](json.loads(api['LAND']['SOURCE'].read_bytes()))
    doc['workspace']['view']['camera'] = api['LAND']['CAMERA']
    data = json.dumps(doc, separators=(',', ':')).encode()
    row['probes'] = []
    for delay in delays:
        page.mouse.move(4, 4)
        ui('open').set_input_files(dict(name='Map.mappo.json', mimeType='application/json', buffer=data))
        page.wait_for_function('!document.querySelector("#nw-open").hasAttribute("aria-busy")')
        if ui('replace-discard').is_visible():
            ui('replace-discard').click()
        api['expect'](ui('map-name')).to_have_text('Wayfarers')
        with page.expect_download():
            ui('save').click()
        page.evaluate('idleRuns.length=0')
        out = {'delay': delay}
        row['probes'].append(out)

        def shot(name, measure=False):
            out[name] = canvas.evaluate(api['FRAME'])
            if measure:
                out[name]['stats'] = canvas.evaluate(metrics, name == 'full')
            print(delay, name, out[name]['rgba'], flush=True)

        shot('initial')
        ui('view-display').click()
        cover = ui('display-coverage')
        detail = ui('display-verge')
        textures = ui('display-ground-detail')
        cover.press('Home')
        shot('zeroCoverage')
        cover.press('End')
        shot('full', True)
        textures.uncheck()
        shot('texturesOff')
        textures.check()
        shot('texturesOn')
        detail.press('Home')
        shot('zeroDetail')
        detail.press('End')
        shot('fullDetail', True)
        if behavior:
            before = page.evaluate('Mappo.world.getSnapshot()')
        if delay:
            page.wait_for_timeout(delay)
        for mode in ('hybrid', 'physical', 'artistic'):
            button = ui('display-' + mode)
            button.click()
            api['expect'](button).to_have_attribute('aria-pressed', 'true')
            shot(mode, mode == 'artistic')
        page.wait_for_timeout(320)
        shot('settled', True)
        page.mouse.move(4, 4)
        shot('pointerAway', True)
        ui('display-close').click()
        if behavior:
            require(before == page.evaluate('Mappo.world.getSnapshot()'), 'Mode switch changed the map')


def validate(row, html, expected, behavior=False):
    data = html.read_bytes()
    require(row['passed'] and row['browser'] == 'chromium' and not row['errors']
            and not row['externalRequests'], 'Incomplete or failed observation')
    require(row['sha256'] == sha256(data).hexdigest() == expected
            and row['scriptSha256'] == api['script_digest'](data), 'Wrong input or script')
    require([p['delay'] for p in row['probes']] == list(DELAYS), 'Wrong delay sequence')
    control = row['probes'][0]['full']['rgba']
    for p in row['probes']:
        require(all(p[key]['rgba'] == control for key in ('full', 'texturesOn', 'fullDetail')),
                'The control image changed')
        require(len({p[key]['rgba'] for key in ('full', 'hybrid', 'physical')}) == 3,
                'Expected three distinct display modes')
        require(all(not p[key].get('stats', {}).get('hover') for key in STEPS), 'Unexpected hover')
        if not behavior:
            before = p['fullDetail']['stats']['idle']
            after = p['artistic']['stats']['idle']
            require(after[:len(before)] == before, 'Idle observation lost')
            ran = any(event['available'] for event in after[len(before):])
            require(ran == bool(p['delay']), 'Idle preparation did not follow the requested schedule')
        require(p['artistic']['rgba'] == p['settled']['rgba'] == p['pointerAway']['rgba'],
                'Artistic pixels changed after settling or moving the pointer')
        if not p['delay']:
            require(p['artistic']['rgba'] == control, 'Immediate Artistic did not restore the control')


def behavior_report(row):
    require(row['browser']=='chromium' and row['version'], 'Unexpected browser identity')
    # Replay every effect and every restoration. The first full-detail
    # frame is the control even if the implementation no longer schedules
    # a particular private callback for its background work.
    first = row['probes'][0]
    for probe in row['probes']:
        for key in STEPS:
            for prop in ('width', 'height', 'rgba'):
                require(probe[key][prop] == first[key][prop],
                        f'Unstable {key} {prop} after {probe["delay"]} ms')
        for key in ('zeroCoverage', 'texturesOff', 'zeroDetail'):
            require(probe[key]['rgba'] != probe['full']['rgba'], 'Control had no effect at ' + key)
        for key in ('fullDetail', *RESTORED):
            stats = probe[key]['stats']
            require(probe[key]['rgba'] == first['full']['rgba'] and
                    (stats['different'], stats['max'], stats['bounds']) == (0, 0, None),
                    'Visible frame failed to return at ' + key)
    return dict(browser=row['browser'], version=row['version'], sha256=row['sha256'],
                delays=list(DELAYS), frames=len(STEPS)*len(DELAYS), full=first['full']['rgba'], passed=True)


def compare(candidate, reference):
    require(candidate['version'] == reference['version'], 'Different Chromium versions')
    # RCO-08 replays the historical idle edge repaint. Since RW-02 the
    # previously visible pixels must survive that fill exactly.
    preserve_visible = candidate['sha256'] != RCO08
    trials = []
    for a, b in zip(candidate['probes'], reference['probes']):
        restored = preserve_visible and a['delay'] > 0
        for key in STEPS:
            expected = b['full'] if restored and key in RESTORED else b[key]
            for prop in ('width', 'height', 'rgba'):
                require(a[key][prop] == expected[prop], f'Frame mismatch at {a["delay"]} ms, {key}, {prop}')
            for prop in ('different', 'max', 'bounds'):
                require(a[key].get('stats', {}).get(prop) == expected.get('stats', {}).get(prop),
                        f'Pixel delta mismatch at {a["delay"]} ms, {key}')
        stats = a['artistic']['stats']
        trials.append(dict(delayAfterFullDetailMs=a['delay'], framePairs=len(STEPS),
                           candidate=a['artistic']['rgba'], reference=b['artistic']['rgba'],
                           changedPixelsVsFull=stats['different'], maximumChannelDelta=stats['max'],
                           inclusiveBounds=stats['bounds']))
        if restored:
            trials[-1]['expectedFullFrame'] = b['full']['rgba']
            require((stats['different'], stats['max'], stats['bounds']) == (0, 0, None),
                    'Idle edge preparation changed visible pixels')
    return dict(sha256=candidate['sha256'], reference=reference['sha256'],
                browser='chromium', version=candidate['version'], trials=trials, passed=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', nargs='?', type=Path)
    parser.add_argument('--behavior', action='store_true', help='Verify the current editor without a historical render')
    parser.add_argument('candidate', type=Path)
    parser.add_argument('sha256')
    parser.add_argument('output_directory', type=Path)
    parser.add_argument('--parts', nargs=2, type=Path, metavar=('CANDIDATE_JSON', 'REFERENCE_JSON'),
                        help='Check previously captured raw observations')
    args = parser.parse_args()
    if args.behavior:
        if args.reference or args.parts or args.sha256 in (RCO08, api['REFERENCE']):
            parser.error('Behavior checks require a fresh current editor run')
    elif not args.reference:
        parser.error('Supply a historical reference or use --behavior')
    directory = args.output_directory
    directory.mkdir(parents=True, exist_ok=True)
    inputs = [(args.candidate, args.sha256)]
    if not args.behavior:
        inputs.append((args.reference, api['REFERENCE']))
    if args.parts:
        rows = [json.loads(path.read_bytes()) for path in args.parts]
    else:
        with api['sync_playwright']() as pw:
            browser = api['launch'](pw, 'chromium')
            try:
                if args.behavior:
                    # The previous pass leaves a warm viewport and display
                    # preferences. Start each delay from the same clean state.
                    trials = []
                    for delay in DELAYS:
                        run = lambda page, row: exercise(page, row, True, (delay,))
                        trials.append(api['visit'](browser, 'chromium', args.candidate, args.sha256,
                                                   run, 'window.idleRuns=[];'))
                    rows = [dict(trials[0], probes=[trial['probes'][0] for trial in trials])]
                else:
                    rows = [api['visit'](browser, 'chromium', path, digest, exercise, init)
                            for path, digest in inputs]
            finally:
                browser.close()
    for row, (html, digest), name in zip(rows, inputs, ('candidate', 'reference')):
        api['write_report'](directory / (name + '.json'), row)
        validate(row, html, digest, args.behavior)
    if args.behavior:
        result, output = behavior_report(rows[0]), directory / 'behavior.json'
    else:
        result, output = compare(*rows), directory / 'comparison.json'
    api['write_report'](output, result)
    print('PASS', output)


if __name__ == '__main__':
    main()
