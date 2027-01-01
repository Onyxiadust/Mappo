"""Validate the RCO-06 evidence, source hashes and both original browser pairs."""
import json
from hashlib import sha256
from pathlib import Path
import sys
from collections import Counter
from perf_assess import decision
from perf_build import compare as build_comparison
import live
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'rco05'))
from browser_compare import compare

if len(sys.argv)!=2 or not __debug__:
    raise SystemExit('Enable assertions and supply the evidence directory')
root=Path(__file__).resolve().parents[2]
folder=Path(sys.argv[1])
def read(name):
    return json.loads((folder/(name+'.json')).read_bytes())
def digest(p):
    return sha256(p.read_bytes()).hexdigest()
checkpoint=json.loads((root/'docs/development/checkpoints/royal-consolidation-06-v1.json').read_bytes())
expected=checkpoint['private']['sha256']
reference=checkpoint['restored']
assert expected!=reference
receipt=read('receipt')
assert receipt['sha256']==expected and receipt['bytes']==checkpoint['private']['bytes']
assert receipt['milestone']=='RCO-06' and receipt['entry']=='src/consolidation/entry-landscape.js'
assert receipt['isolation']['readOnly'] and receipt['isolation']['htmlInputs']==0
for data in (receipt['inputs'],receipt['tooling']):
    for path,identity in data.items():
        assert not path.endswith('.html') and digest(root/path)==identity,path
native=receipt['native']
assert native['enginePins']==57 and native['modules']==179
assert native['previewBodySha256']==checkpoint['orderedBody']
assert digest(root/'rollback/MappoStudio-before-F.html')==checkpoint['rollback']
frozen=read('frozen')
assert frozen['revision']==checkpoint['source'] and len(frozen['stages'])==53
for row in frozen['stages']:
    assert row['identical'] and row['sha256']==row['secondSha256']
assert frozen['stages'][-1]['sha256']==reference
for name in ('maps','structure','habitat','capacity','base','controls'):
    row=read(name)
    assert row['passed'] and row['candidate']==expected,name
    if name!='controls':
        assert row['reference']==reference,name
s=read('structure')
assert (s['modules'],s['owners'],s['providers'],s['identical'])==(41,10,61,50)
assert len(s['integrations'])==11 and len(s['records'])==61
assert s['profile']==digest(root/'src/consolidation/camera/profile.json')
camera=native['camera']
assert len(camera['scoped'])==21
assert camera['retired']==['landscapePoses','drawSettledLandscape']
assert set(camera['modules'])=={row['path'] for row in s['records']}
for row in s['records']:
    assert row['id'] in camera['modules'][row['path']]
    assert digest(root/'src/consolidation/camera'/row['path'])==row['source']
    assert (row['id'] in s['integrations'])==(row['ast']!=row['reference'])
assert [v['stage'] for v in frozen['stages'] if v['stage'].startswith('RV4-') and
        v['stage']!='RV4-02']==checkpoint['stages']
assert len(checkpoint['stages'])==26
m=read('maps')
assert m['maps']['total']==checkpoint['pass']['mapComparison']
assert m['maps']['signature']==checkpoint['signature']
assert m['catalog']['types']==m['catalog']['active']==168 and m['catalog']['saved']['selections']==472
assert m['catalog']['sha256']==checkpoint['catalog']
assert len(m['cache'])==14 and m['ground']['automaticChecks']==21614
fixtures=root/'tests/rrs/maps.json'
assert digest(fixtures)==m['fixtures']==frozen['fixturesIndex']
samples=json.loads(fixtures.read_bytes())
assert len(samples)==22
for fixture,row in zip(samples,m['maps']['rows'],strict=True):
    assert fixture['file']==row['map']
    assert digest(root/'tests/rrs/fixtures'/row['map'])==row['fixture']==fixture['sha256']
    if row['map']=='Old-Trails-RDA-15A.mappo.json':
        assert row['free']==1271 and len(row['edits']['companions'])==10
h=read('habitat')
assert len(h['frames'])==103 and h['referenceFrames']==h['frames'] and len(h['tests'])==7
assert h['fixtures']==m['fixtures']
assert read('capacity')['actual']==read('capacity')['restored']
assert len(read('base')['invalid'])==19
faults=read('controls')
assert faults['restored'] and faults['mutation']!=expected and faults['detected']=='Unexpected ground eviction'
assert len(faults['cases'])==13 and sum(r['exit']!=0 for r in faults['cases'])==10
for engine in ('firefox','chromium'):
    ids=[engine+'-'+key for key in ['reference','direct']]
    result=compare(*(read(name) for name in ids),expected)
    result.update(historyReport=digest(folder/(ids[0]+'.json')),candidateReport=digest(folder/(ids[1]+'.json')))
    assert result==read(engine+'-pair') and result['browser']==engine
    assert len(result['frames'])==15 and len(result['exports'])==3
    elevate=read(engine+'-hill')
    assert elevate['passed'] and elevate['sha256']==expected
    assert elevate['pixels']['slope']==elevate['pixels']['reopened']
    assert elevate['version']==result['version']
    for key in result['exports']:
        f=folder/'exports'/engine/(key+'.png')
        assert digest(f)==read(engine+'-direct')['exports'][key]['sha256']
    baseline=read('live-reference-'+engine)
    actual=read('live-'+engine)
    assert actual['sha256']==expected and actual['passed'] and baseline['sha256']==reference
    assert actual['version']==result['version'] and actual['browser']==engine
    assert not actual['externalRequests'] and not actual['errors']
    assert len(actual['live']['frames'])==21 and len(actual['blocked']['frames'])==4
    trace=actual['live']['trace']
    assert trace['held']>0 and trace['accepted']>0 and not trace['stale']
    assert trace['opened']==trace['terminated']==trace['revoked']==2
    assert actual['blocked']['trace']['denied']
    recorded=json.dumps(actual,sort_keys=True)
    live.compare(baseline,actual)
    assert json.dumps(actual,sort_keys=True)==recorded

checks=read('returns')
assert checks['reference']==reference and checks['candidate']==expected
for key in ['slope','nonAdaptiveTextures']:
    check=checks[key]
    assert check['referenceAfter']==check['directBefore']==check['directAfter']
    assert check['directDelta']['pixels']==0
rv=read('rv4-candidate')
assert rv['passed'] and rv['candidate']==expected and rv['reference']==reference
assert dict(rv,mode='calibration',candidate=reference)==read('rv4-reference')
assert rv['transcript']=='1a1b7d7cb6568ec123e37f68bcac42fb9c237c9f976c9b37ea11bcbca3700d91'
assert len(rv['probes'])==13 and rv['tiles']==dict(requested=192,retained=160,evicted=32)
assert rv['full']['images']['disabled']==rv['full']['images']['busy']
zoom=read('zoom-key')
assert zoom['passed'] and zoom['candidate']==expected and zoom['fixture']==rv['full']['fixture']
z=zoom['records']
assert [(r['hits'],r['captures']) for r in z]==[
    (0,1),(1,1),(2,1),(3,1),(4,1),(4,2),(4,3),(5,3),(5,4),(5,5),(5,6),(6,6)]
assert len({z[i]['rgba'] for i in (0,1,2,3,7,8)})==1
assert len({z[i]['rgba'] for i in (0,4,5,6)})==4
perf=read('performance')
reports=[read(p.stem) for p in sorted(folder.glob('perf-[123].json'))]
assert decision(reports,expected,historical=True)==perf
build=read('perf-build')
assert len(build['sessions'])==(3 if build['sessions'][0]['flags'] else 1)
counts=Counter()
for session in build['sessions']:
    assert build_comparison(session)==(session['summary'],session['flags'])
    counts.update((f['metric'],f['stat']) for f in session['flags'])
    for row in session['trials']:
        if row['name']=='candidate':
            assert row['receipt']==digest(folder/'receipt.json') and row['sha256']==expected
        else:
            assert row['sha256']=='6e7d9e70dfd001c9941c093fdbb430f9504582b93716980a25505c9fe8033c08'
assert build['blocked']==[list(k) for k,n in counts.items() if n>=2]
assert build['passed']==(not build['blocked'])
print('PASS source, receipts, 52 stages, 22 maps, catalog, habitat, RV4, controls and both browser pairs')
for label,report in [('Browser measurements',perf),('Build measurements',build)]:
    print(label,'PASS' if report['passed'] else 'BLOCK CUTOVER',report['blocked'])
