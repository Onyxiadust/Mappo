# RGS-02 · Random worlds and Seeds

Opening Generation Studio starts a fresh World with the default settings and seven new 32-bit seeds. Use Save preset to reproduce it in another session. Reset draft replays the recipe from this opening or the last loaded preset. Closing without using the world leaves the editor map intact.

Customize → Seeds groups the active land, water, plan, local street, parcel, building and countryside inputs. Enter a whole number from 0 to 4294967295 or reroll an individual layer. Land, water and plan retain their existing locks for Reroll world. A locked number can still produce a different layout if upstream terrain changes. The first settlement survey shows its settlement seed in the same panel while placing a site.

Advanced, grading controls and the grove picker and its two buttons have been removed. Loading a preset keeps existing grading and grove data. On-map forest editing remains available. The project remains 0.4.0-dev with Schema 12 and the existing preset formats.

## Local verification

Use Node 24, Playwright, Firefox and Chromium. CHROMIUM can specify a local executable. Start with an empty preview output directory.

```sh
npm run build:preview
npm run verify:preview
for browser in firefox chromium; do
  for suite in studio survey browser; do
    node "tests/rgs02/$suite.cjs" "$browser" artifacts/preview/MappoStudio-RGS-02.html
  done
done
```

The Studio test compares seeds and preview images on fresh openings. It exports and reloads a recipe in a new session, accepts both maps in an isolated browser and compares every entity kind and geometry after normalizing references to the new IDs. Surface patterns can vary because water and other artwork use the new world ID. The test checks locks, reset, direct edits and individual reroll. It also exercises a preset with grading and grove data, layout, settlement selection and close behavior. The survey test switches to flat land and checks first settlement placement, seed editing, export and return. The browser test covers diagnostics, undo, redo and archive reopening.
