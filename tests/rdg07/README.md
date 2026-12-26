# RDG-07 · Editing automatic scenery

Try a generated map with decorations enabled. Select an automatic item such as a bench or grass tuft, drag it, resize it and save. Open the file again and delete the item. Its original location stays clear. Undo brings back the edited item. Editing a nearby tree or adding another bench leaves the other scenery automatic.

## What the editor saves

This is the approved Royal Diversity D15 extension to the Schema 12 preview. The application remains at 0.4.0-dev. The existing canvas format and domain remain in use.

- Manual free decorations live in `canvas.decorations`. New independent non-plant additions and copies on active landscapes have `independent: true`. They are drawn after the placement survey, so a copy can sit beside or over the original without moving unrelated objects. Authored overlaps are allowed. Existing trees and planted shrubs participate in the forest survey as before.
- Each edited automatic item occupies one entry in the optional `canvas.decorationEdits` list. It contains a versioned source key, an origin check and an optional replacement row in world coordinates. A missing replacement hides that source. A later edit updates the same entry. A connected line edit can affect several items. The inspector commits the affected rows together. Parcel gardens keep their relative coordinates and parcel-local storage.
- Generation identifies candidates by their placement pass, parent or site, logical slot and role. The origin checks the world prefix and the original position rounded to 0.00001 m. The display list index remains local to a frame. The source is regenerated independently in the editor and render workers. Ground detail uses the original survey order even when items before it are hidden or copied.
- The normal placement and footprint checks run before edits are overlaid. A hidden site retains its place in the survey so retries cannot fill the clearing. Changing the underlying geography can create new sites. If a site disappears, a moved item stays where the user left it and a removal remains dormant. If a key becomes ambiguous or refers to a different site, the editor will not apply the old edit to the new item. A conflicting automatic target cannot be changed until it is distinguishable.
- Existing fully stored landscapes with `landscapeEdited` remain authoritative. There is no automatic conversion or capacity recovery for them. Existing Schema 12 files without the new fields keep their previous interpretation. Older builds have a closed reader and can reject maps saved with the new fields. Keep an original backup when testing older versions. There is no Schema 11 import.
- Duplicate keys, malformed sources, incompatible kinds, invalid geometry and over-budget saves are rejected. Each entry counts once in the shared record allowance. The per-list maximum remains 9,216. History measures the encoded snapshots it retains. A one-record edit can still retain a large appearance snapshot. Failed admission leaves the current map and Redo branch intact. Portable saves and workspace recovery use the same document validator.

## Local checks

Run from the source directory using Node 24.24.0. The two browser commands also require Playwright with its browser binaries. An installed Chromium can be selected with the CHROMIUM environment variable. The Studio comparison requires @napi-rs/canvas 0.1.100.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RDG-07.html
pin=$(node -p 'require("./tests/rdg07/reference.json").sha256')
for test in rdg07/storage rdg07/props rdg06b/scatter; do
  node --expose-internals "tests/$test.cjs" "$app" "$pin"
done
for engine in firefox chromium; do
  node tests/rdg07/browser.cjs "$app" "$pin" "$engine"
done
out=$(mktemp -d)
node --expose-internals tests/rw15/generation.cjs "$app" "$out/generation.json"
node --expose-internals tests/rw15/studio.cjs "$app" "$out/studio.json"
```

The Wildmere comparison starts both edit paths from the same saved world. It moves the same automatic item by 0.125 m and compares the edit with an explicit full snapshot, including the exact positions of every untouched item. Newly generated world IDs can change the count of surrounding props. The required record increase is always one for the single move. The full checkout schedules the props, props-firefox and props-chromium suites independently.
