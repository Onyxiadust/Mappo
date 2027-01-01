# RW-06 · Contours on opened maps

## Reproduce

Open a saved terrain project such as Old Trails (named Mountains 1 in the editor). Choose Artistic view, keep Terrain visible in Layers, and turn on Elevation bands in Display. Zoom into the mountain near the river. The terraces show their cumulative heights. On a smooth slope, finer lines mark intermediate elevations. Turn bands off to see the same cliff faces, shading and water without the annotations. Restore them, pan, and zoom out and in.

The starter project High Pass has its own sampled height field. Reopening a copy exercises the same renderer, so that test alone could miss a broken general renderer. RW-05 drew no contour pixels for the generated terrain in the test and normally hid generated height tags until selection.

## Maintained sources

- `src/consolidation/editor/render/contour-field.js` samples the native signed rises and slope profiles on a world-aligned grid. It skips vertical jumps and uses a coarser contour interval on extreme height ranges. Flat terraces have a single rim, with no invented slopes.
- `src/consolidation/editor/render/contours.js` reuses the field while the terrain is unchanged. `editor/redraw/present.js` draws annotations after the visible camera tiles and before caching a settled frame.
- `src/consolidation/camera/labels/contours.js` draws strokes, masks and spaced metre labels. A river does not interrupt a contour. Generated terrace rims use the cumulative height. An authored hill retains its detailed rise tag and can show edge labels if that anchor is outside the view.
- This is an editor display change. Physical view, the High Pass survey, project data, schema 12 and export code retain their existing behavior.

## Local checks

Use the [preview build and dependency instructions](../rco08/README.md). Run from the source root with new output paths.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
pin=$(node -p 'require("./scripts/development/current-preview.cjs").currentPreview().reference.sha256')
node --expose-internals tests/rw06/geometry.cjs "$app" "$pin" geometry.json
python3 -Bu tests/rw06/open.py "chromium" "$app" "fit-chromium.json"
python3 -Bu tests/rw06/loaded.py "chromium" "$app" "loaded-chromium"
```

The browser checks open real files in the offline editor. The first check opens the original generated file directly and verifies the automatically fitted view before touching any settings. They compare High Pass before and after saving, generated terraces after opening and navigating, an authored 12 m plateau and a 35% slope. They sample all eleven intermediate metres on the slope against independently calculated coordinates. They also compare project contents after saving and require toggling back to reproduce the same pixels.

The comparison with RW-05 uses that verified preview with `--rw05` only as test input. From the extracted archive root, run `python3 -B Evidence/views/compare.py b` to check the paired screenshots. The historical tests that require pre-change pixels on generated maps use the real Display switch to remove annotations while leaving Terrain on. Default visibility is exercised by the new checks. The test reports are local functional results. They do not qualify performance or a release.
