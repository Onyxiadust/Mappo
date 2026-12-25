# RW-05 · Decor and terrain display

## Inspect the change

- In Layers, hide Parcels. The lots disappear while their decorations remain visible and selectable. Restore Parcels and hide Decor to see the underlying lots. Decor has its own count, lock and isolation button. Show all and Unlock all include it. Leaving isolation restores previous visibility.
- In Display, turn off Elevation bands. The height labels and contour lines disappear. The cliff rims, faces, terraces, textures and water remain. Toggle Terrain in Layers to hide actual terrain. Reset display restores contours and leaves the Terrain layer alone. The High Pass tour and Display use the same contour switch.

Decor covers editable attached and freestanding items, including generated decorations. Forest scatter and decorative buildings retain their existing controls. Artistic and Hybrid views use the existing Vegetation and props preference. Isolating Decor temporarily shows the editable decorations by themselves in those views. Physical view continues to show geometry. These choices do not modify the save format or transfer ownership of objects between parcels.

## Source

- The current editor profile registers the layer kinds and labels in `src/consolidation/editor/layers`. The editor reuses the layer state machine for the Decor row. Decor has no entity kind in saved projects. The editor counts the committed decoration model in `landscape/editor/reopen.js`.
- `elevation/editor/mount.js` builds the visible plan. It keeps the original survey geometry available to `landscape/placement/survey-cache.js` even with Parcels hidden. The filtered plan acts as a separate cache key, including in the background tile worker.
- `editor/render/scene.js`, `editor/render/presentation.js` and `camera/camera/atlas.js` control rendering and reuse. `editor/picking/yard.js` and `decorations/editor/placement.js` apply the Decor controls to picking, inspector actions, snapping and placement.
- `landscape/editor/display.js` and `landscape/editor/controls.js` share the existing contour setting with the High Pass tour. `editor/render/feedback.js` also checks that setting for elevation labels on authored and generated terrain.

## Local verification

Use the [clean preview guide](../rco08/README.md) and run from the source root. The output paths must be new.

```sh
app=artifacts/preview/MappoStudio-RW-08.html
for engine in firefox chromium
do
  python3 -Bu tests/rw05/layers.py "$engine" "$app" "layers-$engine"
  python3 -Bu tests/rw05/pan.py "$engine" "$app" "pan-$engine.json"
done
```

The browser checks use the actual offline editor. The High Pass fixture covers the three cliffs around River 2. Old Trails uses the farm cart in the field and the shrub above Gatehouse to test independent picking, locking, isolation and visibility. To reproduce the baseline separately, pass the verified RW-04 HTML with `--rw04` at the end of either command. The local source archive includes the checkpoint hashes, test reports and original browser screenshots. Use `python3 -B Evidence/views/compare.py a` from the extracted archive root to check the screenshot pairs. The tests record concurrent functional runs. They do not rate performance.

## Pan comparison

On the 1432 × 917 canvas, panning 120 pixels and reversing it reproduced the full High Pass view exactly. In Old Trails both versions repainted part of the rightmost tile starting at column 1148. This is the tile boundary at the saved camera position. The camera, the central pixels, both decoration samples and the number of pixels differing by more than eight channel levels were unchanged on return when comparing the two runs. Firefox had 95 such edge pixels in each version and Chromium had 309. The archive records the full image hashes and edge differences for each run. No pan behavior was changed for this patch.
