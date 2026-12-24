"""Fault tests on a disposable checkout with the entire historical pipeline absent."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[2]
ELEV=Path('src/consolidation/elevation')
OUTPUT=Path('artifacts/consolidation-elevation')
APP=OUTPUT/'MappoStudio-RCO-03-private.html'
PROOF=OUTPUT/'receipt.json'
COMPILER='scripts/development/consolidation/build.mjs'
EXPECTED='f371ca4bf6fe041883f80ee18fc2fca3108ca56d84abe64576a72974d86ce40b'

def run(root):
    for folder in ['src/native','src/consolidation','scripts/development/consolidation']:
        shutil.copytree(ROOT/folder,root/folder)
    for file in ['scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',
                 'package.json','rollback/MappoStudio-before-F.html']:
        (root/file).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(ROOT/file,root/file)
    results=[]
    def build(label,error=None,verify=False):
        p=subprocess.run(['node',COMPILER,'--elevation']+(['--verify'] if verify else []),
                         cwd=root,timeout=180,capture_output=True,text=True)
        if error:
            assert p.returncode and error in p.stderr, (label,p.stderr[:700])
        else:
            assert not p.returncode,(label,p.stderr[:700])
        print('PASS',label,flush=True)
        results.append({'case':label,'exit':p.returncode,'expectedError':error})
    app,proof=root/APP,root/PROOF
    source=root/ELEV
    landing=source/'roads/automatic-landings.js'
    terrain=source/'render/shoulders.js'
    tx=source/'transactions/build-review.js'
    settings=source/'profile.json'
    original=terrain.read_bytes()
    terrain.unlink()
    build('missing terrain module','render/shoulders.js')
    assert not app.exists() and not proof.exists()
    terrain.write_bytes(original)
    build('without history builders')
    valid=app.read_bytes(),proof.read_bytes()
    assert hashlib.sha256(valid[0]).hexdigest()==EXPECTED
    assert valid==((ROOT/APP).read_bytes(),(ROOT/PROOF).read_bytes())

    def reject(name,path,content,reason):
        old=path.read_bytes()
        assert old!=content
        path.write_bytes(content)
        build(name,reason)
        path.write_bytes(old)
        assert valid==(app.read_bytes(),proof.read_bytes()),'A failure changed the prior build'
    reject('empty source profile',settings,b'[]','Incomplete or changed source profile')
    pin=root/'src/native/engine/world-terrain.js'
    reject('corrupt engine input',pin,pin.read_bytes()+b' ','AssertionError')
    rollback=root/'rollback/MappoStudio-before-F.html'
    reject('corrupt rollback input',rollback,rollback.read_bytes()+b' ','AssertionError')
    reject('dynamic import',landing,landing.read_bytes().replace(b'return {automaticLanding:true}',
        b"return import('./absent.js')"),'Dynamic import')
    reject('unresolved sibling export',landing,landing.read_bytes().replace(b'landingEdit',b'missingEdit'),
        'Unresolved import missingEdit')
    reject('wrong local context',tx,tx.read_bytes().replace(b'allowGroupClearance',b'noSuchClearance'),
        'Unresolved lexical binding noSuchClearance')
    reject('duplicate source declaration',landing,landing.read_bytes()+b'\nexport function landingPayload(){}\n',
        'already been declared')
    app.write_bytes(valid[0]+b' ')
    build('stale private output','differs from a fresh source-only build',True)
    app.write_bytes(valid[0])
    # Build a real, independently hashed, deliberately incorrect result. The
    # paired editor test must catch its semantic error even with a valid receipt.
    marker=landing.read_bytes()
    change=marker.replace(b'automaticLanding:true',b'automaticLanding:false')
    assert marker!=change
    landing.write_bytes(change)
    build('fault fixture compiled')
    expected=hashlib.sha256(app.read_bytes()).hexdigest()
    assert expected!=EXPECTED and json.loads(proof.read_bytes())['sha256']==expected
    reference=ROOT/'artifacts/rrs/MappoStudio-RRS-05.html'
    p=subprocess.run(['node','--expose-internals',str(ROOT/'tests/rco03/compare.cjs'),
        str(reference),str(app),expected,str(root/'result.json')],cwd=root,
        timeout=180,capture_output=True,text=True)
    assert p.returncode and not (root/'result.json').exists()
    assert 'NwDiagnosticError: Native world structure: invalid automatic landing' in p.stderr and 'at nwOwnedOriginalPayload' in p.stderr, (p.stdout,p.stderr[:1200])
    print('PASS incorrect landing marker rejected by the paired test',flush=True)
    landing.write_bytes(marker)
    build('restored source')
    assert valid==(app.read_bytes(),proof.read_bytes())
    return dict(passed=True,candidate=EXPECTED,cases=results,mutation=expected,
                detected='invalid automatic landing',restored=True)

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and pass a fresh .json path')
    with tempfile.TemporaryDirectory(prefix='rco03-controls-') as folder:
        report=run(Path(folder))
    with Path(sys.argv[1]).open('x',encoding='utf8') as out:
        json.dump(report,out,indent=2)
        out.write('\n')
