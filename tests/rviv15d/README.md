# RVIV-15D · Terrain work during label validation

The offline editor binds its terrain preparation and occupancy checks through the existing elevation profile. This change touches only those two providers. The standalone Engine F manifest, native module inventory and compiler are unchanged.

A qualified building label Review and Apply each receive a fresh private work meter. During Apply the reconstructed candidate and the original project both need geometry checks. Their terrain inputs are often identical. The bound preparation factory uses the existing exact ring and containment comparison within one meter. A different meter or a different factory starts empty. No lookup uses a world ID, name, revision or hash to infer equivalence.

The engine reads and detaches the terrain rows on every visit. Intrinsic shape work can be reused only for the same ordered coordinates. Completed pair work also needs the same band order, IDs and parent links. Parent walks, validity checks, heights and slopes are read afresh. A match costs its original work. If the remaining allowance is too small the original calculation runs, so the first failing charge and diagnostic stay intact. The private table retains at most two ordered sets per factory and meter. It stores no accepted project or permissions.

Each qualified terrain support pass computes slope eligibility from the current entity once per band and the carrier rule once per feature. It still visits bands in order, charges every visit and runs the same contact and access checks. No placement, occupancy or clearance decision moves between passes. Other actions retain the ordinary slope checks. The independent Review, Apply, byte comparison and history checks remain in place.

## Focused reproduction

Start with the [preview guide](../rco08/README.md). Use Node 24.24.0, Playwright 1.62.1, Firefox 153 and Chromium 158 on a quiet machine. Supply the original RVIV-15C HTML as BEFORE and set CHROMIUM to your browser executable. Run the timing commands separately from profiling, builds and functional tests.

```bash
set -eu
after=artifacts/preview/MappoStudio-RVIV-15D.html
tests=tests/rviv15d
for browser in firefox chromium; do
  for first in A B; do
    node "$tests/interleave.cjs" "$BEFORE" "$after" "$browser" "$first" West
  done
done
node "$tests/interleave.cjs" "$BEFORE" "$after" firefox A Fernford
node "$tests/interleave.cjs" "$BEFORE" "$after" chromium B Fernford
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" timing West
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" repeat West Fernford
node --expose-internals "$tests/terrain.cjs" "$after"
node --expose-internals "$tests/failure.cjs" "$BEFORE" "$after"
node --expose-internals "$tests/compare.cjs" "$BEFORE" "$after" verify Fernford Small Old West
node --test tests/native-world-{land,structure,archive}.test.js
for browser in firefox chromium; do
  node "$tests/pixels.cjs" "$BEFORE" "$after" "$browser"
  node --expose-internals "$tests/controls.cjs" "$after" "$browser" labels
done
```

The timing driver alternates real Tab commits between separate processes on the same fixture. A is RVIV-15C and B is RVIV-15D. Building selection, accepted label, history and a trusted key event are required. Each browser pair reports all 40 actions per side, median, nearest-rank p95 and the number strictly below 50 ms. Host measurements use separate clocks for Review and Apply. A 50 ms reading misses the goal. Scope checks and pixel comparisons use independent processes outside the scored intervals.
