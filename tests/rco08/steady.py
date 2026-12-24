"""Firefox Westmarch control study. Preserve the mixed run and measure its transition separately."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import performance as mixed
from performance import camera, APPS, order, aggregate, blocked, launch

CASE='west'
ENGINE='firefox'
DISPUTED={'openMs','switchMs','hoverMs','panSettleMs'}


def origins(original):
    mixed.verify(original,original['hashes'])
    assert original['passed'] is False
    assert {tuple(x) for x in original['blocked']}=={(ENGINE,CASE,k,'p95') for k in DISPUTED}
    records=[]
    for session in original['sessions']:
        for arm in session['arms'][ENGINE]:
            trials=arm['cases'][CASE]['trials']
            native=[len(t['wheel']['native']) for t in trials]
            assert native==[1,int(arm['build']=='reference'),0],native
            records.append(dict(number=session['number'],build=arm['build'],pair=arm['pair'],
                                native=native,**endpoints(trials[1])))
    assert len(records)==12
    return records


def endpoints(t):
    wheel=t['wheel']
    start=wheel['events'][-1]['t']
    clicks=t['pointer']
    def elapsed(c):
        return round(c['start']+c['done']-start,3)
    assert len(clicks)==2
    return dict(firstHoverStart=round(clicks[0]['opening']['hover']['start']-start,3),
                firstSwitchMs=elapsed(clicks[0]['switch']['card']),
                lastSwitchMs=elapsed(clicks[-1]['switch']['card']))


def assess(arms,number,hashes):
    summary,flags=aggregate(ENGINE,arms,number,hashes)
    poses,switches={},{}
    combined={b:[] for b in APPS}
    for a in arms:
        case=a['cases'][CASE]
        cold,t1,t2=case['trials']
        extra=case['transition']
        assert len(cold['wheel']['native'])==1
        for t in (t1,t2):
            assert not t['pan']['native'] and not t['wheel']['native'],'Unmatched cache state'
        # Also validate every gesture and pointer in the transition, including
        # its exact targets, revision, motion, restoration and memory samples.
        mixed.samples(dict(case,trials=[cold,extra,t2]),CASE,a['pair'],poses,switches)
        assert [p['switch']['id'] for p in t1['pointer']]==[p['switch']['id'] for p in extra['pointer']]
        combined[a['build']].append(endpoints(extra))
    for k in ['firstSwitchMs','lastSwitchMs']:
        for label in APPS:
            summary[CASE][label][k]=camera.SUMMARY([r[k] for r in combined[label]],False)
        for stat in ['median','p95']:
            limit=summary[CASE]['reference'][k][stat+'Ceiling']
            actual=summary[CASE]['candidate'][k][stat]
            if actual>limit:
                flags.append(dict(engine=ENGINE,case=CASE,metric=k,stat=stat,actual=actual,limit=limit))
    return summary,flags


def measure(files,marks,original):
    report=dict(started=camera.now(),versions=mixed.VERSIONS,hashes=marks,transition=origins(original),
                probe=camera.digest(camera.PROBE.read_bytes()),sessions=[],environment=camera.settings())
    for n in (1,2,3):
        arms=[]
        with camera.sync_playwright() as pw:
            driver,=camera.psutil.Process().children()
            for i,build in enumerate(order(n)):
                arms.append(launch(driver,pw.firefox,build,i//2,files[build],marks[build],prime_west=True))
        summary,flags=assess(arms,n,marks)
        report['sessions'].append(dict(number=n,arms={ENGINE:arms},summary={ENGINE:summary},flags=flags))
        print('Session',n,'flags',flags,flush=True)
        if n==1 and not flags:break
    result=blocked(report['sessions'])
    return dict(report,finished=camera.now(),blocked=result,passed=not result)


def verify(data,original):
    assert data['transition']==origins(original)
    assert data['hashes']==original['hashes'] and data['versions']==original['versions']
    assert data['probe']==original['probe']
    assert all(data['environment'][k]==original['environment'][k] for k in
               ('viewport','dpr','events','spacingSeconds','samples'))
    sessions=data['sessions']
    assert len(sessions)==(3 if sessions[0]['flags'] else 1)
    for n,s in enumerate(sessions,1):
        assert s['number']==n and list(s['arms'])==[ENGINE]
        assert assess(s['arms'][ENGINE],n,data['hashes'])==(s['summary'][ENGINE],s['flags'])
    assert blocked(sessions)==data['blocked'] and data['passed']==(not data['blocked'])


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('reference','candidate','original','output'):parser.add_argument(arg,type=Path)
    parser.add_argument('--verify',action='store_true')
    a=parser.parse_args()
    if not __debug__:parser.error('Enable assertions')
    original=json.loads(a.original.read_bytes())
    with TemporaryDirectory() as tmp:
        apps={b:Path(tmp,b+'.html') for b in APPS}
        files={'reference':a.reference,'candidate':a.candidate}
        digests={'candidate':mixed.EXPECTED,'reference':camera.REFERENCE}
        assert all(camera.digest(f.read_bytes())==digests[b] for b,f in files.items())
        marks={b:camera.timing_copy(f.read_bytes(),apps[b]) for b,f in files.items()}
        assert marks==original['hashes']
        if a.verify:
            data=json.loads(a.output.read_bytes())
        else:
            assert not a.output.exists()
            data=measure(apps,marks,original)
            camera.write(a.output,data)
        assert all(camera.digest(f.read_bytes())==digests[b] for b,f in files.items())
    verify(data,original)
    if not data['passed']:
        print('BLOCKED',data['blocked'])
        raise SystemExit(2)
    print('PASS paired Firefox controls, matched caches, wheel through both card switches')
