# RSC-01 · Settlement Character

Use [the current verified editor](../rst17/README.md) with the browser command and `--current` to run the maintained Chromium check. The following examples use this historical checkpoint.

Open Generation Studio → Seeds. A new world starts with an independent Settlement Character seed. Its Reroll button changes the number. Lock holds that number during a world reroll. The same seed can give different profiles when the plan or geography changes. Clear the number for the previous behavior. Older presets start with this field blank.

Each settlement gets four integer settings from deterministic draws keyed by its plan number. Role, road connections, market or waterfront access and elevation affect a shared growth value. Separate draws vary occupancy, street spacing, commerce and local wealth. Street spacing and hill approaches are planned before home placement. Occupancy and compatible street pruning are applied together. The generator then fits businesses and architecture to the occupied properties. Access requirements, protected routes, terrace clearance and the one-home minimum still apply. No new generated map entities or editor tools are required.

Individual controls remain editable. Reset to defaults previews the town's original seeded profile. A change to a world seed regenerates a draft. Use world and save the map to keep manual edits.

## Compatibility

World preset 32 wraps a validated designed World recipe of version 25–31. The characterBase number identifies the underlying format. The settlementCharacter object contains exactly a uint32 seed and a boolean locked field. Only enabled character profiles use v32. Invalid versions, missing or extra character fields, malformed locks and out-of-range seeds fail validation. Older recipes are read without migration. The editable map archive remains Schema 12. Back up maps before replacing them. Retain a separate copy of an older preset for older builds.

## Local verification

Use Node 24 in Source. Browser checks require Playwright and local Chromium. Set CHROMIUM for a separate Chromium executable.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RSC-01.html
node tests/rsc01/character.cjs "$app"
node tests/rsc01/browser.cjs chromium "$app"
(cd tests/rsc01 && node - "../../$app" < ../rex14/roads.cjs)
```

The earlier road script runs under the current build digest. The six-town fixture tests independent character changes, exact worker replay, unchanged centers and regional links, varied settlement profiles, occupancy, home access and per-town edits. Chromium checks old and new presets, validation, seeded slider values and native archive reopening. The same run tests a manual wealth edit and reset, then compares Studio and public preview entity counts. The two paths may allocate different world identities.
