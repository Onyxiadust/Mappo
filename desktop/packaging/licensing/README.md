# RST-16 distribution inventory and rights review

**Local distribution candidate only.** The package checks verify file identity. Public commercial clearance remains open. This review covers the Windows x64 application and the Linux verification build. It excludes store art, trailers, music, user imports and other files supplied separately.

## What reaches customers

| Material | Evidence and handling |
| --- | --- |
| Electron 45.8.2 | The original Electron MIT notice is in `LICENSE`. The packaged executable receives application resources and fuse changes. The runtime archive digests in [runtime.cjs](../runtime.cjs) identify the upstream inputs. |
| Chromium and embedded runtime components | Preserve `LICENSES.chromium.html` byte for byte. The Windows file has 503 product entries and Linux has 501. Entries include Node.js, V8, ICU, SwiftShader, Vulkan Loader Components, DirectX Shader Compiler and FFmpeg. An entry can cover multiple platforms or alternative licenses. Counts describe notices, not independent linked binaries. |
| FFmpeg | The runtime includes a separate `ffmpeg.dll` on Windows and `libffmpeg.so` on Linux. [audit.cjs](audit.cjs) compares their SHA-256 digests and both notice files with the reviewed upstream files. The FFmpeg entry contains the LGPL 2.1 text. |
| Windows graphics support | The runtime also supplies `d3dcompiler_47.dll`, `dxcompiler.dll`, `vk_swiftshader.dll` and `vulkan-1.dll`. The DirectX Shader Compiler entry alone does not establish distribution rights to every Microsoft DLL. |
| Application and editor | [verify.cjs](../verify.cjs) checks the allowed files inside the ASAR, excludes development packages, and checks the offline editor. [THIRD-PARTY-NOTICES.txt](../../THIRD-PARTY-NOTICES.txt) locates the full notices outside the ASAR. |
| Artwork and maps | [assets.json](assets.json) records the exact decoded payloads in the editor. The four project streams retain their gzip encoding for hashing. The project checks decompress and inspect them. |
| Fonts | The editor requests system fonts, including Georgia, Times New Roman and generic families. The reviewed editor contains no embedded font file. The audit checks for common font declarations and changes to long encoded payloads. |
| Windows icon | The original folded-map artwork was created for this candidate using vector geometry. No stock artwork or fonts were used. The packaged icon input is `desktop/packaging/branding/MappoStudio.ico.b64`. The branding verifier checks the icon independently of the editor. |

The development lock contains 128 package entries, all marked for development. Their declared license expressions are MIT (102), ISC (10), BlueOak-1.0.0 (9), Apache-2.0 (3), BSD-2-Clause (3), and (MIT OR CC0-1.0) (1). Forge, ASAR, fuses, resedit and the Electron npm package are build inputs. The separate Electron runtime does ship. The lock fingerprint covers every package path, version, declared license and integrity hash. See [the lock](../../package-lock.json) for individual rows.

## Asset trace

The High Pass map comes from `src/consolidation/elevation/examples/high-pass.js`. Willowmere, Cairnwick, Stonefall Crossing and Saltwind Bay each have a WebP thumbnail and archived map in `src/consolidation/elevation/examples/catalogue.js`. All five maps contain a single palette library called The Wild Kingdom, with author MappoStudio, an empty license field and an empty resources array. The solid fill recipes appear in `src/native/wild-country.js`. The terrain, roads and decoration artwork also use drawing code in `src/consolidation/landscape/` and `src/consolidation/decorations/art/`. File hashes and author fields alone cannot establish ownership.

## Open before public distribution

1. Record the owner's commercial-use rights and provenance for application code, graphics, examples, thumbnails and branding. Identify any additional contributor or imported asset terms. Do not infer a customer license for exported artwork from the blank palette field.
2. Identify the precise FFmpeg source revision, build configuration and patches for the pinned Electron distribution. Confirm the applicable codec, source and replacement terms. Prepare and test access to matching source before publishing. The runtime ZIP here contains binaries and notices. This project has no verified corresponding-source distribution yet. See [FFmpeg's compliance checklist](https://ffmpeg.org/legal.html).
3. Check applicable terms for the actual runtime binaries and resources, including Microsoft redistribution rights. The Chromium credits contain LGPL, GPL, MPL and Creative Commons texts. Identify selected alternatives, platform applicability and any remaining source or attribution obligations. Review any customer license and store copy against those findings.

## Recheck locally

Run from the repository root. The platform argument must match the package.

```sh
node desktop/ci/dependencies.cjs
node --test desktop/packaging/licensing/audit.test.cjs
node desktop/packaging/licensing/audit.cjs desktop/out/MappoStudio-win32-x64 win32
```

The ordinary package verifier also runs the inventory checks. On upgrades, independently verify the upstream runtime archive and inspect its notices, binaries and source obligations before revising the expected values. Review replacement assets against their original sources before changing the inventory. Preserve a record of the evidence and decision outside the customer package.
