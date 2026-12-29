"""Run locally from the source checkpoint. Never install, upload or touch a user's maps."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import statistics
import sys
import tempfile
import time
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / 'desktop/packaging'))
from distribution import EXE, FFMPEG, extract, require, runtime_inventory, sha, verify_layout
from windows import launch, sharing_lock
from compare import compare

BASE = '3c81754d11ad7a3f32152554d2500c91112e7ec02661f9a99231df9d25c76f5a'
RUNTIME = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'


def run(args, tmp):
    record = json.loads(args.receipt.read_bytes())
    build = record['build']
    require(build['editor']['milestone'] == 'RST-14C' and build['platform'] == 'win32-x64', 'Wrong receipt')
    require(sha(args.package) == record['zipSha256'], 'Candidate ZIP mismatch')
    require(sha(args.runtime) == RUNTIME, 'Expected the pinned Electron 45.8.2 Windows x64 ZIP')
    ffmpeg = args.runtime.with_name(FFMPEG['filename'])
    verify_layout(record['files'], build, runtime_inventory(args.runtime, ffmpeg))
    app = tmp / 'candidate'
    extract(args.package, app, record['files'])
    host = tmp / 'runtime'
    old_host = tmp / 'prior-runtime'
    with zipfile.ZipFile(args.runtime) as archive:
        archive.extractall(host)
        if args.baseline and args.lane in ('compare', 'upgrade'):
            archive.extractall(old_host)
    # Use the verified candidate DLL only in the candidate test host.
    # The frozen RST-09 reference keeps the original Electron runtime.
    member = FFMPEG['member']
    require(sha(host/member) == FFMPEG['stockSha256'], 'Unexpected stock host DLL')
    shutil.copyfile(app/member, host/member)
    require(sha(host/member) == FFMPEG['librarySha256'], 'Unexpected test host DLL')
    if args.baseline:
        require(sha(args.baseline) == BASE, 'Expected the frozen RST-09 ZIP')
        with zipfile.ZipFile(args.baseline) as archive:
            archive.extractall(tmp / 'previous')
    previous = tmp / 'previous/MappoStudio-win32-x64'
    if args.lane == 'verify':
        print('Verified package and runtime. No program launched.')
        return
    require(sys.platform == 'win32', 'Run interactive qualification on Windows x64')
    if args.lane in ('smoke','launches'):
        require(not (Path(os.environ['APPDATA'])/'MappoStudio-RST-02').exists(),
                'Use a fresh disposable Windows test account, never your editor profile')
    require(not (host/'resources/app.asar').exists(), 'Unexpected host application')
    out = args.output
    out.mkdir()
    report = dict(source=build['source'], zipSha256=record['zipSha256'], lane=args.lane,
                  passed=[], status='incomplete', dialogs='simulated', launchesMs=[])
    def log():
        (out / 'status.json').write_text(json.dumps(report, indent=2))
    log()
    def test(mode, name, old=False, profile=None, timeout=180):
        resource = (previous if old else app)/'resources'
        html = 'MappoStudio-RST-09.html' if old else build['editor']['filename']
        runtime = old_host if old else host
        require(sha(runtime/member) == FFMPEG['stockSha256' if old else 'librarySha256'],
                'Mismatched test host DLL')
        shutil.copyfile(resource/html, runtime/'resources'/html)
        data = tmp/(profile or name)
        data.mkdir(exist_ok=True)
        driver = HERE.parent / ('guard.cjs' if mode == 'guard' else 'runtime.cjs')
        start = time.monotonic()
        subprocess.run([runtime/'electron.exe', driver, resource/'app.asar', data, mode],
                       check=True, timeout=timeout, cwd=ROOT)
        result = json.loads((data/(mode+'.result')).read_bytes())
        require(result == dict(mode=mode,platform='win32',electron='45.8.2'), 'Incomplete scenario')
        if (data/(mode+'.json')).exists():
            raw = json.loads((data/(mode+'.json')).read_bytes())
            require(raw['complete'] and raw['mode'] == mode, 'Missing completion')
            require(raw['platform']=='win32' and raw['editor']['milestone']==('RST-09' if old else 'RST-14C'),
                    'Mismatched measurement host or editor')
            if not old:
                require(raw['editor']==build['editor'], 'Wrong candidate')
            if mode in ('idle','cycles','mixed'):
                points = raw['resources']
                require(len(points)>=100, 'Incomplete endurance sampling')
                work = [sum(r['workingKiB'].values())/1024 for r in points]
                delta = statistics.median(work[-10:])-statistics.median(work[10:20])
                report['resourceReview'] = dict(peakMiB=max(work), changeMiB=delta,
                        peakProcesses=max(r['processes'] for r in points),
                        medianCPU=statistics.median(r['cpu'] for r in points[1:]))
                if delta >= 256 or (mode=='idle' and report['resourceReview']['medianCPU']>=1):
                    report['review'] = 'Review working sets, process counts and idle CPU before sign-off'
            (out/name).mkdir()
            shutil.copyfile(data/(mode+'.json'),out/name/(mode+'.json'))
        report['passed'].append(dict(name=name, seconds=round(time.monotonic()-start,2)))
        log()
        print('Passed',name,flush=True)
    if args.lane in ('smoke','launches'):
        for n in range(50 if args.lane=='launches' else 2):
            title = 'MappoStudio · RST-14C' if build['wrapper'] == '0.4.0-rst.14c' else 'MappoStudio'
            launch(app/EXE, title, second=n==0,
                   on_visible=lambda ms: report['launchesMs'].append(round(ms,1)))
            log()
        if args.lane=='smoke':
            test('probe','probe')
            test('native','documents')
            test('labelGuard','labelGuard',profile='labels')
            test('cleanRestart','cleanRestart',profile='labels')
            test('studio','studio')
            lock = tmp/'sharing'
            lock.mkdir()
            with sharing_lock(lock):
                test('locked','sharing')
            test('guard','guard')
    elif args.lane == 'compare':
        require(args.baseline, 'Provide --baseline for compare')
        require(args.hz and 20 <= args.hz <= 500, 'Declare the refresh target with --hz')
        for mode, before, after in [('bench','prior','bench'),('warm','oldwarm','nowwarm')]:
            for n in (1,2):
                for old in ([False,True] if n==1 else [True,False]):
                    test(mode, (before if old else after)+str(n), old)
        scores = {mode:compare(out,mode,args.hz,'Windows physical test') for mode in ['bench','warm']}
        (out/'performance.json').write_text(json.dumps(scores,indent=2))
        if any(r['action'] in ('priority','significant','investigate','motion','check-impact','block','insufficient')
               for group in scores.values() for r in group.values()):
            report['review'] = 'Investigate timings before sign-off'
    elif args.lane == 'upgrade':
        require(args.baseline, 'Provide --baseline for upgrade')
        test('upgradeSave','prior-save',True,'forward')
        test('upgradeOpen','candidate-open',False,'forward')
        test('upgradeSave','candidate-save',False,'back')
        test('upgradeOpen','prior-open',True,'back')
    elif args.lane == 'recovery':
        for i in range(25):
            test('guard','crash-'+str(i))
    else:
        test(args.lane,args.lane,timeout={'cycles':7400,'mixed':15500,'idle':30000}[args.lane])
    report['status'] = 'review required' if report.get('review') else 'lane completed'
    log()


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('lane', choices=['verify','smoke','launches','upgrade','compare','cycles','recovery','mixed','idle'])
    p.add_argument('package', type=Path)
    p.add_argument('runtime', type=Path)
    p.add_argument('--receipt', type=Path, default=ROOT.parent/'Evidence/distribution.json')
    p.add_argument('--baseline', type=Path)
    p.add_argument('--output', type=Path, default=Path('Results'))
    p.add_argument('--hz', type=float)
    options = p.parse_args()
    with tempfile.TemporaryDirectory(prefix='mappo-qa-') as work:
        run(options, Path(work))
