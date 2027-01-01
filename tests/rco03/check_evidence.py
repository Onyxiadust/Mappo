"""Check recorded RCO-03 evidence against the source checkout without starting an editor."""
import base64
import hashlib
import json
from pathlib import Path
import sys

root=Path(__file__).resolve().parents[2]
def read(path):
    return json.loads(path.read_bytes())

def verify(folder):
    result=lambda n: read(folder/(n+'.json'))
    checkpoint=read(root/'docs/development/checkpoints/royal-consolidation-03-v1.json')
    expected=checkpoint['private']['sha256']
    archived=checkpoint['historicalElevation']
    restored=checkpoint['restored']
    source=result('receipt')
    assert source['milestone']=='RCO-03' and source['sha256']==expected
    assert source['bytes']==checkpoint['private']['bytes']
    assert source['isolation']['readOnly'] and source['isolation']['htmlInputs']==0
    for kind in ('inputs','tooling'):
        for name,value in source[kind].items():
            assert name.endswith(('.js','.json','.mjs'))
            assert name.startswith(('src/native/','src/consolidation/','scripts/development/consolidation/')) or name=='scripts/development/native-standalone.mjs'
            assert hashlib.sha256((root/name).read_bytes()).hexdigest()==value,name
    native=source['native']
    assert native['modules']==179 and native['enginePins']==57 and len(native['backEdges'])==35
    pins=read(root/'src/native/engine/manifest.json')['modules']
    assert len(pins)==57
    for pin in pins:
        assert source['inputs']['src/native/engine/'+pin['name']]==pin['sha256']
    assert hashlib.sha256((root/'rollback/MappoStudio-before-F.html').read_bytes()).hexdigest()==checkpoint['rollback']
    profile=native['profile']
    assert len(profile['modules'])==72 and profile['providers']==221 and profile['owners']==45
    assert len(profile['scoped'])==5
    print('PASS source inputs, native identities, lexical bindings and rollback')

    history=read(root/'scripts/development/rrs/history.json')
    baseline=result('frozen')
    assert len(history)==52 and baseline['revision']==checkpoint['source']
    sequence=[(r['stage'],r['sha256']) for r in history]+[('RRS-05',restored)]
    assert [(r['stage'],r['sha256']) for r in baseline['stages']]==sequence
    assert all(r['identical'] and r['sha256']==r['secondSha256'] for r in baseline['stages'])
    ledger=read(root/'tests/rco03/ownership.json')
    assert ledger['history']==archived and ledger['reference']==restored
    assert ledger['patchDigest']==hashlib.sha256((root/'scripts/development/rda12b/elevation.patch').read_bytes()).hexdigest()
    assert [h['id'] for h in ledger['hunks']]==list(range(1,288))
    assert all(h['owners'] and h['changes'] and h['source'] in native['order'] for h in ledger['hunks'])
    assert {file for h in ledger['hunks'] for file in h['owners']}==set(profile['modules'])
    assert len({h['source'] for h in ledger['hunks'] if h['pinned']})==20
    assert len(ledger['changes'])==508
    own=result('ownership')
    assert own['passed'] and own['reference']==restored and own['candidate']==expected
    assert own['revisions']=={'retained':482,'superseded':26}
    structure=result('direct-structure')
    assert structure['passed'] and structure['candidate']==expected and structure['reference']==archived
    assert structure['statements']==2320 and structure['body']==checkpoint['orderedBody']
    print('PASS 52 stages, RRS-05, 287 sections, 508 changes and 2,320 ordered statements')

    pair=result('paired')
    assert pair['passed'] and pair['reference']==restored and pair['candidate']==expected
    tests={k:v['result'] for k,v in pair['tests'].items()}
    for label,accept,reject,n,m in [('slopes','commits','refusals',11,19),('roads','accepted','rejected',24,5),('bridges','accepted','refused',14,8)]:
        assert len(tests[label][accept])==n and len(tests[label][reject])==m
    assert tests['roads']['undoRedoPairs']==24 and len(tests['roads']['checkpoints'])==6
    relief=tests['relief']
    assert [s['slopePercent'] for s in relief['slopes']]==[100,85,60,100]
    assert relief['slopes'][0]==relief['slopes'][-1]
    frames=result('frames')
    assert len(frames)==18 and set(frames)=={k for r in relief['finishes'] for k in r['rgba']}
    assert all(base64.b64decode(v,validate=True).startswith(b'\x89PNG\r\n\x1a\n') for v in frames.values())
    print('PASS 49 accepted cases, 32 refusals, 18 texture views, slope and road profiles')
    script=set()
    for engine in ('firefox','chromium'):
        prior=result('history-'+engine)
        current=result('direct-'+engine)
        for item,h in [(prior,archived),(current,expected)]:
            assert item['passed'] and item['browser']==engine and item['sha256']==h
            assert item['scripts']==item['editorStarts']==1 and item['mounts']==[1]*4
            assert len(item['pixels'])==12 and item['pixels']['slope']==item['pixels']['reopened']
            t=item['trace']
            assert all(t[k]>0 for k in ('previews','terrain','regional'))
            assert not item['externalRequests'] and not item['errors'] and not t['errors']
        for k in ('fixture','version','pixels','saved','roundTrip'):
            assert prior[k]==current[k],(engine,k)
        script.add(current['scriptSha256'])
        print('PASS',engine,current['version'],'12 identical frames, saved appearance and offline workers')
    assert len(script)==1
    controls=result('controls')
    assert controls['passed'] and controls['candidate']==expected and controls['restored']
    assert controls['mutation']!=expected and controls['detected']=='invalid automatic landing'
    assert all(bool(c['exit'])==bool(c['expectedError']) for c in controls['cases'])
    assert {c['case']for c in controls['cases'] if c['exit']}=={
        'missing terrain module','empty source profile','corrupt engine input','corrupt rollback input',
        'dynamic import','unresolved sibling export','wrong local context','duplicate source declaration','stale private output'}
    print('PASS nine build and verification failures plus the deliberately invalid landing marker')

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and pass the evidence directory')
    verify(Path(sys.argv[1]))
