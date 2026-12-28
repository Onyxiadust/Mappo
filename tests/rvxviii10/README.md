# Royal Velocity XVIII · River editing

Use the offline preview in Firefox or Chromium. Select a river in the main editor, enter vertex mode with V and drag a bank point. With adaptive navigation enabled and a matching clean view, the previous bank stays visible underneath the moving edge. Blue shows water gained and sand shows exposed land. Release resolves the full map and crossings. Escape cancels the draft. Inspect a populated bank and try Apply, Undo and Redo.

## Behavior and boundaries

- RVXVIII-01 adds river and water vertex classification, placement, model, scatter and layer-count timings, plus counters for guide use and cache decisions. These stay in the local diagnostics channels.
- RVXVIII-02 and 03 keep the accepted obstacle set during motion. A matching artistic view can replay the clean canvas underneath vertex or keyboard feedback. Changed display settings, invalid buffers or incompatible poses use the regular renderer.
- RVXVIII-04 through 06 keep parcel results in placement order. Each pass compares its geometry, household inputs, road access and nearby obstacles. A change to a distant bank can only be skipped when all changed edges are separated from the parcel and its shore test. Replaying prior reservations lets changes propagate to following lots. Public areas and shoreline companions retain the ordered global pass.
- RVXVIII-07 and 08 reuse reconstructed picking rows for layer counts on matching inputs, including authored props and overrides. Direct, unpadded views can reuse clean reviewed single-bank artwork after independent Apply validation. Edited bridges, different display inputs and padded cameras retain the standard redraw.
- RVXVIII-09 retains one local pass table per active editor cache with a 65,536-entry budget counting passes and obstacle references. Overflow takes the normal placement path. Studio can send the records with its existing private handoff. There are no map, preset or history format changes.
- RVXVIII-10 covers ordered decoration parity, real mouse drags, keyboard, diagnostics, accepted state and history in the standalone. See the package evidence for the measured limits.

## Reproduction

From Source, use Node 24.24.0 with Playwright browsers available. Set CHROMIUM to a local executable if needed. Use a new directory for the generated test map.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVXVIII-10.html
t=tests/rvxviii10
d=$(mktemp -d)
node "$t/survey.cjs" "$app" "$d/map.json"
EXERCISE=1 TRACE="$d/ff.json" node "$t/browser.cjs" firefox "$app" "$d/map.json"
EXERCISE=1 TRACE="$d/ch.json" node "$t/browser.cjs" chromium "$app" "$d/map.json" 1366 768 1
DRAW=1 node "$t/browser.cjs" firefox "$app" "$d/map.json" 1366 768 1
DRAW=1 node "$t/browser.cjs" chromium "$app" "$d/map.json"
for engine in firefox chromium
do
  TRACE="$d/$engine-wide.json" node "$t/browser.cjs" "$engine" "$app" "$d/map.json" 3440 1440 1
done
(cd "$t" && node - chromium "../../$app" <../rpt01/browser.cjs)
(cd "$t" && sed 's/RVXVII-10/RVXVIII-10/g' ../rvxvii10/browser.cjs | node - firefox "../../$app")
```

The exact synthetic fixture used for timing is also provided in Evidence/river.json. Use the RPC-01 standalone as the file argument for a baseline. The script checks the corresponding digest. Compare identical windows, scales and gestures only. The drag interval includes automation and animation scheduling. DRAW reports a separate instrumented run using the editor's scene timer. Release includes two animation callbacks. Apply measures the synchronous click. Each browser run contains twelve pointer movements, one release and one Apply. Individual release and Apply times are observations.

The placement test loads two instances of the worker code with separate caches. It compares ordered lot data, automatic placements and picking items to a fresh survey after river, road, parcel, tag and density changes. Its artificial flooded parcel exercises placement only. The live browser tests use the actual editor and its validators.

See the [preview guide](../rco08/README.md) for build checks.
