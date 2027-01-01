# MappoStudio desktop development

See [RST-12 Windows qualification](../tests/rst12/README.md) for the new desktop report, lock handling, automated checks and hands-on test plan.

Build the offline editor once from the repository root. The browser opens the resulting HTML directly. The desktop app serves the identical bytes through its isolated local protocol and adds [recent maps, previous copies, recovery and native file dialogs](../tests/rst09/README.md). See [Windows usage and recovery](START-HERE.txt).

## Build locally

Use Linux x64 with Node 24.24.0 and npm 11.21.3. Keep the wrapper's dependencies in this directory. Place the official [Electron 45.8.2 x64 archives](https://github.com/electron/electron/releases/tag/v45.8.2) for the desired platforms in desktop/archives. Use both `electron-v45.8.2-PLATFORM-x64.zip` and `ffmpeg-v45.8.2-PLATFORM-x64.zip`, where PLATFORM is `linux` or `win32`. The packager checks each archive independently. It replaces the verified original FFmpeg library with the pinned Chromium configuration and verifies the result. A missing or mismatched input stops packaging. See the [FFmpeg pins](packaging/ffmpeg.json). Each target needs a fresh output directory.

```sh
npm run build:preview
npm run verify:preview
npm --prefix desktop ci --ignore-scripts --no-fund --no-audit
npm --prefix desktop run identity
MAPPO_RUNTIME_ARCHIVES="$PWD/desktop/archives" npm --prefix desktop test
node desktop/packaging/package.cjs linux artifacts/preview desktop/archives desktop/out
node desktop/packaging/package.cjs win32 artifacts/preview desktop/archives desktop/out
cmp desktop/out/MappoStudio-linux-x64/resources/app.asar desktop/out/MappoStudio-win32-x64/resources/app.asar
```

Recheck a packaged folder with `node desktop/packaging/verify.cjs desktop/out/MappoStudio-win32-x64 win32`. An unsigned Windows build requires separate Windows testing. These commands perform no upload or release.

## Editor identity

The existing [preview selector](../tests/current-preview.json) and its reviewed reference supply the milestone, filename, size and HTML digest. The [native version module](../src/native/version.js) supplies the product, version and schema. The desktop package version identifies the wrapper independently. The original profile, session partition and Windows app ID remain stable for recovery.

For a new editor, follow the [preview guide](../tests/rco08/README.md). Review the verified receipt and inline script digests before updating [desktop pins](packaging/pins.json). Packaging checks the receipt, the source and tooling it names, the HTML and the single allowed inline script. Forge records the identity in the packaged manifest. Runtime checks use that manifest without reading a checkout. The verifier compares the packaged identity and resources against the selected editor. Never refresh pins automatically to resolve a mismatch.

## Local runtime checks

Chromium is the sole standalone browser target. The packaged application is tested on Electron itself. Keep its normal JavaScript build and exact security policy. The optional ROX WebAssembly experiment and separate Tauri lab are outside the desktop package.

Use a freshly extracted Linux Electron runtime with its original default_app.asar, a separate test output folder and the Playwright version from the locked native browser dependencies available to Node. Install its matching Chromium headless shell. Use the default managed executable or set CHROMIUM to that matching binary. Run from the repository root with RUNTIME pointing to the extracted host. The smoke driver copies the editor into that host and exercises the actual packaged app archive with simulated dialogs.

```sh
pack=desktop/out/MappoStudio-linux-x64
node desktop/packaging/runtime.cjs linux desktop/archives install-ffmpeg "$RUNTIME"
python3 desktop/tests/boot.py "$pack/MappoStudio"
bash desktop/tests/smoke.sh "$RUNTIME" "$pack" artifacts/desktop-smoke
bash desktop/tests/guard.sh "$RUNTIME" "$pack" artifacts/desktop-smoke
html=$(node scripts/development/current-preview.cjs filename)
node desktop/tests/roundtrip.cjs "artifacts/preview/$html" artifacts/desktop-smoke/common chromium
```

Use both pairs of archives for a full runtime replay. With only one platform, also set MAPPO_RUNTIME_PLATFORM to linux or win32 for the matching archive tests. The boot probe requires Python with psutil. The upgrade driver uses separate historical fixtures. Keep profiles, archives, installed packages and build outputs outside Git.

For [RST-15](../tests/rst14c/README.md), the Linux and Windows drivers run `labelGuard` followed by `cleanRestart` on the same disposable profile. This exercises close with a focused label, keyboard Save, Undo before and after a checkpoint, and a restart without a stale recovery prompt. Keep the recovery files between the two launches. The driver waits for the renderer's close decision with a six-second timeout and requires exactly one prompt. Missing scenarios or unknown modes fail verification.

### Unsaved work on Close and Quit

The desktop host cancels the initial close request and checks the verified editor's existing cancelable `beforeunload` listeners before Chromium starts its native unload timer. Repeated requests share one check. An unavailable editor, an invalid response or a 15-second timeout leaves the window open. The user can retry. A response from an earlier request or a replaced renderer cannot authorize a close.

Clean documents follow the normal window close path. A protected edit or Studio draft opens one dialog with **Stay** as the default and cancel action. Only **Discard and leave** can close a protected document directly. Active file operations and downloads still block closing. Forced termination by the operating system can still lose unsaved changes.

The headless Linux `guard.sh` test delays the renderer by 850 ms on both Quit and window Close. It verifies that Stay preserves the applied edit and the open Studio draft, then checks crash recovery. The separate smoke driver checks explicit discard and a clean close without a prompt.

## Draft CI

Royal Restoration reuses the same sealed preview for direct browser suites and the Linux Electron worker. The desktop worker checks the exact commit, run, producer attempt, toolchain, inputs and artifact before installing the pinned tools. It uses isolated profiles and publishes only desktop.json with the verified identity, dependency digest, application archive hash, FFmpeg identity and test totals. No profile, map or executable is uploaded by this worker.

| Push range | Linux Electron | Existing coverage |
| --- | --- | --- |
| Only reviewed documentation or diagnostic tools | No | Native fast baseline |
| Only desktop lifecycle or listed test drivers, optionally with documentation | Yes | Native fast baseline and shared preview verification |
| Reviewed editor change | Yes | Existing paired preview suites |
| Native source, mixed desktop and editor changes, unclassified files, missing comparison or batch markers | Yes | Existing conservative route, including full preview coverage |

Desktop file access, packaging, IPC and security changes stay on the complete route. Security Sentinel checks both lockfiles for high and critical advisories on each draft push. Dependency audit failures block that check. The desktop lock policy also requires exact versions, registry URLs, SHA-512 integrity and no install hooks. Update audited runtime archive pins alongside an Electron upgrade.

Run the routing and evidence checks with `node --test tests/rf02/*.test.mjs`. For a workflow replay, restore the exact preview through scripts/development/preview-evidence.mjs, install the dependencies described above and run `bash desktop/ci/linux.sh desktop/archives artifacts/desktop-run` from the root with the workflow identity and producer outputs. The output directory must be fresh. Linux evidence does not certify Windows, a release, or a full hosted qualification.

## Windows test distribution

Full restoration plans also build the Windows x64 package twice on Linux. Both builds use the shared preview. Distribution checks compare every file and the ZIP bytes, verify the runtime binaries and notices against the two pinned upstream downloads, and reopen the extracted package to check its ASAR, executable and fuses. The unsigned customer ZIP contains the guide, [commercial map usage terms](MAP-USAGE.txt) and third-party notices. The [asset record](packaging/licensing/provenance.md) and [Steam survey draft](packaging/licensing/steam-content-survey.md) stay outside the ZIP. Source identifiers, per-file digests, build counts and ZIP checksums stay in the separate distribution receipt.

The Windows worker checks the receipt digest, source, preview, run, producer attempt and Linux application archive hash before starting the EXE. It looks for the expected responsive window, launches a second instance, checks the first survives, closes it and opens it again. A separate Electron test host with the packaged FFmpeg configuration exercises the packaged ASAR with simulated dialogs. This driver has no entry point in the packaged product. It uses a disposable Windows profile and a separate folder for test maps. Only run it on a clean hosted Windows runner. Both Linux and Windows must reopen the saved copy in a fresh process.

The Willowmere fixture is an unedited Schema 12 export from the RST-04 desktop wrapper using RL-17. Its SHA-256 is checked before testing. Saving a copy must retain the entire archive except savedAt. Schema 11 and 13 variants must leave the project and save destination intact. This is a compatibility test, with no migration or schema change.

From the repository root run the following local controls.

```sh
node --test tests/rf02/*.test.mjs tests/rf03/*.test.mjs
python3 -B tests/rf03/distribution_test.py
```

For the complete packaging replay, use a clean checkout, Python 3.11 or later, the verified restored editor and the workflow environment. Install desktop dependencies as above and supply both pinned Windows archives in desktop/archives. Run `python3 -B desktop/packaging/distribution.py desktop/archives artifacts/windows` with a fresh output directory. Reproducibility is checked within the same toolchain.

## Release decision

The one-day Windows input artifact is a draft test build. The Windows evidence contains the matching archive checksum, run and producer. Match these to the same candidate's Linux evidence, Security Sentinel and completed native qualification. A failed or absent check leaves the candidate unqualified. Before distribution, test installation, upgrade, native file dialogs, write conflicts, scaling and recovery on a supported Windows PC. Preserve a previous build and project backups. Roll back by closing the app and opening a map copy in the previous build. The Windows distribution stays unsigned. Steam upload and public release require separate owner decisions. These jobs have read-only repository permissions and perform no publishing.

## Local Windows distribution

The approved distribution model is unsigned Windows x64. The desktop wrapper has its own version and original multi-size map icon. The window title uses the product name. The desktop report identifies the wrapper separately from the sealed editor. Keep the existing application ID and recovery locations stable.

Use a clean committed checkout with the verified preview, pinned runtime and FFmpeg archives and desktop dependencies described above. Choose a fresh output path. From the repository root run

```sh
node --test desktop/packaging/branding/windows.test.cjs desktop/packaging/licensing/*.test.cjs
python3 -B tests/rf03/distribution_test.py
python3 -B desktop/packaging/distribution.py --local desktop/archives desktop/out/windows
```

The packager creates the ZIP twice, compares every member and both ZIP digests, then verifies the extracted application. It checks the exact application manifest, resources, ten icon sizes, version, empty certificate directory, Electron fuses, archive integrity, runtime files, customer guide and [licensing inventory](packaging/licensing/README.md). Keep `distribution.json` with the source checkpoint. Only the ZIP contains the application. A local receipt cannot qualify a hosted run.

The desktop package can be tested privately while rights review is open. Public distribution requires resolving the inventory's open items and completing the deferred hands-on Windows checks. Roll back by keeping a copy of each project and the previous application folder, closing the new build and reopening a copy with the previous version. Preserve the profile and backups.

## Chromium FFmpeg source companion

Keep the reviewed [Chromium FFmpeg source companion](packaging/licensing/ffmpeg/README.md) with the Windows distribution. Run the pair verification after package checks and against retrieved copies before public delivery. The Windows ZIP includes the [compiler notices](DXC-ThirdPartyNotices.txt), the source filename, and the confirmed application copyright. The [distribution terms draft](packaging/licensing/terms-review.md) stays in the private source handoff. The editor and file format are unchanged.

The previous RST-16C stock package, its receipt and its source archive form a separate rollback set. Restore the complete set together. The newer Windows package uses `MappoStudio-FFmpeg-45.8.2-win32-x64-chromium-source.zip`. A receipt or companion from the stock configuration cannot qualify this build.
