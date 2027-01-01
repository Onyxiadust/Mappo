# RST-17 · Chromium preview

RST-17 is the standalone development editor for MappoStudio 0.4.0-dev, API 0.75.0 and Schema 12. It uses one offline HTML file. The standard build runs JavaScript. The optional ROX experiment has a separate build and identity.

## Build identity

[The selector](../current-preview.json) names the current milestone. [The resolver](../../scripts/development/current-preview.cjs) reads the corresponding pins for verification.

- [Editor reference](reference.json) records the HTML length and SHA-256, source ownership and reviewed declaration changes. The camera no longer uses a separate presenter or its wheel timing helper. The only removed top-level declaration is `nwWheelCadence`.
- [Native reference](native.json) pins the native preview, engine inventory and current interface with the historical renderer.
- [Desktop pins](../../desktop/packaging/pins.json) cover the editor receipt and inline script. [The identity check](../../desktop/packaging/identity.cjs) verifies these against the local sources.
- The archived [RST-14C editor](../rst14c/reference.json) and [native pins](../rst14c/native.json) retain the previous build identity. Its test scripts follow the current selector.

## Focused checks

Use Node 24.24.0 with the test dependencies from the [preview guide](../rco08/README.md). Run these commands from the source root in Bash. The browser checks use headless Chromium with offline contexts.

```sh
set -eu
npm run build:preview
npm run verify:preview
node desktop/packaging/identity.cjs
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
pin=$(node -p "require('./scripts/development/current-preview.cjs').currentPreview().reference.sha256")
out=$(mktemp -d)
node --expose-internals tests/rco06/zoom-key.cjs "$app" "$pin" "$out/zoom-key.json"
node tests/rst14c/studio.cjs chromium "$app"
node tests/rst14c/diagnostics.cjs "$app" chromium
node tests/rsc01/browser.cjs chromium "$app" --current
```

The [camera check](../rco06/zoom-key.cjs) compares exact pan pixels, fractional zoom phases, scale and scene isolation. The `zoom-chromium` suite in [the preview runner](../rco08/ci.sh) also covers first motion, settling, restoration priority and artwork.

The [Studio check](../rst14c/studio.cjs) runs the [documented town examples](../../docs/api/0.75.0/reference.md#current-town-presets) through [the mounted API](generation.cjs), then tests replacement consent, cancellation and Undo. The [diagnostics check](../rst14c/diagnostics.cjs) covers report identity, default attachment exclusions, historical incident recovery, malformed records and clearing. These checks share the existing `rst14c-browser-chromium` job with [the Use world and reopen check](../rsc01/browser.cjs).
