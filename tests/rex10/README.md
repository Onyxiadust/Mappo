# REX-10 · Settlement expansion

For [the current Chromium checks](../rdg05/chromium.md#additional-studio-replays), add `--current` to the browser command and use the selected preview. Each invocation runs both local Undo and editor handoff in separate browser processes. The following examples use this historical checkpoint.

Run these checks from Source with Node 24. Browser checks require Playwright and the indicated browsers. They use the offline HTML. The test files check the current preview digest before executing it.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-REX-10.html
node tests/rex10/geometry.mjs
node tests/rex10/expansion.cjs "$app"
node tests/rex10/expansion.cjs "$app" large
node tests/rex10/browser.cjs chromium "$app"
sed 's|require("./reference.json")|require("../rex10/reference.json")|' tests/rs10/streets.cjs | (cd tests/rex10 && node - ../../artifacts/preview/*.html small)
```

The last command runs the RS-10 small street density regression with this build's pin without altering its original checkpoint.

## What the checks cover

- The geometry cases compare both directions for coincident, mixed, crossing and concave outlines.
- The worker test grows settlement 4 in the six-settlement fixture. It moves vertex 0 west to (−24, 86) and vertex 6 east to (124, 84.5). It checks access to roads, continuity, prior records, parcel positions, occupancy, replay excluding the save timestamp, contraction and rejection of illegal edits.
- A broader outline tests secondary streets, different road and building densities, previously vacant sites and an explicit limit. Large mode runs two separate extensions of a capital on the 1,200 × 960 map.
- Browser tests drag a real vertex and check the job count before and after release. One Chromium run checks one-step Undo. A separate run checks Use world, editor changes, Undo/Redo and archive reopening.

For a manual check, import tests/rdensity01/world.json in Generation Studio. Click settlement 1. Drag the top boundary toward the upper edge of the world and release. Review the additions in the status message and press Undo outline to compare. An inward edit can transfer ownership without deleting the homes. A strip too small for a lot can stay empty.
