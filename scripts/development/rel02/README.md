# Royal Elevation II · REL-02 Ground Intelligence
21 December 2026 · MappoStudio · Read-only prototype

**Proceed to REL-03 in comparison mode only.** The planar surface representation passed the controlled cases. The current search algorithm is too expensive for live World planning. Keep the existing engine authoritative. No change to saves, UI, public APIs, generation or offline distribution.

## What the experiment answers

- At a point, return supporting surfaces, heights in millimetres and one-sided gradients. Report creases, sharp drops and points outside the supplied mesh separately.
- Across a convex foundation, clip every intersecting triangle and evaluate every resulting corner. A house can surround a peak even when all four corners are level. Report all positive-area supports separately from contact with a cliff.
- Along a road, examine both edges and the area between them. Return signed rise/run and cross-slope at the greatest absolute grade, with a witness point and segment index. Include bevel joins at bends. A cliff is a separate flag. Never treat a flat grade on either side as permission to cross it.

## Evidence

Nine Node tests passed. Two nested rectangular shelves, including a negative elevation, matched the native engine at 1,089 points. The peak fixture matched an independent formula at 441 points, including when triangle order and winding were reversed. A 2 m peak inside a foundation was detected despite all corners reading 0.5 m. A route with level endpoints reached 200% grade. Widening a road exposed a 50% bank. A bend caught a peak missed by both straight segments. A cliff clipping one corner and two level supports produced different answers.

The decimal slope test initially exposed a false crease. The same gradient was represented as 0.09999999999999998 and 0.10000000000000009. The prototype normalizes output gradients to 12 decimal places and stabilizes heights within 0.0000001 mm of a half-mm tie before rounding toward positive infinity at ties. Eighty shared-edge half-mm cases passed. These are experimental precision rules. Confirm them against production coordinate bounds before adoption.

## World reference runs

The unmodified World generator ran five fixed version 29 census recipes three times each, sequentially in Node 24.24.0. Every generated archive opened in the editor host. Each recipe reproduced its normalized fingerprint, counts and archive size across all three runs. The first raw comparison included fresh namespace IDs, so the final run follows the existing census convention of replacing 32-character lowercase hex sequences before hashing project, canvas, palette and scatter. This is a content comparison with the same normalization limitations as the census. Archive bytes are not expected to be identical.

| Recipe | Seed | Buildings | Bands | Water bodies | Median generation | Range |
|---|---:|---:|---:|---:|---:|---:|
| Flat 1 | 2253499551 | 254 | 0 | 4 | 3.62 s | 3.13–5.47 s |
| Plateaus 2 | 1530350304 | 139 | 7 | 6 | 5.11 s | 4.81–6.35 s |
| Mountains 1 | 4015278091 | 47 | 26 | 5 | 5.07 s | 3.67–8.68 s |
| Rivers 1 | 2326485587 | 15 | 19 | 1 | 2.84 s | 1.82–5.22 s |
| Hills 1 | 564707047 | 5 | 20 | 5 | 4.36 s | 4.28–6.81 s |

Building counts include every building entity. The requested and target fields in world.json are settlement core totals only. These cases characterize repeatability, not fulfillment of every placement request. The generator never called the prototype. Timings exclude archive reopening and hashing. Peak process RSS was 439,476 KiB across the run, including host checks. Timing variation is too high for a release threshold. Use paired runs and retain the larger mountain village and Great Divide for qualification.

## Prototype costs

A small diagnostic run produced these times in milliseconds. Preparation includes pairwise overlap checks. Each footprint is 1 m square. Each route spans the grid and grows in length with it. These single-process observations are useful for profiling, with no claim about browser frame times.

| Triangles | Prepare | Point | Footprint | Route |
|---:|---:|---:|---:|---:|
| 8 | 0.638 | 0.088 | 0.560 | 1.160 |
| 32 | 11.160 | 0.082 | 1.607 | 4.621 |
| 128 | 160.202 | 0.265 | 10.841 | 37.369 |

The reference implementation rescans the mesh for cliff checks at clipped vertices. REL-04 should index candidate triangles and edges, reuse prepared geometry and compare indexed results with this reference.

## Boundaries and next decision

The experiment consumes pre-triangulated, conforming synthetic patches. It does not yet triangulate arbitrary World outlines, certify mesh topology, handle concave or holed foundations directly, model curved roads or decide placement legality. Coverage and overlap checks use floating-point tolerances. Production validation, work meters, caching, browser tests and CI remain future work.

For REL-03, compare native and experimental ground answers at actual World planning decisions on a limited set of unchanged maps. Include nonrectangular bands and test boundary identity before changing any caller. Record the first disagreement with coordinates and seed. Preserve existing seed consumption and results. Keep the prototype detached if the comparison fails.

## Reproduce

Use the Mappo worktree based on e419726627315e1e7bd3c710cfccbe4213ee9b30 with the existing local editor changes. Extract the companion archive at the repository root. From scripts/development/rel02 run the following commands.

```bash
node --test ground.test.mjs
node measure.mjs
node baseline.mjs > current.json
node --input-type=module -e "import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; const rows=f=>JSON.parse(readFileSync(f)).rows.map(({recipe,result})=>({recipe,result})); assert.deepEqual(rows('current.json'),rows('world.json'))"
```

The standalone ground.mjs and measure.mjs use only Node. The native comparison and World baseline need the repository. Stored results are world.json and measures.json.
