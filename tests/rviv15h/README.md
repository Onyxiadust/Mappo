# RVIV-15H · Incremental polygon validation for building labels

## Scope

Engine F keeps the work cost of a successful polygon check under the exact frozen input. Review, the independently reconstructed Apply and the original history endpoint each have separate tables. A label never supplies a geometry result. A successful structural check for this project and its owned label scope must come first.

Source coordinates use the frozen polygon list. A projected building uses the entire geometry object, including its transform. Projection and bounding boxes are rebuilt for the current map. Detached terrain checks have a separate table because they use unfiltered arithmetic. The provider checks each band and copies its ring as usual. The ordered coordinates of that copy must match the current source before a previous cost can be used.

The current work meter pays the same amount on a hit. If the remaining budget is smaller, the ordinary predicate runs and reaches the same failing charge. Small integer rings in Apply can depend on previous translations in the same pass. These rings, including holes, stay on the ordinary path. Drafts, pair telemetry, trial scans, local geometry proofs and operations outside the label scope retain their previous behavior.

Only successful local predicates produce entries. Private weak keys allow the corresponding costs to disappear when their frozen inputs become unreachable. No transformed polygon, world, permission or review receipt is stored by these tables. The temporary terrain context closes even when a check throws. The save format and history accounting remain unchanged.

## Focused checks

The polygon suite compares both pinned builds at every work limit on two compact fixtures across all three roles. It exercises winding, short edges, holes, multipart shapes, terrain, translation history, pose changes, overlapping buildings, interrupted checks, ordinary edits and telemetry. The transaction suite checks exhausted work at each geometry and post-preparation structure call, successful retry, history, and a second rename. The cold test reports weak entries reachable from the current roster and checks a fresh reopen.

## Focused reproduction

Start with the [preview guide](../rco08/README.md). Use Node 24.24.0, Playwright 1.62.1, Firefox 153 and Chromium 158 on a quiet machine. Supply the original RVIV-15G HTML as BEFORE and set CHROMIUM to your browser executable. Run the timing commands separately from profiling, builds and functional tests.

```bash
set -eu
after=artifacts/preview/MappoStudio-RVIV-15H.html
tests=tests/rviv15h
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
node --expose-internals "$tests/polygons.cjs" "$BEFORE" "$after"
node --expose-internals "$tests/structure.cjs" "$BEFORE" "$after"
node --expose-internals "$tests/serialization.cjs" "$BEFORE" "$after"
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

The timing driver alternates real Tab commits between separate processes on the same fixture. A is RVIV-15G and B is RVIV-15H. Building selection, accepted label, history and a trusted key event are required. Each browser pair reports all 40 actions per side, median, nearest-rank p95 and the number strictly below 50 ms. Host measurements use separate clocks for Review and Apply. A 50 ms reading misses the goal. Scope checks and pixel comparisons use independent processes outside the scored intervals.
