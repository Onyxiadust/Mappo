"""Exercise the actual compiler on a disposable history-free checkout."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[2]
SOURCE=Path('src/consolidation/editor')
OUTPUT=Path('artifacts/consolidation-editor')
EXPECTED='6b89ac9c3c79e1e705d96f3435d059370d88a0fd6c870eacb964d657991a8086'
COMPILER='scripts/development/consolidation/build.mjs'

def run(root):
    for folder in ['src/native','src/consolidation','scripts/development/consolidation']:
        shutil.copytree(ROOT/folder,root/folder)
    for f in ['scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',
              'package.json','rollback/MappoStudio-before-F.html']:
        (root/f).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(ROOT/f,root/f)
    cases=[]
    app=root/OUTPUT/'MappoStudio-RCO-07-private.html'
    proof=root/OUTPUT/'receipt.json'
    def build(label,error=None,verify=False):
        cmd=['node',COMPILER,'--editor']+(['--verify'] if verify else [])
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
    fault('missing point index',tree/'picking/window.js',None,'picking/window.js')
    fault('missing damage planner',tree/'redraw/damage.js',None,'redraw/damage.js')
    assert not app.exists() and not proof.exists()
    build('without historical tools or generated inputs')
    valid=app.read_bytes(),proof.read_bytes()
    assert hashlib.sha256(valid[0]).hexdigest()==EXPECTED
    fault('incomplete profile',tree/'profile.json',b'[]','Incomplete editor profile')
    pin=json.loads((root/'src/native/engine/manifest.json').read_bytes())['modules'][0]['name']
    for path in [root/'src/native/engine'/pin,root/'rollback/MappoStudio-before-F.html']:
        fault('protected '+path.name,path,path.read_bytes()+b' ','AssertionError')
    window=tree/'picking/window.js'
    hits=tree/'picking/hits.js'
    leave=tree/'picking/leave.js'
    fault('duplicate provider',window,window.read_bytes()+b'\nexport function nwPickWindow(){}\n','already been declared')
    fault('hidden import',window,window.read_bytes()+b"\nimport('./hits.js');\n",'Dynamic import')
    fault('misdirected import',hits,hits.read_bytes().replace(b'./window.js',b'./yard.js'),'Unresolved binding nwPickWindow')
    fault('wrong event owner',leave,leave.read_bytes().replace(b'surveyCursor',b'otherCursor'),'Unregistered declaration')
    rogue=tree/'picking/unregistered.js'
    rogue.write_text('export const unused=1;\n')
    build('unregistered source','Unregistered profile source')
    rogue.unlink()
    assert valid==(app.read_bytes(),proof.read_bytes())
    app.write_bytes(valid[0]+b' ')
    build('stale preview','differs from a fresh source-only build',True)
    app.write_bytes(valid[0])
    original=window.read_bytes()
    narrow=original.replace(b'12/zoom+1e-7',b'0/zoom+1e-7')
    assert narrow!=original
    window.write_bytes(narrow)
    build('narrowed pick radius from source')
    digest=hashlib.sha256(app.read_bytes()).hexdigest()
    assert digest!=EXPECTED and json.loads(proof.read_bytes())['sha256']==digest
    window.write_bytes(original)
    build('restored source')
    assert valid==(app.read_bytes(),proof.read_bytes())
    return dict(passed=True,candidate=EXPECTED,cases=cases,mutation=digest,restored=True)

if __name__=='__main__':
    if len(sys.argv)!=2 or not __debug__:
        raise SystemExit('Enable assertions and pass new output JSON')
    with tempfile.TemporaryDirectory(prefix='rco07-tests-') as folder:
        report=run(Path(folder))
    with Path(sys.argv[1]).open('x',encoding='utf8') as f:
        json.dump(report,f,indent=2)
        f.write('\n')
