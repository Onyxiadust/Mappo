# REX-13 · Generated and regenerated hillside streets

Both initial local street planning and Regenerate settlement now use the same full-outline terrain survey as the density control. Ordinary streets can follow continuous slopes. A public ramp crosses one eligible step, with grade and landing checks. Only ordinary streets serve home driveways. The original street pattern remains the fallback if there is no useful crossing. Newly generated automatic outlines can extend over dry terrain toward a surveyed pass. The center stays on a clear cell. Right-click regeneration keeps the existing outline and regional roads.

## Local checks

Use Node 24 from Source. Browser checks require Playwright with Firefox and Chromium. Set CHROMIUM to a local executable if needed. The page runs offline.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-REX-13.html
node tests/rex13/terrain.cjs "$app"
node tests/rex13/browser.cjs firefox "$app"
node tests/rex13/browser.cjs chromium "$app"
(cd tests/rex13 && node - "../../$app" < ../rex12/crossings.cjs)
```

Use `node tests/rex13/terrain.cjs /path/to/MappoStudio-REX-12.html before` for the earlier comparison. That command uses the prior file's digest. The REX-12 slider regression runs with the new digest from this directory.

The worker takes tests/rdensity01/world.json at 600 × 480, two settlements and a fixed center at (−174, −150). It checks initial generation and regeneration on two nested 5 m steps. Checks cover road grade, driveway access, protected regional connections, unchanged settlement boundary and neighboring properties, deterministic replay, a different seed, and a smaller settlement using its existing frontage.

The browser test loads that preset, right-clicks settlement 1 and selects Regenerate settlement. It fixes the test seed after opening the preset. It counts local ramps separately from the highway network. Firefox checks Undo. Chromium takes the map into the main editor, checks the transferred world, edits a label, exercises Undo and Redo and reopens the exported map.
