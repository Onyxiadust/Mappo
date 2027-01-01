"""Serial Chromium / Old Trails peak PSS qualification. See memory.md for the fixed protocol."""
import argparse
from collections import Counter
from contextlib import ExitStack
from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
import platform
from tempfile import TemporaryDirectory
import time

import perf

CHECKPOINT = perf.TESTS.parent / 'docs/development/checkpoints/royal-consolidation-06-v1.json'
EXPECTED = json.loads(CHECKPOINT.read_bytes())['private']['sha256']
VERSION = perf.BASE['BROWSER_POLICY']['bundled_version']()
NAMES = dict(zip('AB', perf.APPS))
ORDERS = ('ABBA', 'BAAB')
CASE = 'old'
FIXTURE = perf.fixtures()[CASE]


def orders(number):
    return ORDERS[::-1] if number == 2 else ORDERS


def inputs(files, apps):
    data = {k: f.read_bytes() for k, f in files.items()}
    assert perf.digest(data['reference']) == perf.REFERENCE
    assert perf.digest(data['candidate']) == EXPECTED
    return {k: perf.timing_copy(v, apps[k]) for k, v in data.items()}


def record(driver, engine, name, app, marks):
    assert not driver.children()
    started = perf.now()
    faults = []
    with ExitStack() as stack:
        page, root, arm = perf.launch(stack, engine, driver, app, marks, faults)
        assert arm['version'] == VERSION and driver.children() == [root]
        del arm['cases']
        arm.update(started=started, build=name, sha256=marks['sha256'],
                   process=[root.pid, root.create_time()], trials=[])
        with perf.BASE['ProcessMemory'](root) as meter:
            t = time.monotonic()
            state = page.evaluate('text=>qa.open(text)', FIXTURE['raw'])
            ms = (time.monotonic()-t)*1000
            world = page.locator('#nw-map-name').text_content()
            assert not state['fault'] and state['buildings'] == FIXTURE['buildings']
            assert world == FIXTURE['world']
            page.wait_for_timeout(450)
        arm['open'] = dict(world=world, revision=state['revision'], buildings=state['buildings'],
                           ms=round(ms, 2), peakPssMiB=meter.peak(), samples=meter.samples)
        for number in range(3):
            trial = dict(number=number)
            with perf.BASE['ProcessMemory'](root) as meter:
                for action in perf.ACTIONS:
                    trial[action] = perf.measure(page, CASE, action, state['revision'])
            trial.update(samples=meter.samples, peakPssMiB=meter.peak())
            assert not faults and driver.children() == [root], faults
            arm['trials'].append(trial)
        assert page.url == app.as_uri()
        assert page.evaluate(perf.BASE['CHECK_SCRIPT']) == marks['inline']
        assert perf.digest(app.read_bytes()) == marks['measured']
        page.close()
    assert not root.is_running() and not driver.children() and not faults, faults
    arm.update(terminated=True, finished=perf.now())
    print(arm['finished'], name, [t['peakPssMiB'] for t in arm['trials']], flush=True)
    return arm


def readings(row, gesture=False):
    samples = row['samples']
    assert len(samples) >= 2 and all(n >= 2 and p > 0 for _, n, p in samples)
    assert all(a[0] < b[0] for a, b in zip(samples, samples[1:]))
    if gesture:
        # Both input streams alone require almost 1.5 s, excluding reset and settle.
        assert samples[-1][0]-samples[0][0] >= 1400
    return perf.memory(row)


def summary(arms, values):
    return {name: perf.SUMMARY([v for a in arms if a['build'] == name for v in values(a)], True)
            for name in perf.APPS}


def compare(arms, scope):
    stats = summary(arms, lambda a: [t['peakPssMiB'] for t in a['trials'][1:]])
    flags = []
    for stat in ('median', 'p95'):
        actual = stats['candidate'][stat]
        limit = stats['reference'][stat+'Ceiling']
        if actual > limit:
            flags.append(dict(scope=scope, stat=stat, actual=actual, limit=limit))
    return stats, flags


def analyze(arms, number, hashes, *, version=VERSION):
    order = orders(number)
    assert [a['build'] for a in arms] == [NAMES[ch] for ch in ''.join(order)]
    assert len({tuple(a['process']) for a in arms}) == len(arms)
    poses = {}
    previous = None
    for arm in arms:
        assert arm['version'] == version and arm['terminated'] is True
        assert arm['sha256'] == hashes[arm['build']]['sha256']
        start = datetime.fromisoformat(arm['started'])
        assert previous is None or previous <= start
        previous = datetime.fromisoformat(arm['finished'])
        assert previous > start
        opened = arm['open']
        assert opened['world'] == FIXTURE['world'] and opened['buildings'] == FIXTURE['buildings']
        assert arm['startupMs'] > 0 and opened['ms'] > 0
        readings(arm)
        readings(opened)
        assert [t['number'] for t in arm['trials']] == [0, 1, 2]
        for t in arm['trials']:
            readings(t, gesture=True)
            for action in perf.ACTIONS:
                perf.check_motion(t[action], CASE, action, opened['revision'])
                pose = t[action]['pose']
                assert all(abs(x-y) < 1e-5 for x, y in zip(pose, poses.setdefault(action, pose)))
    blocks = []
    for i, scope in enumerate(order):
        stats, flags = compare(arms[4*i:4*i+4], scope)
        blocks.append(dict(order=scope, summary=stats, flags=flags))
    combined, flags = compare(arms, 'combined')
    diagnostics = dict(startup=summary(arms, lambda a: [a['peakPssMiB']]),
                       open=summary(arms, lambda a: [a['open']['peakPssMiB']]),
                       warmup=summary(arms, lambda a: [a['trials'][0]['peakPssMiB']]))
    return dict(blocks=blocks, summary=combined, diagnostics=diagnostics,
                flags=[f for b in blocks for f in b['flags']] + flags)


def blocked(sessions):
    counts = Counter((f['scope'], f['stat']) for s in sessions for f in s['flags'])
    return [dict(scope=k, stat=s) for (k, s), count in counts.items() if count >= 2]


def verify(report, hashes, *, historical=False):
    assert report['format'] == 1 and report['hashes'] == hashes
    # check_performance.py reconciles the original signed-off measurements.
    engine, version = ('firefox', '153.0') if historical else ('chromium', VERSION)
    assert report['engine'] == engine and report['version'] == version
    assert report['rounds'] == 2 and report['warmups'] == 1
    assert report['fixture'] == FIXTURE['sha256'] and report['probe'] == perf.digest(perf.PROBE.read_bytes())
    for key in ('viewport', 'dpr', 'events', 'spacingSeconds', 'samples'):
        assert report['environment'][key] == perf.settings()[key]
    sessions = report['sessions']
    assert sessions and len(sessions) == (3 if sessions[0]['flags'] else 1)
    for n, s in enumerate(sessions, 1):
        assert s['number'] == n
        for key, value in analyze(s['arms'], n, hashes, version=version).items():
            assert s[key] == value, key
    assert report['blocked'] == blocked(sessions)
    assert report['passed'] is (not report['blocked'])


def controls(report, hashes):
    def reject(corrupt):
        bad = deepcopy(report)
        arms = bad['sessions'][0]['arms']
        corrupt(arms, arms[0]['trials'][1])
        try:
            verify(bad, hashes)
        except AssertionError:
            return
        raise AssertionError('Invalid sample accepted')
    reject(lambda arms, _: arms.pop())
    reject(lambda arms, _: arms[0].update(terminated=False))
    reject(lambda arms, _: arms[1].update(process=arms[0]['process']))
    reject(lambda arms, _: arms[0].update(version='other'))
    reject(lambda arms, _: arms[0]['trials'].pop())
    reject(lambda _, t: t.update(peakPssMiB=0))
    reject(lambda _, t: t.update(samples=t['samples'][:1]))
    reject(lambda _, t: t['wheel'].update(restored=False))
    slow = deepcopy(report['sessions'][0]['arms'])
    for a in slow:
        if a['build'] == 'candidate':
            for t in a['trials'][1:]:
                for sample in t['samples']:
                    sample[2] += 1024*2048
                t['peakPssMiB'] = round(max(v[2] for v in t['samples'])/1024, 2)
    stats = analyze(slow, 1, hashes)
    assert len(stats['flags']) == 6 and len(blocked([stats, stats])) == 6
    print('PASS incomplete arms, process reuse, shutdown, version, trials, PSS, restore and synthetic pressure controls')


def run(apps, hashes):
    result = dict(format=1, started=perf.now(), engine='chromium', version=VERSION, fixture=FIXTURE['sha256'],
                  environment=perf.settings(), probe=perf.digest(perf.PROBE.read_bytes()),
                  rounds=2, warmups=1, hashes=hashes, sessions=[])
    for number in [1, 2, 3]:
        with perf.sync_playwright() as pw:
            driver, = perf.psutil.Process().children()
            arms = []
            for ch in ''.join(orders(number)):
                name = NAMES[ch]
                arms.append(record(driver, pw.chromium, name, apps[name], hashes[name]))
        session = dict(number=number, arms=arms, **analyze(arms, number, hashes))
        result['sessions'].append(session)
        print('Session', number, 'flags', session['flags'], flush=True)
        if number == 1 and not session['flags']:
            break
    failures = blocked(result['sessions'])
    result.update(finished=perf.now(), blocked=failures, passed=not failures)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('report', type=Path)
    parser.add_argument('--verify', action='store_true')
    args = parser.parse_args()
    if not __debug__ or (not args.verify and platform.system() != 'Linux'):
        parser.error('Use enabled assertions and Linux for live measurement')
    files = dict(reference=args.reference, candidate=args.candidate)
    assert args.verify or not args.report.exists()
    with TemporaryDirectory() as directory:
        apps = {k: Path(directory, k+'.html') for k in perf.APPS}
        marks = inputs(files, apps)
        report = json.loads(args.report.read_bytes()) if args.verify else run(apps, marks)
    assert all(perf.digest(f.read_bytes()) == marks[k]['sha256'] for k, f in files.items())
    if not args.verify:
        perf.write(args.report, report)
    verify(report, marks)
    controls(report, marks)
    print('Combined peak PSS, MiB', report['sessions'][0]['summary'])
    if not report['passed']:
        print('Persistent overages', report['blocked'])
        raise SystemExit(2)
    print('PASS serial Chromium Old Trails peak PSS')


if __name__ == '__main__':
    main()
