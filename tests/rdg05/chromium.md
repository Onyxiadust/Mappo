# Chromium preview coverage

The [direct planner](../../scripts/development/preview-push-routing.mjs) selects 73 suites for full qualification. Seventy use the current editor alone. Inventory, maps and input also use verified history. Thirty names include `chromium`. Three more suites called `interaction`, `redraw` and `artistic` launch the same browser. Each retained name has one owner in the [workflow](../../.github/workflows/royal-restoration.yml).

The [current guide](../rco08/README.md) lists dependencies and every job. Run `bash tests/rco08/ci.sh SUITE` in a trusted clean checkout. The shell rejects an extra argument, a stale browser name or an unknown suite before building. Both [Node](../../scripts/development/preview-browser.cjs) and [Python](browser_policy.py) launch Chromium headlessly. Use the repository-pinned Playwright Chromium runtime for each toolchain. A custom executable must still identify itself as Chromium. Compare measurements only at a matching browser version.

## Actions with separate checks

| Suite | Required observations |
| --- | --- |
| startup-chromium | The normal worker and deliberately denied worker run in separate profiles. [The validator](../rw04/evidence.py) requires distinct files, the same loaded editor and script, a single mount, no early map, 8192 × 6345 High Pass overview, tour operation, and the two distinct worker and idle paths. |
| rst14c-browser-chromium | [Studio and reports](../rst17/README.md) cover replaced and preserved drafts, Undo, file failures and retained historical reports. The character test sets wealth to 78, applies, resets and reapplies the seeded profile. It compares public preview and Studio counts, uses the map and reopens it. |
| chromium | Whole maps and Studio exercise save, reopen, export and planted scenes. Live and blocked workers cover fallback and settled output. |
| zoom-chromium | Zoom reversals, first motion, settling, interrupted priority work and artwork cover Chromium document redraw, reuse, late input and final pixels. |
| layers-chromium, contours-chromium and rivers-chromium | Picking, visibility, isolation, pan, initial contours, reopened terrain, labels and six river crossings exercise the same editor bytes. |
| decor-chromium | The grid tested through the menus supplies all 168 RGBA tiles and PNG decodes. The archived RCO-04 comparison still requires 159. |
| interaction, redraw and artistic | Check selection and edits through save and reopen, partial and full draws against fresh frames, clipped updates and fallback. Artistic settings must change pixels and restore them immediately and after a delay. |
| input | The current camera runs all retained input probes. The two probes specific to the removed presenter run on the verified RRS-05 sibling. The report names their input separately. |

## Additional Studio replays

The following checks are available locally outside the direct matrix. Each command runs **two isolated Chromium journeys**. One stays in Studio and checks the relevant Undo steps. The other uses the resulting world in the editor, makes a label edit, exercises Undo and Redo, exports and reopens. Historical drivers without `--current` still require their original pinned editor.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
for case in rcd01 rex10 rex11 rex12 rex13 rex14 rs10; do
  node "tests/$case/browser.cjs" chromium "$app" --current
done
node tests/rcd01/browser.cjs chromium "$app" --current --large
node tests/rs10/browser.cjs chromium "$app" --current --large
```

| Replay | Distinct coverage |
| --- | --- |
| RCD-01 | Commerce and wealth sketches, one job per release and two undos on village and capital. |
| REX-10 | One boundary release, automatic growth and a single undo. |
| REX-11 | Two releases, added ramps and independent undo of each expansion. |
| REX-12 | Zero road density, expansion, exact sketched and applied street geometry, then Undo. |
| REX-13 | Regeneration with connected local ramps, followed by Undo. |
| REX-14 | Separate density and road changes with both undo steps. |
| RS-10 | Road preview, comparison, exact drawing after Apply and archive checks for village and capital. |

The selected survey puts the second REX-11 and REX-12 handle at a different vertex position. Each driver still uses the archived coordinate for its original build. The RS-10 current totals use the independent RST-14C control. The capital can initially show a viewport-sized proposal while Apply uses a cropped detail image. The check preserves the initial comparison, resizes and returns to request a matching detail render, then repeats the comparison and requires byte-exact equality on Apply.

## Fixtures and worker starts

```sh
app=artifacts/preview/$(node scripts/development/current-preview.cjs filename)
node tests/rviv05/fixtures.cjs "$app" --check-current
for case in rvxv10 rvxvi10 rvxvii10; do
  node "tests/$case/startup.cjs" "$app" chromium --current
done
```

The fixture check generates and reopens width, vertex, bridge, slope, lake, settlement and Small in memory. Only the pinned prior build can create the historical fixture file. Each startup replay waits for two isolated worker ready messages and terminates both workers. Their individual elapsed times are diagnostics. See [RDG-03](../rdg03/README.md) for fresh large-map comparisons.

## Historical boundary

The frozen restoration chain, reference hashes, prior performance captures and accepted exceptions retain their original identities. The inventory joins two [passive script snapshots](../rco01/inventory/frozen/) to their old hashes while the maintained replay drivers run Chromium. The historical RV4 presenter probes, incident decoder and explicit evidence readers still recognize their original inputs. Rejection tests deliberately submit retired engine names. No old report can establish current coverage.
