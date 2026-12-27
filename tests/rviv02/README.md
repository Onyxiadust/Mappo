# RVIV-02 · Undo and Redo

The local preview uses Engine F. Undo and Redo already create a fresh meter and independently check both stored projects against their canonical manifests. The replay proof provider opts that meter into the terrain module's existing ring comparison. It keeps the separate geometry indexes, relationship checks, live-world comparison, manifest checks, allocation rules, plan reconstruction and atomic switch of history stacks. The native history format, capacity, work limits, saves and full repaint are unchanged.

## What can be shared

The scope is one qualified replay meter and one bound terrain factory. A second operation cannot look up that work. The private weak map never uses a document, entity, identity hash, label or revision as proof. The factory first reads plain data descriptors and detaches finite points. It validates record fields, IDs, heights, parent chains, depths and slopes on each invocation.

* An intrinsic planar shape check depends on the complete ordered coordinates of one hole-free ring. The terrain rows have fixed geometry kind and z. The existing comparison checks every x and y with Object.is.
* Contact and strict containment depend on those coordinates, the ordered IDs and parent links. A change to any of those inputs requires fresh pair tests. The first pass uses RVIV-01's metered disjoint-edge check. Touching boxes still go to the exact segment predicate.
* Only successful computations have a cost to reuse. Each hit debits its original work. Insufficient remaining work goes through the ordinary calculation to reproduce the exact first failing charge. Each roster is bounded by the existing map limits and the existing factory retains at most two rosters for a scope.

An exception before commit leaves the previous state and history available. The compiler profile selects one additional nested provider. The compiler checks the new exact profile digest, 74 elevation modules and 225 providers. No history data, worker, visual restoration or persistence change is involved.

## Focused verification

Use Node 24.24.0 and Playwright with Firefox and Chromium. REF points to the verified RVIV-01 file. Set CHROMIUM for a custom executable. Use a quiet host, run scored actions sequentially and collect the Chromium profile separately.

```sh
set -eu
npm run build:preview
npm run verify:preview
APP="$PWD/artifacts/preview/MappoStudio-RVIV-02.html"
suite=tests/rviv02
node --expose-internals "$suite/limits.cjs" "$APP"
node --expose-internals --expose-gc "$suite/history.cjs" "$APP"
node --expose-internals "$suite/replay.cjs" "$REF" "$APP" verify Fernford Small West Old
for first in A B
do
  node --expose-internals "$suite/replay.cjs" "$REF" "$APP" "$first" West Fernford Small Old
  for browser in firefox chromium
  do
    for map in Westmarch Fernford Small
    do
      node "$suite/timing.cjs" "$REF" "$APP" "$browser" "$first" "$map"
    done
  done
done
node "$suite/profile.cjs" "$APP"
node "$suite/controls.cjs" "$APP" firefox handoff
for browser in firefox chromium
do
  node "$suite/controls.cjs" "$APP" "$browser" labels
  node "$suite/controls.cjs" "$APP" "$browser" reload
  node "$suite/pixels.cjs" "$REF" "$APP" "$browser"
done
```

The differential host test compares the complete revision chain, deterministic save bytes, project values, raw document order between builds, render plan and work receipts. It drains the work meter on the second independent geometry pass in both directions and tests a successful retry. It also requires one fewer intrinsic check per unchanged terrain ring on each replay. A missed optimization fails that assertion. The long sequence checks the audit's final project digest. Timing uses a warm-up at index zero and ten measured actions in each direction per side. A identifies RVIV-01 and B identifies RVIV-02. The click handler and second animation callback are separate endpoints. Neither establishes physical monitor latency. Use settled pixel checks separately.

For rollback restore the previous terrain module, profile, compiler inventory, preview selector and current guide together. Remove only the new replay provider and this test directory. Keep RFX-01, RFX-02 and RVIV-01 in place. Rebuild and verify RVIV-01. Full hosted qualification remains pending owner authorization to push.
