# RW-09 · First camera movement

Open the [verified preview](../rco08/README.md) at a wide window size. On High Pass, wait a few seconds, then drag with the middle button. Stop, drag again and zoom out. Repeat after opening a saved map in Artistic mode with adaptive navigation enabled.

## How it works

The implementation lives in [camera/travel/pyramid.js](../../src/consolidation/camera/travel/pyramid.js). A new map or artwork configuration still disposes of the previous cache. Within one scene, receiving the background overview, completing the 8192-pixel map or recording a settled view can now schedule a better padded image while the current one stays usable. Saved maps receive a preparation pass too. Pending work is coalesced and cancelled on movement or disposal. Preparation uses the startup frame callback while the loading screen is present, then a browser idle callback or timer fallback.

The first choice during movement remains a sharp image that fully covers the viewport. A matching padded image is the next choice. A gesture before the first preparation completes or a large movement beyond the available coverage may still need synchronous work. The full-detail redraw after release is independent of this change.

The whole-map target stays at 8192 pixels on the long dimension. The editor keeps at most 12 detail images totaling up to 24 million pixels. When a replacement overlaps the existing motion image, its pixels count against that detail budget. A covered view can skip an upgrade under pressure. A distant view can reclaim the oldest details. Neither motion image supplies settled artwork or saved project data.

## Reproduce

Use Node 24.24.0 and the browser dependencies in the preview guide. From the repository root, use a fresh output directory and set PREVIOUS to the verified RW-08 standalone HTML. The previous build supplies only comparison measurements.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RW-09.html
pin=$(node -p 'require("./tests/rw09/reference.json").sha256')
node --expose-internals tests/rw09/cache.cjs "$app" "$pin" --rw09
mkdir ../motion-results
for engine in firefox chromium
do
  python3 -Bu tests/rw09/first-motion.py "$engine" "$PREVIOUS" "../motion-results/old-$engine.json" --baseline
  python3 -Bu tests/rw09/first-motion.py "$engine" "$app" "../motion-results/new-$engine.json" --rw09
done
```

The deterministic check runs the compiled camera code with a controlled event loop and mock canvases. It covers overview delivery, gestures that interrupt preparation, saved maps, timer fallback, the completed base, disposal, old worker messages and memory pressure.

The browser test uses trusted middle-button drags and outward wheel gestures at 3840 × 1440 with device scale 1. Each gesture starts in a fresh session on High Pass and then repeats on the Fernford file. It waits for the overview plus 320 ms. Compare the first moving callback end times and the number of padded image fills during motion. Timing starts with the first drag movement or wheel event. It ends when the editor finishes the first moving draw, before display scanout. Raw timings are samples and depend on browser version and machine load. The regression assertion requires a prepared image and zero synchronous padded fills for those covered movements. [Zoom checks](../rw02/README.md) separately test gaps, cached detail reuse and exact settled pixels. [Startup checks](../rw04/README.md) include a blocked cache worker.
