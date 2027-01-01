"""Build the offline FFmpeg source companion or verify a Windows delivery pair."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import stat
import subprocess
import tempfile
import zipfile

HERE = Path(__file__).resolve().parent
PINS = json.loads((HERE.parents[1] / 'ffmpeg.json').read_bytes())
VERSION = PINS['version']
MEDIA = PINS['win32']
NAME = f'MappoStudio-FFmpeg-{VERSION}-win32-x64-chromium-source.zip'
INPUT = 'e426b5739b0d8a39f4d7667e0687eabb01ba2297de60bc7187209189ae3deeb1'
SOURCE = '7a0f6936b39597823f770b752f464d37284b568eb408e9fa9fc1752216f30c5d'
DXC = '19512a5d0a015ef16d167272c164da49a604614a786206212a80ad486ed0be6d'
FF = 'src/third_party/ffmpeg/'
PATCH = 'src/electron/patches/ffmpeg/'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def file_sha(path):
    require(path.is_file() and not path.is_symlink(), 'Expected regular file')
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def check_configuration(z):
    args = z.read('src/electron/build/args/ffmpeg.gn').decode().splitlines()
    require(all(line in args for line in ('is_component_ffmpeg = true',
                                          'ffmpeg_branding = "Chromium"',
                                          'proprietary_codecs = false')), 'Wrong FFmpeg build profile')
    target = FF + 'chromium/config/Chromium/win/x64/'
    features = z.read(target + 'config_components.h').decode().splitlines()
    for flag in ('H264_DECODER', 'AAC_DECODER', 'H264_PARSER', 'AAC_PARSER', 'AAC_DEMUXER'):
        require('#define CONFIG_' + flag + ' 0' in features, 'Unexpected FFmpeg feature ' + flag)
    decoders = re.findall(r'&ff_(\w+)_decoder,', z.read(target + 'libavcodec/codec_list.c').decode())
    require(len(decoders) == 13 and len(set(decoders)) == 13 and
            {'libopus', 'mp3', 'flac', 'vorbis', 'pcm_s16le'}.issubset(decoders) and
            not {'h264', 'aac'}.intersection(decoders), 'Wrong Windows decoder list')


def check_build_record(data):
    # Independently bind the reviewed source ZIP to the release pins across upgrades.
    record = data.decode()
    for key in ('filename', 'sha256', 'librarySha256'):
        require(MEDIA[key] in record, 'Source instructions disagree with ' + key)


def patch(z, root):
    # Only the six files touched by the reviewed patches need to leave the archive.
    names = z.read(PATCH + '.patches').decode().splitlines()
    require(len(set(names)) == len(names) == 9, 'Unexpected Electron patch list')
    series = [z.read(PATCH + name) for name in names]
    log = ['Electron v' + VERSION + ' changes in application order', '']
    files = set()
    for name, diff in zip(names, series):
        paths = re.findall(r'^diff --git a/(\S+) b/\1$', diff.decode(), re.M)
        require(paths, 'Empty patch')
        files.update(paths)
        date = re.search(r'^Date: (.+)$', diff.decode(), re.M).group(1)
        log.extend([name + '  |  ' + date, *sorted(set(paths)), ''])
    require(len(files) == 6, 'Unexpected set of patched paths')
    for path in files:
        dest = root / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(z.read(FF + path))
    for diff in series:
        subprocess.run(['git', 'apply', '--whitespace=nowarn', '-'], cwd=root, input=diff, check=True)
    changed = {FF + p: (root / p).read_bytes() for p in files}
    for diff in reversed(series):
        subprocess.run(['git', 'apply', '-R', '--whitespace=nowarn', '-'], cwd=root, input=diff, check=True)
    for p in files:
        require((root / p).read_bytes() == z.read(FF + p), 'Patch reversal failed')
    changed['CHANGES.txt'] = '\n'.join(log).encode()
    changed['BUILD.txt'] = (HERE / 'BUILD.txt').read_bytes().replace(b'\r\n', b'\n')
    check_build_record(changed['BUILD.txt'])
    return changed


def build(inputs, directory):
    require(inputs.is_file() and not inputs.is_symlink() and inputs.stat().st_size < 40_000_000,
            'Invalid media inputs')
    data = inputs.read_bytes()
    require(sha(data) == INPUT, 'Unreviewed media inputs')
    with tempfile.TemporaryDirectory() as work, zipfile.ZipFile(io.BytesIO(data)) as z:
        check_configuration(z)
        changes = patch(z, Path(work))
        files = {}
        output = io.BytesIO()
        with zipfile.ZipFile(output, 'w') as out:
            for name in sorted(set(z.namelist()) | changes.keys()):
                content = changes[name] if name in changes else z.read(name)
                info = zipfile.ZipInfo(name)
                info.create_system = 3
                info.external_attr = (z.getinfo(name).external_attr if name.startswith('src/')
                                      else (stat.S_IFREG | 0o644) << 16)
                out.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED)
                files[name] = sha(content)
            out.writestr(zipfile.ZipInfo('SHA256SUMS'),
                         ''.join(f'{value}  {name}\n' for name, value in files.items()))
        payload = output.getvalue()
        require(sha(payload) == SOURCE, 'Source archive differs from review')
        directory.mkdir(exist_ok=True)
        result = directory / NAME
        with result.open('xb') as stream:
            stream.write(payload)
        require(file_sha(result) == SOURCE, 'Source archive copy failed')
        print('Verified source', NAME, SOURCE)


def verify(source, windows, receipt):
    require(source.name == NAME and file_sha(source) == SOURCE, 'Wrong FFmpeg source archive')
    record = json.loads(receipt.read_bytes())
    build_info = record['build']
    require(build_info['electron'] == VERSION and build_info['platform'] == 'win32-x64',
            'Wrong runtime or target')
    require(build_info.get('ffmpeg') == MEDIA, 'Wrong FFmpeg archive identity')
    with zipfile.ZipFile(source) as companion:
        check_configuration(companion)
        check_build_record(companion.read('BUILD.txt'))
    require(file_sha(windows) == record['zipSha256'], 'Windows ZIP differs from receipt')
    files = record['files']
    prefix = 'MappoStudio-win32-x64/'
    # This complements the distribution verifier. Never trust a receipt for the DLL pin.
    with zipfile.ZipFile(windows) as z:
        require(z.namelist() == [prefix + n for n in sorted(files)], 'Unexpected ZIP members')
        for name, digest in [('ffmpeg.dll', MEDIA['librarySha256']), ('DXC-ThirdPartyNotices.txt', DXC)]:
            require(files.get(name) == digest and sha(z.read(prefix + name)) == digest, 'Wrong ' + name)
        index = z.read(prefix + 'THIRD-PARTY-NOTICES.txt')
        require(NAME.encode() in index and b'DXC-ThirdPartyNotices.txt' in index and
                index == (HERE.parents[2] / 'THIRD-PARTY-NOTICES.txt').read_bytes(),
                'Wrong source or notice reference')
    return dict(sourceArchive=NAME, sourceSha256=SOURCE, windowsSha256=record['zipSha256'],
                ffmpegSha256=MEDIA['librarySha256'], ffmpegArchiveSha256=MEDIA['sha256'],
                revision=build_info['source'])


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    commands = cli.add_subparsers(dest='command', required=True)
    pack = commands.add_parser('build')
    pack.add_argument('inputs', type=Path)
    pack.add_argument('directory', type=Path)
    check = commands.add_parser('verify')
    for arg in ('source', 'windows', 'receipt'):
        check.add_argument(arg, type=Path)
    args = cli.parse_args()
    if args.command == 'build':
        build(args.inputs, args.directory)
    else:
        print(json.dumps(verify(args.source, args.windows, args.receipt), indent=2))
