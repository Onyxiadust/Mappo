# FFmpeg source delivery for the Windows Chromium build

The Windows download and `MappoStudio-FFmpeg-45.8.2-win32-x64-chromium-source.zip` are a pair. Keep both available together. Include the source ZIP unmodified with the Steam depot alongside the application, or arrange equivalent download access at the same location and review the accompanying wording. Link directly to the source on any download page. Verify access from a fresh customer account before publication. The internal editor source archive is separate and stays private.

This companion is for the standalone Electron FFmpeg archive named in [ffmpeg.json](../../ffmpeg.json). The original RST-16C source ZIP identifies the stock DLL. Keep that old pair together for rollback. The Linux verification runtime has separate pins and is outside this Windows source pairing.

## Local replay

From the repository root, supply the reviewed `Evidence/media-inputs.zip` from the private source handoff. It contains unpatched source and upstream build inputs. There is no network, account or GitHub dependency during verification. Building uses Git and Python. Reproduction used Linux, Python 3.12.16 and zlib 1.4. A different compressor can change the ZIP digest. Preserve the verified archive when distributing.

```sh
tool=desktop/packaging/licensing/ffmpeg
python3 -B "$tool/media_source_test.py"
python3 -B "$tool/media_source.py" build ../Evidence/media-inputs.zip ffmpeg-output
python3 -B "$tool/media_source.py" verify \
  ffmpeg-output/MappoStudio-FFmpeg-45.8.2-win32-x64-chromium-source.zip \
  desktop/out/windows/MappoStudio-win32-x64.zip desktop/out/windows/distribution.json
```

Run the normal Windows package and receipt verification first. This additional check binds that exact ZIP to the reviewed library archive, DLL, Chromium configuration, source, DirectX notices and index. It rejects the stock DLL even if a fresh receipt is supplied. Repeat with both files retrieved from the delivery location. The check runs at packaging time only. It places no restriction on the customer's ability to use a compatible modified library.

## Source record

- Chromium FFmpeg [commit](https://chromium.googlesource.com/chromium/third_party/ffmpeg/+/9db86ce5b5b454dfc96c435f9f0723012980c37f/) matched Git tree `92494155280ad804b8f3da29425fb0b32b6c27e4`, including modes and all 11,114 files. The [Electron patch list](https://raw.githubusercontent.com/electron/electron/v45.8.2/patches/ffmpeg/.patches) supplied nine patches. Each applies in order. Reversing them recovers all six original files exactly.
- Chromium's [Opus directory](https://chromium.googlesource.com/chromium/src/+/156.0.8078.159/third_party/opus/) matched Git tree `4b02723565af08f67e76c7b55fc7d1ece1b3b1ba` with 715 files. The source package also includes the NASM assembly rules and notices.
- Electron v45.8.2 and Chromium 156.0.8078.159 supply the DEPS pins, GN configuration, Windows toolchain and export generation scripts, patch metadata and instructions. See [BUILD.txt](BUILD.txt). The archive contains the library trees and selected build environment files. Building still needs a synchronized Chromium and Electron checkout, profiles and Windows tools.
- Electron builds its separate archive with [ffmpeg.gn](https://github.com/electron/electron/blob/v45.8.2/build/args/ffmpeg.gn). The pinned inputs already include this profile and both codec configurations. BUILD.txt and SHA256SUMS changed relative to RST-16C. The verifier checks the Chromium profile, disabled H.264 and AAC features and 13 registered decoders. The shipped library and the 53 exported names generated from the configuration agree. Source changes, additional configuration and dates are recorded in the companion. SHA256SUMS covers all 12,352 files besides itself. These checks establish provenance and interface agreement. A Windows rebuild and replacement test remain outstanding.

## Pending Windows check

Keep RST-13 on hold. When Windows verification is authorized, build a modified, interface-compatible Chromium FFmpeg DLL in a clean checkout. Give it a distinct digest. Preserve the original application and run a separate copy with that DLL beside the executable. Record the exact path and digest of the library actually loaded during media use. A successful editor launch alone is insufficient. If no normal interaction loads it, exercise an isolated Electron media fixture and report that narrower result separately. Record the Windows version, command, operation and result. Restore the original copy and compare hashes. Also test a normal editor launch, media behavior and map export with the unmodified candidate.

For each upgrade, repeat both source tree comparisons, review all upstream license files and patch changes, export and compare the Windows symbols, and review the release inputs before changing the two pins. Retain both original and derivative archives.
