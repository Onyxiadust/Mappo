"""Build and inspect an unsigned Windows distribution. Only local files, no publishing."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import tempfile
import zipfile

ROOT = 'MappoStudio-win32-x64'
ZIP = ROOT + '.zip'
EXE = 'MappoStudio.exe'
ASAR = 'resources/app.asar'
DESKTOP = Path(__file__).resolve().parents[1]
USAGE = DESKTOP / 'MAP-USAGE.txt'
GUIDE = DESKTOP / 'START-HERE.txt'
NOTICES = DESKTOP / 'THIRD-PARTY-NOTICES.txt'
DXC_NOTICES = DESKTOP / 'DXC-ThirdPartyNotices.txt'
MEDIA = json.loads(Path(__file__).with_name('ffmpeg.json').read_bytes())
FFMPEG = MEDIA['win32']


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


def is_link(file):
    # A directory junction is a reparse point but not a Windows symlink.
    info = file.lstat()
    return stat.S_ISLNK(info.st_mode) or bool(
        getattr(info, 'st_file_attributes', 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def sha(file):
    require(file.is_file() and not is_link(file), 'Not a regular file')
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
    require(not is_link(folder), 'Link in distribution')
    for file in folder.rglob('*'):
        require(not is_link(file), 'Link in distribution')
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


def build_identity(*, local=False):
    source = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
    require(re.fullmatch('[0-9a-f]{40}', source), 'Unknown source')
    if local:
        require(not os.getenv('GITHUB_ACTIONS'), 'Local distribution is unavailable in Actions')
        require(not subprocess.check_output(['git', 'ls-files', '--others', '--exclude-standard',
                                             '--', 'desktop', 'src', 'scripts/development']),
                'Untracked local packaging inputs')
    else:
        require(source == os.environ['GITHUB_SHA'], 'Wrong checkout')
    subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--'], check=True)
    editor = json.loads(node('-p', "JSON.stringify(require('./desktop/packaging/identity.cjs').identity)"))
    wrapper = json.loads(Path('desktop/package.json').read_text())
    media = json.loads(node('desktop/packaging/runtime.cjs', 'win32', '.', 'ffmpeg-info'))
    require(media == FFMPEG, 'Inconsistent FFmpeg pins')
    return dict(source=source, editor=editor, wrapper=wrapper['version'], ffmpeg=media,
                electron=wrapper['devDependencies']['electron'], platform='win32-x64', signed=False)


def runtime_inventory(electron, ffmpeg):
    # The caller authenticates Electron before opening it. Replace only its
    # stock FFmpeg digest with the independently verified Chromium build.
    with zipfile.ZipFile(electron) as z:
        files = {n: digest(z.open(n)) for n in z.namelist()
                 if not n.endswith('/') and n not in ('electron.exe', 'resources/default_app.asar')}
    member = FFMPEG['member']
    require(files.get(member) == FFMPEG['stockSha256'], 'Unexpected stock FFmpeg library')
    require(sha(ffmpeg) == FFMPEG['sha256'], 'Wrong FFmpeg archive')
    with zipfile.ZipFile(ffmpeg) as z:
        require(z.namelist() == [member] and z.getinfo(member).file_size == FFMPEG['bytes'],
                'Wrong FFmpeg archive layout')
        files[member] = digest(z.open(member))
    require(files[member] == FFMPEG['librarySha256'], 'Wrong FFmpeg library')
    return files


def runtime_files(archives):
    electron = node('desktop/packaging/runtime.cjs', 'win32', archives)
    ffmpeg = node('desktop/packaging/runtime.cjs', 'win32', archives, 'ffmpeg')
    return runtime_inventory(electron, Path(ffmpeg))


def verify_layout(files, identity, runtime):
    html = 'resources/' + identity['editor']['filename']
    require(identity['signed'] is False, 'Expected unsigned distribution')
    require(identity.get('electron') == MEDIA['version'] and identity.get('ffmpeg') == FFMPEG,
            'Wrong FFmpeg identity')
    require(runtime.get(FFMPEG['member']) == FFMPEG['librarySha256'], 'Wrong runtime FFmpeg library')
    expected = {**runtime, html: identity['editor']['sha256'], GUIDE.name: sha(GUIDE),
                USAGE.name: sha(USAGE), NOTICES.name: sha(NOTICES), DXC_NOTICES.name: sha(DXC_NOTICES)}
    require(set(files) == set(expected) | {ASAR, EXE}, 'Unexpected distribution inventory')
    for name, value in expected.items():
        require(files[name] == value, 'Unexpected distribution bytes for ' + name)
    for name in (ASAR, EXE):
        require(re.fullmatch('[0-9a-f]{64}', files[name]), 'Missing application digest')


def build(archives, output, *, local=False):
    identity = build_identity(local=local)
    node('desktop/ci/dependencies.cjs')
    runtime = runtime_files(archives)
    output.mkdir()
    for index in range(2):
        with tempfile.TemporaryDirectory(dir=output) as stage:
            subprocess.run(['node', 'desktop/packaging/package.cjs', 'win32',
                            'artifacts/preview', archives, stage], check=True)
            app = Path(stage) / ROOT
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
    record = dict(format=1, build=identity, files=first, zipSha256=checksum, builds=2)
    seal = output / 'distribution.json'
    if local:
        # No synthetic run IDs. A local receipt cannot satisfy hosted verification.
        record['origin'] = 'local'
        seal.write_bytes(json_bytes(record))
        print('PASS two identical local Windows packages and verified extraction', len(first), checksum)
        return
    record.update(run=os.environ['GITHUB_RUN_ID'], producer=os.environ['GITHUB_RUN_ATTEMPT'],
                  preview=os.environ['MAPPO_ARTIFACT_DIGEST'])
    seal.write_bytes(json_bytes(record))
    with open(os.environ['GITHUB_OUTPUT'], 'a', encoding='utf8') as outputs:
        outputs.write('distribution=' + sha(seal) + '\nproducer=' + record['producer'] + '\n')
    print('PASS two identical Windows packages and verified extraction', len(first), checksum)


def verify(archives, output, dest):
    seal = output / 'distribution.json'
    require(sha(seal) == os.environ['DISTRIBUTION_DIGEST'], 'Wrong distribution receipt')
    record = json.loads(seal.read_bytes())
    require('origin' not in record, 'Expected hosted distribution')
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
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--local', action='store_true', help='Offline distribution with an independent local receipt')
    parser.add_argument('archives', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    build(args.archives.resolve(), args.output.resolve(), local=args.local)
