# RW-10 · Full detail after camera movement

For the [current editor](../rst17/README.md), run `bash tests/rco08/ci.sh zoom-chromium`. It runs first movement, settling, priority and artwork directly on the selected preview. The latter three standalone commands take `--current`. The archived examples below require their original source and matching HTML files.

When a pan or zoom ends in the live Artistic relief editor, MappoStudio first tries the existing camera caches. If a fresh drawing is necessary, the motion artwork stays visible while [restore.js](../../src/consolidation/camera/travel/restore.js) prepares the new view. Moving again invalidates the old request. Only the current scene and camera can publish a finished image. The regular presentation path handles cropping, labels, overlays and picking. No redraw or motion buffer is saved with the project.

The [map worker](../../src/consolidation/camera/travel/worker.js) uses the native full-detail renderer. The latest camera request takes priority over the next overview tile. An in-flight paint can finish, but its obsolete bitmap is closed. The first request can wait behind a busy tile. Restored views have their own in-memory cache of up to four images with a combined target of 12 million pixels. One larger view of up to 16.6 million pixels can occupy the cache alone. Scene and appearance changes dispose of these images. The 8192-pixel overview and the RW-09 movement cache keep their existing limits.

A small clip test compares the browser's canvas implementations. When they differ, as on the tested Chromium version, a detached document canvas preserves the editor's edge smoothing. It lets the browser process events before drawing and before publication. Where supported, pending input can interrupt a draw between layers and objects. A long pass can still delay input on this path. Drawing failures, a 15-second timeout, unavailable workers or oversized surfaces use the original direct drawing path. The editor still needs time to draw a new detailed view. Repeated exact views can skip that work.

## Reproduce

To recreate this historical checkpoint, use the RW-10 source package. [RW-11](../rw11/README.md) covers camera priority. The current test runner accepts `--rw10` with the RW-10 editor and its original RW-09 reference.

Use Node 24.24.0 and the [offline preview environment](../rco08/README.md). Run from the source root. Use fresh output paths. PREVIOUS points to the verified RW-09 editor and REFERENCES to the directory of RCO-08 zoom baseline reports. The historical files are comparison inputs only.

```sh
set -eu
npm run build:preview
npm run verify:preview
npm run pack:preview -- ../fresh-preview
(cd ../fresh-preview && npm run build:preview && npm run verify:preview)
app=artifacts/preview/MappoStudio-RW-10.html
cmp "$app" "../fresh-preview/$app"
cmp artifacts/preview/receipt.json ../fresh-preview/artifacts/preview/receipt.json
pin=$(node -p 'require("./tests/rw10/reference.json").sha256')
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
out=../redraw-results
mkdir "$out"
node --expose-internals tests/rw06/geometry.cjs "$app" "$pin" "$out/geometry.json"
python3 -Bu tests/rw10/settle.py "chromium" "$PREVIOUS" "$out/previous-chromium.json" --baseline
python3 -Bu tests/rw10/settle.py "chromium" "$app" "$out/settle-chromium.json" --reference "$out/previous-chromium.json"
python3 -Bu tests/rw09/first-motion.py "chromium" "$app" "$out/first-chromium.json"
python3 -Bu tests/rw02/zoom.py "chromium" "$app" "$pin" "$out/zoom-chromium.json" --reference "$REFERENCES/baseline-chromium.json"
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-idle.json" --blocked
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-chromium.json"
python3 -Bu tests/rw05/pan.py chromium "$app" "$out/pan-chromium.json"
python3 -Bu tests/rw05/layers.py chromium "$app" "$out/layers-chromium"
python3 -Bu tests/rw06/loaded.py chromium "$app" "$out/loaded-chromium"
```

In the source handoff, Evidence/browser includes the two previous-editor reports and the zoom baselines. Use those as references on matching browser versions. The editor builds without historical HTML. See the preview guide for full-checkout tests that require archived references.

The pan, layer and contour tests also wait for the editor to finish the detail pass before reading pixels. The Node tests exercise the compiled camera with a controlled clock, late replies, eviction, disposal, timeouts and worker errors. The browser check uses real wheel input and middle-button drags on High Pass and saved Fernford at 3840 × 1440 and 1536 × 838. It compares four complete RGBA frame digests per case against RW-09 on the same browser, checks selection on Fernford, verifies unchanged project data and interrupts a wide High Pass zoom. The interruption must discard a pending result, apply only the final view and reproduce the previous image on return.

The interruption time starts at delivery of the second wheel event and ends when the editor reports movement again. It excludes any delay before browser dispatch. The finished time includes gesture settling and full-detail rendering. Both are observations under local load. Neither measures physical display latency.
