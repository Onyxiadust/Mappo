# RW-15 · Editable forest shrubs

With Select active and Decor visible and unlocked, click an individual shrub. Its card offers the same controls as Shrub in Add. Size, position, duplicates and deletions persist across save and reopen. Changes to a forest in Generation Studio still control the layout until you accept it.

The [RDG-06B editor](../rdg06b/README.md) preserves prop positions in newly planted mixed groves. The description below records the earlier RW-15 conversion.

## Placement and saves

The forest module evaluates the original mix once. It plants standard Tree and Blue spruce decorations first, then a Shrub at each remaining shrub center, using the style and scale controls from the catalog. It removes the consumed vegetation recipes. The Forest brush uses this path for both preview and Apply.

Where the forest includes companion trees and shrubs, the generator surveys their positions once and adds them to the same list. Moving or deleting a plant leaves a clearing. Neither the woodland nor the hillside survey fills it with new vegetation. Other details such as fallen leaves and stones can still refresh.

Opening an existing Schema 12 map checks the original document, prepares the editable plants in memory and validates the result. Saving writes the new representation. Existing independent vegetation has priority. Planting skips new candidates at an occupied center, so an RW-14 shrub beneath a saved tree disappears. This preserves intentional overlaps between already saved objects and allows users to place objects together. Nearby crowns can still touch.

Rock and stamp recipes remain live. Their positions and some automatic undergrowth may change in mixed groves. The extra plant records can increase save size. Orchard rows are still one object per row. The overview fits the planted crowns even in a map with no remaining scatter. The existing record limits still apply. Dense worlds limit optional automatic details to keep the stored items editable. If the planted rows exceed the native budget, the editor rejects the operation before committing it.

## Camera correction

Chromium can restore the camera on a document canvas. When that paint needs a new cliff shadow, it allocates its own image so the original map keeps its cached pixels. The shadow regression checks that a hit reuses the original image and a miss leaves its dimensions intact. The browser checks require the original pixels after reopening Old Trails, reversing a pan, reversing zoom and returning to Artistic.

## Reproduce the local checks

Run in Source with the dependencies in the [preview guide](../rco08/README.md). Use fresh output directories. Set CHROMIUM to your local Chromium executable if needed. Historical camera comparisons require the browser versions in the corresponding reports.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
pin=$(node -p 'require("./scripts/development/current-preview.cjs").currentPreview().reference.sha256')
printf '%s  %s\n' "$pin" "$app" | sha256sum --check -
npm run pack:preview -- ../clean-source
(cd ../clean-source && npm run build:preview && npm run verify:preview)
cmp "$app" "../clean-source/$app"
cmp artifacts/preview/receipt.json ../clean-source/artifacts/preview/receipt.json
out=../rw15-results
mkdir "$out"
node --expose-internals tests/rw15/generation.cjs "$app" "$out/generation.json"
node --expose-internals tests/rw15/studio.cjs "$app" "$out/studio.json"
node --expose-internals tests/rco05/shoreline.cjs "$app" "$pin"
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
node --expose-internals tests/rw12/ground.cjs "$app"
node --expose-internals tests/rw12/shadows.cjs "$app"
node --expose-internals tests/rw13/water.cjs "$app" "$out/water.json" ../Evidence/browser/RW12-water.json --browsers
for b in firefox chromium; do
  for t in high trees brush wildmere; do
    python3 -Bu tests/rw15/"$t".py "$b" "$app" "$out/$t-$b.json"
  done
  python3 -Bu tests/rw15/camera.py "$b" "$app" "../Evidence/browser/RW14-settle-$b.json" "$out/settle-$b.json"
  python3 -Bu tests/rw09/first-motion.py "$b" "$app" "$out/first-$b.json"
  python3 -Bu tests/rw02/zoom.py "$b" "$app" "$pin" "$out/zoom-$b.json"
done
python3 -Bu tests/rw04/startup.py firefox "$app" "$out/launch-firefox.json" --blocked
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-chromium.json"
python3 -Bu tests/rw05/layers.py chromium "$app" "$out/layers-chromium"
python3 -Bu tests/rw05/pan.py firefox "$app" "$out/pan-firefox.json"
```

The Wildmere browser test opens the RW-14 fixture saved from the original diagnosis. It verifies a previously unclickable shrub and the exact site of a hidden shrub under an oak. To repeat the additional Old Trails conversion from an actual earlier build, pass `--rw14 PATH_TO_RW14_HTML` to trees.py with a fresh report path. Only that historical comparison needs the old editor.

The Node test uses the original Wildmere fixture and a reconstruction of its RW-14 vegetation. It checks 2,231 trees plus 652 original shrubs on the first map. On the second, 355 of 658 shrubs share tree centers and the other 303 become independent decorations. The dense fixture checks 2,170 trees and 639 shrubs. These are the original seeded positions. Companion plants are counted separately. Their numbers can vary with the world.

The worker cache tests use Fernford without active scatter and Wildmere with remaining rock scatter. The camera test compares selection, cache behavior, interruption and return to the same pixels within each map. It records the earlier and current frames separately because shrub artwork and fitted bounds changed. The Studio checks compare tree and shrub layers in isolation. Full previews can have different backgrounds. Browser timings collected during parallel checks are diagnostic.
