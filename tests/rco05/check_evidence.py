"""Validate the RCO-05 evidence, source hashes and both original browser pairs."""
import json
from hashlib import sha256
from pathlib import Path
import sys
from browser_compare import compare

if len(sys.argv)!=2 or not __debug__:
    raise SystemExit('Enable assertions and supply the evidence directory')
root=Path(__file__).resolve().parents[2]
folder=Path(sys.argv[1])
def read(name):
    return json.loads((folder/(name+'.json')).read_bytes())
def digest(p):
    return sha256(p.read_bytes()).hexdigest()
checkpoint=json.loads((root/'docs/development/checkpoints/royal-consolidation-05-v1.json').read_bytes())
expected=checkpoint['private']['sha256']
reference=checkpoint['restored']
assert expected!=reference
receipt=read('receipt')
assert receipt['sha256']==expected and receipt['bytes']==checkpoint['private']['bytes']
assert receipt['milestone']=='RCO-05' and receipt['entry']=='src/consolidation/entry-landscape.js'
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
land=s['landscape']
assert (land['modules'],land['owners'],land['providers'],land['scoped'],land['exact'])==(91,16,176,22,142)
assert land['profile']==digest(root/'src/consolidation/landscape/profile.json')
assert len(land['records'])==176 and not s['ground']['pilot']
assert len(s['normalized']['passes'])==9 and len(s['normalized']['painters'])==8
assert s['normalized']['reusesDailyHelper']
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
assert faults['restored'] and faults['mutation']!=expected and faults['detected']=='Missing restored shoreline groups'
assert len(faults['cases'])==13 and sum(r['exit']!=0 for r in faults['cases'])==10
for engine in ('firefox','chromium'):
    ids=[engine+'-'+key for key in ['reference','direct']]
    result=compare(*(read(name) for name in ids),expected)
    result.update(historyReport=digest(folder/(ids[0]+'.json')),candidateReport=digest(folder/(ids[1]+'.json')))
    assert result==read(engine+'-pair') and result['browser']==engine
    assert len(result['frames'])==15 and len(result['exports'])==3
print('PASS source, receipts, 52 stages, 22 maps, catalog, habitat, controls and both browser pairs')
