"""Offline paired camera measurements. Run on a quiet Linux host with Python assertions enabled."""
import argparse
from contextlib import ExitStack
from datetime import datetime, timezone
import importlib.metadata
import json
import math
from pathlib import Path
import platform
import runpy
from tempfile import TemporaryDirectory
import time

import psutil
from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parents[1]
LEGACY = TESTS/'rrs/performance'
BASE = runpy.run_path(str(TESTS/'rco01/performance/baseline.py'))
CASES = runpy.run_path(str(LEGACY/'run.py'))['CASES']
REFERENCE = BASE['REFERENCE']
digest = BASE['digest']
SUMMARY = BASE['summarize']
VIEW = BASE['VIEW']
PROBE = LEGACY/'probe.js'
POSES = dict(old=[249,-55,8], west=CASES['west'][1])
ENGINES = BASE['BROWSER_POLICY']['SUPPORTED']
# Only read by the original RCO-06 evidence decoder.
HISTORICAL_ENGINES = ('firefox', 'chromium')
APPS = ('reference','candidate')
ACTIONS = ('pan','wheel')
# Match the archived 11B gestures. Both use the same trusted browser input stream.
EVENTS = dict(pan=48, wheel=24)
SPACING = dict(pan=.016, wheel=.032)


def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


def write(path, data):
    with Path(path).open('x', encoding='utf8') as out:
        json.dump(data, out, separators=(',',':'), allow_nan=False)
        out.write('\n')


def timing_copy(data, path):
    # The RCO linker preserves the startup assignment but may change its indent.
    hook = b'starting=false;'
    assert data.count(hook)==1
    a, b = data.split(hook)
    observation = PROBE.read_bytes()
    output = a + observation + hook + b
    path.write_bytes(output)
    assert path.read_bytes().replace(observation,b'',1)==data
    return dict(sha256=digest(data), measured=digest(output), inline=BASE['InlineScript'](output).sha)


def fixtures():
    rows = {}
    for key, (name,_,buildings,expected) in CASES.items():
        data = (LEGACY.parent/'fixtures'/(name+'.mappo.json')).read_bytes()
        assert digest(data)==expected
        doc = json.loads(data)
        rows[key] = dict(name=name, sha256=expected, buildings=buildings, camera=POSES[key],
                         world=doc['project']['world']['name'], raw=data.decode())
    return rows


def launch(stack, engine, driver, app, marks, faults):
    old = set(driver.children())
    browser = stack.enter_context(BASE['BROWSER_POLICY']['launch'](engine))
    root, = set(driver.children())-old
    page = browser.new_page(offline=True, viewport=VIEW, device_scale_factor=1)
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e:faults.append(str(e)))
    page.on('crash', lambda _:faults.append('crash'))
    page.on('request', lambda r:faults.append(r.url[:120]) if not r.url.startswith(('blob:','data:',app.as_uri())) else None)
    page.on('websocket', lambda ws:faults.append(ws.url[:120]))
    with BASE['ProcessMemory'](root) as meter:
        t = time.monotonic()
        page.goto(app.as_uri())
        page.evaluate(BASE['TWO_FRAMES'])
        elapsed = (time.monotonic()-t)*1000
        assert page.evaluate(BASE['CHECK_SCRIPT'])==marks['inline']
        assert page.evaluate('typeof qa==="object"') and not faults, faults
    return page, root, dict(version=browser.version, startupMs=round(elapsed,2),
                            peakPssMiB=meter.peak(), samples=meter.samples, cases={})


def check_motion(sample, case, action, rev):
    pan = action=='pan'
    draws, events, final = sample['draws'],sample['events'],sample['pose']
    x,y,z=POSES[case]
    assert sample['initial']==[x,y,z] and sample['revision']==rev and not sample['fault']
    assert sample['type']==('pointermove' if pan else 'wheel')
    assert len(final)==3 and all(math.isfinite(v) for v in final)
    assert len(events)>1 and sample['restored'] and draws[-1]['pose']==final
    assert not draws[-1]['pending'] and not draws[-1]['moving']
    assert all(math.isfinite(d['end']) and d['end']>=d['start']>=0 for d in draws)
    assert all(events[i]['t']>=events[i-1]['t'] for i in range(1,len(events)))
    if pan:
        expected=[x-480/z,y+96/z,z]
    else:
        total=sum(e['dy'] for e in events)
        assert total==20*EVENTS[action],('lost wheel travel',total)
        expected=[z*math.exp(-.002*total)]
    assert all(abs(a-b)<1e-5 for a,b in zip(final[-len(expected):],expected)), (final,expected)
    first, last = events[0]['t'],events[-1]['t']
    motions = [d for d in draws if first<=d['end']<=last and d['moving']]
    assert len({tuple(d['pose']) for d in motions})>1
    assert not any(d['moving'] and d['start']<=t<d['end'] for d in draws for t in sample['native']), 'Full presentation during gesture'
    assert draws[-1]['end']>=last
    return [d['end']-d['start'] for d in motions], draws[-1]['end']-last


def measure(page, case, action, rev):
    pan=action=='pan'
    page.mouse.move(8,8)
    page.evaluate('v=>qa.at(v)',POSES[case])
    page.wait_for_timeout(300)
    box=page.locator('#nw-map').bounding_box()
    x,y=int(box['x']+640),int(box['y']+350)
    page.mouse.move(x,y)
    page.wait_for_timeout(200)
    if pan:
        page.mouse.down(button='middle')
    page.evaluate('t=>qa.start(t)','pointermove' if pan else 'wheel')
    for i in range(1,EVENTS[action]+1):
        t=time.monotonic()
        if pan:
            page.mouse.move(x+10*i,y+2*i)
        else:
            page.mouse.wheel(0,20)
        time.sleep(max(0,t+SPACING[action]-time.monotonic()))
    if pan:
        page.mouse.up(button='middle')
    page.wait_for_function('qa.ready()',timeout=35000)
    sample=page.evaluate('qa.finish()')
    check_motion(sample,case,action,rev)
    return sample


def pass_order(first, number):
    return list(APPS if (first+number)%2==0 else reversed(APPS))


def run_engine(engine, driver, apps, data, marks, rounds, session):
    pages, roots, results, order, faults = {},{},{},[],[]
    start = int(session==2)
    with ExitStack() as stack:
        for build in pass_order(start,0):
            page,root,row=launch(stack,engine,driver,apps[build],marks[build],faults)
            pages[build],roots[build],results[build]=page,root,row
            print(now(),engine.name,build,'loaded',row['version'],flush=True)
        assert len(set(roots.values()))==2
        for index,(case,fixture) in enumerate(data.items()):
            for build in pass_order(start+index,0):
                page=pages[build]
                page.bring_to_front()
                with BASE['ProcessMemory'](roots[build]) as meter:
                    t=time.monotonic()
                    s=page.evaluate('text=>qa.open(text)',fixture['raw'])
                    assert s['buildings']==fixture['buildings'] and not s['fault'] and not faults, (s,faults)
                    assert page.locator('#nw-map-name').text_content()==fixture['world']
                    elapsed=(time.monotonic()-t)*1000
                    page.wait_for_timeout(450)
                results[build]['cases'][case]=dict(revision=s['revision'],buildings=s['buildings'],
                    openMs=round(elapsed,2),peakPssMiB=meter.peak(),samples=meter.samples,trials=[])
            # Round 0 records both warmup gestures but never contributes to scored samples.
            for number in range(rounds+1):
                for build in pass_order(start+index,number):
                    page=pages[build]
                    page.bring_to_front()
                    case_row=results[build]['cases'][case]
                    trial = dict(round=number)
                    with BASE['ProcessMemory'](roots[build]) as meter:
                        for action in ACTIONS:
                            trial[action]=measure(page,case,action,case_row['revision'])
                    trial.update(samples=meter.samples,peakPssMiB=meter.peak())
                    case_row['trials'].append(trial)
                    order.append([case,number,build])
                    assert not faults,faults
                    print(now(),engine.name,case,build,number,'peak MiB',meter.peak(),flush=True)
        for key,page in pages.items():
            assert page.url==apps[key].as_uri() and page.evaluate(BASE['CHECK_SCRIPT'])==marks[key]['inline']
            assert digest(apps[key].read_bytes())==marks[key]['measured']
            page.close()
    assert not faults and all(not p.is_running() for p in roots.values()),faults
    return dict(engine=engine.name,builds=results,order=order,terminated=True)


def memory(row):
    samples=row['samples']
    assert samples and all(t>=0 and n>0 and p>0 for t,n,p in samples)
    assert row['peakPssMiB']==round(max(s[2] for s in samples)/1024,2)
    return row['peakPssMiB']


def aggregate(report, *, historical=False):
    assert report['runs'], 'Missing camera runs'
    result,flags={},[]
    start=int(report['session']==2)
    rounds=report['rounds']
    for item in report['runs']:
        engine=item['engine']
        assert engine in (HISTORICAL_ENGINES if historical else ENGINES), 'Unexpected camera browser'
        assert item['terminated'] and engine not in result
        expected_order=[[k,n,b] for i,k in enumerate(CASES) for n in range(rounds+1)
                        for b in pass_order(start+i,n)]
        assert item['order']==expected_order
        builds=item['builds']
        assert set(builds)==set(APPS) and len(set(row['version'] for row in builds.values()))==1
        assert builds['reference']['version']
        result[engine]={}
        for case in CASES:
            stats=result[engine][case]={}
            paired=builds['reference']['cases'][case]['trials']
            for build in APPS:
                row=builds[build]
                memory(row)
                cur=row['cases'][case]
                memory(cur)
                assert cur['buildings']==CASES[case][2]
                assert [r['round'] for r in cur['trials']]==list(range(rounds+1))
                groups={'peakPssMiB':[]}
                for i,s in enumerate(cur['trials']):
                    peak=memory(s)
                    if i:groups['peakPssMiB'].append(peak)
                    for action in ACTIONS:
                        draws,settle=check_motion(s[action],case,action,cur['revision'])
                        assert all(abs(a-b)<1e-5 for a,b in zip(s[action]['pose'],paired[i][action]['pose']))
                        if i:
                            groups.setdefault(action+'DrawMs',[]).extend(draws)
                            groups.setdefault(action+'SettleMs',[]).append(settle)
                stats[build]={k:SUMMARY(v,k=='peakPssMiB') for k,v in groups.items()}
            for metric,info in stats['reference'].items():
                for stat in ('median','p95'):
                    actual=stats['candidate'][metric][stat]
                    limit=info[stat+'Ceiling']
                    if actual>limit:
                        flags.append(dict(engine=engine,case=case,metric=metric,stat=stat,actual=actual,limit=limit))
    return result,flags


def settings():
    return dict(platform=platform.platform(),python=platform.python_version(),psutil=psutil.__version__,
                playwright=importlib.metadata.version('playwright'),logicalCpus=psutil.cpu_count(),
                hostMemoryBytes=psutil.virtual_memory().total,viewport=VIEW,dpr=1,
                samples=['elapsedMs','processCount','pssKiB'],events=EVENTS,spacingSeconds=SPACING)


def bench(a):
    files={'reference':a.reference,'candidate':a.candidate}
    assert digest(files['reference'].read_bytes())==REFERENCE
    assert digest(files['candidate'].read_bytes())==a.digest
    assert a.digest!=REFERENCE and not a.reference.samefile(a.candidate)
    assert not a.output.exists()
    data=fixtures()
    result=dict(format=1,session=a.session,started=now(),rounds=a.rounds,environment=settings(),
                probe=digest(PROBE.read_bytes()),fixtures={k:{f:v for f,v in row.items() if f!='raw'}
                for k,row in data.items()},runs=[])
    with TemporaryDirectory() as d, sync_playwright() as pw:
        apps={key:Path(d,key+'.html') for key in APPS}
        marks=result['hashes']={key:timing_copy(files[key].read_bytes(),apps[key]) for key in APPS}
        driver,=psutil.Process().children()
        assert a.engine == 'chromium'
        result['runs'].append(run_engine(pw.chromium,driver,apps,data,marks,a.rounds,a.session))
    result['finished']=now()
    assert all(digest(p.read_bytes())==marks[k]['sha256'] for k,p in files.items())
    result['summary'],result['flags']=aggregate(result)
    write(a.output,result)
    print('Review flags',json.dumps(result['flags']),flush=True)
    if result['flags']:
        raise SystemExit(2)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('reference',type=Path)
    parser.add_argument('candidate',type=Path)
    parser.add_argument('digest')
    parser.add_argument('output',type=Path)
    parser.add_argument('--session',type=int,choices=[1,2,3],default=1)
    parser.add_argument('--rounds',type=int,default=4)
    parser.add_argument('--engine',choices=ENGINES,default='chromium')
    args=parser.parse_args()
    if not __debug__ or args.rounds<4 or platform.system()!='Linux':
        parser.error('Use Linux with assertions enabled and four or more paired rounds')
    bench(args)
