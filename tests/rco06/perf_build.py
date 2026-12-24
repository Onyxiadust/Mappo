"""Time clean RCO-05 and RCO-06 private builds, sampling the Node process tree on Linux."""
import argparse
from collections import Counter
import json
from pathlib import Path
import platform
import shutil
import subprocess
from tempfile import TemporaryDirectory
import time

import psutil

from perf import APPS, SUMMARY, digest, now, pass_order, write

PREVIOUS = '6e7d9e70dfd001c9941c093fdbb430f9504582b93716980a25505c9fe8033c08'
PROFILES = {'reference': ('05','landscape'), 'candidate': ('06','camera')}
BUILD = 'scripts/development/consolidation/build.mjs'


def sample(root):
    kib = count = 0
    for proc in [root, *root.children(recursive=True)]:
        try:
            lines = Path(f'/proc/{proc.pid}/smaps_rollup').read_text().splitlines()
        except (FileNotFoundError, ProcessLookupError):
            continue
        kib += int(next(row for row in lines if row.startswith('Pss:')).split()[1])
        count += 1
    return count, kib


def build(source, name, expected):
    code, flag = PROFILES[name]
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        for subdir in ['src','scripts','rollback']:
            shutil.copytree(source/subdir,root/subdir)
        shutil.copyfile(source/'package.json',root/'package.json')
        argv = ['node',BUILD,'--'+flag]
        assert json.loads((root/'package.json').read_bytes())['scripts']['build:rco'+code]==' '.join(argv)
        assert not (root/'artifacts').exists()
        samples = []
        start = time.monotonic()
        with subprocess.Popen(argv,cwd=root,stdout=subprocess.DEVNULL) as proc:
            node = psutil.Process(proc.pid)
            while proc.poll() is None:
                t = time.monotonic()
                count, kib = sample(node)
                if kib:
                    samples.append([round((t-start)*1000,1), count, kib])
                try:
                    proc.wait(timeout=.05)
                except subprocess.TimeoutExpired:
                    continue
            elapsed = (time.monotonic()-start)*1000
            assert proc.returncode==0
        assert samples and any(count>=2 for _,count,_ in samples)
        path = root/'artifacts'/('consolidation-'+flag)
        html = (path/f'MappoStudio-RCO-{code}-private.html').read_bytes()
        data = (path/'receipt.json').read_bytes()
        receipt = json.loads(data)
        assert receipt['sha256']==digest(html)==expected
        assert receipt['bytes']==len(html) and receipt['milestone']=='RCO-'+code
        assert receipt['isolation']['htmlInputs']==0
        return dict(buildMs=round(elapsed,3),peakPssMiB=round(max(s[2] for s in samples)/1024,2),
                    sha256=expected,receipt=digest(data),bytes=len(html),samples=samples)


def compare(session):
    values = session['trials']
    reference, candidate = APPS
    out, flags = {}, []
    for name in APPS:
        rows = [v for v in values if v['name']==name]
        assert [v['pair'] for v in rows]==list(range(5))
        assert len({v['receipt'] for v in rows})==1
        out[name] = {k:SUMMARY([v[k] for v in rows[1:]],k=='peakPssMiB')
                     for k in ['buildMs','peakPssMiB']}
    for key, summary in out[reference].items():
        for stat in ['median','p95']:
            limit, actual = summary[stat+'Ceiling'],out[candidate][key][stat]
            if actual>limit:
                flags.append(dict(metric=key,stat=stat,limit=limit,actual=actual))
    return out, flags


def main(args):
    expected = dict(reference=PREVIOUS,candidate=args.digest)
    assert not args.output.exists() and args.digest!=PREVIOUS
    assert len(bytes.fromhex(args.digest))==32
    report = dict(started=now(),node=subprocess.check_output(['node','--version'],text=True).strip(),
                  platform=platform.platform(),python=platform.python_version(),psutil=psutil.__version__,
                  samples=['elapsedMs','processCount','pssKiB'],rounds=4,sessions=[])
    flags, receipts = Counter(), {}
    for number in [1,2,3]:
        session = dict(number=number,started=now(),trials=[])
        for pair in range(5):
            for name in pass_order(int(number==2),pair):
                result = build(args.source,name,expected[name])
                assert receipts.setdefault(name,result['receipt'])==result['receipt']
                session['trials'].append(dict(pair=pair,name=name,**result))
                print(number,pair,name,result['buildMs'],result['peakPssMiB'],flush=True)
        session['summary'], session['flags'] = compare(session)
        session['finished'] = now()
        print('Flags',session['flags'],flush=True)
        report['sessions'].append(session)
        if number==1 and not session['flags']:
            break
        flags.update((f['metric'],f['stat']) for f in session['flags'])
    report['blocked'] = [list(k) for k,n in flags.items() if n>=2]
    report['passed'] = not report['blocked']
    report['finished'] = now()
    write(args.output, report)
    if not report['passed']:
        raise SystemExit(2)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('digest')
    parser.add_argument('output',type=Path)
    parser.add_argument('--source',type=Path,default=Path(__file__).resolve().parents[2])
    if not __debug__ or platform.system()!='Linux':
        parser.error('Linux and enabled Python assertions required')
    main(parser.parse_args())
