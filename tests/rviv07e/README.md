# RVIV-07E · Detailed map rendering and opening

Build and verify with the [preview guide](../rco08/README.md). Use Node 24.24.0. For the tests use Playwright with Firefox and Chromium, and @napi-rs/canvas. Keep both input previews immutable. Use absolute paths for PRIOR (the accepted RVIV-06 preview) and CURRENT (the RVIV-07E preview in this tree). The tests check the exact HTML digests. The current preview receipt identifies all current source inputs.

## Focused tests

Run these from the Source directory in Bash. Set CHROMIUM when using a separate Chromium executable. Compare each pair of logs for the same browser. The fixtures live alongside earlier regressions, including Old Trails, Aurelis, Small and Crownreach.

```sh
set -eu
node --expose-internals tests/rviv07e/scheduler.cjs "$CURRENT"
node --expose-internals tests/rviv07e/tiles.cjs "$PRIOR" "$CURRENT"
for browser in firefox chromium; do
  for mode in normal wide idle; do
    node tests/rviv07e/camera.cjs "$PRIOR" A "$browser" "$mode" > "$mode-$browser-A"
    node tests/rviv07e/camera.cjs "$CURRENT" B "$browser" "$mode" > "$mode-$browser-B"
  done
  for test in editor cycles; do
    node "tests/rviv07e/$test.cjs" "$PRIOR" A "$browser" > "$test-$browser-A"
    node "tests/rviv07e/$test.cjs" "$CURRENT" B "$browser" > "$test-$browser-B"
  done
  for test in labels reload; do
    node tests/rviv07e/controls.cjs "$CURRENT" "$browser" "$test"
  done
done
```

The tile test compares sparse and dense stains, clipping, transparency, lost surfaces, alternating sample resolution, background work, changed plans and full reference frames. Each lookup checks the 288-entry bound. The browser tests compare settled RGBA hashes, saved data apart from the save timestamp, camera state, history and revisions. Normal mode includes a simulated message error or a standard error when the browser lacks that handler on a running cache worker. Idle mode denies creation of that worker. An unexpected frame difference, rejected input, page error or crash requires investigation.

The complete local evidence bundle includes the automated comparisons and additional validation, retention, replacement and boundary tests. A denotes RVIV-06, H grants an overview immediately on acknowledgment and E also prioritizes foreground views. In two-input tests the second input takes position B. Run latency measurements separately on a quiet host. Completion and pixel probes are independent of latency measurements.
