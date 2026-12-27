# RVIV-13B · Large policy target lists

**Scope.** After cycling from a region with 1,833 relationships to a settlement with five, Firefox spent most of the selection handler replacing options in the policy target list. Changing the selected option alone in the outgoing list avoids repeatedly choosing a default while that list is being removed. The same select element receives fresh options in the original order. The new entity becomes the default before the existing synchronous authority resolution runs. No work is postponed. There is no size cutoff, browser detection, new state, engine change or persistence change.

The only product source change is in src/consolidation/editor/cards/inspect.js. Keep the reset adjacent to replaceChildren, after preparing the incoming options. Do not clear the target early or call refreshAuthority between these statements. An empty selection must leave no targets and disable policy actions.

## Focused replay

Build and verify as described in [the preview guide](../rco08/README.md). Use Node 24.24.0, Playwright 1.62.1, Firefox 153 and Chromium 158. Set CHROMIUM to the local Chromium executable. From the source root, run the following with the exact RVIV-12 HTML path in A. The evidence package includes instructions for reconstructing A.

```sh
set -eu
B="$PWD/artifacts/preview/MappoStudio-RVIV-13B.html"
for engine in firefox chromium; do
  node tests/rviv13b/cycle.cjs "$A" "$engine" A A1
  node tests/rviv13b/cycle.cjs "$B" "$engine" B B1
done
for engine in firefox chromium; do
  node tests/rviv13b/cycle.cjs "$B" "$engine" B B2
  node tests/rviv13b/cycle.cjs "$A" "$engine" A A2
done
```

Run only B2 for a single regression check. The RVIV-12 pin selects the original selection behavior. The RVIV-13B pin requires the outgoing selection to be cleared at replacement. Do not change either pin to accommodate a different build.

The workload imports the full Crownreach fixture with a fixed camera. Click the overlap at the center of the map, then press C to select parcel 17148, regions 6145 and 6149, settlement 19271 and building 2614. The test verifies each trusted key, focus, selection, open card and unchanged world. Each fresh browser discards a single warmup cycle and records ten further cycles. The first callback and second callback are measured from keydown capture. Handler time ends at bubble. The second callback includes scheduling and is a responsiveness proxy. It cannot measure display presentation. Separate each browser, target and run. Do not estimate p95 from ten samples.

In run 2 only, after timing, policy.cjs checks option values and labels against actual entities and incident relationships. It also checks the pre-removal index, stable control identity, no spurious selection events, explicit relationship changes, clearing selection, disabled states, a direct denial, action changes, replacement with the same IDs but fresh permissions, and stale reference refusal. Canvas digests at the two key targets provide matched visual checks within each browser. The test-only wrapper is installed in memory and never included in the editor.

The separate label control reuses the original RFX-02 interaction suite with the new preview identity. Run it with node --expose-internals tests/rviv13b/controls.cjs "$B" firefox labels or the equivalent chromium command.
