# RPC-01 · Generation Studio camera coverage

## Reproduction

Open a wooded world in Generation Studio. Zoom in several steps on a forest and use Regenerate forest on the right-click menu. Zoom back out immediately, pan across the settlement boundaries, wait briefly and repeat. Exercise Undo, then Fit.

RPT-01 accepted the worker's edited close-up and released the previous world's fitted bitmap. On the next move, shrinking or shifting that single image exposed the canvas background inside the map. The independently projected outlines and settlement markers stayed visible.

## Behavior

A close-up still supplies sharp pixels. If it cannot cover the screen, the camera projects a single fitted image behind it. The first uncovered frame can draw a simplified copy of the current map's terrain, water, woods, roads and buildings. This uses plan geometry only. It skips procedural placement, validation and texture generation. The fallback remains reusable when browser workers are disabled.

After 650 ms of quiet, an edited close-up without a current full-map image can request a compact render from the resident worker. The request skips a busy queue and uses the same bounded overview slot. It preserves the detailed rendering surface. Further camera input can reuse an in-flight overview. Draft replacement, settings changes and close invalidate inappropriate replies. Neither a compact image nor the simplified fallback qualifies as an exact Fit. Selection and labels use live coordinates. On large displays the temporary motion canvas uses at most 1.25 million pixels, scaled to the viewport aspect ratio. The normal renderer still handles the settled view.

## Focused verification

Use Node 24, Playwright and local Firefox and Chromium. Set CHROMIUM for a custom executable. Start in Source.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RPC-01.html
node tests/rpc01/queue.mjs
node tests/rvxiv01/worker.mjs
node tests/rpc01/browser.cjs firefox "$app"
node tests/rpc01/browser.cjs chromium "$app"
node tests/rpc01/browser.cjs firefox "$app" candidate 3440x1440
node tests/rpc01/browser.cjs chromium "$app" fallback 1920x1080
```

For a matched comparison, pass the previous standalone as the second argument and baseline as the third. The browser scenario verifies the HTML digest, uses a fixed 600 × 480 world, regenerates a forest, samples the visible map interior during zoom, and records 72 animation intervals per gesture. Timings vary by host and browser. Compare like-sized runs separately. Larger viewport and restricted-worker runs are functional checks only. The raw logs are in Evidence.

See the [preview guide](../rco08/README.md) for build checks.
