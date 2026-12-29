# FFmpeg distribution review for Windows x64

**Public release remains open.** The local RST-16 package contains Electron's shared library and the license text. The source revision and patch sequence are traceable. The [RST-16C source companion](ffmpeg/README.md) is ready for local verification. Public delivery, a Windows rebuild and replacement test, and codec review remain open. This review covers Electron 45.8.2 for Windows x64 only.

## Files examined

The [pinned Electron archive](../runtime.cjs) and the local RST-16 Windows ZIP contain byte-identical copies of both files below. The packaged executable's PE delay-import table lists 45 functions from `ffmpeg.dll`. Shipping the DLL matters even if no map tool uses audio or video.

| File | SHA-256 |
| --- | --- |
| `ffmpeg.dll` (3,098,112 bytes) | `267cb4e0f138e1461555f44030ee9a175fde05638ed9e106ca912bc3e4de4ad1` |
| `LICENSES.chromium.html` | `438eec3367c72097014af514ec0b7ddb3c8cc0830f7f699ab396931ed96ee888` |

## Matching the source

1. [Electron v45.8.2](https://github.com/electron/electron/releases/tag/v45.8.2) pins [Chromium 156.0.8078.159](https://raw.githubusercontent.com/electron/electron/v45.8.2/DEPS). Chromium's [DEPS](https://raw.githubusercontent.com/chromium/chromium/156.0.8078.159/DEPS) pins the [FFmpeg fork at 9db86ce5b5b454dfc96c435f9f0723012980c37f](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/9db86ce5b5b454dfc96c435f9f0723012980c37f/). The last upstream merge in `README.chromium` alone omits Chromium's changes.
2. Electron's [patch configuration](https://raw.githubusercontent.com/electron/electron/v45.8.2/patches/config.json) targets `src/third_party/ffmpeg`. All nine [listed patches](https://raw.githubusercontent.com/electron/electron/v45.8.2/patches/ffmpeg/.patches) applied cleanly in order to temporary copies of the six affected files at that revision. The first changes macOS linking. The other eight change codec or container handling. Preserve the complete ordered series.
3. Electron's [release arguments](https://raw.githubusercontent.com/electron/electron/v45.8.2/build/args/release.gn) set `is_component_ffmpeg = true`. Its [shared arguments](https://raw.githubusercontent.com/electron/electron/v45.8.2/build/args/all.gn) select `ffmpeg_branding = "Chrome"` and `proprietary_codecs = true`. The pinned [Windows Chrome x64 configuration](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/9db86ce5b5b454dfc96c435f9f0723012980c37f/chromium/config/Chrome/win/x64/config.h) declares LGPL 2.1 or later and disables GPL, version 3 and nonfree options. The [decoder list](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/9db86ce5b5b454dfc96c435f9f0723012980c37f/chromium/config/Chrome/win/x64/libavcodec/codec_list.c) includes H.264, AAC, FLAC, MP3, Vorbis, PCM variants and libopus.

These are tagged build inputs. The review did not rebuild the DLL or verify an upstream build attestation. The broader license alternatives printed in the credits describe multiple possible configurations.

## Evidence required before distribution

Use [LGPL 2.1 §§0–2, 4 and 6](https://opensource.org/license/lgpl-2-1) and [FFmpeg's compliance guidance](https://ffmpeg.org/legal.html) when reviewing the final delivery.

- **Library source (§4).** RST-16C provides a local source archive containing the patched fork, change notices and dates, license and attribution files, interfaces, configuration, required modules and build and installation scripts. It includes the relevant [GN build inputs](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/9db86ce5b5b454dfc96c435f9f0723012980c37f/BUILD.gn) and libopus. BUILD.txt covers toolchain and reconstruction steps. Verify the archive against the shipped DLL, retain its digest and supply it alongside the binary or provide equivalent access from the same download location. Test retrieval as a customer. Upstream links alone leave this step open.
- **Shared library (§6b).** On a clean Windows install, test an interface-compatible modified DLL built from that source. Exercise a path that actually loads it and record the loaded module and result. Check that runtime controls permit replacement. The packaging hash check verifies the release input only.
- **Notices and customer terms (§6).** Retain the full credits and prominent [FFmpeg notice](../../THIRD-PARTY-NOTICES.txt), including a working source location once arranged. Check any in-app copyright display for library credit and license directions. Confirm the final terms permit modification for the customer's own use and reverse engineering to debug such modifications.
- **Codec rights.** Obtain a documented review of applicable patent and other distribution rights for H.264 and AAC in the intended markets. The LGPL and the proprietary-codec build flag cannot establish those rights. If the codec set changes, repeat this review and the compatibility checks for the replacement binary.

Repeat the source and binary comparison on each runtime upgrade. Keep the release evidence with the exact build it covers.
