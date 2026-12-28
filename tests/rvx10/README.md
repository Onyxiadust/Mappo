# Royal Velocity X · RVX-10

MappoStudio 0.4.0-dev, schema 12. This is a local editor preview. The review engine, accepted document, persistence, history, elevation constraints and appearance controls retain their prior contracts.

## Implementation

1. Royal Watch snapshots each incident’s counters and trace, even when empty. A fast frame can no longer change the previous incident.
2. Reports separate intervals with no measured spans from timed work. They include the previous interval, animation timestamp spacing, recent preceding draw and elapsed time since that draw when available. The post-draw marker now covers stationary edits. Timing fields overlap. They cannot identify GPU work or establish the cause of an interruption. Older incidents remain readable.
3. A changed band invalidates old and new edge buckets and cells whose inside/outside membership changed. A changed relaxed node invalidates incident mesh cells and an axial halo for the grade stencil. Reordered, added or removed bands use conservative bounds.
4. Relief sampling uses a rolling double-precision buffer for the central differences. A textured view with vertical cliffs uses the mesh and contours directly. Other terrain displays and sculpted slopes still request the bitmap. Switching to a raster display upgrades a geometry-only entry.
5. Immutable blocks hold heights, grades and RGBA data. A draft copies affected blocks and shares compatible blocks. Full numeric planes are assembled on demand. The previous accepted surface remains pinned.
6. Unchanged mesh faces, contour segments and elevation bitmap blocks survive outside the affected region. Consecutive drafts can start from the preceding draft. The final live canvas still composites its visible layers.
7. Habitat tiles containing no samples leave cache space available for visible vegetation. Reserve compatible foreground entries through the entire pass. The ceiling remains 288 tiles.
8. A single-effect, current elevation step from the selection card uses the same immediate commit guard as the slope control. Complex effects and public preview requests retain their review. This affects the intermediate paint only.
9. Mountain taps begin with 125 ms of quiet instead of 225 ms. Continuing taps coalesce with a bounded wait. A completed review’s duration no longer feeds the estimated key repeat interval. Actual readiness also depends on rendering and validation time.
10. Verify exact editor bytes, the compiled browser behavior, and independent terrain and habitat comparisons against RVIX-10.

## Running the focused suite

Use Node 24, Playwright with Firefox and Chromium, and @napi-rs/canvas. CHROMIUM optionally selects a Chromium executable. BEFORE should be the verified RVIX-10 HTML, obtainable by rebuilding a separate copy with the supplied reverse patch. OUT should be a fresh results directory. Run the motion benchmarks serially on a quiet host.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVX-10.html
for test in taps wide mountain pose modes; do
  for browser in firefox chromium; do
    node tests/rvx10/$test.cjs "$browser" "$BEFORE" "$OUT/$test-before-$browser.json"
    node tests/rvx10/$test.cjs "$browser" "$app" "$OUT/$test-verified-$browser.json"
  done
done
node tests/rvx10/compare.cjs "$OUT"
node tests/rvx10/surfaces.cjs "$BEFORE" "$app"
node tests/rvx10/habitat.cjs "$BEFORE" "$app"
node tests/rvx10/recorder.cjs "$app"
for browser in firefox chromium; do
  node tests/rvx10/interaction.cjs "$browser" "$app"
  node tests/rvx10/browser.cjs "$browser" "$app"
done
```

Wide and taps use the large western High Pass mountain at 1.23×, a 2046 × 998 viewport, device pixel ratio 1.25 and 0.01 m nudges. The diagnostic export identifies neither the exact selected object nor the saved world. This fixture matches its map scale and closely reproduces the affected cell count. Mountain uses the smaller 3.09× fixture. Pose uses the fixed wheel input sequence at 1364 × 998. Timings for discrete taps cover ten validated reviews per build and browser. The interval marked ready includes the wait from input to enabled Apply. Royal Watch measures a separate interval containing the review. Each continuous motion run has 60 intervals. Its 95th percentile is the 57th sorted interval. These samples do not establish a global maximum or an end-user frame rate.
