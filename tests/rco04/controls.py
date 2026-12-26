"""Exercise the actual compiler on a disposable history-free checkout."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[2]
SOURCE=Path('src/consolidation/decorations')
OUTPUT=Path('artifacts/consolidation-decorations')
EXPECTED='6a148f96f3368508889d08913758fd00c111c3c8a1891d4b75984ad2be02c3aa'
COMPILER='scripts/development/consolidation/build.mjs'

def run(root,history):
    for folder in ['src/native','src/consolidation','scripts/development/consolidation']:
        shutil.copytree(ROOT/folder,root/folder)
    for f in ['scripts/development/native-playable.mjs','scripts/development/native-standalone.mjs',
              'package.json','rollback/MappoStudio-before-F.html']:
        (root/f).parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(ROOT/f,root/f)
    cases=[]
    app=root/OUTPUT/'MappoStudio-RCO-04-private.html'
    proof=root/OUTPUT/'receipt.json'
    def build(label,error=None,verify=False):
        cmd=['node',COMPILER,'--decorations']+(['--verify'] if verify else [])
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
    fault('missing survey',tree/'placement/survey.js',None,'placement/survey.js')
    assert not app.exists() and not proof.exists()
    build('without historical tools or generated inputs')
    valid=app.read_bytes(),proof.read_bytes()
    assert hashlib.sha256(valid[0]).hexdigest()==EXPECTED
    fault('incomplete profile',tree/'profile.json',b'[]','Incomplete decoration profile')
    pin=json.loads((root/'src/native/engine/manifest.json').read_bytes())['modules'][0]['name']
    for path in [root/'src/native/engine'/pin,root/'rollback/MappoStudio-before-F.html']:
        fault('protected '+path.name,path,path.read_bytes()+b' ','AssertionError')
    survey=tree/'placement/survey.js'
    fault('ambiguous placement pass',survey,survey.read_bytes()+b'\nexport function placeYards(){}\n','already been declared')
    fault('hidden import',survey,survey.read_bytes()+b"\nimport('./parcels.js');\n",'Dynamic import')
    fault('misdirected import',survey,survey.read_bytes().replace(b'./parcels.js',b'./space.js'),'Unresolved binding placeYards')
    pointer=tree/'editor/pointer.js'
    fault('wrong handler phase',pointer,pointer.read_bytes().replace(b"'pointerdown'",b"'pointerup'"),'Unregistered declaration')
    app.write_bytes(valid[0]+b' ')
    build('stale preview','differs from a fresh source-only build',True)
    app.write_bytes(valid[0])
    # Even a correctly constructed file and receipt must fail behavioral
    # comparison if a water line bypasses the common record budget.
    water=tree/'placement/public-areas.js'
    original=water.read_bytes()
    changed=original.replace(b'if(rows.length>=limit)break;',b'')
    assert original!=changed
    water.write_bytes(changed)
    build('overflow fixture')
    digest=hashlib.sha256(app.read_bytes()).hexdigest()
    assert digest!=EXPECTED and json.loads(proof.read_bytes())['sha256']==digest
    result=root/'bad.json'
    proc=subprocess.run(['node','--expose-internals',str(ROOT/'tests/rco04/capacity.cjs'),
                         str(history),str(app),digest,str(result)],cwd=root,capture_output=True,timeout=240,text=True)
    assert proc.returncode and not result.exists() and 'Exceeds restored capacity' in proc.stderr,proc.stderr[:500]
    print('PASS rejected correctly built overflow fixture',flush=True)
    water.write_bytes(original)
    build('restored source')
    assert valid==(app.read_bytes(),proof.read_bytes())
    return dict(passed=True,candidate=EXPECTED,cases=cases,mutation=digest,detected='Exceeds restored capacity',restored=True)

if __name__=='__main__':
    if len(sys.argv)!=3 or not __debug__:
        raise SystemExit('Enable assertions and pass history directory and output JSON')
    with tempfile.TemporaryDirectory(prefix='rco04-tests-') as folder:
        report=run(Path(folder),Path(sys.argv[1]).resolve())
    with Path(sys.argv[2]).open('x',encoding='utf8') as f:
        json.dump(report,f,indent=2)
        f.write('\n')
