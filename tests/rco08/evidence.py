"""Recompute the local comparison decision using the archived measurements."""
import argparse
import base64
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import runpy

from PIL import Image

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
H='c4ce3de48f1e5279bd4d27304b3944c320c74592e9f271e012eaca14b83ce09d'
OLD='f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
def digest(data):return sha256(data).hexdigest()
def load(path):return json.loads(path.read_bytes())

def replay(folder):
    if not __debug__:raise RuntimeError('Enable assertions')
    def read(key):return load(folder/(key+'.json'))
    cp=load(ROOT/'docs/development/checkpoints/royal-consolidation-08-v1.json')
    assert cp['preview']['sha256']==H and cp['historical']['sha256']==OLD
    assert cp['preview']['inlineScripts']==1 and cp['preview']['historyApplications']==0
    items=read('preview-inputs')
    assert len(items)==575
    assert [k for k in items if k.endswith('.html')]==['rollback/MappoStudio-before-F.html']
    assert not any(k.endswith(('.patch','.py')) or '/rrs/' in k for k in items)
    for name,h in items.items():
        assert digest((ROOT/name).read_bytes())==h,name
    receipt=read('A/receipt')
    assert receipt['milestone']=='RCO-08' and receipt['bytes']==4530731 and receipt['sha256']==H
    assert receipt['isolation']==cp['preview']['isolation']==dict(staged=568,htmlInputs=0,readOnly=True)
    inputs=receipt['inputs']
    tools=receipt['tooling']
    assert len(inputs)==513 and len(tools)==8 and receipt['parser']=='8.19.0'
    for name,h in {**inputs,**tools}.items():
        assert items[name]==h and not name.endswith('.html'),name
    native=receipt['native']
    assert native['previewBodySha256']==cp['preview']['body']
    assert native['enginePins']==57 and len(set(native['order']))==native['modules']==179
    assert [len(native[k]['modules']) for k in ['profile','decorations','landscape','camera','editor']]==[72,88,91,41,35]
    access=read('A/reads')
    assert access['passed'] and access['candidate']==H
    assert len(access['parent'])==572 and len(access['compiler'])==518
    assert set(access['parent'])<=set(items)
    assert set(inputs)<=set(access['compiler'])<=set(inputs)|set(tools)
    controls=read('controls')
    assert controls['passed'] and controls['candidate']==H and len(controls['checks'])==10
    assert sum(bool(c['exit']) for c in controls['checks'])==8
    assert all(bool(c['exit'])==bool(c['expectedError']) for c in controls['checks'])
    assert digest((folder/'inventory.json').read_bytes())=='84ec99e1481c50c7d192e3ad1df4621b987fae6963238551a825d5266ddf8f2b'
    inv=read('inventory')
    for k,h in inv['files'].items():assert digest((ROOT/k).read_bytes())==h,k
    ledger=read('coverage')
    assert ledger['passed'] and ledger['candidate']==H and ledger['reference']==OLD
    assert all(ledger[k]==v for k,v in cp['declarations'].items())
    assert ledger['inventory']==inv['summary'] and len(ledger['stages'])==78
    assert sum(k['changes'] for k in ledger['stages'])==2142 and not inv['summary']['unclassifiedChanges']
    assert all(s['bindings'] and s['tests'] for s in ledger['stages'])
    assert all(name in ledger['bindings'] for name in ledger['added'])
    frozen=read('frozen')['stages']
    assert len(frozen)==53 and frozen[-1]['sha256']==OLD
    assert [s['sha256'] for s in frozen]==[s['sha256'] for s in inv['stages'][25:]]
    assert all(s['identical'] and s['sha256']==s['secondSha256'] for s in frozen)
    for k in ('receipt','reads','maps','maps-extra','habitat','frames','capacity','elevation',
              'structure','picking','rv4','zoom-key','interaction','redraw'):
        assert (folder/'A'/(k+'.json')).read_bytes()==(folder/'B'/(k+'.json')).read_bytes(),k
        if k in ('receipt','frames','interaction','redraw'):continue
        row=read('A/'+k)
        assert row['passed'] and row['candidate']==H and row.get('reference',OLD)==OLD,k
    assert len(read('A/structure')['records'])==60
    assert set(read('A/elevation')['tests'])=={'relief','slopes','roads','bridges'}
    assert len(read('A/rv4')['probes'])==13 and len(read('A/zoom-key')['records'])==12
    assert read('A/capacity')['actual']==read('A/capacity')['restored']
    totals=read('A/maps')['maps']['total']
    assert [totals[k] for k in ('maps','crossOpens','items','owners')]==[22,44,27986,2077]
    assert read('A/maps-extra')['summary']==dict(seeds=3,densities=9,crossOpens=32,rejections=7)
    habitat=read('A/habitat')
    assert len(habitat['frames'])==103 and habitat['frames']==habitat['referenceFrames']
    frames=read('A/frames')
    sizes={r['rgba']:(r['width'],r['height']) for r in habitat['frames'].values()}
    assert frames.keys()==sizes.keys() and len(frames)==72
    for h,encoded in frames.items():
        with Image.open(BytesIO(base64.b64decode(encoded,validate=True))) as img:
            assert img.size==sizes[h] and digest(img.convert('RGBA').tobytes())==h
    picks=read('A/picking')
    assert picks['picks']['n']==3388 and len(picks['priority'])==22
    assert picks['index']==dict(n=3342,auth=26736,layouts=1115)
    assert sum(i['comparisons'] for i in picks['canopy'])==360 and len(picks['edited']['observations'])==6
    ui=read('A/interaction')
    redraw=read('A/redraw')
    assert ui['passed'] and redraw['passed'] and redraw['reference']==read('baselines/redraw-reference')['reference']
    assert redraw['candidate']['sha256']==H and redraw['reference']['sha256']==OLD
    for k in ('probe','ink','browsers'):assert redraw['candidate'][k]==redraw['reference'][k]
    assert redraw['candidate']['probe']==digest((HERE.parent/'rco07/redraw.js').read_bytes())
    browser=runpy.run_path(str(HERE/'browser.py'))
    for engine in ('chromium','firefox'):
        pair=ui[engine]
        assert pair['passed'] and pair['candidate']['sha256']==H and pair['reference']['sha256']==OLD
        for k,n in [('events',32),('frames',8),('saves',10)]:
            assert pair['candidate'][k]==pair['reference'][k] and len(pair['reference'][k])==n
        for side in ('candidate','reference'):
            page=pair[side]
            assert page['editorStarts']==page['scripts']==1 and page['mounts']==[1]*4
            assert not page['externalRequests'] and not page['errors']
        pictures=redraw['candidate']['browsers'][engine]
        assert pictures['version']==pair['version']
        for case in ('old','west'):
            seq=pictures['cases'][case]['steps']
            assert len(seq)==7 and sum(bool(s['rects']) for s in seq)==5
            assert all(s['actual']==s['whole']==s['fresh'] and s['change']['outside']==0 for s in seq)
        key='browser-reference-'+engine
        ref=read(key)
        motion,native_paints=browser['seal_motion'](
            folder/'baselines'/('live-reference-'+engine+'.json'),folder/'baselines'/('live-'+engine+'.json'))
        assert ref['workers']==motion and ref['native']==native_paints
        for side in ('A','B'):
            item=read(side+'/browser-'+engine)
            assert item['passed'] and item['sha256']==H and item['reference']==OLD
            assert item['version']==pair['version'] and item['referenceReport']==digest((folder/(key+'.json')).read_bytes())
            raw=browser['report'](item['studio'],item['worlds'],item['workers'])
            assert all(item[k]==v for k,v in raw.items())
            comparison=browser['compare'](ref,item)
            assert comparison==item['comparison'] and comparison['warmDifferences']==['hybrid','physical','wheelBack']
    artistic=runpy.run_path(str(HERE/'browser-artistic.py'))
    result=artistic['compare'](read('artistic/candidate'),read('artistic/reference'))
    assert result==read('artistic/comparison') and result['sha256']==H and result['reference']==OLD
    assert sum(t['framePairs'] for t in result['trials'])==36
    assert [t['delayAfterFullDetailMs'] for t in result['trials']]==[0,2400,0]
    assert [t['changedPixelsVsFull'] for t in result['trials']]==[0,51,0]
    b=artistic['compare'](read('B/artistic/candidate'),read('B/artistic/reference'))
    assert b==read('B/artistic/comparison')==result
    repair=read('repair')
    assert repair['before']==read('initial/A/receipt')['sha256']==cp['beforeRepair']['sha256']
    assert repair['after']==H
    assert len(cp['repair'])==2 and all(inputs[k]==v for k,v in cp['repair'].items())
    assert read('A/structure')['identical']==56
    assert read('A/structure')['integrations']==['nwDrawNative','nwMountPreview/yardUI',
        'nwMountPreview/@canvas.addEventListener:contextlost#stillArt','nwMountPreview/presentEditor']
    perf=runpy.run_path(str(HERE/'performance.py'))
    initial=read('initial/performance')
    assert digest((folder/'initial/performance.json').read_bytes())=='5b58260d2fb36fbe65d2598792ae40a9574ba983b6d49fc84ac228184c634072'
    assert initial['hashes']['candidate']['sha256']==repair['before']
    perf['verify'](initial,initial['hashes'],historical=True)
    assert not initial['passed'] and len(initial['blocked'])==4
    assert read('initial/steady')['incomplete']
    import qualification
    timing=read('qualification')
    assert timing['hashes']['candidate']['sha256']==H and timing['hashes']['reference']['sha256']==OLD
    qualification.verify(timing,timing['hashes'],dict(sha256=H,bytes=receipt['bytes']),folder/'qualification.arms',historical=True)
    print('Initial Firefox flags preserved. Repaired product checked separately.')
    resource=runpy.run_path(str(HERE/'build_resources.py'))
    builds=read('build-resources')
    assert resource['outcome'](builds['sessions'])==builds['blocked']==[] and builds['passed']
    proof=digest((folder/'A/receipt.json').read_bytes())
    assert all(t['receipt']==proof for s in builds['sessions'] for t in s['trials'] if t['name']=='candidate')
    return timing

def check(folder):
    timing=replay(folder)
    assert timing['passed'] and not timing['blocked']
    print('PASS source and compiler inputs, provenance, negative controls, frozen history, both copies, decoded pixels and paired performance')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    check(parser.parse_args().folder.resolve())
