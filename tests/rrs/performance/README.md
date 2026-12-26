# RV4 and RV5 regression checks

Run from the repository root. The history build recreates the archived reference and the standalone candidate. Run the picking and browser commands sequentially on a quiet host.

```sh
node scripts/development/rrs/build.mjs --history
node tests/rrs/performance/regression.cjs artifacts/rrs/MappoStudio-RDA-20.html artifacts/rrs/MappoStudio-RRS-05.html
node tests/rrs/performance/picking.cjs artifacts/rrs/MappoStudio-RDA-20.html artifacts/rrs/MappoStudio-RRS-05.html
python -B tests/rrs/performance/run.py artifacts/rrs/MappoStudio-RDA-20.html artifacts/rrs/MappoStudio-RRS-05.html artifacts/rrs/performance.json
```

Use Node 22 or newer with `@napi-rs/canvas` and Python 3.12 with Playwright and its installed Firefox and Chromium. The browser driver honors `PLAYWRIGHT_BROWSERS_PATH` and an optional `CHROMIUM` executable path. Select one browser with `--browser firefox` or `--browser chromium`. Use `--rounds N` to vary the number of navigation trials per action. All three checks use the archived SHA-256 for RDA-20 and the picking and browser checks verify map digests. They execute editor code, so pass trusted local builds only.

## Coverage

- The 13 RV4 probes retained in RDA-20 exercise camera retries, cache invalidation, partial redraw, wheel anchoring, signs, overlays and worker fallback. The RV5 probes check hover and selection compositing against the full renderer, then compare inspector values, permissions and handle layouts against the archived editor.
- The Node picking probe adapts RV5-06's seeded corpus. It compares candidate picks using the spatial window against an exhaustive scan with RDA-20. It checks order, settlement edges, boundary tolerances and bridge spans. It compares Studio handoff on Old Trails and Westmarch, then opens, saves and reopens Westmarch. Bank Fit Bridges supplements the 22 historical audit fixtures.
- The browser probe uses temporary copies with timing hooks. It runs via local files with network access disabled in the browser context. Old Trails has 107 buildings. Westmarch has 894. Each build gets the same cameras and the fixed RV5-08 targets at 1280 × 800. Trials alternate order and start with a warmup click on each map. Each browser and build contributes 32 hover samples, 16 fresh opens and 16 switches. Checks require the right object, a visible card and unchanged document revision.
- Old Trails uses the RV4-11B navigation camera, 48 middle-drag moves and 24 wheel events per trial. Checks require trusted input, multiple moving poses, expected final travel, no full native render inside moving draws, and settled detail with transient layers removed. Two trials per gesture are run by default.

## Interpreting results

Hover ends on the animation callback after the update. Popup time runs from pointer down to the second animation callback after the card changes. Both are automated response estimates. Moving draw time covers JavaScript render calls during input. Restoration runs from the last delivered input to the last completed render and includes easing and the quiet period.

The JSON records individual timings, browser versions and hashes, with median and nearest-rank p95 in milliseconds. Scheduling and machine load can affect these short comparisons. Only functional invariants are pass/fail. The sample sizes, especially restoration, support a smoke check only. This run does not measure hardware frame presentation, broad map-generation speed or ultrawide behavior.
