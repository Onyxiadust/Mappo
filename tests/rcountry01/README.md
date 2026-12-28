# Royal Countryside • RCOUNTRY-01

Generation Studio no longer reserves flat roadside cells for farmland. The wilderness planner has no field mask, pasture fill, orchard paint, forced orchard tree density, alternate scale, farm area budget or farm placement weighting. Wild cover alone controls the natural patch budget. With wild cover at zero, no wild patches are selected. New preset exports keep the required version 28 farms value at zero. Existing preset values are accepted and ignored. Settlement agriculture continues to affect building choices.

The separate farm plot decorator skips retired orchard and enclosure templates, including random draws. Hand-placed decorations, animals, unrelated farm details and existing map data remain supported. A prior save retains its own palette and committed trees. No schema or release version changed.

## Reproduce

Use Node 24, Playwright and installed Firefox and Chromium. Set CHROMIUM if using an alternate Chromium executable. Set PREVIOUS to the absolute path of the prior RDENSITY-01 standalone. The package README gives rollback instructions for producing it in another clean extraction.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RCOUNTRY-01.html
t=tests/rcountry01
node "$t/timing.cjs" "$PREVIOUS" baseline >before.log
node "$t/timing.cjs" "$app" >after.log
node "$t/compare.cjs" before.log after.log
for b in firefox chromium
do
  node "$t/country.cjs" "$b" "$PREVIOUS" "$app"
  node "$t/browser.cjs" "$b" "$app"
done
```

The first browser check loads the archived 100% farmland and zero wild cover preset on both builds. It verifies old paint and trees existed, the new preset cannot create them, the retired slider is absent, the reserved preset value exports as zero and old archives retain their paint and oaks. The separate editor smoke test checks diagnostics, editing, undo, redo and reopening. The survey smoke is available separately.

## Profile

Use a fresh folder for V8 data. Each profile is a separate execution. The CPU and function count runs are excluded from timing results.

```sh
mkdir v8
node --cpu-prof --cpu-prof-name=stages.cpuprofile "$t/timing.cjs" "$app"
NODE_V8_COVERAGE=v8 node "$t/timing.cjs" "$app"
node "$t/profile.cjs" "$app" stages.cpuprofile v8/*.json
```

The stage timer starts before the terrain request and ends after cloning the regional worker response. It runs the original worker handler in Node and excludes Studio rendering and UI interactions. Geometry comparisons normalize generated IDs by position. CPU stack shares are inclusive and overlap. Counts include separate candidates and editability checks and do not prove each call is redundant. Read the optimization plan for the proposed validation strategy.
