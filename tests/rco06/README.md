# RCO-06 · Camera, rendering and background tiles

This is a local development checkpoint on branch `feature/new-world-native-foundation` after RCO-05. The source revision is `09bf4802d06791925ef13eab1246653d3fbb6b73` with the six numbered local patches. Version 0.4.0-dev, Schema 12, the protected engine, rollback and standalone RRS-05 delivery path are unchanged. The private camera build is for qualification. Keep the standalone editor on the verified path in AGENTS.md until the switch is separately approved.

## Historical source and execution order

This table describes RCO-06. For the selected camera profile and Chromium behavior see [RST-17](../rst17/README.md) and the [current probe guide](rv4.md).

The compiler reads `src/consolidation/camera/profile.json` and 41 named JavaScript modules. The profile selects 61 declarations or initializers from ten original owners, including 21 confined to the preview editor. The linker resolves named imports and lexical positions before emitting one classic script. It distinguishes the wheel handler with passive events disabled from the bridge capture guard. A missing import, source file, owner or insertion point, duplicate binding, unregistered module or unconsumed retirement fails the build. For a routine code change, edit the supplying module. Update the reviewed inventory and profile digest only when changing membership. The private graph accepts no historical HTML inputs.

| Stages | Source within camera | Responsibility |
| --- | --- | --- |
| RV4-03, 03B, 04, 04B, 05 | render, yards, terrain, camera/frames.js | Native scene, studio, clipped submissions, moving ground and water, yard motion and complete stills |
| RV4-06, 07, 07B, 07C, 07D | navigation, camera/pan.js, camera/crop.js, terrain/cliff-stamps.js | Frame scheduling, pan and zoom coverage, cancellations, selection-safe restore and contact shadows |
| RV4-07E, 07F, 07G, 07H | ground, editor, labels/measurement.js | Sample reuse, workbench sync, Firefox layers and cached text metrics |
| RV4-07I, 07J, 07K, 07L | camera/pan.js, labels, editor/borders.js | Label insets, contour placement, sign bounds, borders and dashed outlines |
| RV4-08, 08B, 08C, 09 | camera/stills.js, terrain/base.js, terrain/cliff-stamps.js | Exact stills, first-paint terrain capture, water geometry, bounded buffers |
| RV4-10 | ground/sampler.js, ground/jobs.js | Worker program, transferable pixels, generation ownership, cancellation, teardown and fallback |
| RV4-11, 11A, 11B | camera/atlas.js, camera/uncached.js, travel, navigation | Visited tiles across scales, long gestures, final sharp frame, late input and Firefox timing |

The full native drawing path is `nwRenderPresentation` → `nwDrawNative`. It can be called with no motion, cached base or terrain override. The studio uses its own entry. For normal travel, `nwTravelPresentation` passes control to `nwCameraPresentation`. A miss or an ineligible view can still use `nwCameraUncached` → `nwDrawCameraFrame`. Bypassing the atlas does not disable every lower-level reuse option. Compare against the independent native render as well.

RV4-08C **replaces** the earlier 08B base builder. It captures the terrain and water in the real draw before upper layers. The separate geometry for bridge shadow clipping remains available on a water cache hit. The camera module retires the provisional RCO-05 `landscapePoses` and `drawSettledLandscape` bindings. The older profile still builds independently. RV4-11 **wraps and retains** its prior path for ineligible frames. Neither the travel sheet nor a scaled motion image may be promoted to a final view.

## Raster and zoom corrections

- A cliff stamp made on one backing size can differ subtly from a freshly drawn shadow at another size even for an integral displacement. Compare both backing dimensions before reuse. For selected authored terrain, use the same padded raster and collision grid as the clean view. Discard that marked image immediately. The original Chromium hill sequence reached a 25-pixel difference on the restored editor. The direct editor must agree exactly before and after reopening, and with the restored editor's reopened image.
- With adaptive navigation disabled, the historical view can differ immediately after changing ground coverage and after turning textures off and back on. Keep both reference observations. Require both direct views to match the reference after the full round trip. The ordinary adaptive sequence also retains the original strict comparison.
- A wheel sequence can finish a few floating-point steps from the same zoom. The first private timing run exposed avoidable atlas misses across both maps. Only the lookup key can reuse a prior scale. Its deviation must fit 32 machine epsilons relative to the scale and project to less than one ten-millionth of a backing pixel across the visible grid. The fractional phase and detail level must match. Saved cameras and render transforms retain their original precision. The regression test checks roundoff, eight-pixel pan overlap, a quarter-pixel miss, a meaningful scale change, scene invalidation and a cascade threshold.

The live checks retain raw warm views as well as fresh reference renders. Both browsers showed four changes in the Old Trails sequence. The narrow view uses the full margin, Hybrid and Physical discard stale cliff stamps, and the wheel return preserves the exact original image even when its saved zoom is one floating-point step above 10. Test a stable camera, scene, pixel ratio, sample origin and mode. Report every difference and require exact pixel equality to the independent full render for a corrected stale view. No visual tolerance, rescaling or rounding of digests is used. See [live.md](live.md) for the browser observations and [rv4.md](rv4.md) for the original probes. RCO-07 owns RV5 picking, selection overlays and partial redraw. RCO-08 owns full qualification and delivery activation.

## Reproduce

Use the Linux setup in [RCO-01](../rco01/README.md) with Node 24.24.0 and bundled Acorn 8.19.0, @napi-rs/canvas 0.1.100, Python 3.12 with assertions, Pillow 13, psutil and Playwright 1.62.0. Set CHROMIUM to an alternate browser executable if needed. Tests execute trusted project code. Never rely on a delivered HTML file as feature source. Create two clean source copies without outputs and run these commands from the first, with the second at ../Source-B. Keep reports outside both trees. Run browser checks serially.

```sh
set -eu
E="$(mktemp -d)"
T=tests/rco06
D=artifacts/rrs
REF="$D/MappoStudio-RRS-05.html"
RDA20="$D/MappoStudio-RDA-20.html"
C=artifacts/consolidation-camera/MappoStudio-RCO-06-private.html
H=ccf07591c100f46e8dcfeed17e1611a11681b2056f338e3511611ed41da9deaa
REFERENCE_SHA=f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a
for src in . ../Source-B; do
  (
    cd "$src"
    npm run build:rco06
    npm run verify:rco06
    echo "$H  $C" | sha256sum -c -
    for profile in rco05 rco04 rco03 rco; do
      npm run "build:$profile"
      npm run "verify:$profile"
    done
    node scripts/development/native-playable.mjs
    node scripts/development/native-playable.mjs --verify
    npm run build:history
    npm run verify:history
    npm run test:rrs -- integrity
    echo "$REFERENCE_SHA  $REF" | sha256sum -c -
  )
done
cmp "$C" "../Source-B/$C"
cmp "${C%/*}/receipt.json" "../Source-B/${C%/*}/receipt.json"
cp "${C%/*}/receipt.json" "$E"
node tests/rco01/freeze.cjs "$D" "../Source-B/$D" "$E/frozen.json"
node --expose-internals "$T/structure.cjs" "$REF" "$C" "$H" "$E/structure.json"
node --expose-internals "$T/rv4.cjs" "$RDA20" "$REF" "$REFERENCE_SHA" "$E/rv4-reference.json"
node --expose-internals "$T/rv4.cjs" "$RDA20" "$C" "$H" "$E/rv4-candidate.json"
node --expose-internals "$T/zoom-key.cjs" "$C" "$H" "$E/zoom-key.json"
python3 -B "$T/controls.py" "$E/controls.json"
for test in maps base; do
  node --expose-internals --expose-gc "tests/rco05/$test.cjs" "$REF" "$C" "$H" "$E/$test.json"
done
node --expose-internals --expose-gc tests/rco05/habitat.cjs "$REF" "$C" "$H" "$E/habitat.json" "$E/frames.json"
node --expose-internals tests/rco05/capacity.cjs "$D" "$C" "$H" "$E/capacity.json"
mkdir -p "$E/reference-exports" "$E/exports"
python3 -B tests/rco05/browser.py "chromium" "$REF" "$REFERENCE_SHA" "$E/chromium-reference.json" --captures "$E/reference-exports/chromium"
python3 -B tests/rco05/browser.py "chromium" "$C" "$H" "$E/chromium-direct.json" --captures "$E/exports/chromium"
python3 -B tests/rco05/browser_compare.py "$E/chromium-reference.json" "$E/chromium-direct.json" "$H" "$E/chromium-pair.json"
python3 -B tests/rco03/browser.py "chromium" "$C" "$H" "$E/chromium-hill.json"
python3 -B "$T/returns.py" "$REF" "$C" "$H" "$E/returns.json"
```

Follow [live.md](live.md) for worker, input and full-render checks with CANDIDATE set to C, CANDIDATE_SHA to H and OUT to E. Use [perf.md](perf.md) for alternating timings, memory and clean builds. Keep the named output files in E. Run `python3 -B tests/rco06/check_evidence.py "$E"` to re-evaluate the saved comparisons. A persistent threshold overage blocks cutover. Keep every session, including outliers. The evidence directory in the archive also contains exact source and build identities and the offline report generator.

## RCO-06A · Follow-up on the two performance exceptions

Apply RCO-06A.patch after RCO-06.patch. The maintained compiler now keeps a compact index of the 179 native modules during inspection. It shares the syntax tree and free names for an identical factory passed to the next profile. It still validates the exports of every file, native combined declarations, all profile-specific bindings, the linked body and the final script. No state survives a build.

Use [the serial Chromium protocol](memory.md) for the disputed Old Trails memory measurement. The original comparison remains the source of evidence for gestures, timings and other scenarios. For compilation, run the existing [paired clean-build test](perf.md) without options so the same compiler builds both profiles. Collect the build and memory results separately on a quiet host. Keep the original evidence under History, including the blocked results. The comparison script checks the source identity and recomputes the new decisions. It also prints the strictest original build limits for context.

From the source root, set E to the new evidence directory, REF and C to the rebuilt HTML files and PRIOR to the unchanged RCO-06 source root. Use the independent clean builds, matching verifiers and controls above. The audit preloads a parser counter in separate diagnostic processes only. Each must reproduce the entire uninstrumented compiler result.

```sh
python3 -B tests/rco06/memory.py "$REF" "$C" "$E/memory.json" --verify
python3 -B tests/rco06/check_performance.py "$E"
python3 -B tests/rco06/compiler_audit.py "$PRIOR" "$E" > "$E/compiler-replay.json"
cmp "$E/compiler.json" "$E/compiler-replay.json"
```
