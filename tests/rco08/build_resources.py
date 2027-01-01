"""Compare the same source graph through the private and current preview commands."""
from collections import Counter
from pathlib import Path
import runpy
import argparse,json,platform,shutil,subprocess,sys,time
from tempfile import TemporaryDirectory
import psutil
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'rco06'))
from perf import digest,now,pass_order,write
from perf_build import compare,sample,BUILD

PREVIEW=runpy.run_path(str(Path(__file__).resolve().parents[1]/'current_preview.py'))['current_preview']()
CURRENT=PREVIEW['reference']
PIN=CURRENT['sha256']
MODES={'reference':('rco07','editor','consolidation-editor','RCO-07-private'),
       'candidate':('preview','preview','preview',CURRENT['milestone'])}


def build(source,name):
    key,flag,folder,file=MODES[name]
    with TemporaryDirectory() as tmp:
        root=Path(tmp)/'tree'
        shutil.copytree(source,root,ignore=shutil.ignore_patterns('artifacts'))
        cmd=['node',BUILD,'--'+flag]
        assert json.loads((root/'package.json').read_bytes())['scripts']['build:'+key]==' '.join(cmd)
        assert not (root/'artifacts').exists()
        samples=[]
        start=time.monotonic()
        with subprocess.Popen(cmd,cwd=root,stdout=subprocess.DEVNULL) as proc:
            node=psutil.Process(proc.pid)
            while proc.poll() is None:
                t=time.monotonic()
                count,kib=sample(node)
                if kib:
                    samples.append([round((t-start)*1000,1),count,kib])
                try: proc.wait(timeout=.05)
                except subprocess.TimeoutExpired: pass
            elapsed=(time.monotonic()-start)*1000
            assert proc.returncode==0
        path=root/'artifacts'/folder
        data=(path/'receipt.json').read_bytes()
        receipt=json.loads(data)
        html=(path/('MappoStudio-'+file+'.html')).read_bytes()
        assert digest(html)==receipt['sha256']==PIN and len(html)==receipt['bytes']==CURRENT['bytes']
        assert receipt['milestone']==file.removesuffix('-private') and receipt['isolation']['htmlInputs']==0
        assert any(n>1 for _,n,_ in samples)
        return dict(name=name,buildMs=round(elapsed,3),sha256=PIN,receipt=digest(data),bytes=len(html),
                    peakPssMiB=round(max(s[2] for s in samples)/1024,2),samples=samples)


def outcome(sessions, *, pin='c4ce3de48f1e5279bd4d27304b3944c320c74592e9f271e012eaca14b83ce09d', size=4530731):
    # evidence.py replays the frozen RCO-08 measurements with their original pins.
    counts=Counter()
    receipts={}
    for n,s in enumerate(sessions,1):
        assert s['number']==n
        assert [(t['pair'],t['name']) for t in s['trials']]==[
            (i,k) for i in range(5) for k in pass_order(int(n==2),i)]
        for row in s['trials']:
            assert row['sha256']==pin and row['bytes']==size
            assert receipts.setdefault(row['name'],row['receipt'])==row['receipt']
            assert row['peakPssMiB']==round(max(x[2] for x in row['samples'])/1024,2)
            assert row['buildMs']>=row['samples'][-1][0] and any(x[1]>=2 for x in row['samples'])
        assert compare(s)==(s['summary'],s['flags'])
        counts.update((f['metric'],f['stat']) for f in s['flags'])
    assert len(sessions)==(3 if sessions[0]['flags'] else 1)
    return [list(k) for k,n in counts.items() if n>=2]


def measure(source):
    sessions=[]
    report=dict(started=now(),node=subprocess.check_output(['node','--version'],text=True).strip(),
                platform=platform.platform(),python=platform.python_version(),psutil=psutil.__version__,
                samples=['elapsedMs','processCount','pssKiB'],rounds=4,sessions=sessions)
    for number in [1,2,3]:
        session=dict(number=number,started=now(),trials=[])
        for pair in range(5):
            for name in pass_order(int(number==2),pair):
                row=build(source,name)
                session['trials'].append(dict(pair=pair,**row))
                print(number,pair,name,row['buildMs'],row['peakPssMiB'],flush=True)
        session['summary'],session['flags']=compare(session)
        session['finished']=now()
        sessions.append(session)
        print('Flags',session['flags'],flush=True)
        if number==1 and not session['flags']:break
    report['blocked']=outcome(sessions,pin=PIN,size=CURRENT['bytes'])
    report.update(passed=not report['blocked'],finished=now())
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path)
    p.add_argument('output',type=Path)
    p.add_argument('--verify',action='store_true')
    a=p.parse_args()
    if not __debug__:p.error('Enable assertions')
    if a.verify:
        data=json.loads(a.output.read_bytes())
    else:
        assert not a.output.exists() and platform.system()=='Linux'
        data=measure(a.source)
        write(a.output,data)
    assert outcome(data['sessions'],pin=PIN,size=CURRENT['bytes'])==data['blocked'] and data['passed']==(not data['blocked'])
    current=digest((a.source/'artifacts/preview/receipt.json').read_bytes())
    assert all(row['receipt']==current for s in data['sessions'] for row in s['trials'] if row['name']=='candidate')
    if not data['passed']:raise SystemExit(2)
    print('PASS paired build resources')
