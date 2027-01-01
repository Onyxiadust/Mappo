# RW-12 · Artwork reuse

For the [current editor](../rst17/README.md), run `bash tests/rco08/ci.sh zoom-chromium`. It runs first movement, settling, priority and artwork directly on the selected preview. The latter three standalone commands take `--current`. The archived examples below require their original source and matching HTML files.

Open High Pass in Artistic view, zoom out and pan sideways twice once the view sharpens. Grass, gravel, shoreline vegetation and cliff edges should retain their appearance. A new scale, changed cliff depth or genuinely new area can still require fresh artwork. The overview remains available during movement.

## What changed

- The [worker](../../src/consolidation/camera/travel/worker.js) receives a private clone of the scene. Cloning loses the frozen status required by the scatter cache. Freeze the two worker-owned root objects once per job so the existing scatter, woodland and ground caches keep a stable identity. The editor's editable data stays separate. A replacement scene gets its own cache.
- The [overview](../../src/consolidation/camera/travel/raster.js) marks its passes through the [presentation](../../src/consolidation/editor/render/presentation.js) and [renderer](../../src/consolidation/editor/render/feedback.js). The [field](../../src/consolidation/landscape/habitat/field.js) lets these passes fill empty slots without evicting camera samples. Camera visits refresh recency within the 288-entry cap. The [paint pass](../../src/consolidation/landscape/habitat/paint.js) protects the finished paint when background work needs different detail or projected cliff depths.
- The [shadow renderer](../../src/consolidation/camera/terrain/cliff-stamps.js) can reuse the previous worker restore's blur when an eligible stamp has identical local geometry, extent, pixel phase, backing transform, opacity, scale, drop and cut. The current frame still has a 6 MP, 96-stamp limit and the usual single refill after reproducing supplied stamps. Direct strokes still draw as before. The worker holds at most one previous set between restores.

## Local verification

Use the RW-12 handoff for the archived commands below. Use `--rw12` on both runs of artwork.py to reproduce the RW-11 to RW-12 comparison.

Use the [preview guide](../rco08/README.md) for dependencies and source isolation. Run from the Source directory with a fresh output path. The comparison uses RW-11 reports included in the source handoff. Set CHROMIUM if a separate Chromium binary is needed. Match the browser versions in the reports. For new baselines use artwork.py with the original verified RW-11 HTML and --baseline instead of --reference.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-12.html
pin=$(node -p 'require("./tests/rw12/reference.json").sha256')
npm run pack:preview -- ../clean-preview
(cd ../clean-preview && npm run build:preview && npm run verify:preview)
cmp "$app" "../clean-preview/$app"
cmp artifacts/preview/receipt.json ../clean-preview/artifacts/preview/receipt.json
out=../rw12-results
mkdir "$out"
ref=../Evidence/browser
node --expose-internals tests/rw12/ground.cjs "$app"
node --expose-internals tests/rw12/shadows.cjs "$app"
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
node --expose-internals tests/rw06/geometry.cjs "$app" "$pin" "$out/geometry.json"
python3 -Bu tests/rw12/artwork.py "chromium" "$app" "$out/artwork-chromium.json" --reference "$ref/RW11-artwork-chromium.json"
python3 -Bu tests/rw10/settle.py "chromium" "$app" "$out/settle-chromium.json" --reference "$ref/RW11-settle-chromium.json"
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

On the isolated two-pan run, average release to full detail went from 664 to 483.5 ms in Firefox and from 724.6 to 720.2 ms in Chromium. Firefox worker time including transfer fell from 620.5 to 449 ms. The separate diagnostic run measured 35 and 34 ms for ground painting, above the 25 ms goal. It reused 233 of 233 and 219 of 221 tiles, up from zero on the two RW-11 pans. Drawing the complete scene in that profile averaged 332 ms versus 554.5 ms previously. During concurrent checks the time savings were smaller and Chromium timings varied. The timings describe these views and this host. Fresh scales still require drawing.

All 21 comparison frames per browser matched their RW-11 counterparts. See Evidence/timing/comparison.json for the run averages and Evidence/browser for the pixel digests. The diagnostic copies are excluded from the build, package source and digests for the distributed HTML.
