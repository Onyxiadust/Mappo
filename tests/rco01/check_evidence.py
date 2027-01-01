"""Reconcile the archived results with the exact source and test inputs."""
from pathlib import Path
from inventory.join import historical_source
from hashlib import sha256
import sys, json, csv
from collections import Counter
sys.path.insert(0,str(Path(__file__).resolve().parent/"performance"))
from assess import validate

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
REF = 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
BASE = '09bf4802d06791925ef13eab1246653d3fbb6b73'
def read(path):
    return json.loads(path.read_bytes())

def verify(folder):
    result = lambda name: read(folder/name)
    clean=result('frozen.json')
    assert clean['revision']==BASE and len(clean['stages'])==53
    original=read(ROOT/'scripts/development/rrs/history.json')
    assert len(original)==52
    expected=[(r['stage'],r['sha256']) for r in original]+[('RRS-05',REF)]
    assert [(r['stage'],r['sha256']) for r in clean['stages']]==expected
    assert all(r['identical'] and r['sha256']==r['secondSha256'] for r in clean['stages'])
    catalog=result('inventory/inventory.json')
    assert catalog['source']==BASE and catalog['reference']==REF
    assert len(catalog['hunks'])==287 and len({h['file'] for h in catalog['hunks']})==45
    assert len({h['file'] for h in catalog['hunks'] if h['pinned']})==20
    contracts=read(HERE/'inventory/contracts.json')
    stages=catalog['stages']
    assert len(stages)==len(contracts)==78
    assert [s['sha256'] for s in stages[25:]]==[h for _,h in expected]
    assert all(s['changes'] and s['contract']==contracts[s['id']] for s in stages)
    for name,expected_hash in catalog['files'].items():
        assert sha256(historical_source(name).read_bytes()).hexdigest()==expected_hash, name
    rows=[r for s in stages for r in s['changes']]
    counts=Counter(r['status'] for r in rows)
    assert set(counts)=={'retained','superseded'}
    for status,num in counts.items():
        assert num==catalog['summary'][status]
    assert len(rows)==catalog['summary']['changes']
    with (folder/'inventory/changes.csv').open(encoding='utf-8-sig',newline='') as handle:
        table=csv.reader(handle)
        cols=len(next(table))
        assert sum(len(row)==cols for row in table)==len(rows)
    print('PASS 52 historical outputs and RRS-05, 78 change sets,',len(rows),'revision records')
    pair=result('comparison.json')
    assert pair['passed'] and pair['mode']=='all fixtures'
    assert pair['reference']['sha256']==pair['candidate']['sha256']==pair['expectedCandidate']==REF
    assert pair['reference']['path']!=pair['candidate']['path']
    fixtures=read(ROOT/'tests/rrs/maps.json')
    assert len(pair['maps'])==len(fixtures)==22
    assert [(r['map'],r['fixture']) for r in pair['maps']]==[(r['file'],r['sha256']) for r in fixtures]
    assert all(set(r['equalDigests'])=={'free','lots','scatter','items','doc','plan','saved'} for r in pair['maps'])
    assert pair['catalog']['types']==168
    assert next(r for r in pair['maps'] if r['map']=='Old-Trails-RDA-15A.mappo.json')['scree']==10
    assert [r['step'] for r in pair['edits']]==['edit and delete','undo','redo','explicit clear']
    assert pair['edits'][-1]['rows']==0
    tests=result('controls.json')
    codes={'wrong-file':'EDITOR_SHAPE','stale-build':'CANDIDATE_IDENTITY','same-input':'SAME_FILE',
        'wrong-reference':'REFERENCE_IDENTITY','equivalent-different-bytes':None,
        'missing-shoreline-row':'BEHAVIOR_MISMATCH'}
    assert tests['passed'] and len(tests['cases'])==len(codes)
    assert {r['label']:(r['error'] or {}).get('code') for r in tests['cases']}==codes
    for row in tests['cases']:
        assert row['exit']==int(codes[row['label']] is not None)
        if row['label']=='missing-shoreline-row':
            detail=row['error']['details']
            assert row['candidate']==row['expectedCandidate']!=REF
            assert detail['difference']=='free[1270]' and detail['expected']['kind']=='scree'
            assert detail['expectedCount']==detail['actualCount']+1
        if row['label']=='equivalent-different-bytes':
            assert row['candidate']==row['expectedCandidate']!=REF
    print('PASS 22 cross-reader comparisons, 168 catalog entries, six identity and behavior controls')
    perf=result('perf/browser.json')
    validate(perf,historical=True)
    assert perf['sha256']==REF
    for engine in ['firefox','chromium']:
        worker=result('worker/'+engine+'.json')
        assert worker['browser']==engine and worker['ok'] and worker['sha256']==REF
        for role in ['positive','missingWorker']:
            assert worker[role]['loadedScriptSha256']==worker['scriptSha256']==perf['scriptSha256']
            assert not worker[role]['errors'] and not worker[role]['trace']['errors']
        trace=worker['positive']['trace']
        assert all(trace[k]>0 for k in ('previews','terrain','regional','tiles'))
        assert worker['missingWorker']['caught']=='Missing offline worker: Mappo Placement'
        ui=result(engine+'-ui.json')
        assert ui['passed'] and ui['browser']==engine and ui['version']==worker['version']
        assert ui['reference']==ui['candidate'] and ui['reference']['sha256']==REF
        assert len(ui['reference']['actions'])==5 and len(ui['reference']['wayfarersSavedContent'])==5
        print('PASS',engine,ui['version'],'paired UI, three workers, omission detection, cold and warm samples')
    hits=result('inventory/observed.json')
    assert hits['reference']==REF and len(hits['observations'])==catalog['summary']['functionsPresent']
    present={r['key']:r['final']['line'] for r in rows if r['kind']=='function' and r['final']}
    assert {r['key']:r['line'] for r in hits['observations']}==present
    assert hits['observed']==sum(r['observed'] for r in hits['observations'])>0
    assert hits['notObserved']==len(present)-hits['observed']
    print('PASS function observations reconciled with inventory')

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and provide a single evidence directory.')
    # assess.py is also a standalone CLI. Its sibling import uses this directory.
    verify(Path(sys.argv[1]))
