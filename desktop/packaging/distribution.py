"""Build and inspect a Windows test package. Only local files, no publishing."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile

ROOT = 'MappoStudio-win32-x64'
ZIP = ROOT + '.zip'
EXE = 'MappoStudio.exe'
ASAR = 'resources/app.asar'
GUIDE = Path('desktop/START-HERE.txt')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def node(*args):
    return subprocess.check_output(['node', *map(str, args)], text=True).strip()


def digest(stream):
    h = hashlib.sha256()
    for block in iter(lambda: stream.read(1024 * 1024), b''):
        h.update(block)
    return h.hexdigest()


def sha(file):
    require(file.is_file() and not file.is_symlink(), 'Not a regular file')
    with file.open('rb') as stream:
        return digest(stream)


def json_bytes(value):
    return (json.dumps(value, sort_keys=True, indent=2) + '\n').encode()


def clean_name(name):
    parts = name.split('/')
    for component in parts:
        require(re.fullmatch(r'[a-zA-Z0-9_-][a-zA-Z0-9_.-]*', component)
                and not component.endswith('.')
                and not re.fullmatch(r'(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])', component.split('.')[0], re.I),
                'Unsafe Windows package path')


def inventory(folder):
    files = {}
    for file in folder.rglob('*'):
        require(not file.is_symlink(), 'Link in distribution')
        if file.is_dir():
            continue
        name = file.relative_to(folder).as_posix()
        clean_name(name)
        files[name] = sha(file)
    require(len(files) == len({n.lower() for n in files}), 'Ambiguous Windows path')
    return files


def archive(folder, files, target):
    # A fixed order, permissions, timestamp and compressor remove host metadata.
    with zipfile.ZipFile(target, 'x') as z:
        for name in sorted(files):
            clean_name(name)
            info = zipfile.ZipInfo(ROOT + '/' + name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = (stat.S_IFREG | 0o644) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            with (folder / name).open('rb') as src, z.open(info, 'w') as dest:
                shutil.copyfileobj(src, dest, 1024 * 1024)


def extract(artifact, folder, files):
    require(len(files) == len({n.lower() for n in files}), 'Duplicate file')
    for name in files:
        clean_name(name)
    with zipfile.ZipFile(artifact) as z:
        require(z.namelist() == [ROOT + '/' + n for n in sorted(files)], 'Unexpected ZIP members')
        require(sum(x.file_size for x in z.infolist()) < 1024**3, 'Oversized ZIP')
        folder.mkdir()
        for entry, name in zip(z.infolist(), sorted(files)):
            require(stat.S_ISREG(entry.external_attr >> 16) and not entry.flag_bits & 1, 'Unsafe entry')
            file = folder / name
            file.parent.mkdir(parents=True, exist_ok=True)
            with z.open(entry) as src, file.open('xb') as dest:
                shutil.copyfileobj(src, dest, 1024 * 1024)
            require(sha(file) == files[name], 'Incorrect bytes for ' + name)
    require(inventory(folder) == files, 'Extracted package changed')


def build_identity():
    source = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
    require(re.fullmatch('[0-9a-f]{40}', source) and source == os.environ['GITHUB_SHA'], 'Wrong checkout')
    subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--'], check=True)
    editor = json.loads(node('-p', "JSON.stringify(require('./desktop/packaging/identity.cjs').identity)"))
    wrapper = json.loads(Path('desktop/package.json').read_text())
    return dict(source=source, editor=editor, wrapper=wrapper['version'],
                electron=wrapper['devDependencies']['electron'], platform='win32-x64', signed=False)


def runtime_files(archives):
    # Trust only the verified upstream distribution for unmodified DLLs,
    # language packs, licenses and data. Forge replaces the EXE and default app.
    path = node('desktop/packaging/runtime.cjs', 'win32', archives)
    with zipfile.ZipFile(path) as z:
        return {n: digest(z.open(n)) for n in z.namelist()
                if not n.endswith('/') and n not in ('electron.exe', 'resources/default_app.asar')}


def verify_layout(files, identity, runtime):
    html = 'resources/' + identity['editor']['filename']
    expected = {**runtime, html: identity['editor']['sha256'], 'START-HERE.txt': sha(GUIDE),
                'BUILD.json': hashlib.sha256(json_bytes(identity)).hexdigest()}
    require(set(files) == set(expected) | {ASAR, EXE}, 'Unexpected distribution inventory')
    for name, value in expected.items():
        require(files[name] == value, 'Unexpected distribution bytes for ' + name)
    for name in (ASAR, EXE):
        require(re.fullmatch('[0-9a-f]{64}', files[name]), 'Missing application digest')


def build(archives, output):
    identity = build_identity()
    runtime = runtime_files(archives)
    output.mkdir()
    for index in range(2):
        with tempfile.TemporaryDirectory(dir=output) as stage:
            subprocess.run(['node', 'desktop/packaging/package.cjs', 'win32',
                            'artifacts/preview', archives, stage], check=True)
            app = Path(stage) / ROOT
            shutil.copyfile(GUIDE, app / GUIDE.name)
            (app / 'BUILD.json').write_bytes(json_bytes(identity))
            files = inventory(app)
            verify_layout(files, identity, runtime)
            dest = output / ZIP if index == 0 else Path(stage) / ZIP
            archive(app, files, dest)
            if index == 0:
                first, checksum = files, sha(dest)
            else:
                require(first == files and sha(dest) == checksum, 'Non-reproducible Windows package')
    with tempfile.TemporaryDirectory(dir=output) as stage:
        app = Path(stage) / ROOT
        extract(output / ZIP, app, first)
        subprocess.run(['node', 'desktop/packaging/verify.cjs', app, 'win32'], check=True)
    record = dict(format=1, build=identity, files=first, zipSha256=checksum,
                  run=os.environ['GITHUB_RUN_ID'], producer=os.environ['GITHUB_RUN_ATTEMPT'],
                  preview=os.environ['MAPPO_ARTIFACT_DIGEST'], builds=2)
    seal = output / 'distribution.json'
    seal.write_bytes(json_bytes(record))
    with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf8') as outputs:
        outputs.write('distribution=' + sha(seal) + '\nproducer=' + record['producer'] + '\n')
    print('PASS two identical Windows packages and verified extraction', len(first), checksum)


def verify(archives, output, dest):
    seal = output / 'distribution.json'
    require(sha(seal) == os.environ['DISTRIBUTION_DIGEST'], 'Wrong distribution receipt')
    record = json.loads(seal.read_bytes())
    require(record['format'] == 1 and record['builds'] == 2 and record['build'] == build_identity(),
            'Mismatched build identity')
    require(record['run'] == os.environ['GITHUB_RUN_ID'] and
            record['producer'] == os.environ['DISTRIBUTION_ATTEMPT'] and
            0 < int(record['producer']) <= int(os.environ['GITHUB_RUN_ATTEMPT']) and
            record['preview'] == os.environ['MAPPO_ARTIFACT_DIGEST'], 'Unrelated producer')
    require(sha(output / ZIP) == record['zipSha256'], 'Wrong Windows archive')
    require(record['files'][ASAR] == os.environ['LINUX_ASAR_DIGEST'], 'Different application archive')
    verify_layout(record['files'], record['build'], runtime_files(archives))
    extract(output / ZIP, dest, record['files'])
    return record


if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve())
