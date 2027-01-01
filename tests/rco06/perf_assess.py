"""Recompute each camera statistic, compare like-for-like samples and exercise rejection paths."""
import argparse
from collections import Counter
from copy import deepcopy
import json
from pathlib import Path

from perf import APPS, CASES, ENGINES, HISTORICAL_ENGINES, PROBE, REFERENCE, VIEW, aggregate, digest, fixtures, write


def validate(report, expected, *, historical=False):
    assert report['format']==1 and report['session'] in (1,2,3) and report['rounds']>=4
    assert report['hashes']['reference']['sha256']==REFERENCE
    assert report['hashes']['candidate']['sha256']==expected and expected!=REFERENCE
    assert all(set(report['hashes'][app])=={'sha256','inline','measured'} for app in APPS)
    assert all(len(bytes.fromhex(value))==32 for app in APPS for value in report['hashes'][app].values())
    assert report['probe']==digest(PROBE.read_bytes())
    assert report['fixtures']=={k:{f:v for f,v in row.items() if f!='raw'} for k,row in fixtures().items()}
    assert report['environment']['viewport']==VIEW and report['environment']['dpr']==1
    assert aggregate(report,historical=historical)==(report['summary'],report['flags'])


def decision(reports, expected, *, historical=False):
    assert len(reports) in (1,3)
    first=reports[0]
    flagged={f['engine'] for f in first['flags']}
    assert len(reports)==(3 if flagged else 1),'Two confirmation sessions required for flagged engines'
    names=list(HISTORICAL_ENGINES if historical else ENGINES)
    versions={r['engine']:r['builds']['reference']['version'] for r in first['runs']}
    counts=Counter()
    for index,report in enumerate(reports,1):
        validate(report,expected,historical=historical)
        assert report['session']==index
        for key in ['environment','hashes','rounds','fixtures','probe']:
            assert first[key]==report[key],key
        engines=[r['engine'] for r in report['runs']]
        order=names[::-1] if index==2 else names
        assert engines==order or index>1 and engines==[e for e in order if e in flagged]
        for row in report['runs']:
            assert row['builds']['reference']['version']==versions[row['engine']]
        counts.update((entry['engine'],entry['case'],entry['metric'],entry['stat']) for entry in report['flags'])
    blocked=[list(metric) for metric,count in counts.items() if count>=2]
    return dict(passed=not blocked,reference=REFERENCE,candidate=expected,versions=versions,
                sessions=len(reports),cases=list(CASES),rounds=first['rounds'],blocked=blocked,
                flags=[r['flags'] for r in reports],initial=first['summary'])


def controls(first, expected):
    def reject(mutator):
        bad=deepcopy(first)
        build=bad['runs'][0]['builds']['candidate']
        mutator(build,build['cases']['old']['trials'])
        try:
            validate(bad,expected)
        except AssertionError:
            return
        raise AssertionError('Missed corrupted sample')
    reject(lambda build,_:build.update(version='mismatched'))
    reject(lambda _,trials:trials.pop())
    reject(lambda _,trials:trials[1].update(peakPssMiB=0))
    reject(lambda _,trials:trials[0]['pan'].update(restored=False))
    reject(lambda _,trials:trials[2]['wheel']['pose'].__setitem__(2,8))
    slow=deepcopy(first)
    for trial in slow['runs'][0]['builds']['candidate']['cases']['old']['trials']:
        trial['pan']['draws'][-1]['end']+=100000
    slow['summary'],slow['flags']=aggregate(slow)
    assert {f['stat'] for f in slow['flags'] if f['engine']=='chromium' and f['case']=='old' and
            f['metric']=='panSettleMs'}=={'median','p95'}
    print('PASS browser mismatch, missing pair, fabricated memory, unready restore, incorrect zoom and synthetic slowdown')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('digest')
    parser.add_argument('reports',type=Path,nargs='+')
    parser.add_argument('--output',type=Path)
    args=parser.parse_args()
    if not __debug__:
        parser.error('Enable assertions')
    reports=[json.loads(p.read_bytes()) for p in args.reports]
    result=decision(reports,args.digest)
    controls(reports[0],args.digest)
    if args.output:
        write(args.output,result)
    if not result['passed']:
        print('Persistent overages',result['blocked'])
        raise SystemExit(1)
    print('PASS both maps and browsers, moving draws, settling, process PSS and shutdown')
