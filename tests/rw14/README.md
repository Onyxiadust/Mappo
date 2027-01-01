# RW-14 · Editable forest trees

For the [current editor](../rst17/README.md), run `bash tests/rco08/ci.sh zoom-chromium`. It runs first movement, settling, priority and artwork directly on the selected preview. The latter three standalone commands take `--current`. The archived examples below require their original source and matching HTML files.

Use the RW-14 handoff for these historical results. The [current preview](../rw15/README.md) also plants shrubs.

Click a generated tree with Decor visible. The same card appears as for an item from Add. Move, resize, copy or delete it independently. Forest density, species mix and boundaries still guide placement in Generation Studio. The Forest brush places editable items when you apply it.

## How it works

- The generator uses its existing seed and clearance rules to choose positions. The forest module creates ordinary Tree and Blue spruce records through the Add styling function. It preserves centers and rotation, and fits the crown to the available sizes and scale range. It drops the oak and pine scatter recipes when accepting the world.
- The opening path checks the original Schema 12 document, plants any legacy forest trees in memory, then validates the result. Save to keep that representation. Reopening the result leaves the records alone. The original file stays untouched on disk. No new save format is needed.
- Mixed sources keep their remaining variants with proportional density. Some non-tree scatter and nearby automatic details can move. Woodland ground cover uses the planted trees. Orchard rows and composite illustrations retain their own editing behavior.
- Dense worlds reserve room for saved records and one copy by limiting optional automatic details. Independent tree edits do not bake the surrounding automatic decorations into the save. A map with insufficient room to store the trees can fail validation. The editor never trims stored trees to make it fit.

## Reproduce the local checks

Run in Source with the dependencies in the [preview guide](../rco08/README.md). Use fresh output directories. Set CHROMIUM to your local Chromium executable if needed. Historical camera comparisons require the browser versions in the corresponding reports.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-14.html
pin=$(node -p 'require("./tests/rw14/reference.json").sha256')
printf '%s  %s\n' "$pin" "$app" | sha256sum --check -
npm run pack:preview -- ../clean-source
(cd ../clean-source && npm run build:preview && npm run verify:preview)
cmp "$app" "../clean-source/$app"
cmp artifacts/preview/receipt.json ../clean-source/artifacts/preview/receipt.json
out=../rw14-results
mkdir "$out"
node --expose-internals tests/rw14/generation.cjs "$app" "$out/generation.json"
node --expose-internals tests/rw14/studio.cjs "$app" "$out/studio.json"
node --expose-internals tests/rco05/shoreline.cjs "$app" "$pin"
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
node --expose-internals tests/rw12/ground.cjs "$app"
node --expose-internals tests/rw12/shadows.cjs "$app"
node --expose-internals tests/rw13/water.cjs "$app" "$out/water.json" ../Evidence/browser/RW12-water.json --browsers
for b in chromium; do
  for t in trees brush; do
    python3 -Bu tests/rw14/"$t".py "$b" "$app" "$out/$t-$b.json"
  done
  python3 -Bu tests/rw14/camera.py "$b" "$app" "../Evidence/browser/RW13-settle-$b.json" "$out/settle-$b.json"
  python3 -Bu tests/rw09/first-motion.py "$b" "$app" "$out/first-$b.json"
  python3 -Bu tests/rw02/zoom.py "$b" "$app" "$pin" "$out/zoom-$b.json"
done
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-idle.json" --blocked
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-chromium.json"
python3 -Bu tests/rw05/layers.py chromium "$app" "$out/layers-chromium"
python3 -Bu tests/rw05/pan.py chromium "$app" "$out/pan-chromium.json"
```

## What changed in the comparisons

The former High Pass scatter yields 141 broadleaf trees and 33 spruces. The test checks a digest of all original locations and exercises ordinary clicks on both types. The two Wildmere scenarios check every tree against its seeded placement, save, deletion and reopen. Studio and the editor draw identical isolated tree layers in three views. Their full scenes have different compositions.

The 8192-pixel overview keeps its scale rule. Its High Pass height changes from 6345 to 6389 because the fit includes the remaining scatter extents. All 174 crowns fit the padded view. Old Trails has 84 new independent trees. The ten final shoreline groups still have their RW-13 digest. The layer check compares the admitted canvas before and after toggles.

The RW-14 camera test reuses the interruption, return-to-view pixel equality, selection and unchanged-document checks. It records prior and current frame hashes for High Pass and Fernford. Both maps intentionally display new trees, so all 16 views in each browser differ from RW-13. The earlier exact cross-version artwork tests remain available for their archived versions. The water-only controls retain their original reference. Browser timings taken during parallel tests are diagnostic only.
