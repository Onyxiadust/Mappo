# Royal Velocity XIII · Generation Studio

In Generation Studio, zoom twice, return one step, pan and choose Fit. An immediate moving preview follows the camera. A sharper image replaces it after movement stops. The world and its seeds stay unchanged. Diagnostic exports from Settings include a Studio section for the current tab.

## Changes

1. Incidents identify the editor or Studio and report the active viewport.
2. Foreground spans separate setup, planting and yards from other work. Worker timing is reported separately because it overlaps these intervals.
3. An unchanged scene keeps its final yard survey. The earlier planting survey has different obstacles and stays separate.
4. Placement data follows the draft, plan, forest, appearance, source bytes and density. Camera movement alone leaves those inputs intact.
5. Preview placement uses indexed obstacle bounds before exact clearance checks.
6. The same immutable scene keeps its prepared trees, wood sets, scatter instances and settlement data.
7. Offscreen built-in scatter is skipped conservatively. Warped stamps retain their full renderer. The culled count includes the existing yard visibility filter.
8. Reusing a worker canvas at matching dimensions lets the terrain and habitat renderer retain context caches. Bitmap reuse allows integer crops and a previous zoom within the pixel budget.
9. The existing generation worker prepares settled views from its resident draft. One active request and the latest pending view bound the queue. Old replies are discarded. Browsers without worker rendering use the local path, which can still block.
10. Local checks cover camera timing, telemetry, draft ownership, rendered views, accepted geometry, preset round trips, survey, history and offline fallback.

## Reproduce

Use Node 24 and Playwright with Firefox and Chromium. CHROMIUM can specify a local Chromium executable. Run from Source with an empty preview output directory. For comparisons set RGS02 to a separately rebuilt RGS-02 standalone. The rollback patch and instructions are in the archive.

```sh
npm run build:preview
npm run verify:preview
node tests/rvxiii10/worker.mjs
html=artifacts/preview/MappoStudio-RVXIII-10.html
for browser in firefox chromium; do
  node tests/rvxiii10/camera.cjs "$browser" "$RGS02" baseline trace
  node tests/rvxiii10/camera.cjs "$browser" "$html" candidate trace
  node tests/rvxiii10/camera.cjs "$browser" "$html" fallback
  node tests/rvxiii10/fidelity.cjs "$browser" "$RGS02" "$html"
  node tests/rvxiii10/survey.cjs "$browser" "$html"
  node tests/rvxiii10/browser.cjs "$browser" "$html"
done
```

The paired trace uses the same saved World preset at 2046 × 998 and device scale 1.25. It records each isolated zoom and 72 intervals per continuous gesture. The first zoom measures the longest interval during a single action. The window includes a 350 ms observation floor. The final deliberate diagnostic stall runs outside those windows. Worker wait runs from dispatch through reply and excludes the settle delay. The shorter camera test omits trace and uses an eight-step drag. Parallel functional runs are separate from the sequential traces.

The fidelity check compares all accepted entity geometries after normalizing fresh local references within each browser. It checks exact same-draft view returns and compares two rendered views across versions at 1366 × 768. Water textures vary with fresh world IDs. The cross-build limits are a mean maximum per-channel difference under one level and fewer than 1% of pixels changing by more than 15 levels. This is focused local evidence for one preset. It does not establish a universal frame rate or hosted qualification.
