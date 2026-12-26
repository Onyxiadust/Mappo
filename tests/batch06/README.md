# Batch 06 · Keep parcel decorations through shape changes

Saved yard items still use Schema 12 offsets from the mean of the first outer ring. Review and Apply calculate the new offsets independently from the accepted placements. Expand **Affected records and exact effects** to see the resulting items by parcel and position in metres. A copy lists its new placements while the original remains in place.

Merging combines the lists in order, including coincident and identical records. Shared style conflicts still require resolution. A split or a moved shared edge assigns each center once. A center exactly on the cut keeps its original owner. A center outside both parcels blocks the edit. An empty half retains an explicit empty list. Ordinary boundary edits preserve world positions. Resizing moves the centers and transforms line endpoints while keeping individual prop sizes. The save layout, reader and capacity limits are unchanged.

## Reproduce

Run from the repository or the exported Source directory with Node 24.24.0. Browser checks use Playwright 1.62.1 with Firefox and Chromium installed. CHROMIUM can specify a local executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-06.html
pin=$(node -p 'require("./tests/batch06/reference.json").sha256')
node --expose-internals tests/batch06/transport.cjs "$app" "$pin"
node --expose-internals tests/batch06/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch06/browser.cjs "$app" "$pin" chromium
```

The browser checks cover GEO-17 through GEO-20 with Review, Cancel, Apply, Undo, Redo and archive reopen. They also cover items on a cut, an invalid cut, an unassignable center and a moved shared edge. The isolated transport check tests both merge directions, style conflicts, renderer coordinates for paths, wall orientation, and the per-yard limit independently of whole-document budgets.
