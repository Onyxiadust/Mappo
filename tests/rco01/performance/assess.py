"""Compare RCO-01 timing reports with independent checks of raw trial summaries."""
import argparse
import json
import math
from pathlib import Path

from baseline import BROWSER_POLICY, REFERENCE, OLD_TRAILS, VIEW, CAMERA, summarize


MATCH = ['format','fixtureSha256','camera','importSha256','viewport','scale','rounds',
         'system','python','playwright','psutil','logicalCpus','hostMemoryBytes','samplesColumns']


def validate(report, *, historical=False):
    rounds = report['rounds']
    assert report['format']==1 and rounds >= 4, 'Collect at least four pairs'
    assert report['fixtureSha256']==OLD_TRAILS and report['camera']==CAMERA
    assert report['viewport']==VIEW and report['scale']==1
    # The archived RCO-01 reader requires its original complete pair.
    engines = ('firefox','chromium') if historical else BROWSER_POLICY['SUPPORTED']
    assert len(report['trials']) == len(engines)*rounds
    assert set(report['summary']) == set(engines)
    summary, versions = {}, {}
    for engine in engines:
        pairs = [p for p in report['trials'] if p['engine']==engine]
        assert [p['round'] for p in pairs]==list(range(1, rounds+1))
        versions[engine] = pairs[0]['version']
        assert versions[engine]
        assert all(p['version']==versions[engine] for p in pairs)
        assert all(p['warm']['revision'] > p['cold']['revision'] for p in pairs)
        summary[engine] = {}
        for state in ('cold','warm'):
            keys = ['importMs','openMs','openHoverMs','openCardMs','switchHoverMs','switchCardMs','peakPssMiB']
            if state=='cold':
                keys.append('startupMs')
            for p in pairs:
                r = p[state]
                assert r['buildings']==107 and r['openMs']>=r['importMs']
                assert all(math.isfinite(r[k]) and r[k]>0 for k in keys)
                assert len(r['samples'])>1 and all(n>0 and kib>0 for _,n,kib in r['samples'])
                assert r['peakPssMiB']==round(max(kib for _,_,kib in r['samples'])/1024,2)
            summary[engine][state] = {k:summarize([p[state][k] for p in pairs],k.endswith('MiB')) for k in keys}
    assert summary==report['summary'], 'Summary differs from raw samples'
    return versions


def compare(reference, candidate, candidate_sha):
    assert reference['sha256']==REFERENCE and candidate['sha256']==candidate_sha
    assert validate(reference)==validate(candidate), 'Browser versions differ'
    for key in MATCH:
        assert reference[key]==candidate[key], 'Mismatched conditions for '+key
    flags = []
    for engine, states in reference['summary'].items():
        for state, metrics in states.items():
            for metric, before in metrics.items():
                after = candidate['summary'][engine][state][metric]
                for key in ('median','p95'):
                    ceiling = before[key+'Ceiling']
                    if after[key] > ceiling:
                        flags.append(dict(engine=engine, state=state, metric=metric, statistic=key,
                                          before=before[key], limit=ceiling, measured=after[key]))
    return flags


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', type=Path)
    parser.add_argument('candidate', type=Path)
    parser.add_argument('--candidate-sha256', required=True)
    args = parser.parse_args()
    if not __debug__ or args.baseline.samefile(args.candidate):
        parser.error('Use two distinct reports with Python assertions enabled')
    flags = compare(json.loads(args.baseline.read_text()), json.loads(args.candidate.read_text()),
                    args.candidate_sha256)
    print(json.dumps({'review':flags}, indent=2))
    if flags:
        raise SystemExit(1)
