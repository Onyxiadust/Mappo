"""Check an RCO-04 evidence directory against maintained source. No build or editor required."""
import base64
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from PIL import Image
from browser_compare import compare

root=Path(__file__).resolve().parents[2]

def read(path):
    return json.loads(path.read_bytes())

def verify(folder):
    result=lambda name: read(folder/(name+'.json'))
    checkpoint=read(root/'docs/development/checkpoints/royal-consolidation-04-v1.json')
    candidate=checkpoint['private']['sha256']
    reference=checkpoint['restored']
    baseline=checkpoint['historicalDecorations']
    receipt=result('receipt')
    assert receipt['milestone']=='RCO-04' and receipt['sha256']==candidate
    assert receipt['bytes']==checkpoint['private']['bytes']
    assert receipt['isolation']['readOnly'] and receipt['isolation']['htmlInputs']==0
    for group in ('inputs','tooling'):
        for file,digest in receipt[group].items():
            assert file.startswith(('src/native/','src/consolidation/','scripts/development/consolidation/')) or file=='scripts/development/native-standalone.mjs'
            assert file.endswith(('.js','.mjs','.json')) and '..' not in Path(file).parts
            assert sha256((root/file).read_bytes()).hexdigest()==digest,file
    native=receipt['native']
    graph=native['decorations']
    assert (native['modules'],native['enginePins'],len(native['backEdges']))==(179,57,35)
    assert (graph['owners'],graph['providers'],len(graph['modules']),len(graph['scoped']))==(10,205,88,14)
    assert {k for k in receipt['inputs'] if k.startswith('src/consolidation/decorations/')}=={
        'src/consolidation/decorations/'+k for k in [*graph['modules'],'profile.json']}
    pins=read(root/'src/native/engine/manifest.json')['modules']
    assert len(pins)==57
    for pin in pins:
        assert receipt['inputs']['src/native/engine/'+pin['name']]==pin['sha256']
    assert sha256((root/'rollback/MappoStudio-before-F.html').read_bytes()).hexdigest()==checkpoint['rollback']
    history=read(root/'scripts/development/rrs/history.json')
    stages=result('frozen')
    assert len(history)==52 and stages['revision']==checkpoint['source']
    assert [(r['stage'],r['sha256']) for r in stages['stages']]==[(r['stage'],r['sha256']) for r in history]+[('RRS-05',reference)]
    assert all(r['identical'] and r['sha256']==r['secondSha256'] for r in stages['stages'])
    print('PASS source, module registration, protected engine, rollback and all 52 stage identities')
    for file in ('compare','controls','draws','stages','ownership','capacity','structure'):
        assert result(file)['passed'] and result(file)['candidate']==candidate,file
    structure=result('structure')
    assert structure['reference']==baseline and structure['cache']==checkpoint['historicalCache']
    assert structure['body']==checkpoint['orderedBody'] and structure['equivalent']==2475
    assert len(structure['helpers'])==11 and len(structure['painters'])==7
    ledger=result('ownership')
    for path,digest in ledger['sources'].items():
        assert sha256((root/path).read_bytes()).hexdigest()==digest,path
    assert len(ledger['builders'])==25
    full=result('compare')
    assert (full['reference'],full['history'],full['cacheHistory'])==(reference,baseline,checkpoint['historicalCache'])
    cat=full['catalog']
    assert len(cat['changedRules'])==18 and len(cat['additions'])==9
    assert len(ledger['entries'])==168 and set(ledger['entries'])==set(cat['baseline']['rows'])|set(cat['additions'])
    for key,entry in ledger['entries'].items():
        assert ('pending' in entry)==(key in cat['additions'])
        if key in cat['baseline']['rows']:
            assert cat['baseline']['rows'][key]['mode']==entry['mode']
    assert len(full['cache'])==14 and len(full['residential']['counts'])==24
    assert full['residential']['lots']==180 and full['residential']['samples']==787
    summary=full['maps']['total']
    assert summary==checkpoint['pass']['mapComparison']
    rows=full['maps']['rows']
    assert len({r['file'] for r in rows})==22
    assert sum(r['reader']=='direct' for r in rows)==10
    for key in ('parcel','free','owners','items'):
        assert sum(r[key] for r in rows)==summary[key]
    assert all(r['items']==r['parcel']+r['free'] for r in rows)
    print('PASS 159 active IDs, 9 later owners, 14 cache cases, 787 rotated samples and 10,482 rows')
    focused=result('stages')
    assert (focused['recovered'],focused['activated'],focused['cases'])==(8,101,49)
    assert list(focused['stages'])==[r['stage'] for r in history[:9]]
    for r in history[:9]:
        record=focused['stages'][r['stage']]
        assert record['sha256']==r['sha256'] and record['modes']==r['autoModes']
        if r['stage']!='RDA-12B':
            assert record['enabled']==record['observedDirect']==record['observedAtActivation']
    draws=result('draws')
    assert len(draws['cases'])==8 and draws['draws']==sum(r['count'] for r in draws['cases'].values())==126235
    limit=result('capacity')
    assert limit['original'][2]['total']==9237 and limit['original'][0]==limit['actual'][0]
    for group in ('restored','actual'):
        assert [r['total'] for r in limit[group][1:]]==[9216,9216]
    faults=result('controls')
    assert faults['restored'] and faults['mutation']!=candidate and faults['detected']=='Exceeds restored capacity'
    assert sum(bool(t['exit']) for t in faults['cases'])==9
    assert all(bool(t['expectedError'])==bool(t['exit']) for t in faults['cases'])
    print('PASS 8 recovered stages, 49 focused cases, 126,235 random calls, capacity and 10 negative controls')
    for engine in ['firefox','chromium']:
        old,new=[result(f'{key}-{engine}') for key in ('history','direct')]
        report=compare(old,new,candidate)
        proof=result('paired-'+engine)
        for field,prefix in [('historyReport','history'),('candidateReport','direct')]:
            assert proof[field]==sha256((folder/f'{prefix}-{engine}.json').read_bytes()).hexdigest()
        assert all(proof[k]==v for k,v in report.items())
        a,b=[result(f'workers-{key}-{engine}') for key in ('history','direct')]
        assert a['sha256']==baseline and b['sha256']==candidate
        for run in [a,b]:
            assert run['passed'] and not run['errors'] and not run['externalRequests']
            assert run['scripts']==run['editorStarts']==1 and run['mounts']==[1]*4
            trace=run['trace']
            assert not trace['errors'] and trace['previews'] and trace['terrain'] and trace['regional']
            assert {w['name'] for w in trace['starts'] if w['blob']}=={'Mappo Placement','Mappo Generation Studio'}
        assert len(a['pixels'])==12
        for key in ('pixels','saved','roundTrip','fixture','browser','version'):
            assert a[key]==b[key],key
        print('PASS',engine,new['version'],'17 complete frames and saves, 159 thumbnail comparisons, 12 elevation frames and two workers')
    tiles=result('tiles')
    assert tiles['passed'] and tiles['sha256']==candidate
    assert sha256((folder/'direct-firefox.json').read_bytes()).hexdigest()==tiles['reportSha256']
    expected={row['kind']:row['rgba'] for tab in result('direct-firefox')['menu'].values() for row in tab}
    assert len(expected)==159 and set(expected)==set(tiles['tiles'])==set(cat['baseline']['rows'])
    for key,row in tiles['tiles'].items():
        image=Image.open(BytesIO(base64.b64decode(row['png'].split(',')[1],validate=True)))
        assert image.mode=='RGBA' and image.size==(248,144)
        assert sha256(image.tobytes()).hexdigest()==row['rgba']==expected[key],key
    print('PASS all 159 supplied thumbnail PNGs decoded to the measured Firefox pixels')

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and pass the evidence directory')
    verify(Path(sys.argv[1]))
