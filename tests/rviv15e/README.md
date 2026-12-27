# RVIV-15E · Incremental checks for building labels

A qualified single-building label edit can reuse two kinds of pure work. The active elevation providers pass the frozen base and normalized target into the private Engine F structure scope. A new meter still owns each Review and Apply. The proposed world, independently reconstructed world and original history endpoint have separate weak tables. Unqualified operations keep their regular validation path.

## What may be reused

- Geometry and relationship record shapes can reuse a successful descriptor traversal only for the same immutable record. Geometry also needs the same kind. Relationships need the same allocation and still check all three addresses. A traversal that froze any previously mutable input cannot publish a cost. The full roster, payloads, current label, dependencies, duplicates and policies are checked again.
- Physical separation and terrain support use one entry per live relationship array and role. After structure validation, require the same ordered entity identities except for the target building. Require its exact geometry, ID, origin and every payload field except label, with nested identity checks. A change of target, roster, footprint, payload dependency or order forces recalculation. A grid updated in place cannot reuse the pair cost because bucket order can affect the metered sort. Scan and grid sizes must match. Telemetry, draft and local geometry paths keep the regular calculations.
- Only completed calculations publish their work. Every hit pays its original charge. If remaining work is insufficient, the original predicate runs so that rejection occurs at the same step. No table provides permission, a project acceptance decision or serialized state.

Engine F retains all three geometry checks. Relationships, appearance, archive limits, independent reconstruction and byte comparisons still run. Undo and Redo use their own paths. The manifest records the two changed Engine F modules, and the compiler pins the corresponding manifest and native body. There is no new build stage.

## Focused reproduction

Start with the [preview guide](../rco08/README.md). Use Node 24.24.0, Playwright 1.62.1, Firefox 153 and Chromium 158 on a quiet machine. Supply the original RVIV-15D HTML as BEFORE and set CHROMIUM to your browser executable. Run the timing commands separately from profiling, builds and functional tests.

```bash
set -eu
after=artifacts/preview/MappoStudio-RVIV-15E.html
tests=tests/rviv15e
for browser in firefox chromium; do
  for first in A B; do
    node "$tests/interleave.cjs" "$BEFORE" "$after" "$browser" "$first" West
  done
done
node "$tests/interleave.cjs" "$BEFORE" "$after" firefox A Fernford
node "$tests/interleave.cjs" "$BEFORE" "$after" chromium B Fernford
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" timing West
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" repeat West Fernford
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" different West
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" profile West
node --expose-internals "$tests/cold.cjs" "$after"
node --expose-internals "$tests/incremental.cjs" "$BEFORE" "$after"
node --expose-internals "$tests/terrain.cjs" "$after"
node --expose-internals "$tests/failure.cjs" "$BEFORE" "$after"
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" verify Fernford Small Old West
node --test tests/native-world-{land,structure,archive}.test.js
for browser in firefox chromium; do
  node "$tests/pixels.cjs" "$BEFORE" "$after" "$browser"
  node --expose-internals "$tests/controls.cjs" "$after" "$browser" labels
done
```

The timing driver alternates real Tab commits between separate processes on the same fixture. A is RVIV-15D and B is RVIV-15E. Building selection, accepted label, history and a trusted key event are required. Each browser pair reports all 40 actions per side, median, nearest-rank p95 and the number strictly below 50 ms. Host measurements use separate clocks for Review and Apply. A 50 ms reading misses the goal. Scope checks and pixel comparisons use independent processes outside the scored intervals.
