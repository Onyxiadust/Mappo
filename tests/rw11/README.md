# RW-11 · Camera priority

For the [current editor](../rst17/README.md), run `bash tests/rco08/ci.sh zoom-chromium`. It runs first movement, settling, priority and artwork directly on the selected preview. The latter three standalone commands take `--current`. The archived examples below require their original source and matching HTML files.

The [frame scheduler](../../src/consolidation/camera/navigation/scheduler.js) reserves the map worker at the first wheel event or moving drag. A tile already in flight can finish. [The map cache](../../src/consolidation/camera/travel/pyramid.js) holds the next tile until the visible camera is ready. New input invalidates an older request. A stale bitmap cannot publish. The current request gets the next available worker slot.

At the final eased wheel position or pan release, the [editor](../../src/consolidation/camera/navigation/queue.js) requests an immediate redraw when the live Artistic view can use background drawing. It preserves wheel easing, scale, anchors, the existing large-canvas limits and the normal delay on browsers that need to paint in the document. A late frame still gives pending input a turn. There is one map worker. The 8192-pixel overview, detail budgets, project data and native drawing code are unchanged.

The [presentation](../../src/consolidation/camera/travel/presentation.js) releases the worker after accepting the sharp view, including an exact cache hit. A foreground request can still wait for an unfinished tile or a superseded paint. A guard releases an unused reservation when focus is lost before the first moving frame. The [renderer](../../src/consolidation/camera/travel/restore.js) keeps the previous direct and document fallbacks when a background paint is unavailable.

## Local checks

Use the RW-11 source handoff for the historical commands below. Use `--rw11` with the current priority, first movement, restore or settle test to check the archived editor.

Use the dependencies in the [preview guide](../rco08/README.md). Run the commands from the source root with a fresh output directory. For an extracted handoff, use the supplied Evidence/browser files as reference reports on the matching browser versions. The build never reads those files.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-11.html
pin=$(node -p 'require("./tests/rw11/reference.json").sha256')
npm run pack:preview -- ../fresh-preview
(cd ../fresh-preview && npm run build:preview && npm run verify:preview)
cmp "$app" "../fresh-preview/$app"
cmp artifacts/preview/receipt.json ../fresh-preview/artifacts/preview/receipt.json
out=../camera-results
refs=../Evidence/browser
mkdir "$out"
node --expose-internals tests/rw09/cache.cjs "$app" "$pin"
node --expose-internals tests/rw10/restore.cjs "$app" "$pin"
node --expose-internals tests/rw06/geometry.cjs "$app" "$pin" "$out/geometry.json"
python3 -Bu tests/rw11/priority.py "$app" "$out/priority.json"
python3 -Bu tests/rw10/settle.py "chromium" "$app" "$out/settle-chromium.json" --reference "$refs/RW10-settle-chromium.json"
python3 -Bu tests/rw02/zoom.py "chromium" "$app" "$pin" "$out/zoom-chromium.json" --reference "$refs/baseline-chromium.json"
python3 -Bu tests/rw09/first-motion.py "chromium" "$app" "$out/first-chromium.json"
python3 -Bu tests/rw05/pan.py chromium "$app" "$out/pan-chromium.json"
python3 -Bu tests/rw05/layers.py chromium "$app" "$out/layers-chromium"
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-idle.json" --blocked
python3 -Bu tests/rw04/startup.py chromium "$app" "$out/launch-chromium.json"
```

The priority test uses Chromium with High Pass at 3840 × 1440 and a 3840 × 1357 canvas. It starts each case in a fresh context with real input. The first pair run after the small overview appears while the 8192-pixel map is still building. The third case waits for the whole map. The test checks that no new background tile starts before the requested detail, that the next tile follows application of the result and that every tile completes. The optional `--cold-only` mode repeats the two first gestures through cache resumption.

Measure elapsed time from wheel delivery or middle-button release to the end of the callback that presents full detail. Queue time begins at the earlier of the pending notification and dispatch. Worker time includes messaging, paint and transfer. Presentation time includes scheduling. No measurement includes physical display scanout. Report wall time separately from queue time. A sub-700 ms zoom is a performance target. Correctness checks require the right worker order, complete artwork and matching saved states regardless of speed.

The previous browser reports cover 16 settled images per browser across High Pass and Fernford at two window sizes. The tests also check interruption, exact return, picking, unchanged project data, startup with and without a worker, gaps during repeated zooms and the visibility of contours, parcels and decorations.
