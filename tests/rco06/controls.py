"""Exercise the actual compiler on a disposable history-free checkout."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[2]
SOURCE=Path('src/consolidation/camera')
OUTPUT=Path('artifacts/consolidation-camera')
EXPECTED='ccf07591c100f46e8dcfeed17e1611a11681b2056f338e3511611ed41da9deaa'
COMPILER='scripts/development/consolidation/build.mjs'

def run(root):
    for folder in ['src/native','src/consolidation','scripts/development/consolidation']:
        shutil.copytree(ROOT/folder,root/folder)
    for f in ['scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',
              'package.json','rollback/MappoStudio-before-F.html']:
        (root/f).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(ROOT/f,root/f)
    cases=[]
    app=root/OUTPUT/'MappoStudio-RCO-06-private.html'
    proof=root/OUTPUT/'receipt.json'
    def build(label,error=None,verify=False):
        cmd=['node',COMPILER,'--camera']+(['--verify'] if verify else [])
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
    fault('missing worker',tree/'ground/sampler.js',None,'ground/sampler.js')
    fault('missing uncached path',tree/'camera/uncached.js',None,'camera/uncached.js')
    assert not app.exists() and not proof.exists()
    build('without historical tools or generated inputs')
    valid=app.read_bytes(),proof.read_bytes()
    assert hashlib.sha256(valid[0]).hexdigest()==EXPECTED
    fault('incomplete profile',tree/'profile.json',b'[]','Incomplete camera profile')
    pin=json.loads((root/'src/native/engine/manifest.json').read_bytes())['modules'][0]['name']
    for path in [root/'src/native/engine'/pin,root/'rollback/MappoStudio-before-F.html']:
        fault('protected '+path.name,path,path.read_bytes()+b' ','AssertionError')
    atlas=tree/'camera/atlas.js'
    fault('duplicate provider',atlas,atlas.read_bytes()+b'\nexport function nwCameraPresentation(){}\n','already been declared')
    fault('hidden import',atlas,atlas.read_bytes()+b"\nimport('./crop.js');\n",'Dynamic import')
    fault('misdirected import',atlas,atlas.read_bytes().replace(b'./uncached.js',b'./crop.js'),'Unresolved binding nwCameraUncached')
    rogue=tree/'camera/unregistered.js'
    rogue.write_text('export const unused=1;\n')
    build('unregistered source','Unregistered profile source')
    rogue.unlink()
    app.write_bytes(valid[0]+b' ')
    build('stale preview','differs from a fresh source-only build',True)
    app.write_bytes(valid[0])
    def check_tiles(digest):
        return subprocess.run(['node','--expose-internals',str(ROOT/'tests/rco06/tile-limit.cjs'),
                               str(app),digest],cwd=root,capture_output=True,timeout=240,text=True)
    good=check_tiles(EXPECTED)
    assert good.returncode==0,good.stderr[:500]
    # A valid build can still evict a tile prematurely. Exercise the worker.
    worker=tree/'ground/sampler.js'
    original=worker.read_bytes()
    changed=original.replace(b'completed.tiles.size>160',b'completed.tiles.size>159')
    assert original != changed
    worker.write_bytes(changed)
    build('reduced tile limit in source')
    digest=hashlib.sha256(app.read_bytes()).hexdigest()
    assert digest!=EXPECTED and json.loads(proof.read_bytes())['sha256']==digest
    result=check_tiles(digest)
    error='Unexpected ground eviction'
    assert result.returncode and error in result.stderr,result.stderr[:500]
    print('PASS rejected correctly built preview with reduced tile limit',flush=True)
    worker.write_bytes(original)
    build('restored source')
    assert valid==(app.read_bytes(),proof.read_bytes())
    return dict(passed=True,candidate=EXPECTED,cases=cases,mutation=digest,detected=error,restored=True)

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and pass new output JSON')
    with tempfile.TemporaryDirectory(prefix='rco06-tests-') as folder:
        report=run(Path(folder))
    with Path(sys.argv[1]).open('x',encoding='utf8') as f:
        json.dump(report,f,indent=2)
        f.write('\n')
