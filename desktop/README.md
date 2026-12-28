# MappoStudio desktop development

Build the offline editor once from the repository root. The browser opens the resulting HTML directly. The desktop app serves the identical bytes through its isolated local protocol and adds native Open, Save and Save As. See [Windows usage and recovery](START-HERE.txt).

## Build locally

Use Linux x64 with Node 24.24.0 and npm 11.21.3. Keep the wrapper's dependencies in this directory. Place the official [Electron 45.8.2 x64 archives](https://github.com/electron/electron/releases/tag/v45.8.2) for the desired platforms in desktop/archives. The packager verifies the archive digest before use. Each target needs a fresh output directory.

```sh
npm run build:preview
npm run verify:preview
npm --prefix desktop ci --ignore-scripts --no-fund --no-audit
npm --prefix desktop run identity
npm --prefix desktop test
node desktop/packaging/package.cjs linux artifacts/preview desktop/archives desktop/out
node desktop/packaging/package.cjs win32 artifacts/preview desktop/archives desktop/out
cmp desktop/out/MappoStudio-linux-x64/resources/app.asar desktop/out/MappoStudio-win32-x64/resources/app.asar
```

Recheck a packaged folder with `node desktop/packaging/verify.cjs desktop/out/MappoStudio-win32-x64 win32`. An unsigned Windows build requires separate Windows testing. These commands perform no upload or release.

## Editor identity

The existing [preview selector](../tests/current-preview.json) and its reviewed reference supply the milestone, filename, size and HTML digest. The [native version module](../src/native/version.js) supplies the product, version and schema. The desktop package version identifies the wrapper independently. The original profile, session partition and Windows app ID remain stable for recovery.

For a new editor, follow the [preview guide](../tests/rco08/README.md). Review the verified receipt and inline script digests before updating [desktop pins](packaging/pins.json). Packaging checks the receipt, the source and tooling it names, the HTML and the single allowed inline script. Forge records the identity in the packaged manifest. Runtime checks use that manifest without reading a checkout. The verifier compares the packaged identity and resources against the selected editor. Never refresh pins automatically to resolve a mismatch.

## Local runtime checks

Use a disposable Linux Electron runtime with its original default_app.asar, a separate test output folder and Playwright 1.62.1 available to Node. Set CHROMIUM and FIREFOX to matching browser executables. Run from the repository root with RUNTIME pointing to the extracted host. The smoke driver copies the editor into that host and exercises the actual packaged app archive with simulated dialogs.

```sh
pack=desktop/out/MappoStudio-linux-x64
python3 desktop/tests/boot.py "$pack/MappoStudio"
bash desktop/tests/smoke.sh "$RUNTIME" "$pack" artifacts/desktop-smoke
bash desktop/tests/guard.sh "$RUNTIME" "$pack" artifacts/desktop-smoke
html=$(node scripts/development/current-preview.cjs filename)
node desktop/tests/roundtrip.cjs "artifacts/preview/$html" artifacts/desktop-smoke/common firefox
```

The boot probe requires Python with psutil. The upgrade driver uses separate historical fixtures. Keep profiles, archives, installed packages and build outputs outside Git.
