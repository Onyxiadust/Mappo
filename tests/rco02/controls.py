"""Build and break disposable copies. Never write a defect to the maintained tree."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BUILDER = 'scripts/development/consolidation/build.mjs'
APP = Path('artifacts/consolidation/MappoStudio-RCO-02-private.html')
OUTPUT = APP.with_name('receipt.json')
MODULE = Path('src/consolidation/landscape/ground-detail.js')
ENTRY = Path('src/consolidation/entry.js')
REFERENCE = 'd95e6add0b178422319c502e2645d0809f1f75075b0d66183f4acbd43d5f10bb'


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def run(directory):
    # No historical builders, test assets or output folder. The outer verifier
    # needs the immutable rollback for its identity check only.
    for name in ['src/native', 'src/consolidation', 'scripts/development/consolidation']:
        shutil.copytree(ROOT/name, directory/name)
    for name in ['package.json', 'scripts/development/native-playable.mjs',
                 'scripts/development/native-standalone.mjs', 'rollback/MappoStudio-before-F.html']:
        (directory/name).parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(ROOT/name, directory/name)
    cases = []
    def command(label, reason=None, verify=False):
        args = ['node', BUILDER] + (['--verify'] if verify else [])
        result = subprocess.run(args, cwd=directory, capture_output=True, text=True, timeout=120)
        check(result.returncode != 0 and reason in result.stderr if reason else result.returncode == 0,
              label + ' unexpected result ' + result.stderr[:1200])
        cases.append(dict(test=label, exit=result.returncode, reason=reason))
        print('PASS', label, flush=True)

    artifact, receipt = directory/APP, directory/OUTPUT
    entry, module = directory/ENTRY, directory/MODULE
    original = module.read_text(encoding='utf8')
    start = entry.read_text(encoding='utf8')
    module.unlink()
    command('missing required module', 'ground-detail.js')
    check(not artifact.exists() and not receipt.exists(), 'Published after missing input')
    module.write_text(original, encoding='utf8')
    command('isolated build')
    base, evidence = artifact.read_bytes(), receipt.read_bytes()
    check(base == (ROOT/APP).read_bytes() and evidence == (ROOT/OUTPUT).read_bytes(),
          'Isolated inputs differ from the maintained build')
    info = json.loads(evidence)
    check(info['sha256'] == sha256(base).hexdigest(), 'Wrong file identity')
    # The shared native body is also guarded independently of the pilot shell.
    native = subprocess.check_output(['node','--input-type=module','-e',
        'import {buildPlayable} from "./scripts/development/native-playable.mjs";'
        'process.stdout.write(await buildPlayable())'],cwd=directory)
    current = json.loads((ROOT/'tests/rdg06b/native.json').read_bytes())
    check(current['milestone'] == 'RDG-06B' and len(native) == current['bytes']
          and sha256(native).hexdigest() == current['sha256'], 'Native artifact changed')
    # Replay the original Engine F separately, outside the clean product tree.
    historical = subprocess.check_output(['node', '--input-type=module', '-e',
        'import {buildHistoricalBase} from "./scripts/development/rda12b/frozen-engine.mjs";'
        'process.stdout.write(await buildHistoricalBase())'], cwd=ROOT)
    check(sha256(historical).hexdigest() == REFERENCE, 'Historical native artifact changed')
    errors = [
        ('unresolved named import', entry, start.replace('import {automaticGround,', 'import {noSuchExport,'),
         'Unresolved import noSuchExport'),
        ('duplicate local binding', module, original + '\nconst automaticGround = 0;\n',
         'has already been declared'),
        ('circular pilot import', module, "import {cycle} from '../entry.js';\n" + original,
         'Circular pilot import'),
        ('outside source graph', module, "import {bad} from '../../../unexpected.js';\n" + original,
         'Import outside candidate graph'),
        ('hidden dynamic import', module, original + "\nconst load=()=>import('./other.js');\n",
         'Dynamic import'),
    ]
    version = directory/'src/native/version.js'
    errors.append(('native scope collision', version, version.read_text(encoding='utf8')
                   + '\nfunction nwMountPreview() {}\n', "Identifier 'nwMountPreview' has already been declared"))
    for label, file, failure, reason in errors:
        previous = file.read_bytes()
        file.write_text(failure,encoding='utf8')
        command(label,reason)
        file.write_bytes(previous)
        check(base == artifact.read_bytes() and evidence == receipt.read_bytes(), 'Replaced prior good output')
    artifact.write_bytes(base + b' ')
    command('one-byte drift','differs from a fresh source-only build',verify=True)
    artifact.write_bytes(base)
    receipt.write_bytes(evidence + b' ')
    command('stale receipt','receipt.json differs',verify=True)
    receipt.write_bytes(evidence)

    # Two different modules deliberately declare the same private constant.
    # The only change to the calculation is an imported test offset of one.
    helper = entry.with_name('offset.js')
    helper.write_text('const edge = 1;\nexport function offset(){return edge}\n',encoding='utf8')
    edited = original.replace('return Math.round(', 'return edge + increment() + Math.round(')
    module.write_text("import {offset as increment} from '../offset.js';\nconst edge=0;\n" + edited,
                      encoding='utf8')
    command('stale build after source edit','differs from a fresh source-only build',verify=True)
    command('private names and source edit')
    altered = artifact.read_bytes()
    check(altered != base, 'Source change did not reach the output')
    command('edited build verified',verify=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                     args=['--disable-gpu','--disable-dev-shm-usage'])
        try:
            page = browser.new_page(offline=True)
            pair = []
            for path in (ROOT/APP, artifact):
                page.goto(path.as_uri())
                page.locator('#nw-add').wait_for()
                pair.append(page.evaluate("window.__rco02.automaticGround('independent:0',1,'stump',90)"))
            check(pair == [31,32], 'Edited source did not change the expected live value')
        finally:
            browser.close()
    print('PASS runtime result',pair,flush=True)
    helper.unlink()
    module.write_text(original,encoding='utf8')
    command('restored source')
    check(base == artifact.read_bytes() and evidence == receipt.read_bytes(), 'Restore failed')
    return dict(passed=True, nativeSha256=current['sha256'], historicalNativeSha256=REFERENCE,
                pilotSha256=info['sha256'],
                cases=cases, liveEdit=pair, restored=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, nargs='?')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='rco-fail-') as folder:
        proof = run(Path(folder))
    if args.output:
        with args.output.open('x', encoding='utf8') as f:
            json.dump(proof, f, indent=2)
            f.write('\n')
