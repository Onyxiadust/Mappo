# RPT-01 · Building and parcel tags

Select one building or parcel in the main editor. Property use changes only that object and shows its associated tags. A building label stays editable on its own. To try this, choose Smith and rename the building Palace. Its metalworking and industrial tags remain. Changing the parcel separately leaves the building alone. Undo and Redo apply to each change.

Generation Studio assigns uses to homes, outbuildings and lots. Click a settlement to see its main building mix. This counts primary buildings, excluding accessories. Architecture, civic and household plans supply uses even with signs off. The commercial activity control changes eligible storefronts, and wealth and plot size influence residential character. Initial parcels take their principal building's use or start vacant. Each then has its own tag list. New development gets new tags, while protected properties retain theirs. A complete regeneration can replace properties and their uses.

The decoration survey uses the primary building and parcel, together with district and settlement influences. It also uses tagged specialties for yards and landmark road finishes. A specialist site can guide a cottage yard. Existing explicitly placed decorations remain under the editor's usual protection rules.

## Save contract

Map Schema 12 gains an optional capability `mappo.property-tags/1`. It must be declared when tagged properties exist. The archive wrapper remains at the highest applicable version with a minimum of 2 for this capability. Presets retain their existing formats and store generation inputs. Save the map after Use world to keep particular edits.

The first string in `payload.tags` is the use. The registry defines the following affinities, then recognized site and specialty attributes in canonical order. The editor exposes 20 building uses and adds Vacant for parcels. The reviewed edit operation is `property-use` with `targetId` and `use`. Unrecognized uses, duplicate or invalid tags, incompatible kinds and missing capability declarations are rejected. A failed import leaves the open map untouched.

An older untagged Schema 12 map opens without conversion. The original label fallback remains on untagged buildings until a use is assigned. Older builds may reject tagged maps. Keep the original and save a separate copy before trying the new editor. Reverting the code does not downgrade a map.

## Local checks

Run from Source with Node 24. Browser tests use Playwright with locally installed engines. Set CHROMIUM to a system executable if needed.

```bash
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RPT-01.html
node tests/rpt01/properties.cjs "$app"
node tests/rpt01/properties.cjs "$app" large
node --expose-internals tests/rpt01/placement.cjs "$app"
node tests/rpt01/browser.cjs firefox "$app"
node tests/rpt01/browser.cjs chromium "$app"
(cd tests/rpt01 && for test in ../rsc01/character.cjs ../rex13/terrain.cjs ../rex14/roads.cjs; do node - "../../$app" < "$test" || exit 1; done)
```

The historical worker scenarios run with the RPT-01 digest from this directory. The historical references are unchanged. See the [preview guide](../rco08/README.md) for source integrity checks.
