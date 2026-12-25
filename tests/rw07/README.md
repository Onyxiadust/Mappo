# RW-07 · Valley relief

Open a map containing a depression. In Display, select Relief. Both generated and hand-drawn cuts have olive and dry grass on the valley floor, warm inward-facing banks and darker shading with depth. Ground coverage controls the additional texture. Toggle Elevation bands to inspect the relief on its own. Water keeps its own palette. The analytical Elevation view retains its original scale.

## Sources

- `src/consolidation/editor/render/feedback.js` uses the sign of the terrain step to shade cuts even on raised ground. The shoulder follows the same wash as the floor. The normal and selected height tags use the same rim color.
- `src/consolidation/elevation/render/terrace-style.js` generates a cached grass and soil texture at the same scale as adjacent terraces. The internal texture adds no mountain option or saved setting.
- `src/consolidation/camera/travel/overview.js` applies the matching land color in the low-detail navigation view. Full-resolution tiles and PNG rendering use the shared terrain renderer.

This change leaves slopes, labels, terrain geometry, project schema and terrain controls intact. Startup and historical test maps contain no downward steps. The valley check uses a test copy of nine Old Trails terrain outlines and an existing lake. One terrace descends from 3 m to −5 m. The small raised surfaces are at −4 m. It omits roads and buildings tied to the original elevations.

## Reproduce

Follow the [preview guide](../rco08/README.md) for Node and browser dependencies. Use fresh output paths from the source root.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-09.html
for browser in firefox chromium
do
  python3 -Bu tests/rw07/valleys.py "$browser" "$app" "valley-$browser"
done
```

For a matched baseline, run the same browser check with the verified RW-06 file and append `--rw06`. The browser reads visible colors, checks the negative label and layer visibility, reverses a zoom, toggles annotations and checks saved project equality. From the extracted handoff root, run `python3 -B Evidence/views/compare.py a` to verify the archived camera positions, screenshots, label sets and unchanged water, meadow and raised land samples. The original generated and hand-drawn terrain tests remain in [RW-06](../rw06/README.md).
