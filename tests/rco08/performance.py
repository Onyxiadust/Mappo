"""Final serial browser comparison of the source-built editor with sealed RRS-05."""
import argparse
from collections import Counter
from contextlib import ExitStack
from copy import deepcopy
from datetime import datetime
import json
import math
from pathlib import Path
import platform
import runpy
import sys
from tempfile import TemporaryDirectory
import time

TESTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(TESTS/'rco06'))
import perf as camera

PIN = TESTS.parent/'docs/development/checkpoints/royal-consolidation-07-v1.json'
EXPECTED = json.loads(PIN.read_bytes())['private']['sha256']
HISTORY = runpy.run_path(str(camera.LEGACY/'run.py'))
POINT_FILE = camera.LEGACY/'targets.json'
POINT_HASH = 'a027da7f7b96c608f894714b903ecb5e761cabce301b153d3221064df33c6db4'
assert camera.digest(POINT_FILE.read_bytes()) == POINT_HASH
TARGETS = json.loads(POINT_FILE.read_bytes())
FIXTURES = camera.fixtures()
INFO = {c: dict({k:v for k,v in d.items() if k != 'raw'}, pointer=camera.CASES[c][1])
        for c,d in FIXTURES.items()}
APPS = camera.APPS
ENGINES = camera.ENGINES
VERSIONS = dict(chromium=camera.BASE['BROWSER_POLICY']['bundled_version']())
# Only the immutable RCO-08 evidence reader can request the original roster.
HISTORICAL_VERSIONS = dict(firefox='153.0', chromium='158.0.8127.0')
METRICS = ('hoverMs','openMs','switchMs','panDrawMs','wheelDrawMs','panSettleMs','wheelSettleMs','peakPssMiB')


def order(number):
    sequence = APPS[::-1] if number == 2 else APPS
    return sequence + sequence[::-1]


def indices(pair, trial):
    # Identical warmup, then use all eight legacy opening targets once per build.
    first = 4*pair + 2*(trial-1)
    return [7] if trial == 0 else [first, first+1]


def motion(page, case, action, revision):
    # Match RV4-11B travel and cadence. Synchronize resets on actual animation
    # frames between gestures. The existing probe also requires 240 ms of quiet.
    pan = action == 'pan'
    page.mouse.move(8,8)
    page.evaluate('v=>{qa.at(v);return qa.settle()}', camera.POSES[case])
    box = page.locator('#nw-map').bounding_box()
    x, y = int(box['x']+640), int(box['y']+350)
    page.mouse.move(x,y)
    page.evaluate('qa.settle()')
    if pan:
        page.mouse.down(button='middle')
    page.evaluate('t=>qa.start(t)', 'pointermove' if pan else 'wheel')
    for i in range(1, camera.EVENTS[action]+1):
        start = time.monotonic()
        if pan:
            page.mouse.move(x+10*i, y+2*i)
        else:
            page.mouse.wheel(0,20)
        time.sleep(max(0, start+camera.SPACING[action]-time.monotonic()))
    if pan:
        page.mouse.up(button='middle')
    page.wait_for_function('qa.ready()', timeout=35000)
    sample = page.evaluate('qa.finish()')
    camera.check_motion(sample, case, action, revision)
    return sample


def point(page, target, revision, prior):
    assert page.evaluate('q=>qa.permit(q)', target), target
    page.evaluate('qa.arm("pointermove")')
    page.mouse.move(target['x'], target['y'])
    hover = page.evaluate('qa.result()')
    assert hover['hover'] == target['id'] and not hover['fault'] and hover['revision'] == revision
    page.evaluate('qa.arm("pointerdown")')
    page.mouse.down()
    page.mouse.up()
    card = page.evaluate('qa.result()')
    assert card['card'] == card['selected'] == target['id'] and card['visible']
    assert card['was'] == prior and not card['fault'] and card['revision'] == revision
    return dict(id=target['id'], kind=target['kind'], hover=hover, card=card)


def gestures(page, case, revision, pair, number):
    row = dict(number=number, pointer=[])
    for action in camera.ACTIONS:
        row[action] = motion(page, case, action, revision)
    points = TARGETS[case]
    page.mouse.move(8,8)
    page.evaluate('v=>qa.at(v)', INFO[case]['pointer'])
    HISTORY['reset'](page, revision)
    for i in indices(pair, number):
        target = points[i]
        opening = point(page, target, revision, None)
        other = next(t for t in points[i+1:]+points[:i] if page.evaluate('q=>qa.permit(q)',t))
        switch = point(page, other, revision, target['id'])
        row['pointer'].append(dict(index=i, opening=opening, switch=switch))
        HISTORY['reset'](page, revision)
    return row


def launch(driver, engine, build, pair, app, marks, *, prime_west=False):
    started = camera.now()
    assert not driver.children()
    faults = []
    with ExitStack() as stack:
        page, root, row = camera.launch(stack, engine, driver, app, marks, faults)
        assert row['version'] == VERSIONS[engine.name] and driver.children() == [root]
        row.update(build=build, pair=pair, started=started, process=[root.pid,root.create_time()],
                   sha256=marks['sha256'])
        previous = -1
        for name, data in FIXTURES.items():
            with camera.BASE['ProcessMemory'](root) as meter:
                start = time.monotonic()
                s = page.evaluate('text=>qa.open(text)', data['raw'])
                elapsed = (time.monotonic()-start)*1000
                assert s['buildings'] == data['buildings'] and not s['fault'] and not faults
                assert s['revision'] > previous
                previous = s['revision']
                assert page.locator('#nw-map-name').text_content() == data['world']
                HISTORY['reset'](page, previous)
            info = row['cases'][name] = dict(revision=previous, buildings=s['buildings'],
                importMs=round(elapsed,2), peakPssMiB=meter.peak(), samples=meter.samples, trials=[])
            for n in range(3):
                if prime_west and name == 'west' and n == 1:
                    # The historical editor still paints natively on the second
                    # wheel pass. Preserve and measure the entire transition.
                    with camera.BASE['ProcessMemory'](root) as transition_meter:
                        extra = gestures(page, name, previous, pair, n)
                    extra.update(peakPssMiB=transition_meter.peak(), samples=transition_meter.samples)
                    info['transition'] = extra
                    assert driver.children() == [root] and not faults, faults
                with camera.BASE['ProcessMemory'](root) as meter:
                    trial = gestures(page, name, previous, pair, n)
                trial.update(peakPssMiB=meter.peak(), samples=meter.samples)
                info['trials'].append(trial)
                assert driver.children() == [root] and not faults, faults
            print(camera.now(), engine.name, pair, build, name,
                  [t['peakPssMiB'] for t in info['trials']], flush=True)
        assert page.url == app.as_uri() and page.evaluate(camera.BASE['CHECK_SCRIPT']) == marks['inline']
        assert camera.digest(app.read_bytes()) == marks['measured']
        page.close()
    assert not root.is_running() and not driver.children() and not faults, faults
    row.update(terminated=True, finished=camera.now())
    return row


def memory(row, long=False):
    samples = row['samples']
    assert len(samples) >= 2 and all(n >= 2 and p > 0 for t,n,p in samples)
    assert all(a[0] < b[0] for a,b in zip(samples, samples[1:]))
    if long:
        assert samples[-1][0]-samples[0][0] >= 1400
    return camera.memory(row)


def check_point(event, case, entity, revision, prior):
    q = next(t for t in TARGETS[case] if t['id'] == entity)
    assert event['id'] == entity and event['kind'] == q['kind']
    hover, card = event['hover'], event['card']
    for s in (hover, card):
        assert not s['fault'] and s['revision'] == revision and s['pose'] == INFO[case]['pointer']
        assert math.isfinite(s['done']) and s['done'] >= 0 and s['start'] > 0
    assert hover['type'] == 'pointermove' and hover['hover'] == entity and 0 <= hover['work'] <= hover['done']
    assert card['type'] == 'pointerdown' and card['start'] >= hover['start']
    assert card['was'] == prior and card['selected'] == card['card'] == entity and card['visible']
    assert 0 <= card['ready'] <= card['done']
    return hover['done'], card['done']


def samples(row, case, pair, poses, switches):
    revision = row['revision']
    assert row['buildings'] == INFO[case]['buildings'] and row['importMs'] > 0
    memory(row)
    assert [r['number'] for r in row['trials']] == [0,1,2]
    values = {k:[] for k in METRICS}
    for n, trial in enumerate(row['trials']):
        peak = memory(trial, long=True)
        if n:
            values['peakPssMiB'].append(peak)
        for action in camera.ACTIONS:
            sample = trial[action]
            times, settle = camera.check_motion(sample, case, action, revision)
            pose = sample['pose']
            assert all(abs(a-b) < 1e-5 for a,b in zip(pose, poses.setdefault((case,action),pose)))
            if n:
                values[action+'DrawMs'].extend(times)
                values[action+'SettleMs'].append(settle)
        assert [p['index'] for p in trial['pointer']] == indices(pair, n)
        for p in trial['pointer']:
            index = p['index']
            first = TARGETS[case][index]['id']
            second = p['switch']['id']
            assert first != second and second == switches.setdefault((case,pair,n,index),second)
            h1, opening = check_point(p['opening'], case, first, revision, None)
            h2, switching = check_point(p['switch'], case, second, revision, first)
            if n:
                values['hoverMs'].extend((h1,h2))
                values['openMs'].append(opening)
                values['switchMs'].append(switching)
    return values


def aggregate(engine, arms, number, hashes, *, historical=False):
    versions = HISTORICAL_VERSIONS if historical else VERSIONS
    assert engine in versions, 'Unexpected browser'
    assert [a['build'] for a in arms] == list(order(number))
    assert len({tuple(a['process']) for a in arms}) == 4
    sets = {case:{build:{k:[] for k in METRICS} for build in APPS} for case in FIXTURES}
    poses, switches = {}, {}
    previous = None
    for i,arm in enumerate(arms):
        build = arm['build']
        assert arm['terminated'] is True and arm['version'] == versions[engine]
        assert arm['pair'] == i//2 and arm['sha256'] == hashes[build]['sha256']
        assert arm['startupMs'] > 0
        start = datetime.fromisoformat(arm['started'])
        assert previous is None or previous <= start
        previous = datetime.fromisoformat(arm['finished'])
        assert start < previous
        memory(arm)
        assert list(arm['cases']) == list(FIXTURES)
        assert arm['cases']['west']['revision'] > arm['cases']['old']['revision']
        for case in FIXTURES:
            rows = samples(arm['cases'][case], case, i//2, poses, switches)
            for metric, values in rows.items():
                sets[case][build][metric].extend(values)
    summary, flags = {}, []
    for case, builds in sets.items():
        stats = summary[case] = {}
        for build, groups in builds.items():
            stats[build] = {k:camera.SUMMARY(v,k=='peakPssMiB') for k,v in groups.items()}
        for metric, info in stats['reference'].items():
            for stat in ('median','p95'):
                actual = stats['candidate'][metric][stat]
                limit = info[stat+'Ceiling']
                if actual > limit:
                    flags.append(dict(engine=engine, case=case, metric=metric, stat=stat,
                                      actual=actual, limit=limit))
    return summary, flags


def blocked(sessions):
    counts = Counter((f['engine'],f['case'],f['metric'],f['stat']) for s in sessions for f in s['flags'])
    return [list(k) for k,n in counts.items() if n >= 2]


def verify(report, hashes, *, historical=False):
    versions = HISTORICAL_VERSIONS if historical else VERSIONS
    roster = tuple(versions)
    assert report['format'] == 1 and report['hashes'] == hashes
    assert report['fixtures'] == INFO and report['targetHash'] == POINT_HASH
    assert report['probe'] == camera.digest(camera.PROBE.read_bytes()) and report['versions'] == versions
    assert report['rounds'] == 4 and report['warmupsPerLaunch'] == 1
    recorded = report['environment']
    local = camera.settings()
    assert all(recorded[k] == local[k] for k in ('viewport','dpr','events','spacingSeconds','samples'))
    sessions = report['sessions']
    assert sessions and len(sessions) == (3 if sessions[0]['flags'] else 1)
    flagged = {f['engine'] for f in sessions[0]['flags']}
    for n,s in enumerate(sessions,1):
        assert s['number'] == n
        engines = roster[::-1] if n == 2 else roster
        assert list(s['arms']) == [e for e in engines if n == 1 or e in flagged]
        results, flags = {}, []
        for engine, arms in s['arms'].items():
            results[engine], alerts = aggregate(engine, arms, n, hashes, historical=historical)
            flags.extend(alerts)
        assert (results, flags) == (s['summary'], s['flags'])
    assert report['blocked'] == blocked(sessions) and report['passed'] is (not report['blocked'])


def controls(report, hashes):
    source = report['sessions'][0]['arms']['chromium']
    def reject(change):
        arms = deepcopy(source)
        trial = arms[0]['cases']['old']['trials'][1]
        change(arms, trial)
        try:
            aggregate('chromium', arms, 1, hashes)
        except AssertionError:
            return
        raise AssertionError('Corrupted sample accepted')
    reject(lambda arms,_: arms.pop())
    reject(lambda arms,_: arms[0].update(terminated=False))
    reject(lambda arms,_: arms[1].update(process=arms[0]['process']))
    reject(lambda arms,_: arms[1].update(version='other'))
    reject(lambda _,t: t.update(peakPssMiB=0))
    reject(lambda _,t: t['wheel'].update(restored=False))
    reject(lambda _,t: t['pointer'].pop())
    reject(lambda _,t: t['pointer'][0]['switch']['card'].update(visible=False))
    reject(lambda _,t: t['pointer'][0]['opening']['hover'].update(revision=-1))
    slow = deepcopy(source)
    for a in slow:
        if a['build'] == 'candidate':
            for t in a['cases']['old']['trials'][1:]:
                for p in t['pointer']:
                    p['switch']['card']['done'] += 100000
    _, alarms = aggregate('chromium', slow, 1, hashes)
    assert {f['stat'] for f in alarms if f['metric']=='switchMs' and f['case']=='old'} == {'median','p95'}
    assert ['chromium','old','switchMs','p95'] in blocked([dict(flags=alarms)]*2)
    print('PASS sampling, process, version, restore, target, card, revision and slowdown controls')


def measure(apps, hashes):
    report = dict(format=1, started=camera.now(), versions=VERSIONS, environment=camera.settings(),
                  hashes=hashes, targetHash=POINT_HASH, fixtures=INFO, rounds=4, warmupsPerLaunch=1,
                  probe=camera.digest(camera.PROBE.read_bytes()), sessions=[])
    engines = ENGINES
    for n in (1,2,3):
        session = dict(number=n, started=camera.now(), arms={}, summary={}, flags=[])
        for name in (engines[::-1] if n == 2 else engines):
            with camera.sync_playwright() as pw:
                driver, = camera.psutil.Process().children()
                assert name == 'chromium'
                engine = pw.chromium
                arms = [launch(driver, engine, b, i//2, apps[b], hashes[b])
                        for i,b in enumerate(order(n))]
            summary, flags = aggregate(name, arms, n, hashes)
            session['arms'][name] = arms
            session['summary'][name] = summary
            session['flags'].extend(flags)
            print(camera.now(), 'session', n, name, 'flags', flags, flush=True)
        session['finished'] = camera.now()
        report['sessions'].append(session)
        if n == 1:
            engines = tuple(e for e in ENGINES if any(f['engine'] == e for f in session['flags']))
            if not engines:
                break
    failures = blocked(report['sessions'])
    return dict(report, finished=camera.now(), blocked=failures, passed=not failures)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('report', type=Path)
    parser.add_argument('--verify', action='store_true')
    args = parser.parse_args()
    if not __debug__ or (not args.verify and platform.system() != 'Linux'):
        parser.error('Enable assertions and use a Linux host for live measurement')
    assert args.verify or not args.report.exists()
    files = dict(reference=args.reference, candidate=args.candidate)
    raw = {k:p.read_bytes() for k,p in files.items()}
    assert camera.digest(raw['reference']) == camera.REFERENCE
    assert camera.digest(raw['candidate']) == EXPECTED
    with TemporaryDirectory() as directory:
        apps = {k:Path(directory,k+'.html') for k in APPS}
        hashes = {k:camera.timing_copy(raw[k],apps[k]) for k in APPS}
        report = json.loads(args.report.read_bytes()) if args.verify else measure(apps, hashes)
    assert all(files[k].read_bytes() == raw[k] for k in APPS)
    if not args.verify:
        camera.write(args.report, report)
    verify(report, hashes)
    controls(report, hashes)
    if not report['passed']:
        print('BLOCKED', report['blocked'])
        raise SystemExit(2)
    print('PASS paired camera, pointer and PSS comparison')


if __name__ == '__main__':
    main()
