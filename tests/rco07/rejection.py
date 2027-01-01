"""Prove that a valid but incorrect source-only editor fails the picking corpus."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from controls import COMPILER, EXPECTED, OUTPUT, ROOT, SOURCE

if len(sys.argv)!=3 or not __debug__:
    raise SystemExit('Enable assertions and supply the sealed reference and evidence folder')
reference, evidence = map(Path,sys.argv[1:])
controls = json.loads((evidence/'controls.json').read_bytes())
assert controls['passed'] and controls['candidate']==EXPECTED and controls['restored']
with TemporaryDirectory() as tmp:
    root = Path(tmp)
    for folder in ['src','scripts','rollback']:
        shutil.copytree(ROOT/folder,root/folder)
    shutil.copyfile(ROOT/'package.json',root/'package.json')
    window = root/SOURCE/'picking/window.js'
    original = window.read_bytes()
    assert original.count(b'12/zoom+1e-7')==1
    window.write_bytes(original.replace(b'12/zoom+1e-7',b'0/zoom+1e-7'))
    subprocess.run(['node',COMPILER,'--editor'],cwd=root,check=True)
    app = root/OUTPUT/'MappoStudio-RCO-07-private.html'
    digest = hashlib.sha256(app.read_bytes()).hexdigest()
    assert digest==controls['mutation'] and digest!=EXPECTED
    report = root/'unexpected.json'
    trial = subprocess.run(['node','--expose-internals',str(ROOT/'tests/rco07/picking.cjs'),
                            str(reference),str(app),digest,str(report)],capture_output=True,text=True)
    assert trial.returncode==1 and not report.exists()
    assert 'ERR_ASSERTION' in trial.stderr and 'picking-corpus.cjs' in trial.stderr,trial.stderr[:1200]
    with (evidence/'rejection.json').open('x') as out:
        json.dump(dict(passed=True,mutation=digest,exit=trial.returncode,
                       diagnostic=trial.stderr[:2000]),out,indent=2)
        out.write('\n')
    print('PASS the seeded corpus rejected the narrowed search window')
