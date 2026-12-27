# RVIV-15F · Incremental serialization for building labels

## Scope and ownership

The qualified editor prepares a private token for a single target at a frozen revision. The native host and the active elevation Review provider pass it to Engine F's canonical writer. The writer still runs the relationship gate first. Review writes the proposed record. Apply independently reconstructs and writes the changed record and checks the complete result against Review. Apply also writes the original world for history.

The existing Scribe sorts the frozen records. For a label it also keeps their separate entity and relationship orders and the target position. The first eligible write prepares UTF-8 for the unchanged portions before and after the target and for the relationship list. Each subsequent eligible write assembles a fresh owned buffer, including a newly written target, fresh metadata and current byte offsets. Returned bytes have no shared backing storage with those private portions. The record array and target slot must match the source, with every other entity identical. Changes to the relationship list, an unknown target, a different Scribe, a broad edit or insufficient work for a combined charge use the ordinary path. The existing one-eighth changed-record threshold still applies.

Individual point fragments with ordered x and y keys, optionally followed by z, retain their normal comparisons and work charges. Other key sets keep the original canonical key order and sorting. History and Save retain the same format, accounting, validation and size limits. The label token belongs to the current preparation and is absent from history entries, saved files and the public API.

During the independent original-world check, the exact deeply frozen Scribe source can use its own RVIV-15E spatial table. Engine F requires the current private Apply scope, original project identity, closed candidate capture and matching Scribe. The flag is cleared on success or exception. The original never inherits a candidate proof. Each roster, permission, structural and dependency check still runs and the work charges remain intact.

## Test coverage

The serialization suite compares both editors directly, including Japanese, Hebrew, accented and combining text, an emoji, escaping, an empty label, the maximum label length, first and last record positions, a foreign Scribe, a second changed record and an invalid label. It checks exact bytes, palette bounds, history offsets, work and error diagnostics. It also overwrites returned buffers to exercise isolation. The incremental and failure suites probe tight terrain and geometry allowances, grid order changes, separate scopes, rejection, retry and recovery. The cold test inspects the weak entries reachable from the current world and repeats after a replacement.

## Focused reproduction

Start with the [preview guide](../rco08/README.md). Use Node 24.24.0, Playwright 1.62.1, Firefox 153 and Chromium 158 on a quiet machine. Supply the original RVIV-15E HTML as BEFORE and set CHROMIUM to your browser executable. Run the timing commands separately from profiling, builds and functional tests.

```bash
set -eu
after=artifacts/preview/MappoStudio-RVIV-15F.html
tests=tests/rviv15f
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

The timing driver alternates real Tab commits between separate processes on the same fixture. A is RVIV-15E and B is RVIV-15F. Building selection, accepted label, history and a trusted key event are required. Each browser pair reports all 40 actions per side, median, nearest-rank p95 and the number strictly below 50 ms. Host measurements use separate clocks for Review and Apply. A 50 ms reading misses the goal. Scope checks and pixel comparisons use independent processes outside the scored intervals.
