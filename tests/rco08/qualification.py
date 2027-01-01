"""Score the repaired preview with the original mixed and cache-controlled browser protocols."""
import argparse
from collections import Counter
from copy import deepcopy
from datetime import datetime
import json
from pathlib import Path
import platform
from tempfile import TemporaryDirectory

import combined
import performance as mixed
import steady
from performance import APPS, ENGINES, METRICS, camera

PIN = mixed.TESTS.parent/'docs/development/checkpoints/royal-consolidation-08-v1.json'
MAX_ATTEMPTS = 3
EXTRA = ('firstSwitchMs', 'lastSwitchMs')
SCOPE_KEYS = ('engine', 'case', 'scope', 'metric', 'stat')


def identify(raw):
    preview = json.loads(PIN.read_bytes())['preview']
    assert camera.digest(raw['reference']) == camera.REFERENCE
    assert camera.digest(raw['candidate']) == preview['sha256'] != camera.REFERENCE
    assert len(raw['candidate']) == preview['bytes']
    return dict(sha256=preview['sha256'], bytes=preview['bytes'])


def flags_for(group, alerts):
    return [dict(f, scope=group) for f in alerts]


def score(engine, arms, n, marks, *, historical=False):
    transition_engine = steady.HISTORICAL_ENGINE if historical else steady.ENGINE
    for arm in arms:
        for name, case in arm['cases'].items():
            assert ('transition' in case) == (engine == transition_engine and name == steady.CASE)
    if engine == transition_engine:
        # The matched view also contains both wheel-to-switch totals. The
        # inclusive view adds the transition observations exactly once.
        summary, alerts = steady.assess(arms, n, marks, historical=historical)
        inclusive, extra_alerts = combined.inclusive(arms, historical=historical)
        flags = []
        for f in alerts:
            scope = 'mixed' if f['case'] != steady.CASE else (
                'transition' if f['metric'] in EXTRA else 'matched')
            flags.append(dict(f, scope=scope))
        flags.extend(flags_for('inclusive', extra_alerts))
    else:
        summary, alerts = mixed.aggregate(engine, arms, n, marks, historical=historical)
        flags = flags_for('mixed', alerts)
        inclusive = None
    for case, data in summary.items():
        transition = engine == transition_engine and case == steady.CASE
        for build in APPS:
            stats = data[build]
            assert set(stats) == set(METRICS).union(EXTRA if transition else ())
            for k,size in [('openMs',8),('switchMs',8),('hoverMs',16),('peakPssMiB',4),
                           ('panSettleMs',4),('wheelSettleMs',4)]:
                assert stats[k]['n'] == size
            if transition:
                assert all(stats[k]['n'] == 2 for k in EXTRA)
    return summary, inclusive, flags


def failures(sessions):
    # Multiple scopes may flag the same metric during one session. A block
    # requires two different sessions in exactly the same scope.
    counts = Counter()
    for s in sessions:
        keys = [tuple(f[k] for k in SCOPE_KEYS) for f in s['flags']]
        assert len(keys) == len(set(keys))
        counts.update(keys)
    return [list(key) for key, count in counts.items() if count >= 2]


def engines_for(n, sessions, *, historical=False):
    roster = tuple(mixed.HISTORICAL_VERSIONS) if historical else ENGINES
    if n == 1:
        return roster
    names = {f['engine'] for f in sessions[0]['flags']}
    return tuple(e for e in (roster[::-1] if n == 2 else roster) if e in names)


def arm_name(n, engine, index, arm):
    return f"{n}-{engine}-{index+1}-{arm['build']}-{arm['attempt']}.json"


def arm_digest(arm):
    # Match the immutable compact JSON record written by camera.write.
    data = json.dumps(arm, separators=(',',':'), allow_nan=False) + '\n'
    return camera.digest(data.encode())


def prerequisite(arms, n, engine, pair, attempt, marks, *, historical=False):
    versions = mixed.HISTORICAL_VERSIONS if historical else mixed.VERSIONS
    transition_engine = steady.HISTORICAL_ENGINE if historical else steady.ENGINE
    assert engine in versions, 'Unexpected browser'
    """Only raw presentation counts can invalidate a pair. Never inspect timing flags here."""
    assert 1 <= attempt <= MAX_ATTEMPTS and pair in (0,1)
    expected = mixed.order(n)[2*pair:2*pair+2]
    assert tuple(a['build'] for a in arms) == expected
    poses, switches, counts, differences = {}, {}, {}, []
    for a in arms:
        build = a['build']
        assert a['terminated'] is True and a['version'] == versions[engine]
        assert a['pair'] == pair and a['attempt'] == attempt
        assert a['sha256'] == marks[build]['sha256'] and a['startupMs'] > 0
        mixed.memory(a)
        assert list(a['cases']) == list(mixed.FIXTURES)
        assert a['cases']['west']['revision'] > a['cases']['old']['revision']
        for name, case in a['cases'].items():
            special = engine == transition_engine and name == steady.CASE
            assert ('transition' in case) == special
            mixed.samples(case, name, pair, poses, switches)
            if not special:
                continue
            cold, t1, t2 = case['trials']
            extra = case['transition']
            mixed.samples(dict(case,trials=[cold,extra,t2]), name, pair, poses, switches)
            sequence = (cold,extra,t1,t2)
            previous = 0
            for t in sequence:
                assert t['pan']['events'][0]['t'] > previous
                assert t['pan']['draws'][-1]['end'] < t['wheel']['events'][0]['t']
                previous = t['wheel']['draws'][-1]['end']
                for interaction in t['pointer']:
                    for kind in ('opening','switch'):
                        click = interaction[kind]['card']
                        assert previous <= interaction[kind]['hover']['start'] <= click['start']
                        previous = click['start'] + click['done']
            counts[build] = {}
            for action in camera.ACTIONS:
                wanted = [1,int(action == 'wheel' and build == 'reference'),0,0]
                actual = [len(t[action]['native']) for t in sequence]
                counts[build][action] = actual
                if actual != wanted:
                    differences.append(dict(build=build,action=action,expected=wanted,observed=actual))
    if differences:
        return dict(number=n, engine=engine, pair=pair, attempt=attempt,
                    reason='Unmatched cache state', native=counts, differences=differences)
    return None


def decision_name(n, engine, pair, attempt):
    return f'{n}-{engine}-pair-{pair+1}-{attempt}-unmatched.json'


def collect_pair(driver, engine, n, pair, apps, marks, folder, report, session):
    for attempt in range(1, MAX_ATTEMPTS+1):
        arms = []
        for i in (2*pair, 2*pair+1):
            build = mixed.order(n)[i]
            arm = mixed.launch(driver, engine, build, pair, apps[build], marks[build],
                               prime_west=engine.name == steady.ENGINE)
            arm['attempt'] = attempt
            name = arm_name(n, engine.name, i, arm)
            camera.write(folder/name, arm)
            report['armHashes'][name] = camera.digest((folder/name).read_bytes())
            arms.append(arm)
        why = prerequisite(arms,n,engine.name,pair,attempt,marks)
        if why is None:
            return arms
        # Preserve both raw launches, including the one whose cache was as expected.
        camera.write(folder/decision_name(n,engine.name,pair,attempt),why)
        session['unmatched'].append(dict(reason=why,arms=arms))
        print(camera.now(), 'UNMATCHED', why, flush=True)
    raise SystemExit('INCONCLUSIVE: three consecutive cache mismatches. Raw arms and reasons in '+str(folder))


def make_report(apps, marks, preview, folder):
    folder.mkdir()
    report = dict(format=1, started=camera.now(), versions=mixed.VERSIONS,
                  preview=preview, environment=camera.settings(), hashes=marks,
                  targetHash=mixed.POINT_HASH, fixtures=mixed.INFO, rounds=4, warmupsPerLaunch=1,
                  probe=camera.digest(camera.PROBE.read_bytes()), sessions=[], armHashes={})
    for n in (1,2,3):
        names = engines_for(n, report['sessions'])
        if not names:
            break
        session = dict(number=n, started=camera.now(), arms={}, unmatched=[], summary={}, inclusive={}, flags=[])
        for engine in names:
            arms = []
            with camera.sync_playwright() as pw:
                driver, = camera.psutil.Process().children()
                for pair in (0,1):
                    arms.extend(collect_pair(driver, pw.chromium, n, pair,
                                             apps, marks, folder, report, session))
            summary, inclusive, flags = score(engine, arms, n, marks)
            session['arms'][engine] = arms
            session['summary'][engine] = summary
            if inclusive is not None:
                session['inclusive'][engine] = {steady.CASE: inclusive}
            session['flags'].extend(flags)
            print(camera.now(), 'session', n, engine, 'flags', flags, flush=True)
        session['finished'] = camera.now()
        report['sessions'].append(session)
    blocked = failures(report['sessions'])
    return dict(report, finished=camera.now(), blocked=blocked, passed=not blocked)


def verify(report, marks, preview, folder, *, historical=False):
    versions = mixed.HISTORICAL_VERSIONS if historical else mixed.VERSIONS
    assert report['format'] == 1 and report['preview'] == preview and report['hashes'] == marks
    assert report['fixtures'] == mixed.INFO and report['targetHash'] == mixed.POINT_HASH
    assert report['versions'] == versions and report['probe'] == camera.digest(camera.PROBE.read_bytes())
    assert report['rounds'] == 4 and report['warmupsPerLaunch'] == 1
    settings = camera.settings()
    for k in ('viewport','dpr','events','spacingSeconds','samples'):
        assert report['environment'][k] == settings[k]
    sessions = report['sessions']
    assert sessions and len(sessions) == (3 if sessions[0]['flags'] else 1)
    expected, reasons, processes = {}, {}, set()
    previous = None
    for n, session in enumerate(sessions, 1):
        names = engines_for(n, sessions, historical=historical)
        assert session['number'] == n and tuple(session['arms']) == names
        results, inclusive, alerts = {}, {}, []
        rejected = iter(session['unmatched'])
        for engine in names:
            arms = session['arms'][engine]
            for pair in (0,1):
                accepted = arms[2*pair:2*pair+2]
                last = accepted[0]['attempt']
                assert 1 <= last <= MAX_ATTEMPTS
                for attempt in range(1,last+1):
                    failed = next(rejected) if attempt < last else None
                    both = failed['arms'] if failed is not None else accepted
                    why = prerequisite(both,n,engine,pair,attempt,marks,historical=historical)
                    if failed is None:
                        assert why is None
                    else:
                        assert why is not None and why == failed['reason']
                        reasons[decision_name(n,engine,pair,attempt)] = arm_digest(why)
                    for i, arm in enumerate(both, 2*pair):
                        start = datetime.fromisoformat(arm['started'])
                        assert previous is None or previous <= start
                        previous = datetime.fromisoformat(arm['finished'])
                        process = tuple(arm['process'])
                        assert start < previous and process not in processes
                        processes.add(process)
                        expected[arm_name(n,engine,i,arm)] = arm_digest(arm)
            results[engine], extra, flags = score(engine, arms, n, marks, historical=historical)
            if extra is not None:
                inclusive[engine] = {steady.CASE: extra}
            alerts.extend(flags)
        assert next(rejected,None) is None
        assert results == session['summary'] and inclusive == session['inclusive']
        assert alerts == session['flags']
    assert report['armHashes'] == expected
    # A packaged report is self-contained. Also check the original per-launch
    # files when the corresponding directory accompanies it.
    if folder.exists():
        assert {p.name:camera.digest(p.read_bytes()) for p in folder.iterdir()} == {**expected, **reasons}
    assert report['blocked'] == failures(sessions) and report['passed'] is (not report['blocked'])


def controls(report, marks):
    mixed.controls(report, marks)
    source = report['sessions'][0]['arms'][steady.ENGINE]
    def reject(change):
        arms = deepcopy(source)
        change(arms[0]['cases'][steady.CASE])
        try:
            score(steady.ENGINE, arms, 1, marks)
        except AssertionError:
            return
        raise AssertionError('Invalid transition accepted')
    reject(lambda c: c.pop('transition'))
    reject(lambda c: c.update(transition=c['trials'][1]))
    reject(lambda c: c['trials'][1]['wheel']['native'].append(0))
    reject(lambda c: c['transition']['pointer'][0]['switch']['card'].update(visible=False))
    flag = dict(engine=steady.ENGINE, case=steady.CASE, metric='switchMs', stat='p95')
    matched, inclusive = (dict(flag, scope=g) for g in ('matched','inclusive'))
    first = dict(flags=[matched, inclusive])
    assert not failures([first])
    assert failures([first, dict(flags=[matched])]) == [[steady.ENGINE, steady.CASE, 'matched', 'switchMs', 'p95']]
    print('PASS transition presence, sequence, warm-cache, card and distinct-scope controls')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('reference','candidate','report'):
        parser.add_argument(name, type=Path)
    parser.add_argument('--verify', action='store_true')
    args = parser.parse_args()
    if not __debug__ or (not args.verify and platform.system() != 'Linux'):
        parser.error('Enable assertions and use a quiet Linux host for live measurement')
    folder = args.report.with_suffix('.arms')
    assert args.verify or (not args.report.exists() and not folder.exists())
    files = dict(reference=args.reference, candidate=args.candidate)
    raw = {k:f.read_bytes() for k,f in files.items()}
    preview = identify(raw)
    with TemporaryDirectory() as directory:
        apps = {k:Path(directory, k+'.html') for k in APPS}
        marks = {k:camera.timing_copy(raw[k], apps[k]) for k in APPS}
        report = (json.loads(args.report.read_bytes()) if args.verify else
                  make_report(apps, marks, preview, folder))
    assert all(files[k].read_bytes() == raw[k] for k in APPS)
    if not args.verify:
        camera.write(args.report, report)
    verify(report, marks, preview, folder)
    controls(report, marks)
    if not report['passed']:
        print('BLOCKED', report['blocked'])
        raise SystemExit(2)
    print('PASS browser camera, card, process PSS, transition-inclusive and wheel-to-switch gates')


if __name__ == '__main__':
    main()
