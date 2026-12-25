"""Mutate isolated sources and outputs, never the user's checkout."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json,shutil,subprocess,sys
from isolation import BUILD,DIGEST,HASH,OUTPUT,ROLLBACK

def run(source,root):
    shutil.copytree(source,root,ignore=shutil.ignore_patterns('artifacts'))
    app=root/OUTPUT
    proof=app.with_name('receipt.json')
    assert not app.exists() and not proof.exists()
    results=[]
    def invoke(name,expected=None,verify=False):
        args=['node',BUILD,'--preview']+(['--verify'] if verify else [])
        result=subprocess.run(args,cwd=root,capture_output=True,text=True,timeout=240)
        if expected:
            assert result.returncode and expected in result.stderr,(name,result.stderr[:500])
        else:
            assert result.returncode==0,result.stderr[:500]
        results.append(dict(name=name,exit=result.returncode,expectedError=expected))
        print('PASS',name,flush=True)
    def missing(path):
        file=root/path
        orig=file.read_bytes()
        file.unlink()
        try:
            invoke('missing '+path,path)
        finally:
            file.write_bytes(orig)
    for path in ['src/native/engine/preview-host.js',
                 'src/native/engine/world-archive.js','src/native/engine/world-history-bytes.js',
                 'src/consolidation/elevation/transactions/validate-review.js',
                 'src/consolidation/editor/picking/window.js','src/consolidation/camera/ground/sampler.js',
                 'src/consolidation/editor/startup/screen.js',
                 'src/consolidation/landscape/catalog/menu.js','src/consolidation/decorations/catalog/choices.js',
                 'src/consolidation/decorations/editor/library.js',
                 'src/consolidation/editor/render/feedback.js','src/consolidation/camera/travel/overview.js',
                 'src/consolidation/elevation/render/terrace-style.js',
                 'src/consolidation/editor/render/contours.js','src/consolidation/editor/render/contour-field.js',
                 'src/consolidation/editor/layers/kinds.js','src/consolidation/editor/layers/labels.js',
                 'src/consolidation/elevation/terrain/contours.js','src/consolidation/camera/labels/contours.js',
                 'src/consolidation/camera/travel/pyramid.js','src/consolidation/camera/travel/raster.js',
                 'src/consolidation/camera/travel/worker.js','src/consolidation/camera/travel/restore.js',
                 'src/consolidation/camera/travel/presentation.js',
                 'src/consolidation/camera/navigation/queue.js',
                 'src/consolidation/camera/navigation/scheduler.js',
                 'src/consolidation/camera/terrain/cliff-stamps.js',
                 'src/consolidation/camera/terrain/water.js',
                 'src/consolidation/landscape/forest/trees.js',
                 'src/consolidation/landscape/forest/stands.js',
                 'src/consolidation/editor/picking/yard.js',
                 'src/consolidation/decorations/editor/placement.js',
                 'src/consolidation/landscape/editor/scatter.js',
                 'src/consolidation/landscape/render/export.js',
                 'src/consolidation/landscape/placement/undergrowth.js',
                 'src/consolidation/landscape/forest/admission.js',
                 'src/consolidation/landscape/editor/acceptance.js',
                 'src/consolidation/editor/render/presentation.js',
                 'src/consolidation/landscape/habitat/field.js',
                 'src/consolidation/landscape/habitat/paint.js',
                 'src/consolidation/decorations/art/crowns.js','src/consolidation/landscape/ground-detail.js']:
        missing(path)
        assert not app.exists() and not proof.exists()
    invoke('clean build')
    html,receipt=app.read_bytes(),proof.read_bytes()
    assert HASH(html)==DIGEST and json.loads(receipt)['sha256']==DIGEST
    # A native qualification run can mount a local cache after checkout.
    # Neither an existing source receipt nor a new export may acquire it.
    cache=root/'src/native/inactive-2k'
    cache.mkdir()
    (cache/'probe.js').write_text("throw Error('historical probe')\n")
    invoke('historical cache excluded',verify=True)
    clean=root.parent/'export'
    subprocess.run(['node','scripts/development/consolidation/package.mjs',str(clean.resolve())],
                   cwd=root,check=True,timeout=60)
    assert not (clean/'src/native/inactive-2k').exists()
    for path in [ROLLBACK,'src/native/engine/manifest.json']:
        file=root/path
        original=file.read_bytes()
        file.write_bytes(original+b' ')
        try:
            invoke('changed '+path,'AssertionError')
        finally:
            file.write_bytes(original)
        assert html==app.read_bytes() and receipt==proof.read_bytes()
    for file in (app,proof):
        b=file.read_bytes()
        file.write_bytes(b+b' ')
        try:
            invoke('stale '+file.name,'differs from a fresh source-only build',True)
        finally:
            file.write_bytes(b)
    invoke('restored output',verify=True)
    assert html==app.read_bytes() and receipt==proof.read_bytes()
    return dict(candidate=DIGEST,passed=True,checks=results)

if __name__=='__main__':
    if not __debug__ or len(sys.argv)!=3:
        raise SystemExit('Enable assertions, supply a clean source export and new JSON path')
    with TemporaryDirectory() as tmp:
        data=run(Path(sys.argv[1]),Path(tmp)/'source')
    with Path(sys.argv[2]).open('x') as out:
        json.dump(data,out,indent=2)
        out.write('\n')
