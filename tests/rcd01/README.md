# RCD-01 · Commercial districts and wealth

For [the current Chromium checks](../rdg05/chromium.md#additional-studio-replays), add `--current` to the browser command and use the selected preview. Each invocation runs both local Undo and editor handoff in separate browser processes. The following examples use this historical checkpoint.

Run from Source under Node 24 with Playwright and Chromium for the browser checks. Each worker and browser check compares the standalone digest with the current checkpoint before exercising the editor.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RCD-01.html
node tests/rcd01/character.cjs "$app"
node tests/rcd01/character.cjs "$app" large
node tests/rcd01/browser.cjs chromium "$app"
bash tests/rcd01/regress.sh
```

The village and capital tests check the same household IDs, neighboring towns, protected landmarks, parcels, roads, connections, access paths, entrances and neutral reset. The capital test measures mean nearest shop distance against 20 seeded subsets of equal size on the same streets. The village also checks combining sliders, later occupancy and road changes, boundary growth, and invalid settings.

The browser tests import the six-settlement fixture, focus settlement 1 and drag both ranges. They check changing pixels while the pointer is down, a single validation job on release, comparison, applying and history or archive round trip. The optional SHOT environment variable supplies a path prefix for local screenshots. Timings are individual observations from these test runs.

The regression script runs the prior small RS-10 and REX-10 fixtures from this directory using this build's reference pin. The historical checkpoints retain their original pins.
