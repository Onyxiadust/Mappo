# RW-02 · Whole-map zoom cache

The [RW-02 reference](reference.json) preserves the original cache build and its declaration changes from RCO-08. The same zoom tests run against the current preview. Build and verify it using the [preview guide](../rco08/README.md).

## Rendering

The live artistic relief view with adaptive navigation enabled uses the modules under `src/consolidation/camera/travel/`.

- `presentation.js` and `overview.js` prepare the initial view with countryside underneath the map features. A new scene or change to the artwork settings discards the previous cache.
- `pyramid.js` requests a quick image up to 2048 pixels across, then builds the whole map in sections. The long edge is 8192 pixels. Square maps use 8192 × 8192. A single scale preserves proportions. Margins cover details outside the geometry. Section edges have 64 pixels of extra artwork to sample across boundaries.
- `worker.js` and `raster.js` use the editor's embedded renderer, with one section in flight. Firefox can finish the active paint on a map switch. The old result is discarded. If the browser blocks workers, smaller sections render during idle periods. The elevation editor dispatch and the elevation road and shoulder buffers support worker canvases.
- `motion.js` and `pyramid.js` reuse detailed views in map coordinates across wheel reversals. The editor retains up to 12 finished views with at most 24 million pixels combined. The base stays available while older detailed views rotate out. Settling uses the normal renderer. Selection and other live feedback remain separate.

When the editor fills in the edges of partially cached tiles during an idle period, `camera/camera/atlas.js` keeps the original opaque pixels on top. This prevents the changed sample origin of a background paint from replacing previously viewed artwork.

The cache lives in memory. A square base contains 256 MiB of RGBA pixels before overlaps, working buffers, detailed views and browser overhead. Reloading or changing maps starts a new cache. There are no changes to map files, schema, generation or export resolution.

## Verification

Run the following from the full project test tree with the browser dependencies listed in the preview guide. Use the same browser versions for reference and candidate.

```sh
bash tests/rco08/ci.sh zoom-firefox
bash tests/rco08/ci.sh zoom-chromium
```

For comparison with a preserved RCO-08 preview, point PRIOR at the original file. Use a new report directory.

```sh
set -eu
mkdir ../zoom-results
app=artifacts/preview/MappoStudio-RW-08.html
pin=$(node -p 'require("./tests/rw08/reference.json").sha256')
for engine in firefox chromium; do
  python3 -Bu tests/rw02/zoom.py "$engine" "$PRIOR" "$(sha256sum "$PRIOR" | cut -d' ' -f1)" "../zoom-results/baseline-$engine.json" --baseline
  python3 -Bu tests/rw02/zoom.py "$engine" "$app" "$pin" "../zoom-results/current-$engine.json" --reference "../zoom-results/baseline-$engine.json"
done
python3 -Bu tests/rw02/idle.py "$app" ../zoom-results/baseline-chromium.json ../zoom-results/idle-chromium.json
```

Each cycle uses six trusted wheel events on Fernford. The test samples both the map and Firefox's moving layer at zoom updates. It flags solid 8 × 8 blocks of background or missing pixels in a 232 × 144 sample, confirms the 8192-pixel base and detail reuse, then compares full-size settled RGBA hashes. This is a visual regression check. It does not measure frame time. Performance approvals on the earlier checkpoint remain specific to its bytes.

To replay an archived build, use the original HTML and the matching [RW-02](reference.json) or [RW-03](../rw03/reference.json) digest. Add `--rw02` or `--rw03` respectively to the idle command.

The idle test blocks only the map cache worker. It waits past the edge preparation timer, checks the fallback base, and compares both zoom cycles with the immediate Chromium baseline.
