# RVIV-15G · Incremental structural validation for building labels

## Scope and ownership

The structural validator in Engine F keeps three private weak maps for label preparation, Review and reconstructed Apply. They hold the cost of a successful local record check and the identity of its frozen allocation. Each phase can reuse only its own calculations for the same frozen record. The original history check continues to run independently. No record grants permission to apply an edit.

The Scribe still verifies deep immutability on every preparation. New preparation costs become available only after a successful walk. That table covers both entities and relations. The other two tables cover entities, with the existing candidate checks retained for relations. Owned passes exclude records that needed freezing and fall back for shared geometry or payloads in the same pass. An unchanged record still populates the current pass’s own shape indexes.

New and changed records follow the normal validator. A duplicate ID or insufficient remaining work for the whole record triggers the original sequence of checks and charges. Each pass checks allocation, duplicate IDs, capacity, imagery totals, policy, relationships and cross-record constraints. The cache does not enter a save or a history entry. Schema 12 and the acceptance limits are unchanged.

## Test coverage

The structure suite compares charged work, results and exact refusal diagnostics with 15F. Its small fixture spans every work allowance up to success in the three phases. Other cases exercise changed identities, reordered entities, shared objects, invalid labels and geometry, missing endpoints, duplicate IDs, changed allocation, invalid policies and failed preparation. The cold test counts entries reachable from the accepted Westmarch records and repeats after reopening the map.

The transaction suite forces exhaustion at each geometry and post-preparation structure call, then checks recovery. The serialization suite covers multibyte text, record offsets, work limits and independent buffers. Other checks cover terrain, browser controls, pixel equality, history and reopening saved maps.

## Focused reproduction

Start with the [preview guide](../rco08/README.md). Use Node 24.24.0, Playwright 1.62.1, Firefox 153 and Chromium 158 on a quiet machine. Supply the original RVIV-15F HTML as BEFORE and set CHROMIUM to your browser executable. Run the timing commands separately from profiling, builds and functional tests.

```bash
set -eu
after=artifacts/preview/MappoStudio-RVIV-15G.html
tests=tests/rviv15g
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

The timing driver alternates real Tab commits between separate processes on the same fixture. A is RVIV-15F and B is RVIV-15G. Building selection, accepted label, history and a trusted key event are required. Each browser pair reports all 40 actions per side, median, nearest-rank p95 and the number strictly below 50 ms. Host measurements use separate clocks for Review and Apply. A 50 ms reading misses the goal. Scope checks and pixel comparisons use independent processes outside the scored intervals.
