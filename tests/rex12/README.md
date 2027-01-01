# REX-12 · Road density across elevations

For [the current Chromium checks](../rdg05/chromium.md#additional-studio-replays), add `--current` to the browser command and use the selected preview. Each invocation runs both local Undo and editor handoff in separate browser processes. The following examples use this historical checkpoint.

The road-density sketch and the checked draft both use the settlement street survey. For a settlement intersecting a contour, the survey looks for connections across the entire outline. The boundary tool still uses the difference between outlines. The same terrain provider checks both. An intermediate density includes a ramp once it leads to an ordinary street. A corner with no new crossing keeps the regular infill pattern.

## Local checks

Use Node 24 in Source. The browser checks require Playwright and Chromium. The page is offline. Set CHROMIUM to a local executable path if necessary.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-REX-12.html
node tests/rex12/crossings.cjs "$app"
node tests/rex12/browser.cjs chromium "$app"
(cd tests/rex12 && node - "../../$app" small < ../rs10/streets.cjs)
(cd tests/rex12 && node - "../../$app" < ../rex11/hills.cjs)
```

To reproduce the previous behavior use `node tests/rex12/crossings.cjs /path/to/MappoStudio-REX-11.html before`. This checks the previous version's own digest. The two earlier regression suites run with the current digest from this directory.

The worker loads the six-town fixture at 360 × 300. Road density is set to zero before widening each outline to isolate the later slider change. Settlement 6 crosses two 5 m cliffs. Settlement 4 crosses two continuous slopes. The checks cover slider values 55 and 100, connected networks, grade, home access, retention of existing roads, return to zero, matching geometry and draft integrity.

The browser selects settlement 6, applies zero road density, drags two vertices, reopens the controls and drags Road density to 100. It compares every new segment with the survey by endpoints, width and road class. One Chromium run checks Undo. A separate run checks transfer to the editor, a label edit, Undo, Redo and archive reopening.
