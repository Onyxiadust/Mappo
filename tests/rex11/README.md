# REX-11 · Hillside settlement expansion

For [the current Chromium checks](../rdg05/chromium.md#additional-studio-replays), add `--current` to the browser command and use the selected preview. Each invocation runs both local Undo and editor handoff in separate browser processes. The following examples use this historical checkpoint.

Use Node 24 from Source. The tests run the built worker and the offline preview. For browser checks install Playwright with Chromium. CHROMIUM can point to a local Chromium executable.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-REX-11.html
node tests/rex11/hills.cjs "$app"
node tests/rex11/browser.cjs chromium "$app"
(cd tests/rex11 && node - "../../$app" < ../rex10/expansion.cjs)
(cd tests/rex11 && node - "../../$app" large < ../rex10/expansion.cjs)
```

For the earlier result, use `node tests/rex11/hills.cjs /path/to/MappoStudio-RCD-02.html before`. Both builds have separate digest checks. Running the REX-10 regression from this directory loads the new digest without changing the historical test.

## Terrain cases

The fixture uses tests/rdensity01/world.json at 360 × 300 with six settlements. Settlement 4 expands onto two graded levels. Settlement 6 expands over two nested 5 m cliffs. For each case check the count of new parcels at the base and on both tiers, connectivity to the original road network, access to each home, ownership, unchanged existing entities and relationships, and exclusion of lots from the old neighborhood. Check ramp grade, single-step crossings, no direct ramp driveways and the existing ramp domain. Repeat the steeper expansion at 100 and 0 road density. Replay the default expansion and lower and restore building density.

For a manual check, use the same fixture dimensions and settlement count. Select settlement 6 in the southwest, close its settings and choose Fit. Drag the lower of the two east vertices to approximately (−10, −130), then the upper one to (−10, −75). The first strip is narrow. The second drag opens enough space to reach the upper levels. One Chromium run checks separate undo steps. A separate run checks Use world, an editor label change, Undo, Redo and reopening the exported map.

Only newly gained land is considered for lots. A legal crossing needs an approach, landing and space beyond it. Existing constraints on buildings, paths, water, density and capacity remain in force.
