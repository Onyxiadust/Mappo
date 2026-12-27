# RVIV-01 · Terrain boundary work during building labels

The qualified editor assigns a fresh work meter to each review and Apply. Only a normalized single-building label request marks that meter. A weak key selects a pure boundary calculation and carries no geometry, cache of accepted results or permission information. Explicit checks, reconstruction, history packing, canonical comparison, independent admission and final drawing are unchanged. Each detached ring still passes the complete area check before the nested boundary scan. Terrain generation, unqualified hosts, history replay, other edits and ordinary imports keep their existing path.

For each parent edge, compute its bounds once. If either coordinate interval is strictly separated from the child edge, the first comparison of the original segment predicate must return disjoint. Every remaining pair uses the original exact predicate in its original order. Equality counts as a possible contact. There is no distance tolerance. The interior witness, parent chain checks and unrelated band checks remain mandatory.

A skipped full call still costs one unit for visiting the pair and one unit for the segment comparison. Pending charges never exceed the remaining native budget. Flush before the next exact predicate and at the end of the scan. If fewer than two units are available, use the original visit and predicate so that even a one-unit shortfall fails at the same point. The optimization depends on that precise work contract. Rerun the full differential test if the native segment predicate, ring validation or meter implementation changes.

## Focused reproduction

Use the project's Node 24.24.0 toolchain and both Playwright browsers outside the export. Run from the maintained root or the extracted Source folder. Supply the trusted RFX-02 HTML via REF for before/after tests. The two independent pins are checked before executing either editor. Optional additional archived inputs are selected by RVIV_AURELIS and RVIV_CROWN. CHROMIUM may point to a local executable.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVIV-01.html
pin=$(node -p "require('./tests/rviv01/reference.json').sha256")
node --expose-internals tests/rviv01/terrain.cjs "$app"
node --expose-internals tests/batch11/world.cjs "$app" "$pin"
node tests/rviv01/controls.cjs "$app" firefox handoff
for browser in firefox chromium
do
  node tests/rviv01/controls.cjs "$app" "$browser" labels
  node tests/rviv01/controls.cjs "$app" "$browser" reload
done
```

Use the following additional comparisons with the prior editor. Keep scored timings separate from diagnostic calls, heap collection, builds and other loads. The interleaved run starts two fresh offline processes, waits for prepared views and measures one action at a time. Reverse the first side for a second independent run. The clock starts with Tab after text entry and stops on the second animation callback. Verify the accepted value and history depth on each action. A pair is never a pooled sample. Keep exact timings including stalls.

```sh
node --expose-internals tests/rviv01/compare.cjs "$REF" "$app" timing West Old Fernford Small
node --expose-internals tests/rviv01/compare.cjs "$REF" "$app" profile West Old
node --expose-internals tests/rviv01/compare.cjs "$REF" "$app" verify Fernford Small Old West
for browser in firefox chromium
do
  node tests/rviv01/pixels.cjs "$REF" "$app" "$browser"
  node tests/rviv01/interleave.cjs "$REF" "$app" "$browser" A
  node tests/rviv01/interleave.cjs "$REF" "$app" "$browser" B
done
```

The controls driver stages byte-identical RFX-01 and RFX-02 tests beside the RVIV-01 reference in a temporary directory. It leaves historical source and pins intact. The terrain test compares equivalent incoming bands and every tested budget using the actual emitted predicate factory. The comparison driver uses deterministic host clocks and entropy for functional runs. Timing uses one warm-up then ten measured iterations per side. Profiling is diagnostic only.

Keep native full qualification pending until the owner authorizes a push. Roll back this batch by restoring the RFX-02 versions of the terrain provider, the build-review and reconstruction providers, the preview selector and the current guide, then removing only this test directory. Preserve prior local fixes and rebuild from source.
