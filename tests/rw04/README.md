# RW-04 · Startup and map precaching

The offline editor opens with a compass and a status message. The initial screen hides the unfinished editor while preserving the layout measurements needed by the map canvas. High Pass opens with the sample toolbar hidden. Use **Settings → Show High Pass tour** on that map to access the tour, contour controls and ground readout.

## How startup works

- `src/consolidation/editor/startup/screen.js` provides the first visible element, its inline artwork and reduced motion styling. The existing compiler passes the static element to the standalone document template. The editor continues to use one script and works offline.
- `src/consolidation/elevation/editor/mount.js` lets the loading screen paint, mounts the editor and reveals the map when the first navigation image is reusable. Once the map has been drawn, a suspended frame callback or unavailable preview canvas cannot hold the screen indefinitely. The safety timeout for this last step is 2.5 seconds.
- `src/consolidation/camera/travel/presentation.js` and `pyramid.js` prepare a whole-map fallback, the detailed initial view and a padded image for the first camera movement. The larger overview and tiles continue in the background up to 8192 pixels on the long edge. High Pass uses 8192 × 6345. When a cache worker cannot start, the browser schedules the work in idle time. The cache is in memory. This change adds no saved map fields.

## Reproduce the checks

Follow the [clean build instructions and browser prerequisites](../rco08/README.md). With the preview built, run from the maintained source root.

```sh
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
pin=$(node -p 'require("./scripts/development/current-preview.cjs").currentPreview().reference.sha256')
python3 -Bu tests/rw04/startup.py chromium "$app" chromium-worker.json
python3 -Bu tests/rw04/startup.py chromium "$app" chromium-idle.json --blocked
python3 -B tests/rw04/evidence.py "$app" "$pin" chromium-worker.json chromium-idle.json
```

The test checks screen coverage, the absence of visible legacy controls, the first visible map, overview readiness and the tour toggle. The blocked run denies only the map cache worker. The final command rejects missing or repeated paths, unverified editor or script bytes, browser version differences, a missing worker start, and a failed idle fallback. Use fresh, distinct report files for each run. The [river](../rw03/README.md) and [zoom](../rw02/README.md) checks cover use after startup. The shell check pins the markup and verifies the original document after removing only the new opening element. The delivery archive includes actual browser captures and reports. Their times reflect concurrent local testing and are unsuitable for speed comparisons.
