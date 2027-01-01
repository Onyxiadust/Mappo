"""Offline distribution tests, without executing Windows binaries."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'desktop/packaging'))
import distribution as dist
import windows


class Distribution(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.app = self.root / 'application'
        self.app.mkdir()
        (self.app / 'resources').mkdir()
        (self.app / dist.ASAR).write_bytes(b'archive')
        (self.app / dist.EXE).write_bytes(b'bin')
        self.files = dist.inventory(self.app)
        self.package = self.root / dist.ZIP
        dist.archive(self.app, self.files, self.package)

    def test_identical_bytes_despite_changed_timestamp(self):
        target = self.root / 'second.zip'
        os.utime(self.app / dist.EXE, (10000, 10000))
        dist.archive(self.app, dict(reversed(list(self.files.items()))), target)
        self.assertEqual(self.package.read_bytes(), target.read_bytes())
        dist.extract(self.package, self.root / 'out', self.files)

    def test_unsafe_names(self):
        for name in ['../out', '/x', 'a\\b', 'c:/file', 'aux.dll', 'X.', 'folder/nul', 'x:alternate']:
            with self.assertRaises(ValueError):
                dist.clean_name(name)

    def test_extra_files_and_mismatched_bytes(self):
        with self.assertRaisesRegex(ValueError, 'Incorrect bytes'):
            dist.extract(self.package, self.root / 'changed', {**self.files, dist.EXE:'a'*64})
        with zipfile.ZipFile(self.package, 'a') as z:
            z.writestr('../escape', b'bad')
        with self.assertRaisesRegex(ValueError, 'members'):
            dist.extract(self.package, self.root / 'escape', self.files)
        self.assertFalse((self.root / 'escape').exists())

    def test_duplicate_case_and_links(self):
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            dist.extract(self.package, self.root / 'out', {**self.files, 'mappostudio.exe':'bad'})
        shortcut = self.app / 'shortcut'
        try:
            shortcut.symlink_to(self.app / dist.EXE)
        except OSError as error:
            if os.name != 'nt' or getattr(error, 'winerror', None) != 1314:
                raise
            # Windows without developer mode still permits real NTFS junctions.
            subprocess.run(['node', '-e',
                            "require('node:fs').symlinkSync(process.argv[1],process.argv[2],'junction')",
                            self.app / 'resources', shortcut], check=True)
        with self.assertRaisesRegex(ValueError, 'Link'):
            dist.inventory(self.app)

    def test_distribution_requires_receipt_run_attempt_identity_and_linux_match(self):
        path = self.root / 'distribution.json'
        record = dict(format=1, runs=0, builds=2, build={'source':'s'}, files=self.files,
                      zipSha256=dist.sha(self.package), run='20', producer='1', preview='pin')
        path.write_bytes(dist.json_bytes(record))
        env = dict(GITHUB_RUN_ID='20', GITHUB_RUN_ATTEMPT='2', DISTRIBUTION_ATTEMPT='1',
                   DISTRIBUTION_DIGEST=dist.sha(path), MAPPO_ARTIFACT_DIGEST='pin',
                   LINUX_ASAR_DIGEST=self.files[dist.ASAR])
        with patch.dict(os.environ, env), patch.object(dist, 'build_identity', return_value=record['build']):
            for key in env:
                with patch.dict(os.environ, {key:'0'}), self.assertRaises(ValueError):
                    dist.verify(self.root, self.root, self.root / 'out')
            with patch.object(dist, 'build_identity', return_value={'source':'foreign'}), self.assertRaises(ValueError):
                dist.verify(self.root, self.root, self.root / 'out')
            with self.package.open('ab') as f:
                f.write(b'wrong')
            with self.assertRaisesRegex(ValueError, 'Wrong Windows archive'):
                dist.verify(self.root, self.root, self.root / 'out')

    def test_local_receipts_cannot_qualify_as_hosted(self):
        path = self.root / 'distribution.json'
        path.write_bytes(dist.json_bytes({'origin':'local'}))
        with patch.dict(os.environ, {'DISTRIBUTION_DIGEST':dist.sha(path)}):
            with self.assertRaisesRegex(ValueError, 'Expected hosted'):
                dist.verify(self.root, self.root, self.root / 'out')

    def test_runtime_inventory_replaces_only_verified_ffmpeg(self):
        def digest(data):
            return hashlib.sha256(data).hexdigest()
        stock = self.root / 'stock.zip'
        media = self.root / 'media.zip'
        with zipfile.ZipFile(stock, 'w') as z:
            z.writestr('ffmpeg.dll', b'original')
            z.writestr('other.dll', b'unchanged')
        with zipfile.ZipFile(media, 'w') as z:
            z.writestr('ffmpeg.dll', b'updated')
        pin = dict(member='ffmpeg.dll', stockSha256=digest(b'original'), bytes=7,
                   sha256=dist.sha(media), librarySha256=digest(b'updated'))
        with patch.object(dist, 'FFMPEG', pin):
            self.assertEqual(dist.runtime_inventory(stock, media),
                             {'ffmpeg.dll': digest(b'updated'), 'other.dll': digest(b'unchanged')})
            for field, value in [('stockSha256', 'wrong'), ('sha256', 'wrong'),
                                 ('bytes', 8), ('librarySha256', 'wrong')]:
                with self.subTest(field=field), patch.dict(pin, {field:value}), self.assertRaises(ValueError):
                    dist.runtime_inventory(stock, media)
            with zipfile.ZipFile(media, 'a') as z:
                z.writestr('extra.dll', b'unreviewed')
            with patch.dict(pin, {'sha256':dist.sha(media)}), self.assertRaisesRegex(ValueError, 'layout'):
                dist.runtime_inventory(stock, media)
            media.unlink()
            with self.assertRaises(ValueError):
                dist.runtime_inventory(stock, media)

    def test_reject_extra_sidecar_and_modified_runtime(self):
        identity = {'signed':False, 'editor':{'filename':'editor.html','sha256':'a'*64},
                    'electron':dist.MEDIA['version'], 'ffmpeg':dist.FFMPEG}
        runtime = {'LICENSE':'c'*64, 'ffmpeg.dll':dist.FFMPEG['librarySha256']}
        files = {**self.files, **runtime, 'resources/editor.html':'a'*64,
                 'START-HERE.txt':dist.sha(dist.GUIDE),
                 'MAP-USAGE.txt':dist.sha(dist.USAGE),
                 'DXC-ThirdPartyNotices.txt':dist.sha(dist.DXC_NOTICES),
                 'THIRD-PARTY-NOTICES.txt':dist.sha(dist.NOTICES)}
        dist.verify_layout(files, identity, runtime)
        for wrong in (None, {**dist.FFMPEG, 'sha256':'changed'}):
            with self.assertRaisesRegex(ValueError, 'FFmpeg identity'):
                dist.verify_layout(files, {**identity, 'ffmpeg':wrong}, runtime)
        reverted = {'ffmpeg.dll':dist.FFMPEG['stockSha256']}
        with self.assertRaisesRegex(ValueError, 'runtime FFmpeg'):
            dist.verify_layout({**files, **reverted}, identity, {**runtime, **reverted})
        with self.assertRaisesRegex(ValueError, 'unsigned'):
            dist.verify_layout(files, {**identity,'signed':True}, runtime)
        for name in ('ffmpeg.dll', 'START-HERE.txt', 'MAP-USAGE.txt', 'THIRD-PARTY-NOTICES.txt', 'DXC-ThirdPartyNotices.txt', 'LICENSE'):
            with self.subTest(missing=name), self.assertRaises(ValueError):
                dist.verify_layout({n:v for n,v in files.items() if n!=name}, identity, runtime)
        for change in [reverted, {'profile.json':'bad'}, {'BUILD.json':'bad'}, {'resources/driver.cjs':'bad'},
                       {'LICENSE':'bad'}, {'resources/editor.html':'bad'}, {'START-HERE.txt':'bad'},
                       {'DXC-ThirdPartyNotices.txt':dist.sha(dist.NOTICES)},
                       {'MAP-USAGE.txt':dist.sha(dist.NOTICES)}, {'THIRD-PARTY-NOTICES.txt':'bad'}]:
            with self.assertRaises(ValueError):
                dist.verify_layout({**files, **change}, identity, runtime)

    def test_no_windows_evidence_on_wrong_host(self):
        with patch.dict(os.environ, {'RUNNER_ENVIRONMENT':'self-hosted'}), self.assertRaises(ValueError):
            windows.run(self.root, self.root, self.root)


class QualificationIdentity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = Path(__file__).resolve().parents[2]
        sys.path.insert(0, str(cls.root / 'desktop/tests/qualification'))
        import compare
        cls.reader = compare

    def test_exact_current_identity(self):
        editor = self.reader.current_editor()
        self.reader.check_editor(editor, False)
        for key in ('milestone', 'sha256', 'bytes', 'receiptSha256', 'scriptSha256', 'filename'):
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, 'Wrong candidate editor'):
                self.reader.check_editor({**editor, key: None}, False)

    def test_historical_bytes_cannot_use_current_or_altered_identity(self):
        editor = json.loads((self.root / 'tests/rst09/reference.json').read_bytes())
        self.reader.check_editor(editor, True)
        for changed in (self.reader.current_editor(), {**editor, 'bytes': 0},
                        {**editor, 'sha256': '0' * 64}, {'milestone': 'RST-09'}):
            with self.assertRaisesRegex(ValueError, 'Wrong historical editor'):
                self.reader.check_editor(changed, True)


if __name__ == '__main__':
    unittest.main()
