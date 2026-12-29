"""Exercise rejection paths without downloading runtime files or invoking Git."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile
import media_source as media


class PairTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        directory = Path(root.name)
        self.src = directory / media.NAME
        self.src.write_bytes(b'companion fixture')
        self.win = directory / 'app.zip'
        self.receipt = directory / 'distribution.json'
        self.files = {'ffmpeg.dll': b'library', 'DXC-ThirdPartyNotices.txt': b'attribution',
                      'THIRD-PARTY-NOTICES.txt': (media.HERE.parents[2] / 'THIRD-PARTY-NOTICES.txt').read_bytes()}
        self.enterContext(patch.multiple(media, SOURCE=media.file_sha(self.src),
                                         DLL=media.sha(b'library'), DXC=media.sha(b'attribution')))

    def package(self, version=media.VERSION):
        with zipfile.ZipFile(self.win, 'w') as archive:
            for name in sorted(self.files):
                archive.writestr('MappoStudio-win32-x64/' + name, self.files[name])
        self.receipt.write_text(json.dumps({
            'build': dict(electron=version, platform='win32-x64', source='fixture'),
            'zipSha256': media.file_sha(self.win),
            'files': {name: media.sha(data) for name, data in self.files.items()}}))

    def verify(self):
        return media.verify(self.src, self.win, self.receipt)

    def test_release_pair(self):
        self.package()
        self.assertEqual(self.verify()['revision'], 'fixture')
        self.win.write_bytes(b'other application')
        with self.assertRaisesRegex(ValueError, 'Windows ZIP'):
            self.verify()

    def test_recomputed_receipt_cannot_authorize_substitutions(self):
        for name in self.files:
            with self.subTest(name=name), patch.dict(self.files, {name: b'substitution'}):
                self.package()
                with self.assertRaisesRegex(ValueError, 'Wrong'):
                    self.verify()

    def test_unreviewed_inputs_stop_before_patch_or_output(self):
        with patch.object(media, 'patch') as apply:
            with self.assertRaisesRegex(ValueError, 'Unreviewed media'):
                media.build(self.src, self.win)
            apply.assert_not_called()
        self.assertFalse(self.win.exists())

    def test_mismatch_and_absence(self):
        self.package('new-version')
        with self.assertRaisesRegex(ValueError, 'runtime'):
            self.verify()
        self.package()
        self.src.write_bytes(b'changed')
        with self.assertRaisesRegex(ValueError, 'source archive'):
            self.verify()
        self.src.unlink()
        with self.assertRaisesRegex(ValueError, 'regular file'):
            self.verify()


if __name__ == '__main__':
    unittest.main()
