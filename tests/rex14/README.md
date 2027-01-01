# REX-14 · Regional climbs and sparse settlement roads

For [the current Chromium checks](../rdg05/chromium.md#additional-studio-replays), add `--current` to the browser command and use the selected preview. Each invocation runs both local Undo and editor handoff in separate browser processes. The following examples use this historical checkpoint.

The regional route graph tests diagonal landings for dry single-step climbs. It uses the existing full-width terrain, landing and 25% grade checks. It charges dry climbs for distance and rise. Existing deck, switchback and axial approaches remain available. If combined clearance rejects a connection, the planner can retry the original axial graph.

The two sliders retain their values independently. Up to road density 50, reducing occupied sites also reduces unused local roads. The remaining optional share scales with occupied sites above the first home. Streets stored with vacant sites are available when occupancy returns. Above 50, the user's explicit road setting takes priority. At minimum road density the planner keeps properties on surviving frontage, with a served feeder when needed. Applying a minimum layout retires unneeded streets and the sites they served. Undo restores the preceding draft. Raising road density can generate new frontage.

Generated upper districts record only the roads built for their branch. The street survey protects regional links, user settings, bridges, external endpoints, surviving driveways and necessary approaches. A disconnected local component is conservatively retained. There is no change to the saved world format. New route choices can change results for a seed.

## Focused verification

Run from Source under Node 24. Browser checks use Playwright with Chromium. Set CHROMIUM if a separate executable is needed.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-REX-14.html
node tests/rex14/roads.cjs "$app"
node tests/rex14/browser.cjs chromium "$app"
(cd tests/rex14 && node - "../../$app" < ../rex12/crossings.cjs)
(cd tests/rex14 && node - "../../$app" < ../rex13/terrain.cjs)
```

The two earlier regression scripts run from this checkpoint to bind the current digest. To reproduce the baseline with the previous HTML, run `node tests/rex14/roads.cjs /path/to/MappoStudio-REX-13.html before`.

Fixtures use the rdensity01 preset and fixed seeds. They check regional endpoint connectivity, two 5 m climbs, isolated frontage, a large mountain settlement, an edited ramp, branch removal, reversible occupancy, explicit high road settings and driveway links. One Chromium run checks Undo. A separate run checks transfer to the editor, an edit, Undo, Redo, export and reopening. This is a local development check with seeded examples.
