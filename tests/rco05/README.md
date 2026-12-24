# RCO-05 · Ground, habitat, roads and canopy

This is a local development checkpoint based on 09bf4802d06791925ef13eab1246653d3fbb6b73 and the four earlier local patches. Version 0.4.0-dev and Schema 12 are unchanged. RRS-05 is still the standalone editor. Use the private profile only to develop and compare the consolidated source. Keep the editor, engine pins and rollback under the delivery rules in AGENTS.md.

## Where to make a change

Edit the module under `src/consolidation/landscape/` that supplies the behavior. The source profile lists 91 files, 176 declarations and initializers, and 16 native owners. Only 22 bindings need the surrounding editor or Studio scope. The static linker resolves the selected declarations before assembling one classic script. Native and context imports refer to declarations in the existing graph or enclosing factory. A change to a function body does not require editing the selection manifest. Changes to membership need a reviewed profile, pinned inventory and tests. Keep older profiles independently buildable.

| Work | Maintained source under landscape | Evidence |
| --- | --- | --- |
| RDA-13 through 13C | ground-detail.js, ground/item.js, ground/settings.js, ground/verge.js, editor/inspector.js, persistence/ | maps, structure and browser tests |
| RDA-14 | ground/country.js, ground/coverage.js, studio/ground.js, studio/frames.js, editor/display.js | browser controls, overrides, accepted snapshots and reopen |
| RDA-15 and 15A | forest/stands.js, forest/floor.js, forest/clearance.js, ground/meadow.js, placement/undergrowth.js, placement/survey-cache.js | maps, canopy, clearings and cliff probes |
| RDA-16 and final shoreline repair | shore/, placement/public-areas.js, placement/companions.js, placement/public-space.js | shore, capacity, edit, delete, clear and broken-queue tests |
| RDA-17 | roads/, studio/roads.js, studio/road-editor.js, placement/roadside.js, editor/settings.js | finishes, wear, forks, road ordering, bridge clearances and exports |
| RDA-18 | highlands/, placement/highlands.js, catalog/highlands.js | bedrock, rockfall and tree clearance |
| RDA-19 | settlement/, render/yards.js | approaches, fields, workshops, markets, custom lots and property wear |
| RDA-20 | habitat/, forest/crowns.js, forest/picking.js, render/scatter.js, render/export.js, editor/scatter.js | canopy, boundaries, wet transitions, PNG bounds and hit tests |
| Cross-stage dependencies | catalog/, render/presentation.js, render/terrain.js, render/viewport.js, render/labels.js, render/base.js, studio/world.js | order, native linkage, still-frame invalidation, seeded Studio handoff and exact fixed frames |

The source order and list of differences from the historical application are recorded in structure.json. Prior stage builders remain available for the comparison builds. The private compiler is restricted to its read-only source snapshot. It never reads the historical HTML or invokes a stage builder.

## Order and invariants

1. Reserve saved geometry and finish the parcel passes. An explicit empty yard or landscape stays empty. The original ground-detail module resolves automatic values, including explicit zero overrides, for the panel and both painters. Its private demonstration hook is absent.
2. Free placements share the same spatial index and 9,216-row budget. Run fields, woodland edges, public space and banks, street furniture, roadside stops, highlands, wilderness, undergrowth and finally queued shoreline groups. Preserve the earlier indices and protected regions.
3. Rasterize country, terraces, transitions, parcels, wear, paint, entries and water before shadows, roads, buildings and foreground objects. Draw and pick from the same crown survey. Use physical radii for saved records and export bounds. Check the inspector, accepted document, generated handoff and exports independently.
4. The first comparisons exposed changes in the settled artistic viewport. The compact margin after camera changes, label insets, visible detail span and exact-pose opaque capture from RV4-07 through RV4-09 affect final pixels. The capture separates terrain from building shadows in Chromium. Its key includes scene, camera, ground, water, road, scatter and display settings. It excludes draft terrain and roads. Retain this boundary when migrating camera reuse in RCO-06.

## Reproduce the evidence

Use the Linux setup in ../rco01/README.md with Node 24.24.0, bundled Acorn 8.19.0, @napi-rs/canvas 0.1.100, Python 3.12 with assertions, Pillow 13.0.0 and Playwright 1.62.0. Set CHROMIUM or FIREFOX if using alternate browser executables. The supplied source subset supports these local checks. For the full repository apply the numbered patches in order on the stated revision. For the prior local checkpoint apply only RCO-05.patch. Reverse that patch to recover the previous profile. Never edit generated HTML.

Use two clean copies of the source, with the second at ../Source-B. Run from the first copy with a new output directory. The in-memory probes execute trusted project code. The browsers open untouched offline files. Run browser jobs sequentially.

```sh
set -eu
E="$(mktemp -d)"
D=artifacts/rrs
P=artifacts/consolidation-landscape
C="$P/MappoStudio-RCO-05-private.html"
R="$D/MappoStudio-RRS-05.html"
H=6e7d9e70dfd001c9941c093fdbb430f9504582b93716980a25505c9fe8033c08
T=tests/rco05
for src in . ../Source-B; do
  (
    cd "$src"
    npm run build:rco05
    npm run verify:rco05
    echo "$H  $C" | sha256sum -c -
    npm run build:rco04
    npm run verify:rco04
    npm run build:rco03
    npm run verify:rco03
    npm run build:rco
    npm run verify:rco
    node scripts/development/native-playable.mjs
    node scripts/development/native-playable.mjs --verify
    npm run build:history
    npm run verify:history
    npm run test:rrs -- integrity
  )
done
cmp "$C" "../Source-B/$C"
cmp "$P/receipt.json" "../Source-B/$P/receipt.json"
cp "$P/receipt.json" "$E/receipt.json"
node tests/rco01/freeze.cjs "$D" "../Source-B/$D" "$E/frozen.json"
for test in structure maps base; do
  node --expose-internals --expose-gc "$T/$test.cjs" "$R" "$C" "$H" "$E/$test.json"
done
node --expose-internals --expose-gc "$T/habitat.cjs" "$R" "$C" "$H" "$E/habitat.json" "$E/frames.json"
node --expose-internals "$T/capacity.cjs" "$D" "$C" "$H" "$E/capacity.json"
python3 -Bu "$T/controls.py" "$E/controls.json"
for engine in firefox chromium; do
  python3 -Bu "$T/browser.py" "$engine" "$R" f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a "$E/$engine-reference.json"
  python3 -Bu "$T/browser.py" "$engine" "$C" "$H" "$E/$engine-direct.json"
  python3 -B "$T/browser_compare.py" "$E/$engine-reference.json" "$E/$engine-direct.json" "$H" "$E/$engine-pair.json"
done
python3 -B "$T/check_evidence.py" "$E"
```

## What the comparisons establish

The 22 examples cover 149 placed kinds. The independent catalog exercise saves and reopens 472 choices across all 168 IDs. The original maps lack authored parcel rows, so a separate five-row override tests editing and clearing. Ignore only savedAt when comparing documents. Each new Studio world receives fresh identifiers. The seeded content comparison maps only its world ID and allocation namespace, preserving references, ordinals and order. Each actual reopen uses its original IDs. Studio previews are checked for change and isolation. Cross-build pixel equality applies to the 15 fixed scenes and three native exports per engine.

Ten structural and stale-output controls must fail. Disabling the shoreline queue produces a valid build that must fail the Old Trails behavioral check. Restoring the source must restore both output and receipt. The capacity test reproduces the earlier RDA-12J overflow and requires exact RRS-05 rows with zero, 9,215 and 9,216 authored items.

The remaining motion path, background tiles, performance benchmarks and the separate Chromium slope-reopen difference recorded in RCO-03 belong to RCO-06. Selection feedback and redraw reuse remain for RCO-07. The private entry is not a release target. This checkpoint grants no authorization to push, publish, switch the editor or change persistence.
