# MappoStudio · REL-04 Royal Velocity

21 December 2026 · Local development prototype

**Proceed to REL-05 on empty ground.** Keep the index and cache in the experimental path. Point answers agreed across the complete recorded workload. The indexed path costs more to prepare and retains more memory. It pays off when a map receives enough queries or repeated height edits.

## Local results

Median elapsed times from three measured passes per implementation after one warm-up. Each run used Node 24.24.0 on the same host. The reference retains its existing ring-and-height cache across edits. The indexed version uses one session per snapshot. Reference and indexed runs used separate processes in sequence. Totals are medians of paired operations within each pass, so they need not equal sums of individual medians.

| Operation | Reference | Indexed | Result |
|---|---:|---:|---:|
| Prepare seven World snapshots | 489.75 ms | 607.01 ms | 24% slower |
| First 14,511 lookups | 794.21 ms | 341.45 ms | 2.33× faster |
| Preparation plus first lookups | 1,283.96 ms | 1,017.07 ms | 1.26× faster |
| Repeat identical lookups | 650.86 ms | 12.48 ms | 52.15× faster |
| Prepare revised terrain | 278.09 ms | 11.27 ms | 24.68× faster |
| Revision plus full lookup pass | 888.58 ms | 124.13 ms | 7.16× faster |
| Prepare 128 inclined triangles | 13.82 ms | 5.16 ms | 2.68× faster |
| Ten foundation queries | 6.24 ms | 2.05 ms | 3.05× faster |
| Five full-width road queries | 32.44 ms | 9.07 ms | 3.58× faster |

**Memory trade-off.** Across seven retained snapshots the median increase in used JavaScript heap after explicit garbage collection was 2.00 MiB for the reference and 5.68 MiB for the indexed path. Peak process RSS was 124.32 and 131.45 MiB respectively. The heap delta includes prepared terrain and point answers. RSS also includes the runtime, fixtures and transient allocations.

The five recorded recipes group repeated coordinates together. All recorded planning points for each snapshot fit in the cache. The repeat result is therefore a favorable case. The boundary stress replay exceeded cache capacity on some maps. On one mountain revision all carried entries were evicted before reuse. Cache misses affect speed only. The timings describe local terrain work and do not predict whole-world generation or browser frame rates. Sample variation was substantial. No release threshold was set.

## Implementation and safety

- A bounding-box tree narrows the set of bands and triangle planes. Conservative padding accounts for point tolerances. Canonical candidate order preserves edge answers and tied grade locations. The existing overlap, clipping, orientation and membership tests make final decisions.
- Level bands reuse their triangulated outlines at a local elevation of zero. Each revision recalculates absolute heights through the parent chain. Inclined meshes use the spatial filter with their original vertex heights.
- A session retains only currently referenced patch keys. Up to 4,096 point answers per snapshot are kept in insertion order. This experimental memory setting covers the largest recorded planning set of 2,975 distinct points per snapshot with headroom. It never restricts map contents. Zero capacity is tested.
- A move invalidates answers inside both old and new bounds, including rims. Changes to parents also invalidate nested children. Removed and added bands invalidate covered cells. Old handles remain usable. Failed preparation leaves the prior session intact.
- Revision bookkeeping still scans the roster and cached points and rebuilds the top-level index. Only geometry and unaffected answers are reused. Local invalidation assumes valid nested or disjoint bands. Continuous slope dependencies across adjacent tiles remain work for REL-05.

## Evidence

All 32,217 comparisons passed with point caching disabled, enabled and immediately repeated. They comprise 14,511 World queries including repeated coordinates and 17,706 additional edge probes. The replay matched the original REL-03 summary. A separate 29,137 comparisons used one sample per recorded coordinate per snapshot plus the boundary probes, checked both after editing and after restoring. Each non-flat snapshot raised its first root band by 100 mm. The flat snapshot served as a control. All 98 band instances reused their geometry across the height-only revisions.

All 27 Node test executions passed. These include the nine original ground tests run against both paths, four compatibility tests and five new tests for edits, invalidation, eviction, inclined geometry and thin boundaries. This pass did not regenerate worlds, run browser tests, change runtime files, alter save or history contracts, raise budgets, or submit to GitHub. Native work-meter equivalence and full CI qualification remain unverified for any future live integration.

## Reproduction

Use the matching Mappo worktree based on e4197266 with the existing local editor changes. The archive contains the experimental modules and required earlier fixtures, plus the recorded queries. Extract into a separate scratch copy of the repository to avoid overwriting earlier work. From that copy's root run the following commands.

~~~bash
cd scripts/development/rel04
node --test ../rel02/ground.test.mjs ../rel03/bands.test.mjs *.test.mjs
node verify.mjs ../../../rel03-traces > check.json
cmp verification.json check.json
node compare.mjs
~~~

To collect new timings, run the following in that scratch copy. These commands replace the two measurement files there.

~~~bash
node --expose-gc bench.mjs ../../../rel03-traces reference > reference.json
node --expose-gc bench.mjs ../../../rel03-traces indexed > indexed.json
node compare.mjs
~~~

The REL-02 and REL-03 research modules gained optional hooks for selecting candidates and observing replay. The default path remains the reference. All changes are local to development scripts.
