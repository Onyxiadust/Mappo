# Royal Density • RDENSITY-01

Open Generation Studio and load the preset world.json. Select the capital. In the full preview the panel should show 197 occupied home sites out of 197. Set Building density to 50% and apply the preview. It should show 99 occupied sites out of 197. Use Undo to restore the capital. To generate a new layout, use Regenerate settlement, which can replace the local streets and properties.

## Planning

Automatic settlements now look for side streets connected to the initial town core. The planner tests a possible street for usable frontage and respects retained properties, paths, water, contour edges and the map boundary. It can retry without the extra branches if the enlarged network fails admission. Regeneration retains existing crossings between terraces and routes to the hub.

The parcel pass fits varied lots first. Narrower frontage and compact homes can use suitable gaps on level ground too. Existing road access, geometry checks, capacity limits, explicit lot caps and the one-home minimum still apply. Occupancy uses principal homes after the sites are fitted. The panel counts unused homes held in the draft reserve, separately from outbuildings. Changing density alone keeps the street layout. A new layout can have a different capacity.

## Local checks

Use Node 24 and a clean source extraction. Browser checks also require Playwright with Firefox and Chromium. Set CHROMIUM if using a separate Chromium executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RDENSITY-01.html
node tests/rdensity01/probe.cjs "$app" full
for engine in firefox chromium
do
  node tests/rdensity01/studio.cjs "$engine" "$app"
  node tests/rdensity01/survey.cjs "$engine" "$app"
  node tests/rdensity01/browser.cjs "$engine" "$app"
done
```

The probe runs the standalone's worker handler under Node. It verifies ownership counts and road access for the principal buildings, checks that secondary streets reach the existing network and tests the global and local density controls on the first world. Returning to full occupancy restores the home footprints. The explicit regeneration check uses seed 3726. The Studio test exercises the real controls, accepts the result and compares exported world data after reopening.

To compare the same three presets, set RVXIV to the path of the prior standalone. Use the rollback instructions in the package root to produce it in a separate directory.

```sh
node tests/rdensity01/probe.cjs "$RVXIV" baseline
node tests/rdensity01/probe.cjs "$app" sample
```

The three fixtures measure placement on selected seeds. They cannot establish a universal density improvement or the maximum possible packing for a given outline. No existing archive is repopulated on load. The checks do not require a schema change.
