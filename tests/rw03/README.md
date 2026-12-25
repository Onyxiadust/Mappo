# RW-03 · River contours

The High Pass survey treated the three rivers as flat lowland lakes. The terrain fit forced the local ground slope to zero along each channel and across a grid diagonal on either side. The surrounding grade limiter spread the depression into the neighboring hillsides.

The calibrated height controls in `src/consolidation/elevation/terrain/contours.js` now contain only the two original lowland lake outlines. The fit in `elevation/render/road-surface.js` and its caller in `elevation/render/shoulders.js` use those lake beds as datum controls. The terrain mesh provides heights to the readout, contours, relief and road surface. Moving a river leaves no depression at its original location. Stepped cliffs still account for discontinuous changes in elevation.

The active contour painter in `camera/labels/contours.js` separates the contour strokes from underlying relief shading on maps with channels. It keeps numbers clear of riverbanks. The editor compositor in `editor/render/feedback.js` draws the lines over water and beneath cascades, roads and bridges. The contour toggle, clipping of cliff faces and river geometry are preserved. This targets the High Pass continuous elevation model. Regular generated terrain bands keep their own elevations and water crossings. No map data, generator or schema changes are required.

## Verification

Use the [maintained preview build](../rco08/README.md) and the [current checkpoint](../rw09/reference.json). With the preview test dependencies available, run these independent browser checks from the source root.

```sh
bash tests/rco08/ci.sh rivers-firefox
bash tests/rco08/ci.sh rivers-chromium
```

To test an already verified file, use a new output path for each browser.

```sh
app=artifacts/preview/MappoStudio-RW-09.html
python3 -Bu tests/rw03/rivers.py firefox "$app" ../firefox-rivers.json
python3 -Bu tests/rw03/rivers.py chromium "$app" ../chromium-rivers.json
```

To replay the [archived RW-03 checkpoint](reference.json), set `app` to the original HTML and add `--rw03` to both Python commands.

The test saves the bundled High Pass project and reopens it at River 2. It checks the water under each of six visible contours, the change in ink when contours are hidden, exact restoration when enabled again and the pointer reading at each crossing. A tolerance of 8 cm allows for pixel rounding. The project snapshot must remain unchanged. The separate [zoom tests](../rw02/README.md) cover navigation and the full-map cache.
