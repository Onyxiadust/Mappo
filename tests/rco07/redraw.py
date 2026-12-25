"""Verify real RV5 local restoration, unclipped feedback and fresh presentation pixel for pixel."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
LEGACY = HERE.parent/'rrs/performance'
BASE = runpy.run_path(str(HERE.parent/'rco01/performance/baseline.py'))
RRS = runpy.run_path(str(LEGACY/'run.py'))
PROBE = HERE/'redraw.js'
CASES = RRS['CASES']
ENGINES = ('firefox', 'chromium')
STEPS = [('hover',[0]), ('leave',[]), ('select',[0]), ('road',[1]),
         ('dismiss',[]), ('group',[0,2]), ('clear',[])]


def digest(data):
    return sha256(data).hexdigest()


def fixtures():
    raw = (LEGACY/'targets.json').read_bytes()
    assert digest(raw) == 'a027da7f7b96c608f894714b903ecb5e761cabce301b153d3221064df33c6db4'
    targets = json.loads(raw)
    data = {}
    for key, (name, camera, count, expected) in CASES.items():
        doc = (LEGACY.parent/'fixtures'/(name+'.mappo.json')).read_bytes()
        assert digest(doc) == expected
        assert [r['kind'] for r in targets[key][:3]] == ['building','road','building']
        data[key] = dict(text=doc.decode(), camera=camera, count=count, expected=expected,
                         world=json.loads(doc)['project']['world']['name'], targets=targets[key])
    return data


def validate(row, fixture):
    seq = row['steps']
    assert row['sha256'] == fixture['expected']
    assert row['world'] == fixture['world'] and row['buildings'] == fixture['count']
    assert [s['name'] for s in seq] == [name for name, _ in STEPS]
    for step, (name, ids) in zip(seq, STEPS):
        assert step['ids'] == [fixture['targets'][i]['id'] for i in ids]
        assert step['revision'] == row['rev']
        assert step['pose'] == '/'.join(map(str, fixture['camera']))
        assert step['actual'] == step['whole'] == step['fresh'] and len(bytes.fromhex(step['actual'])) == 32
        assert step['wholeMismatch'] == step['freshMismatch'] == 0
        assert step['change']['changed'] > 0 and step['change']['outside'] == 0
        assert step['travel'] == 0
        rects = step['rects']
        assert bool(rects) == (name not in ('group','clear')), name
        w,h = step['size']
        assert len(rects) <= 32 and sum(q['area'] for q in rects) <= .55*w*h
        for q in rects:
            assert 0 <= q['l'] < q['r'] <= w and 0 <= q['t'] < q['b'] <= h
            assert (q['r']-q['l'])*(q['b']-q['t']) == q['area']
        if name == 'road':
            assert len(rects) > 1
    assert seq[1]['actual'] == seq[4]['actual'] == seq[6]['actual']


def observe(engine, app, inline, data, original_digest, behavior=False):
    failures = []
    options = dict(executable_path=os.getenv(engine.name.upper()))
    if engine.name == 'chromium':
        options['args'] = ['--disable-gpu','--disable-dev-shm-usage']
    with engine.launch(**options) as browser:
        page = browser.new_page(offline=True, viewport=BASE['VIEW'], device_scale_factor=1)
        page.set_default_timeout(120000)
        page.on('pageerror', lambda e: failures.append(str(e)))
        page.on('crash', lambda _: failures.append('crash'))
        page.on('websocket', lambda ws: failures.append(ws.url[:100]))
        page.on('request', lambda r: failures.append(r.url[:100])
                if not r.url.startswith((app.as_uri(),'blob:','data:')) else None)
        page.goto(app.as_uri())
        assert page.evaluate(BASE['CHECK_SCRIPT']) == inline
        page.locator('#nw-startup').wait_for(state='detached')
        tests = {}
        for key, fixture in data.items():
            info = page.evaluate('v=>redraw.open(v)', [fixture['text'], fixture['camera']])
            if not behavior and (HERE.parent/'rw06/reference.json').is_file():
                runpy.run_path(str(HERE.parent/'rw06/reference_view.py'))['reference_view'](page, original_digest)
            page.wait_for_timeout(450)
            row = tests[key] = dict(**info, sha256=fixture['expected'], steps=[])
            for name, indices in STEPS:
                ids = [fixture['targets'][i]['id'] for i in indices]
                step = page.evaluate('v=>redraw.run(v)', [name, ids])
                row['steps'].append(step)
                assert not failures, failures
                print(engine.name, key, name, len(step['rects']), step['change'],
                      step['wholeMismatch'], step['freshMismatch'], step['actual'][:12], flush=True)
            validate(row, fixture)
        assert tests['west']['rev'] > tests['old']['rev']
        assert any(r['t'] == 0 for r in tests['old']['steps'][3]['rects']), 'Missing clipped road'
        assert page.url == app.as_uri() and page.evaluate(BASE['CHECK_SCRIPT']) == inline
        page.close()
    assert not failures, failures
    return dict(version=browser.version, cases=tests)


def evaluate(pw, archive, editor, expected, data, directory, full=None):
    src = editor.read_bytes()
    assert digest(src) == expected
    log = subprocess.check_output(['node','--expose-internals',str(HERE/'redraw.cjs'),
                                   '--behavior' if archive is None else str(archive),str(editor),expected] + (['shared-landscape'] if full else []), text=True)
    assert 'PASS bridge hover and selection' in log
    print(log.strip(), flush=True)
    anchor = b'starting=false;'
    probe = PROBE.read_bytes()
    assert src.count(anchor) == 1 and probe not in src
    instrumented = src.replace(anchor, probe+anchor)
    app = directory/'redraw.html'
    app.write_bytes(instrumented)
    inline = BASE['InlineScript'](instrumented).sha
    browsers = {e:observe(getattr(pw,e),app,inline,data,expected,archive is None) for e in ENGINES}
    planted = {}
    if full and expected!=BASE['REFERENCE']:
        for e in ENGINES:
            planted[e]=observe(getattr(pw,e),app,inline,full,expected,archive is None)
            for key, row in planted[e]['cases'].items():
                # Even where planting lies outside this viewport, the restored
                # regions, pose and highlighted objects must stay unchanged.
                other=browsers[e]['cases'][key]
                for a,b in zip(row['steps'],other['steps'],strict=True):
                    for k in ('ids','pose','rects','size','travel','name'):
                        assert a[k]==b[k],(e,key,k)
    assert app.read_bytes().replace(probe,b'',1) == editor.read_bytes() == src
    return dict(sha256=expected, measured=digest(instrumented), inline=inline,
                probe=digest(probe), ink=log.splitlines(), browsers=browsers, planted=planted)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path, nargs='?')
    parser.add_argument('--behavior', action='store_true', help='Compare the current editor to independent full renders')
    parser.add_argument('candidate', type=Path)
    parser.add_argument('digest')
    parser.add_argument('output', type=Path)
    parser.add_argument('--archive', type=Path)
    parser.add_argument('--reference-report', type=Path)
    args = parser.parse_args()
    if not __debug__:
        parser.error('Enable assertions')
    assert not args.output.exists()
    if args.behavior != (args.reference is None):
        parser.error('Use either --behavior or a historical reference')
    current = json.loads((HERE.parent/'rdg06b/reference.json').read_bytes())['sha256']
    if args.behavior:
        if args.archive or args.reference_report:
            parser.error('Historical controls cannot be supplied with --behavior')
        assert args.digest == current, 'Behavior checks require the current verified editor'
        archive = None
    else:
        archive = args.archive or args.reference.with_name('MappoStudio-RDA-20.html')
        assert digest(archive.read_bytes()) == RRS['ARCHIVE']
        assert digest(args.reference.read_bytes()) == BASE['REFERENCE']
        calibration = args.digest == BASE['REFERENCE']
        assert calibration == args.candidate.samefile(args.reference)
    data = fixtures()
    full = None
    if args.digest == current:
        assert not args.reference_report, 'Rebuild the historical control with matching terrain'
        shared = runpy.run_path(str(HERE.parent/'rco08/browser.py'))['shared_landscape']
        full = data
        data = {}
        for key,row in full.items():
            text=json.dumps(shared(json.loads(row['text'])),separators=(',',':'))
            data[key]=dict(row,text=text,expected=digest(text.encode()))
    with TemporaryDirectory() as directory, sync_playwright() as pw:
        if args.behavior:
            actual = evaluate(pw, archive, args.candidate, args.digest, data, Path(directory), full)
            report = dict(mode='behavior', candidate=actual, passed=True)
        elif args.reference_report:
            assert not calibration
            actual = evaluate(pw, archive, args.candidate, args.digest, data, Path(directory), full)
            prior = json.loads(args.reference_report.read_bytes())
            assert prior['calibration'] and prior['archive'] == RRS['ARCHIVE']
            ref = prior['reference']
            assert ref['sha256'] == BASE['REFERENCE'] and ref['probe'] == digest(PROBE.read_bytes())
            hook = b'starting=false;'
            copy = args.reference.read_bytes().replace(hook, PROBE.read_bytes()+hook)
            assert digest(copy) == ref['measured'] and BASE['InlineScript'](copy).sha == ref['inline']
            for e in ENGINES:
                for case, fixture in data.items():
                    validate(ref['browsers'][e]['cases'][case], fixture)
        else:
            ref = evaluate(pw, archive, args.reference, BASE['REFERENCE'], data, Path(directory), full)
            if not calibration:
                actual = evaluate(pw, archive, args.candidate, args.digest, data, Path(directory), full)
        if not args.behavior:
            report = dict(calibration=calibration, archive=RRS['ARCHIVE'], reference=ref)
            if not calibration:
                for key in ('probe','ink','browsers'):
                    assert actual[key] == ref[key], 'Different '+key
                report.update(candidate=actual, passed=True)
            assert digest(args.reference.read_bytes()) == BASE['REFERENCE']
    assert digest(args.candidate.read_bytes()) == args.digest
    with args.output.open('x') as stream:
        json.dump(report, stream, indent=2)
        stream.write('\n')
    if args.behavior:
        print('PASS current RV5 compare-ink, 40 partial and 16 fallback frames, exact RGBA')
    else:
        print('PASS', 'reference calibration' if calibration else 'paired editors',
              'RV5 compare-ink, 20 partial and 8 fallback frames per editor, exact RGBA')


if __name__ == '__main__':
    main()
