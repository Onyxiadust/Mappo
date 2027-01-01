"""Keep each transition event in a second, inclusive comparison."""
from pathlib import Path
import argparse,json
from performance import camera,APPS,samples,blocked
from steady import verify, CASE, ENGINE, HISTORICAL_ENGINE


def inclusive(arms, *, historical=False):
    engine = HISTORICAL_ENGINE if historical else ENGINE
    groups={b:{k:[] for k in ('hoverMs','openMs','switchMs','panSettleMs')} for b in APPS}
    poses,switches={},{}
    for arm in arms:
        name=arm['build']
        case=arm['cases'][CASE]
        cold,t1,t2=case['trials']
        x=case['transition']
        assert [len(t['pan']['native']) for t in (cold,x,t1,t2)]==[1,0,0,0]
        assert [len(t['wheel']['native']) for t in (cold,x,t1,t2)]==[1,int(name=='reference'),0,0]
        last=0
        for t in (cold,x,t1,t2):
            assert t['pan']['events'][0]['t']>last
            c=t['pointer'][-1]['switch']['card']
            last=c['start']+c['done']
        first=samples(dict(case,trials=[cold,x,t2]),CASE,arm['pair'],poses,switches)
        rest=samples(case,CASE,arm['pair'],poses,switches)
        for metric,size in [('openMs',2),('switchMs',2),('hoverMs',4),('panSettleMs',1)]:
            assert len(first[metric])==len(rest[metric])==2*size
            assert first[metric][size:]==rest[metric][size:]
            groups[name][metric].extend(first[metric][:size]+rest[metric])
    summary={b:{m:camera.SUMMARY(v,False) for m,v in g.items()} for b,g in groups.items()}
    flags=[]
    for metric,n in [('openMs',12),('switchMs',12),('hoverMs',24),('panSettleMs',6)]:
        assert all(summary[b][metric]['n']==n for b in APPS)
        for stat in ('median','p95'):
            ceiling=summary['reference'][metric][stat+'Ceiling']
            value=summary['candidate'][metric][stat]
            if value>ceiling:
                flags.append(dict(engine=engine,case=CASE,metric=metric,stat=stat,actual=value,limit=ceiling))
    return summary,flags


def evaluate(data,original, *, historical=False):
    verify(data,original,historical=historical)
    engine = HISTORICAL_ENGINE if historical else ENGINE
    sessions=[]
    for session in data['sessions']:
        summary,flags=inclusive(session['arms'][engine],historical=historical)
        sessions.append(dict(number=session['number'],summary=summary,flags=flags))
    failures=blocked(sessions)
    unresolved=len(sessions)<3 and bool(sessions[0]['flags'])
    return dict(sessions=sessions,blocked=failures,requiresConfirmation=unresolved,
                passed=data['passed'] and not failures and not unresolved)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('folder',type=Path)
    args=p.parse_args()
    if not __debug__:p.error('Enable assertions')
    def get(k):return json.loads((args.folder/k).read_bytes())
    result=evaluate(get('steady.json'),get('performance.json'))
    camera.write(args.folder/'combined.json',result)
    print('Inclusive result',result['passed'],result['blocked'],result['requiresConfirmation'])
    if not result['passed']:raise SystemExit(2)
