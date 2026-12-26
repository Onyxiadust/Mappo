# Batch 03 · Preserve mixed groves when a map opens

## Open an older map

Choose **Open** and select the original Schema 12 file. When a forest still mixes plants with props and has unreserved plant sites, the editor offers three options.

- **Keep original sites on a copy** keeps the original seed, weights and spacing. Trees and shrubs become ordinary editable decorations. Rocks and stamps keep their original identities and poses. Save the working copy under a new filename to keep both versions.
- **Use previous layout** reproduces the earlier Open behavior. Use this for a project that depends on the recalculated prop positions.
- **Cancel** leaves the current city and history untouched.

The choice applies only to this file selection. Opening a saved copy should bypass the question. Recovery and programmatic import retain the previous interpretation. The editor cannot reconstruct absent plant variants in a previously converted file. Start from the original file to recover its distribution.

The same evaluator supplies live brush placement and the preserved copy. Existing reservations, hand-placed trees and intentional overlaps remain in place. The ordinary Schema 12 limits still apply, including 4,096 combined hidden and reserved cells. If preservation cannot fit, the editor refuses it before replacing the city. It never silently falls back to the previous distribution.

## Other checks

A source with no painted cells can be a reusable preset. It now inspects as empty. A new preset is an undoable change, while unchanged and refused operations retain Redo. Review reports the entry size, which can exceed the net increase when history evicts an older entry. Check silver birch and oak on both automatic and stored landscapes. One new tree should never make all automatic props permanent.

For **Batch 04**, compare the exact mixed distribution at Studio handoff before and after a local regeneration. For **Batch 09**, keep the original prop IDs, reserved cells, authored decorations and cleared sites as comparison data. No repair of flattened files or automatic rewrite of older saves is part of this batch.

## Run the focused checks

From a checkout or the supplied Source directory, use Node 24.24.0. Browser tests require Playwright with installed Firefox and Chromium. Set CHROMIUM to a local Chromium executable when needed. No network or server is required at runtime.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-03.html
pin=$(node -p 'require("./tests/batch03/reference.json").sha256')
node --expose-internals tests/batch03/history.cjs "$app" "$pin"
node --expose-internals tests/batch03/groves.cjs "$app" "$pin"
for engine in firefox chromium
do
  node --expose-internals tests/batch03/browser.cjs "$app" "$pin" "$engine"
  node --expose-internals tests/batch03/birch.cjs "$app" "$pin" "$engine"
done
```

The standard tests use a deterministic forest and the included Wildmere file. To replay the original comparison, set MAPPO_AURELIS to the path of the untouched Aurelis.mappo.json before running the checks. The tests verify its digest. The source package omits that private map. The full workflow includes batch03-history, batch03-groves-firefox and batch03-groves-chromium.
