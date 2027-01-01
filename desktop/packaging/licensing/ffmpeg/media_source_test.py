"""Exercise rejection paths without downloading runtime files or invoking Git."""
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
import zipfile
import media_source as media


class PairTests(unittest.TestCase):
    def setUp(self):
        root = tempfile.TemporaryDirectory()
        self.addCleanup(root.cleanup)
        directory = Path(root.name)
        self.src = directory / media.NAME
        dll = media.sha(b'library')
        current = dict(media.MEDIA, librarySha256=dll)
        self.enterContext(patch.object(media, 'MEDIA', current))
        with zipfile.ZipFile(self.src, 'w') as source:
            source.writestr('BUILD.txt', '\n'.join([current['filename'], current['sha256'], dll]))
            for name, data in self.profile().items():
                source.writestr(name, data)
        self.win = directory / 'app.zip'
        self.receipt = directory / 'distribution.json'
        self.files = {'ffmpeg.dll': b'library', 'DXC-ThirdPartyNotices.txt': b'attribution',
                      'THIRD-PARTY-NOTICES.txt': (media.HERE.parents[2] / 'THIRD-PARTY-NOTICES.txt').read_bytes()}
        self.enterContext(patch.multiple(media, SOURCE=media.file_sha(self.src),
                                         DXC=media.sha(b'attribution')))

    def package(self, version=media.VERSION, **overrides):
        source = dict(media.MEDIA)
        source.update(overrides)
        with zipfile.ZipFile(self.win, 'w') as archive:
            for name in sorted(self.files):
                archive.writestr('MappoStudio-win32-x64/' + name, self.files[name])
        self.receipt.write_text(json.dumps({
            'build': dict(electron=version, platform='win32-x64', source='fixture', ffmpeg=source),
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

    def test_stock_or_mismatched_receipt_rejected(self):
        for field, value in [('filename', 'electron-v45.8.2-win32-x64.zip'),
                             ('sha256', '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'),
                             ('member', 'libffmpeg.so'),
                             ('librarySha256', '267cb4e0f138e1461555f44030ee9a175fde05638ed9e106ca912bc3e4de4ad1')]:
            with self.subTest(field=field):
                self.package(**{field: value})
                with self.assertRaisesRegex(ValueError, 'FFmpeg archive identity'):
                    self.verify()
        self.package()
        receipt = json.loads(self.receipt.read_bytes())
        del receipt['build']['ffmpeg']
        self.receipt.write_text(json.dumps(receipt))
        with self.assertRaisesRegex(ValueError, 'FFmpeg archive identity'):
            self.verify()

    def profile(self):
        ff = media.FF + 'chromium/config/Chromium/win/x64/'
        codec = ff + 'libavcodec/codec_list.c'
        config = ff + 'config_components.h'
        args = 'src/electron/build/args/ffmpeg.gn'
        features = ['H264_DECODER', 'AAC_DECODER', 'H264_PARSER', 'AAC_PARSER', 'AAC_DEMUXER']
        decoders = 'flac mp3 vorbis pcm_alaw pcm_f32le pcm_mulaw pcm_s16be pcm_s16le ' \
                   'pcm_s24be pcm_s24le pcm_s32le pcm_u8 libopus'
        return {
            args: b'is_component_ffmpeg = true\nffmpeg_branding = "Chromium"\nproprietary_codecs = false',
            config: '\n'.join('#define CONFIG_' + f + ' 0' for f in features).encode(),
            codec: ''.join('&ff_' + c + '_decoder,' for c in decoders.split()).encode(),
        }

    def test_source_profile_rejects_chrome_or_proprietary_features(self):
        files = self.profile()
        args, config, codec = files.keys()
        z = Mock()
        z.read.side_effect = files.__getitem__
        media.check_configuration(z)
        for key, old, new in [(args, b'Chromium', b'Chrome'), (args, b'false', b'true'),
                              (config, b'AAC_DECODER 0', b'AAC_DECODER 1'),
                              (codec, b'pcm_u8', b'h264'), (codec, b'pcm_u8', b'aac')]:
            with self.subTest(new=new), patch.dict(files, {key: files[key].replace(old, new)}):
                with self.assertRaises(ValueError):
                    media.check_configuration(z)

    def test_regular_electron_dll_not_covered_by_source_record(self):
        with patch.dict(media.MEDIA, librarySha256=media.MEDIA['stockSha256']):
            self.package()
            with self.assertRaisesRegex(ValueError, 'instructions disagree with librarySha256'):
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
