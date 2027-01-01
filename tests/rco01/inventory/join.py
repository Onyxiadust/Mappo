"""Join the observed lexical changes to the reviewed stage contracts.
One record per changed definition per stage. Never treat retained code as a runtime test.
"""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import re

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
REF='f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'

def historical_source(name):
    # The immutable ledger uses the logical paths from the original checkout.
    # Read the copies that belong to that revision after an editor update.
    if name in ('tests/rrs/browser/editor.py', 'tests/rrs/performance/run.py'):
        # Read only as historical bytes. Browser checks run the maintained
        # drivers under tests/rrs, independent of this provenance inventory.
        return HERE/'frozen'/(Path(name).name+'.txt')
    if name in ('scripts/development/rda12b/elevation.mjs',
                'src/native/engine/world-land.js', 'src/native/engine/world-transformation.js',
                'src/native/preview-app.js', 'src/native/studio-regenerate.js',
                'src/native/preview-placement.js', 'src/native/preview-workbench.js',
                'src/native/mountains.js',
                'src/native/wild-country.js',
                'src/native/generation-foundation.js',
                'src/native/engine/world-relationships.js',
                'src/native/engine/world-structure.js',
                'src/native/engine/world-geometry.js',
                'src/native/engine/preview-host.js', 'src/native/engine/world-archive.js',
                'src/native/engine/world-history-bytes.js', 'src/native/engine/world-canvas.js'):
        return ROOT/'scripts/development/rda12b/frozen'/(Path(name).name+'.txt')
    return ROOT/name

def must(ok, message):
    if not ok:
        raise ValueError(message)

def read(p):
    return json.loads(p.read_bytes())

def new_json(p,data):
    with p.open('x',encoding='utf-8',newline='\n') as f:
        json.dump(data,f,ensure_ascii=False,indent=2)
        f.write('\n')

def elevation_sources(stage,hunks):
    for h in hunks:
        m=re.search(r'\+(\d+)(?:,(\d+))?',h['header'])
        h['afterStart']=int(m[1])
        h['afterEnd']=int(m[1])+int(m[2] or 1)-1
    by_key={row['key']:row for row in stage['changes']}
    for r in stage['changes']:
        if r['key'] in ('@order','@html'):
            continue
        if r.get('originalSource'):
            r['attribution']='native line range'
            continue
        cursor=r['key']
        while cursor:
            parent=by_key.get(cursor)
            if parent and parent.get('line'):
                hits=[h for h in hunks if h['afterStart']<=parent['end'] and h['afterEnd']>=parent['line']]
                sources={h['file'] for h in hits}
                if len(sources)==1:
                    r.update(originalSource=sources.pop(),hunks=[h['hunk'] for h in hits],
                             attribution='patch range' if cursor==r['key'] else 'enclosing '+cursor)
                    break
            cursor=cursor.rpartition('/')[0]
        must(r.get('originalSource'),r['key']+' lacks elevation provenance')

def safe(value):
    # Prevent source fragments from being interpreted as spreadsheet formulas.
    value=str(value)
    return "'"+value if value.lstrip().startswith(('=','+','-','@')) else value

def main(trace,output):
    data=read(trace)
    contracts=read(HERE/'contracts.json')
    history=read(ROOT/'scripts/development/rrs/history.json')
    stages=data['stages']
    ids=[s['id'] for s in stages]
    must(len(ids)==78 and len(contracts)==78 and set(ids)==set(contracts),'Stage keys differ')
    must(ids[25:77]==[r['stage'] for r in history] and ids[0]=='REL-16E' and ids[-1]=='RRS-04','Stage order')
    must([s['sha256'] for s in stages[25:77]]==[h['sha256'] for h in history],'History identity')
    must(data['reference']==REF==stages[-1]['sha256'],'Shoreline identity')
    must(len(data['hunks'])==287,'Incomplete elevation patch')
    elevation_sources(stages[0],data['hunks'])
    files=set()
    versions={}
    tests=set()
    records=[]
    for stage in stages:
        sid=stage['id']
        contract=contracts[sid]
        must(all(contract.get(k) for k in ('inputs','effects','tests','behavior','overrides')),sid)
        stage['contract']=contract
        files.update([stage['owner'],*stage['inputs'],*contract['tests']])
        tests.update(contract['tests'])
        for r in stage['changes']:
            key=r['key']
            chain=versions.setdefault(key,[])
            if chain:
                must(chain[-1][1]['after']==r['before'],'Broken ownership chain '+key)
            chain.append((stage,r))
            if r.get('originalSource'):
                files.add(r['originalSource'])
            records.append((stage,r))
    hashes={}
    for f in sorted(files):
        src=historical_source(f).resolve()
        must(src.is_relative_to(ROOT) and src.is_file(),'Missing source or test '+f)
        hashes[f]=sha256(src.read_bytes()).hexdigest()
    for key,chain in versions.items():
        last=chain[-1][1]
        for i,(s,r) in enumerate(chain):
            must(r['later']==[stage['id'] for stage,_ in chain[i+1:]],'Later owners '+key)
            final=(r.get('final') or {}).get('hash')
            must(final==last['after'],'Final content '+key)
            must(r['status']==('retained' if r['after']==final else 'superseded'),'Status '+key)
            r['lastChange']=chain[-1][0]['id']
            r['finalEffect']=('removed from this scope' if final is None else
                'same local definition' if r['status']=='retained' else 'revised in a later stage')
    summary={'changes':len(records),'keys':len(versions),'stages':len(stages),
             'functionChanges':sum(r['kind']=='function' for s,r in records),
             'functionKeys':len({r['key'] for s,r in records if r['kind']=='function'}),
             'functionsPresent':sum(bool(c[-1][1]['final']) and c[-1][1]['kind']=='function' for c in versions.values()),
             'retained':sum(r['status']=='retained' for s,r in records),
             'superseded':sum(r['status']=='superseded' for s,r in records),
             'removedKeys':sum(c[-1][1]['after'] is None for c in versions.values()),
             'relatedTests':len(tests),'unclassifiedChanges':sum(r['status'] not in ('retained','superseded') for _,r in records)}
    data.update(summary=summary,files=hashes)
    output.mkdir(parents=True,exist_ok=True)
    new_json(output/'inventory.json',data)
    new_json(output/'counts.json',summary)
    with (output/'changes.csv').open('x',newline='',encoding='utf-8-sig') as f:
        writer=csv.writer(f)
        writer.writerow(['stage','scope','kind','action','revision status','owner','native origin','stage sources',
            'parameters','stage inputs','direct assignment targets','calls','effects','later revisions','last change',
            'final definition','final line','behavior to preserve','override notes','related tests','before SHA256','after SHA256','final SHA256'])
        for stage,r in records:
            c=stage['contract']
            end=r.get('final') or {}
            writer.writerow([safe(x) for x in [stage['id'],r['key'],r['kind'],r['action'],r['status'],stage['owner'],
              r.get('originalSource',''),' | '.join(stage['inputs']),', '.join(r.get('args',[])),c['inputs'],
              ', '.join(r.get('assignments',[])),', '.join(r.get('calls',[])),c['effects'],' > '.join(r['later']),
              r['lastChange'],r['finalEffect'],end.get('line',''),c['behavior'],c['overrides'],' | '.join(c['tests']),
              r['before'] or '',r['after'] or '',end.get('hash','')]])
    print(json.dumps(summary))

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('trace',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    main(args.trace,args.output)
