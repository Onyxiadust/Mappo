# RFX-01 · Firefox reload during world reset

The old camera started a fresh worker on each map replacement. Firefox could crash when reloading immediately after installing Plateaus and calling the public world reset. The trace showed a worker starting just before navigation with another still finishing. This reproduction identifies the trigger. It does not identify the browser's native fault.

The live editor now passes the existing renderer to its successor. The worker processes a release message in order, drops the previous scene, shadow cache and drawing target, then acknowledges the release. The new scene waits for this boundary. The old handler closes late bitmaps, including replies with reused restore IDs. A second replacement can inherit the same pending release. Worker failure, final disposal and the existing local drawing fallback stay separate. The map content, file format, exit warning and render quality are unchanged.

## Local checks

For the original checkpoint use the extracted RFX-01 Source directory. Use Node 24.24.0, Playwright 1.62.1 and its Chromium browser. CHROMIUM can point to the local Chromium executable. The browser test accepts reload prompts in disposable offline pages.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RFX-01.html
pin=$(node -p 'require("./tests/rfx01/reference.json").sha256')
node --expose-internals tests/rfx01/handoff.cjs "$app"
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
node tests/rfx01/reload.cjs "$app" chromium
```

For the [current verified preview](../rst17/README.md), run the following from the maintained source root after building and verifying it.

```sh
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
node --expose-internals tests/rfx01/handoff.cjs "$app" --current
node tests/rfx01/reload.cjs "$app" chromium --current
```

The browser check starts from High Pass and loads Plateaus through Generation Studio. At 1280 × 800 and 3440 × 1440 it resets the world and accepts reload immediately. At 1440 × 900 it stays on the page, verifies the worker finishes the correct map and accepts a second reload. It checks one camera worker, the warning, the initial map after reloading and the absence of page errors. Keep the immediate navigation cases separate from the existing settled camera checks.

The building label investigation is diagnostic. Its timings describe the tested browser and machine. No changes to the label editor are part of this fix.
