"""Exercise the actual compiler on a disposable history-free checkout."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[2]
SOURCE=Path('src/consolidation/landscape')
OUTPUT=Path('artifacts/consolidation-landscape')
EXPECTED='6e7d9e70dfd001c9941c093fdbb430f9504582b93716980a25505c9fe8033c08'
COMPILER='scripts/development/consolidation/build.mjs'

def run(root):
    for folder in ['src/native','src/consolidation','scripts/development/consolidation']:
        shutil.copytree(ROOT/folder,root/folder)
    for f in ['scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',
              'package.json','rollback/MappoStudio-before-F.html']:
        (root/f).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(ROOT/f,root/f)
    cases=[]
    app=root/OUTPUT/'MappoStudio-RCO-05-private.html'
    proof=root/OUTPUT/'receipt.json'
    def build(label,error=None,verify=False):
        cmd=['node',COMPILER,'--landscape']+(['--verify'] if verify else [])
        p=subprocess.run(cmd,cwd=root,timeout=300,capture_output=True,text=True)
        assert (p.returncode!=0 and error in p.stderr) if error else p.returncode==0,(label,p.stderr[:1400])
        cases.append(dict(case=label,exit=p.returncode,expectedError=error))
        print('PASS',label,flush=True)
    def fault(label,file,data,error):
        old=file.read_bytes()
        assert old!=data
        if data is None:
            file.unlink()
        else:
            file.write_bytes(data)
        try:
            build(label,error)
        finally:
            file.write_bytes(old)
    tree=root/SOURCE
    fault('missing canopy',tree/'forest/crowns.js',None,'forest/crowns.js')
    fault('missing original ground calculator',tree/'ground-detail.js',None,'ground-detail.js')
    assert not app.exists() and not proof.exists()
    build('without historical tools or generated inputs')
    valid=app.read_bytes(),proof.read_bytes()
    assert hashlib.sha256(valid[0]).hexdigest()==EXPECTED
    fault('incomplete profile',tree/'profile.json',b'[]','Incomplete landscape profile')
    pin=json.loads((root/'src/native/engine/manifest.json').read_bytes())['modules'][0]['name']
    for path in [root/'src/native/engine'/pin,root/'rollback/MappoStudio-before-F.html']:
        fault('protected '+path.name,path,path.read_bytes()+b' ','AssertionError')
    survey=tree/'placement/public-space.js'
    fault('ambiguous placement pass',survey,survey.read_bytes()+b'\nexport function placeFreeDecorations(){}\n','already been declared')
    fault('hidden import',survey,survey.read_bytes()+b"\nimport('./streets.js');\n",'Dynamic import')
    fault('misdirected import',survey,survey.read_bytes().replace(b'./companions.js',b'./streets.js'),'Unresolved binding placeShoreCompanions')
    rogue=tree/'forest/unregistered.js'
    rogue.write_text('export const unused=1;\n')
    build('unregistered source','Unregistered profile source')
    rogue.unlink()
    app.write_bytes(valid[0]+b' ')
    build('stale preview','differs from a fresh source-only build',True)
    app.write_bytes(valid[0])
    def check_groups(digest):
        return subprocess.run(['node','--expose-internals',str(ROOT/'tests/rco05/shoreline.cjs'),
                               str(app),digest],cwd=root,capture_output=True,timeout=240,text=True)
    good=check_groups(EXPECTED)
    assert good.returncode==0,good.stderr[:500]
    # Preserve the shape of the graph while deleting the final operation.
    water=tree/'placement/companions.js'
    original=water.read_bytes()
    changed=original.replace(b'companion.fit();',b'continue;')
    assert original!=changed
    water.write_bytes(changed)
    build('queue disabled in source')
    digest=hashlib.sha256(app.read_bytes()).hexdigest()
    assert digest!=EXPECTED and json.loads(proof.read_bytes())['sha256']==digest
    result=check_groups(digest)
    error='Missing restored shoreline groups'
    assert result.returncode and error in result.stderr,result.stderr[:500]
    print('PASS rejected correctly built preview with disabled companions',flush=True)
    water.write_bytes(original)
    build('restored source')
    assert valid==(app.read_bytes(),proof.read_bytes())
    return dict(passed=True,candidate=EXPECTED,cases=cases,mutation=digest,detected=error,restored=True)

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and pass new output JSON')
    with tempfile.TemporaryDirectory(prefix='rco05-tests-') as folder:
        report=run(Path(folder))
    with Path(sys.argv[1]).open('x',encoding='utf8') as f:
        json.dump(report,f,indent=2)
        f.write('\n')
