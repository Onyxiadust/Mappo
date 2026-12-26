# RCO-08 offline browser comparison

Use these paired comparisons to investigate differences with the frozen renderer. For current offline tests and their acceptance criteria, see [RDG-05](../rdg05/README.md).

Use Python 3, Playwright Chromium and Firefox, and Pillow. Set `CHROMIUM` or `FIREFOX` for compatible executables outside the usual installation. Run from the repository root. Set `REF` to the verified RRS-05 HTML. Set `A` and `B` to the independently built standalone HTMLs from clean source and the separately extracted source archive. Set `H` to their independently verified shared digest and `E` to an existing evidence directory outside the checked source.

```bash
set -e
old=f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a
mkdir -p "$E/A" "$E/B"
for engine in chromium firefox
do
  base="$E/browser-reference-$engine.json"
  python3 -Bu tests/rco08/browser.py "$engine" "$REF" "$old" "$base"
  python3 -Bu tests/rco08/browser.py "$engine" "$A" "$H" "$E/A/browser-$engine.json" --reference "$base"
  python3 -Bu tests/rco08/browser.py "$engine" "$B" "$H" "$E/B/browser-$engine.json" --reference "$base"
done
```

The runner requires fresh output paths. Use the same browser version, operating environment, fonts, 1432 × 1000 viewport and device scale 1 throughout. Allow time for multiple real browser launches. Run separately from timing trials.

## What is measured

RW-15 plants editable trees and shrubs on opening a forest. For cross-editor comparisons, both editors receive a copy of each pinned map with only the tree and shrub recipes removed. Ground paint and other scatter remain. The interaction and redraw tests also repeat their checks on the original maps in RW-15. The [map suite](maps.md) checks planting against the historical positions.

All interactive checks run on byte-identical copies of the original files at offline file URLs. The harness checks the loaded inline script, startup and mount counts, browser errors, network activity and input bytes. Chromium also checks the navigation response. The only extra editor hook generates independent full-paint evidence on a temporary **reference** copy.

- **Wayfarers and ground detail.** Reuse the RCO-05 landscape flow. Compare 15 fixed map canvases, including display modes, coverage, textures, detail and overrides. Compare three downloaded PNGs for the city, viewport and reopened viewport, decoding each to RGBA and checking the native export preview. Compare saved state and accepted snapshots before and after editing, export and reopening.
- **Generation Studio.** Use the Wildmere preset and observe actual terrain and regional worker replies. The test hashes both returned documents, checks the visible preview changes after adjusting density, coverage and detail, and verifies previewing leaves the editor untouched. Accept the generated world and preserve its exact identities through save and reopen. Compare the shared content after normalizing the newly issued world and allocation IDs in the selected RCO-05 domains. Check the 2,883 seeded plants and the added companions separately.
- **Studio pixels.** Newly issued identifiers affect artwork variation. The two live preview hashes remain in each report. For an exact pixel comparison, a second dedicated worker runs the same embedded Studio program. It receives a detached clone of the actual regional request with fixed world, document and allocation identifiers in its input survey. The resulting normalized regional document must match the live regional preview. Compare pose and normalized output across builds. The 896 × 640 overview changes with editable vegetation and must match exactly across two fresh worker runs in RW-15. This extra render uses the regional request's original density, detail 42 and coverage 63. The accepted live world separately uses density 81, detail 42 and coverage 63. The harness never changes the editor's random generator, accepted world or worker replies.
- **Dense and mountainous maps.** Westmarch has 894 buildings. Highland Crown has 31. Each contains 26 terrain bands. Use the same cameras on paired controls, compare loaded projects, settled frames, full accepted snapshots and complete saved maps except the save timestamp, then compare two more decoded viewport PNGs. Each export must leave the accepted state intact. Reopen the original maps with vegetation in RW-15 and require identical saved content, settled views and PNGs across the round trip.
- **Camera and workers.** Repeat the RCO-06 live cases on each supplied file, including typed buffer transfers, held results across a map replacement, obsolete callbacks, early invocation of the idle cleanup callback, denied worker creation, error recovery, pan, wheel, resize, view changes and undo. Require the exact saved cameras. Verify the four worker-denied frames against normal and historical navigation. For the 21 live frames, keep every difference in `comparison.warmDifferences`. Hybrid and Physical must match fresh and cold RRS-05 paints. The old warm images must match the reconstruction using the previous terrain stamps. The wheel return and the switch back to Artistic must exactly restore the wide view and its independently rendered pixels. At the first drag after replacing the map, compare both editors with independent paints by the historical renderer. The old editor takes an intermediate terrain copy and the current restore paints directly. These paths can round translucent edges differently in Chromium. Each must match its own control exactly. All other frames must match their historical counterparts. See the RCO-06 live checks for the backing-size and wheel-roundoff details.

The separate RCO-07 interaction suite covers popup behavior, overlapping picks, vertex mode, editing and refusal. The browser checks here make no timing claims.

## Evidence collection options

A reference run can accept `--sealed-motion HISTORICAL COMPARISON` with the verified RCO-06 reports for that exact browser and RRS-05 digest. This reuses only the original RRS-05 motion observations and historical native-paint evidence. It records both source report hashes in `workers.sourceReports`. No candidate can use this option.

For parallel scheduling, add `--case studio`, `--case worlds` or `--case workers` to capture a single section in a fresh JSON file, omitting the reference arguments. Then add `--parts STUDIO WORLDS WORKERS` to the normal comparison command with those three paths in order. With sealed historical motion, pass only the Studio and worlds parts. The final command verifies browser versions, script identities, completed checks and input digests and applies the same paired comparison. Keep the raw observations separate for each copy.

## Chromium Artistic mode after idle preparation

Run the paired check separately, with an unused output directory.

```bash
python3 -Bu tests/rco08/browser-artistic.py "$REF" "$A" "$H" "$E/artistic"
```

The check captures 12 Wayfarers frames on each of three passes through Hybrid, Physical and Artistic. The first and last passes switch immediately. The middle pass waits 2.4 seconds at Full Detail so the 1.6-second idle preparation can run. The test observes real idle callbacks and fails if preparation occurs on the wrong pass.

All 36 frames require exact RGBA comparisons. On the delayed pass, compare the three returns to Artistic (immediately, after 320 ms and after moving the pointer away) to the historical Full Detail control. [RW-02](../rw02/README.md) preserves pixels that are already visible during idle edge fills. Require zero changed pixels, zero channel delta and no changed bounds. Compare the other 33 frames directly to their historical counterparts. The report includes both the historical return and the expected Full Detail hash for the delayed pass.

Replaying the archived RCO-08 build still compares all 36 frames directly to RRS-05. On Chromium 158 those two historical builds changed the same 51 pixels in the upper-left tile by one channel level after idle preparation. Neither comparison allows a per-pixel tolerance.

The directory contains `candidate.json`, `reference.json` and `comparison.json`. To recheck existing observations, use a new output directory and append `--parts PATH_TO_CANDIDATE_JSON PATH_TO_REFERENCE_JSON`. This validates the HTML and inline-script digests and reruns the paired assertions without opening Chromium.
