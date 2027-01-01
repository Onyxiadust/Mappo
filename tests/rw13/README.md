# RW-13 · Water rendering

For the [current editor](../rst17/README.md), run `bash tests/rco08/ci.sh zoom-chromium`. It runs first movement, settling, priority and artwork directly on the selected preview. The latter three standalone commands take `--current`. The archived examples below require their original source and matching HTML files.

Use the archived RW-13 handoff for the original comparisons below. With current tests, pass `--rw13` to water.cjs to verify an archived RW-13 build.

Open High Pass in Artistic view. Zoom out until several lakes and rivers are visible, let the overview finish, then pan back and forth. Shorelines, islands, currents, river crossings and cliff edges should keep their previous appearance. Change the style of a single water body and revisit it. Its texture should follow the edit.

## Source and scope

Only the [water renderer](../../src/consolidation/camera/terrain/water.js) changes the editor. The regular compiler still assembles the declared modules into one offline HTML file. Settlement painting, saved data, map geometry and camera scheduling are unchanged.

- Reuse up to eight 128 × 128 water sources per shared document. The combined key includes the world seed, water kind and appearance options. Changed inputs generate their own textures. A lost texture is rebuilt. Each rendering context owns its patterns and scratch surface.
- Allocate the shoreline surface only through the last sampled column and row, with the original bank width, antialiasing margin and pixel origin. Delay allocation until there is a shoreline to paint. A four-sided crop changed the antialiasing of some fractional edges in testing. Keeping the original coordinates preserves edge coverage. A lake near the bottom right can still use most of the viewport.
- Keep the land and water passes in their original order. Clip their work to the visible rectangle and mask against the complete set of water bodies to preserve islands and shared banks. Nonstandard transforms, filters, shadows and blend modes retain the full surface.

## Verification

Use the [preview guide](../rco08/README.md) for dependencies. Run these commands from Source in a fresh extraction. Set CHROMIUM if needed. The handoff includes the reference reports from RW-12. Use matching browser versions and a quiet machine for timing. The Node fixture also runs in the input job with a copy of the reference Node results.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-13.html
pin=$(node -p 'require("./tests/rw13/reference.json").sha256')
npm run pack:preview -- ../clean-preview
(cd ../clean-preview && npm run build:preview && npm run verify:preview)
cmp "$app" "../clean-preview/$app"
cmp artifacts/preview/receipt.json ../clean-preview/artifacts/preview/receipt.json
out=../rw13-results
mkdir "$out"
ref=../Evidence/browser
node --expose-internals tests/rw13/water.cjs "$app" "$out/water.json" "$ref/RW12-water.json" --browsers
node --expose-internals tests/rco05/shoreline.cjs "$app" "$pin"
node --expose-internals tests/rw12/ground.cjs "$app"
node --expose-internals tests/rw12/shadows.cjs "$app"
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
node --expose-internals tests/rw06/geometry.cjs "$app" "$pin" "$out/geometry.json"
python3 -Bu tests/rw12/artwork.py "chromium" "$app" "$out/artwork-chromium.json" --reference "$ref/RW12-artwork-chromium.json"
python3 -Bu tests/rw10/settle.py "chromium" "$app" "$out/settle-chromium.json" --reference "$ref/RW12-settle-chromium.json"
python3 -Bu tests/rw02/zoom.py "chromium" "$app" "$pin" "$out/zoom-chromium.json" --reference "$ref/baseline-chromium.json"
python3 -Bu tests/rw09/first-motion.py "chromium" "$app" "$out/first-chromium.json"
python3 -Bu tests/rw11/priority.py "$app" "$out/priority.json"
python3 -Bu tests/rw05/pan.py chromium "$app" "$out/pan-chromium.json"
python3 -Bu tests/rw05/layers.py chromium "$app" "$out/layers-chromium"
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-idle.json" --blocked
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-chromium.json"
```

The five-view comparison uses trusted wheel input and 60-pixel drags on High Pass at 3840 × 1440. The final two pans occur after the 8192-pixel overview completes. Each full canvas is hashed after the timer stops. Measure release or wheel delivery through the end of the settled draw callback. Worker time includes message transfer. Chromium can draw in the document for consistent edge coverage. Pixel equality, correct view ordering and unchanged map state are required. Report speed separately, with sample counts and any missed targets. Separate diagnostic copies provide per-layer timing and reuse counts. Only the verified, uninstrumented editor is distributed.

## Local results

All 14 water comparisons and 21 camera views per browser matched RW-12 pixel for pixel. A separate Node canvas run also matched all 14 water frames. In these fixtures the renderer used five distinct texture sources, down from 22. The island mask used 206,702 pixels, down from 379,904. The translated fallback kept its full dimensions. Cycling through nine new styles confirmed eviction at eight entries and identical pixels on regeneration.

The software Chromium profile used two separately compiled source copies with timing marks, nine warm pans per version and no forced pixel reads inside a frame. Median time inside the water renderer fell from 195.2 to 99.3 ms. The mean fell from 190.5 to 116.4 ms. Including the subsequent waterfall overlay, median time fell from 219.7 to 175.1 ms. The entire artwork pass went from 486.2 to 431.3 ms at the median. Chromium can defer rasterization to later calls. These figures describe time in each section of the code and cannot be added together to predict the delay after a pan.

On the isolated two-pan test, average mouse release to the end of the draw callback in Firefox went from 441 to 385.5 ms. Chromium went from 594.1 to 676.9 ms. These short runs varied widely. Timing during concurrent tests is recorded separately and excluded from the isolated comparisons.

To compare ten consecutive pans in Chromium, run the following from the same directory after the commands above. The extended test begins with the same three gestures and continues through eight additional camera positions. It checks every frame and verifies that movement leaves map data unchanged.

```sh
python3 -Bu tests/rw12/artwork.py chromium "$app" "$out/extended-chromium.json" --extended --reference ../Evidence/timing/extended/RW12-artwork-chromium.json
```

Across the ten matched pans the Chromium median went from 616.0 to 449.4 ms. The mean went from 616.9 to 477.3 ms. All 13 frames matched. The water pass met the 40–60% target at the median. The longer run met the 15% full-redraw target at the median, though the two-pan test did not. These measurements used a Linux software renderer. They do not establish performance in hardware-accelerated Chrome. See Evidence/timing/comparison.json and the raw reports for all runs.
