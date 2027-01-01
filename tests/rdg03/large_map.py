"""Offline Chromium comparison of Old Trails and Westmarch on two verified HTML files.

This diagnostic records sampled browser memory and repeated building opens and
switches after a cold-to-warm navigation transition. It does not score a release.
"""
import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import platform
import runpy
from statistics import median
from uuid import uuid4

import psutil
from playwright.sync_api import TimeoutError as BrowserTimeout, sync_playwright

TESTS = Path(__file__).resolve().parents[1]
PREVIEW = runpy.run_path(str(TESTS/'current_preview.py'))
BROWSER = runpy.run_path(str(TESTS/'rco08/browser.py'))
LAUNCH = runpy.run_path(str(TESTS/'rdg05/browser_policy.py'))['launch']
CASES = runpy.run_path(str(TESTS/'rrs/performance/run.py'))['CASES']
require = BROWSER['require']
TARGETS = ('old', 'west')
TARGET_FILE = TESTS/'rrs/performance/targets.json'
TARGET_PIN = 'a027da7f7b96c608f894714b903ecb5e761cabce301b153d3221064df33c6db4'
ORDER = ('reference', 'candidate', 'candidate', 'reference')
READY = """() => {
  const d = document.querySelector('#nw-map').dataset;
  return d.rwReady === 'true' && d.rwPrimed === 'true' &&
    d.rwMotion === 'false' && d.rwRestore !== 'pending';
}"""
FRAMES = '() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))'
STATE = """async () => {
  const map = document.querySelector('#nw-map');
  const hex = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
    b => b.toString(16).padStart(2,'0')).join('');
  const documentMap = JSON.parse(Mappo.world.exportArchive());
  const pixels = map.getContext('2d').getImageData(0,0,map.width,map.height);
  return {
    size:[map.width,map.height], dpr:devicePixelRatio,
    buildings:Mappo.world.getEntities('building').length,
    project:await hex(new TextEncoder().encode(JSON.stringify(documentMap.project))),
    pixels:await hex(pixels.data), overlay:!!document.querySelector('.nw-camera-layer')
  };
}"""


def fixture(key):
    name, pose, count, digest = CASES[key]
    data = (TESTS/'rrs/fixtures'/(name+'.mappo.json')).read_bytes()
    require(sha256(data).hexdigest() == digest, 'Unexpected large map input')
    doc = json.loads(data)
    camera = dict(zip(('x', 'y', 'zoom'), pose, strict=True))
    doc['workspace'] = dict(schemaVersion=2, view=dict(camera=camera, fitOnLoad=False))
    houses = {int(e['id'].split(':')[-1]): e for e in doc['project']['world']['entities']
              if e['kind'] == 'building'}
    require(len(houses) == count, 'Building roster changed')
    points = TARGET_FILE.read_bytes()
    require(sha256(points).hexdigest() == TARGET_PIN, 'Picking targets changed')
    legacy = json.loads(points)[key]
    # Recenter the same two visible building hits on the new map dimensions.
    # The saved pointer coordinates used a 1280 by 745 map.
    rows = [legacy[0], legacy[5]]
    require(all(q['kind'] == 'building' and houses[int(q['id'].split(':')[-1])]['id'] == q['id']
                for q in rows), 'Invalid picking target')
    return json.dumps(doc, separators=(',', ':'), ensure_ascii=False), dict(
        fixture=name, sha256=digest, camera=camera, buildings=count,
        targets=[dict(id=q['id'], dx=q['pt']['x']-640, dy=q['pt']['y']-372.5) for q in rows])


def memory(root):
    # A point-in-time working set, never a system-wide reading or an inferred
    # peak. Keep Linux PSS separate from RSS, which can count shared pages twice.
    processes = [root, *root.children(recursive=True)]
    pooled = platform.system() == 'Linux'
    samples = []
    for process in processes:
        try:
            value = process.memory_full_info().pss if pooled else process.memory_info().rss
            samples.append(value)
        except psutil.NoSuchProcess:
            continue
    require(len(samples) >= 2 and sum(samples) > 0, 'Browser process tree unavailable')
    return dict(measure='PSS' if pooled else 'RSS', processes=len(samples), bytes=sum(samples))


def ready(page):
    page.evaluate(FRAMES)
    page.wait_for_function(READY, timeout=60000)
    page.evaluate(FRAMES)


def saved_pose(page):
    # The public archive call can retain the imported workspace. Save through
    # the editor to observe the actual interactive camera after a gesture.
    with page.expect_download() as event:
        page.evaluate('document.querySelector("#nw-save").click()')
    data = json.loads(event.value.path().read_bytes())
    event.value.delete()
    return data['workspace']['view']['camera']


def state(page):
    page.mouse.move(0, 0)
    ready(page)
    return dict(page.evaluate(STATE), pose=saved_pose(page))


def navigate(page, point, action, direction, timed):
    x, y = point
    page.mouse.move(x, y)
    page.evaluate("""([action, timed]) => {
      const map=document.querySelector('#nw-map');
      const m=window.mapTrial={trusted:0};
      const type=action==='pan'?'pointermove':'wheel';
      function event(e) {
        if(!e.isTrusted || (action==='pan' ? !(e.buttons&4) : !e.deltaY)) return;
        if(!m.trusted && timed)m.start=performance.now();
        m.trusted++;
        if(action==='wheel'){
          const box=map.getBoundingClientRect();
          m.offset=[e.clientX-box.x-box.width/2, box.y+box.height/2-e.clientY];
        }
      }
      map.addEventListener(type,event,true);
      m.stop=()=>map.removeEventListener(type,event,true);
    }""", [action, timed])
    if action == 'pan':
        page.mouse.down(button='middle')
        page.mouse.move(x+48*direction, y+16*direction, steps=12)
        page.mouse.up(button='middle')
    else:
        page.mouse.wheel(0, -80*direction)
    page.wait_for_function('mapTrial.trusted > 0')
    ready(page)
    gesture = page.evaluate("""timed => {
      mapTrial.stop();
      const ms=timed?performance.now()-mapTrial.start:null;
      return {trusted:mapTrial.trusted, ms, offset:mapTrial.offset};
    }""", timed)
    return dict(gesture, pose=saved_pose(page))


def choose(page, target, timed):
    page.mouse.move(*target['position'])
    page.evaluate(FRAMES)
    page.evaluate("""([id,timed]) => {
      window.openedHouse=null;
      const map=document.querySelector('#nw-map');
      map.addEventListener('pointerdown',e=>{
        if(!e.isTrusted || e.button!==0)return;
        const start=timed?performance.now():null;
        function seen(){
          const card=document.querySelector('#nw-editor-card');
          const selected=document.querySelector('#nw-selected-id').textContent.trim();
          if(!card?.getClientRects().length || selected!==id)return requestAnimationFrame(seen);
          requestAnimationFrame(()=>window.openedHouse={id:selected, ms:timed?performance.now()-start:null});
        }
        requestAnimationFrame(seen);
      },{once:true,capture:true});
    }""", [target['id'], timed])
    page.mouse.click(*target['position'])
    try:
        page.wait_for_function('window.openedHouse !== null', timeout=10000)
    except BrowserTimeout as exc:
        details = page.evaluate('''([x,y]) => ({
          selected:document.querySelector('#nw-selected-id').textContent.trim(),
          element:document.elementFromPoint(x,y)?.id, pose:JSON.parse(Mappo.world.exportArchive()).workspace.view.camera
        })''', target['position'])
        raise AssertionError(f'Building was not selected {target}, observed {details}') from exc
    return page.evaluate('openedHouse')


def exercise(page, row, root, key, rounds):
    text, info = fixture(key)
    page.evaluate('text => Mappo.world.importArchive({text, replace:true})', text)
    timed = rounds > 0
    row.update(info=info, initial=state(page), memory=[memory(root)], gestures=[], trials=[])
    box = page.locator('#nw-map').bounding_box()
    center = (box['x']+box['width']/2, box['y']+box['height']/2)
    targets = [dict(id=q['id'], position=(center[0]+q['dx'], center[1]+q['dy'])) for q in info['targets']]
    for action in ('pan', 'wheel'):
        for direction in (1, -1):
            row['gestures'].append(navigate(page, center, action, direction, timed))
    row['memory'].append(memory(root))
    # The first complete open and switch is the retained, unscored transition.
    for i in range(1+rounds):
        opening, switch = (choose(page, target, timed) for target in targets)
        row['trials'].append(dict(stage='steady' if i else 'transition', opening=opening, switch=switch))
        page.locator('#nw-card-close').click()
        page.locator('#nw-editor-card').wait_for(state='hidden')
        row['memory'].append(memory(root))
    row['final'] = state(page)


def pins():
    return dict(reference=PREVIEW['preview_pin']('rst14c'), candidate=PREVIEW['preview_pin']())


def check_pose(actual, expected):
    require(set(actual) == set(expected) and all(
        abs(actual[key]-expected[key]) < 1e-8 for key in expected), f'Unexpected camera pose {actual}, expected {expected}')


def check_time(value, timed):
    require((type(value) in (float, int) and math.isfinite(value) and value > 0) if timed
            else value is None, 'Invalid or missing observation')


def verify(report, scripts):
    rounds = report['rounds']
    require(report['format'] == 'rdg03-large-map-v1' and type(rounds) is int
            and (rounds == 0 or rounds >= 10), 'Unexpected comparison format')
    sequence = [(key, label) for key in TARGETS for label in (ORDER if rounds else ORDER[:2])]
    require([(row['case'], row['build']) for row in report['rows']] == sequence, 'Broken launch order')
    expected = pins()
    version = report['version']
    require(version and len(version.split('.')) == 4 and all(v.isdecimal() for v in version.split('.')),
            'Missing Chromium version')
    require(report['host'] and report['memory'] == ('PSS' if report['host'] == 'Linux' else 'RSS'),
            'Unexpected memory unit')
    seen = set()
    references = {}
    for row in report['rows']:
        key, label = row['case'], row['build']
        require(row['id'] and row['id'] not in seen, 'Reused launch')
        seen.add(row['id'])
        require(row['browser'] == 'chromium' and row['version'] == version
                and row['sha256'] == expected[label] and row['passed'] is True
                and row.get('status', 'passed') == 'passed'
                and not any(row.get(k) for k in ('skip', 'skipped', 'todo'))
                and not row['errors'] and not row['externalRequests'] and row['mounts'] == [1]*4
                and row['scriptSha256'] == scripts[label] and row['scripts'] == row['editorStarts'] == 1,
                'Invalid browser, editor or session')
        _, info = fixture(key)
        require(row['info'] == info, 'Wrong fixture evidence')
        camera = info['camera']
        for field in ('initial', 'final'):
            view = row[field]
            require(view['size'] == [1432, 917] and view['dpr'] == 1 and not view['overlay']
                    and view['buildings'] == info['buildings']
                    and len(view['project']) == len(view['pixels']) == 64, 'Unexpected visible state')
            check_pose(view['pose'], camera)
            # Easing can sum in a different order. Check every pose against
            # the specified endpoint and the paired run, then compare all
            # other fields (including raw RGBA and project) exactly.
            reference = references.setdefault((key, field), view)
            check_pose(view['pose'], reference['pose'])
            require(dict(view, pose=reference['pose']) == reference, 'Same-browser state or pixels differ')
        require(row['initial']['project'] == row['final']['project'], 'Map changed')
        require([g['trusted'] for g in row['gestures']] == [12, 12, 1, 1], 'Lost inputs')
        dx, dy = row['gestures'][2]['offset']
        require(max(abs(dx), abs(dy)) <= 1 and row['gestures'][3]['offset'] == [dx, dy],
                'Wheel anchor changed')
        zoom = camera['zoom']*math.exp(.16)
        delta = 1/camera['zoom'] - 1/zoom
        poses = [dict(camera, x=camera['x']-48/camera['zoom'], y=camera['y']+16/camera['zoom']),
                 camera, dict(x=camera['x']+dx*delta, y=camera['y']+dy*delta, zoom=zoom), camera]
        for gesture, pose in zip(row['gestures'], poses, strict=True):
            require(gesture['trusted'] > 0, 'Gesture missing')
            check_pose(gesture['pose'], pose)
            check_time(gesture['ms'], rounds)
        require(len(row['trials']) == 1+rounds and len(row['memory']) == 3+rounds, 'Incomplete run')
        for point in row['memory']:
            require(point['measure'] == report['memory'] and point['bytes'] > 0
                    and point['processes'] >= 2, 'Invalid memory observation')
        for i, trial in enumerate(row['trials']):
            require(trial['stage'] == ('steady' if i else 'transition'), 'Unexpected cache phase')
            for name, target in zip(('opening', 'switch'), info['targets'], strict=True):
                require(trial[name]['id'] == target['id'], 'Unexpected selected object')
                check_time(trial[name]['ms'], rounds)


def stats(values):
    result = dict(samples=len(values), medianMs=median(values))
    if len(values) >= 40:
        result['p95Ms'] = sorted(values)[math.ceil(.95*len(values))-1]
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('output', type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--rounds', type=int, default=10)
    mode.add_argument('--functional', action='store_true', help='Exercise once per map and build without timings')
    mode.add_argument('--verify', action='store_true', help='Validate saved data without launching Chromium')
    args = parser.parse_args()
    paths = dict(reference=args.reference.resolve(), candidate=args.candidate.resolve())
    expected = pins()
    for label, path in paths.items():
        require(sha256(path.read_bytes()).hexdigest() == expected[label], 'Unverified input')
    scripts = {label: BROWSER['script_digest'](path.read_bytes()) for label, path in paths.items()}
    if args.verify:
        report = json.loads((args.output/'comparison.json').read_bytes())
    else:
        rounds = 0 if args.functional else args.rounds
        require(args.functional or rounds >= 10, 'At least ten scored observations per arm')
        require(not args.output.exists(), 'Use a fresh output directory')
        args.output.mkdir()
        report = dict(format='rdg03-large-map-v1', rounds=rounds, host=platform.system(),
                      memory='PSS' if platform.system() == 'Linux' else 'RSS', rows=[])
        parent = psutil.Process()
        previous = set(parent.children())
        with sync_playwright() as api:
            driver, = set(parent.children())-previous
            for key in TARGETS:
                for label in ORDER if rounds else ORDER[:2]:
                    before = set(driver.children())
                    with LAUNCH(api.chromium) as browser:
                        root, = set(driver.children())-before
                        row = BROWSER['visit'](browser, 'chromium', paths[label], expected[label],
                                               lambda page, r: exercise(page, r, root, key, rounds))
                    row.update(id=uuid4().hex, case=key, build=label)
                    report.setdefault('version', row['version'])
                    report['rows'].append(row)
                    arm = args.output/f"{len(report['rows']):02}-{key}-{label}.json"
                    arm.write_text(json.dumps(row, allow_nan=False), 'utf8')
                    print('Observed', arm.name, row['version'], flush=True)
    verify(report, scripts)
    raw = sorted(args.output.glob('[0-9][0-9]-*.json'))
    require(len(raw) == len(report['rows']), 'Missing or extra launch files')
    for i, (path, row) in enumerate(zip(raw, report['rows'], strict=True), 1):
        require(path.name == f"{i:02}-{row['case']}-{row['build']}.json" and json.loads(path.read_bytes()) == row,
                'Raw launch and comparison disagree')
    if not args.verify:
        (args.output/'comparison.json').write_text(json.dumps(report, allow_nan=False), 'utf8')
    for row in report['rows']:
        observed = [round(s['bytes']/2**20, 2) for s in row['memory']]
        print(row['case'], row['build'], report['memory'], 'sampled MiB', observed)
        if report['rounds']:
            print(row['case'], row['build'],
                  {k: stats([t[k]['ms'] for t in row['trials'][1:]]) for k in ('opening','switch')})
    print('PASS', 'functional only' if not report['rounds'] else 'diagnostic', report['memory'])


if __name__ == '__main__':
    main()
