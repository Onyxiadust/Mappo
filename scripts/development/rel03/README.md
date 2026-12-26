# Royal Elevation II · REL-03 World compatibility

21 December 2026 · MappoStudio · Development-only comparison

**Proceed to REL-04.** The prototype matched all 14,511 observed terrain point queries and 17,706 additional boundary checks across five fixed World recipes. The production engine retained control. Every normalized output matched its REL-02 baseline.

| World | Terrain snapshots | Native calls | Distinct points per snapshot, summed | Calls on elevated or depressed bands | Additional boundary checks |
|---|---:|---:|---:|---:|---:|
| Flat 1 | 1 | 444 | 277 | 0 | 0 |
| Plateaus 2 | 2 | 5,930 | 5,444 | 4,171 | 3,282 |
| Mountains 1 | 1 | 2,853 | 1,478 | 700 | 4,308 |
| Rivers 1 | 2 | 3,083 | 3,023 | 1,223 | 7,962 |
| Hills 1 | 1 | 2,201 | 1,209 | 1,103 | 2,154 |
| **Total** | **7** | **14,511** | **11,431** | **7,197** | **17,706** |

## Method

A Node loader instruments the exported native terrain preparation function in memory for this test process only. During World generation, each successful surface lookup returns the native object unchanged. The observer evaluates the same coordinates with the REL-02 prototype and compares the complete answer, including supporting band identity. A mismatch records the recipe seed, coordinates and native answer with the assertion difference. The observer uses no random draws or planner work meter.

The adapter triangulates each admitted outline using ear clipping. Within a band the triangles are flat. For nested bands it computes signed heights along the parent chain and chooses the deepest covering band. It distinguishes perimeter edges from internal diagonals and uses the existing exact orientation primitive near boundaries. The native engine uses polygon winding. These are separate membership algorithms with a shared orientation primitive.

The first run recorded native results for detached replay. A second run compared both implementations in the same generation process. Replay summaries from both runs were identical. Counts above describe one run. The files retain one response and a repeat count per coordinate and terrain snapshot. Queries include terrain checks during generation and validation. They do not represent separate placement decisions.

All five runs matched the REL-02 normalized project, canvas, palette and scatter hashes, entity counts, relationship counts, settlement core request and target totals, and archive lengths. As in REL-02, the census normalization masks 32-character lowercase hex strings to remove fresh namespaces. This checks map content without requiring byte-identical IDs.

## Why the extra edge tests matter

No observed World query landed exactly on a cliff. The replay checked 2,951 generated vertices, then tested each edge at its computed midpoint and at offsets of 0.001 m and 0.00000000001 m in both directions. Only 1,009 of the 2,951 computed midpoints landed exactly on a rim in binary floating-point coordinates. Treating every approximate midpoint as a cliff would have produced false positives. All 3,960 exact rim cases agreed on both support identities and heights.

All nine REL-02 tests and four new tests passed. New cases cover a concave outline with a collinear edge, reversed winding and reordered bands, an adjacent floating-point coordinate on either side of a diagonal, ancestor height and support changes, and missing or cyclic ancestry. An initial error misclassified a missing parent as a cycle. The adapter now checks parent existence first. Replaying the captured data after this fix produced the same summary.

## Limits and next work

This is evidence for existing flat and stepped terrain on the five selected recipes. It does not establish compatibility for generated continuous inclines, water simulation, every placement heuristic, production work budgets or interactive performance. No generator caller switched to the new answers. No browser run, full census, CI changes, save changes or GitHub push were performed.

REL-04 should use the saved traces to compare cold preparation, repeated point queries, and rebuilds after local and ancestor changes. Retain the exact rim probes and verify cache state cannot change decisions. Measure full-width roads and foundations separately with the REL-02 fixtures. Keep the live generator unchanged until performance and correctness are both demonstrated.

## Reproduce

Use Node 24.24.0 in the matching Mappo worktree, based on e419726627315e1e7bd3c710cfccbe4213ee9b30 with existing local changes. The archive contains scripts/development/rel03 and the three required REL-02 files, plus captured data in rel03-traces. Extract in a scratch directory. Copy only missing development files into the corresponding repository locations. Set TRACE_DIR to the extracted rel03-traces directory. Run from the repository root.

~~~bash
node --test scripts/development/rel0{2/ground,3/bands}.test.mjs
node scripts/development/rel03/replay.mjs "$TRACE_DIR" > replay.json
cmp scripts/development/rel03/results.json replay.json
~~~

For a fresh live comparison, use an empty scratch directory.

~~~bash
scratch=$(mktemp -d)
node scripts/development/rel03/capture.mjs "$scratch"
node scripts/development/rel03/replay.mjs "$scratch" > "$scratch/results.json"
cmp scripts/development/rel03/results.json "$scratch/results.json"
~~~
