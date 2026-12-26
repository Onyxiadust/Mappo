# RDG-06B · Forest placement and Review

Paint a forest with a tree and a rock in **Add → Nature → Forest**. Review shows how many plants become editable, how many props remain live across the map, the new history entry's byte cost and the map's record usage. Apply, select a tree in Decor and delete it. Hide and restore a rock through Inspect. The clearing should stay empty after saving and reopening.

## Ownership and compatibility

Studio and the brush use the original seeded distribution. Plant-only strokes produce editable Decor. Unpainted presets remain available, including settings imported through a theme. A mixed stroke retains its original seed, variant weights, masks and spacing. It uses the existing suppressed cell list to reserve vegetation locations, including potential cells obstructed by a building. This keeps the original rock and custom stamp identities and avoids a second draw of the vegetation. Restore operates on hidden props. A hidden prop must be restored before reseeding. Ordinary moves and edits to planted trees stay independent of the recipe.

The woodland index uses actual live crowns and the saved plants. Reserved plant locations still support forest floor detail. The existing Schema 12 reader validates a file before converting older editable vegetation, then validates the converted document. Already saved plants and prop-only layouts remain authoritative. The old first-open conversion of legacy mixed vegetation keeps its previous appearance. The new distribution rules apply to fresh placement. There are no new save fields, migrations, record limits or user settings.

Review prepares a frozen display result. Redrawing or confirming a review reads that result. Apply independently rechecks the source, placement, validated document, history charge and base identity. An unchanged result or a failed check cannot publish a revision, consume Undo or discard Redo. The history estimate is the encoded cost of the entry. It is separate from the total retained history after evictions.

Mixed forests spend one suppression record per reserved cell. A source that would exceed the existing 4,096 combined suppression limit or shared world budget is rejected rather than silently rerolled or truncated. Large mixed layouts may need more room. The checks cover an exact fit and a one-record overflow.

## Reproduce locally

Use Node 24.24.0, Playwright and its Firefox and Chromium binaries. Set CHROMIUM to an installed executable when needed. The Studio comparison additionally requires @napi-rs/canvas 0.1.100. Keep dependencies outside the source export.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RDG-06B.html
pin=$(node -p 'require("./tests/rdg06b/reference.json").sha256')
node --expose-internals tests/rdg06b/scatter.cjs "$app" "$pin"
node tests/rdg06b/browser.cjs "$app" "$pin" firefox
node tests/rdg06b/browser.cjs "$app" "$pin" chromium
out=$(mktemp -d)
node --expose-internals tests/rw15/generation.cjs "$app" "$out/generation.json"
node --expose-internals tests/rw15/studio.cjs "$app" "$out/studio.json"
```

The full checkout provides the dedicated scatter, scatter-firefox and scatter-chromium suites. The browser tests use the offline application, a real stroke, Cancel, repeated repaints, Apply, history, hide, deletion, file download, reopen, restore and PNG export.

## RDG-07 preparation

Keep unedited scenery such as ferns, leaf litter, stones and roadside props derived until a user edits it. Today editing one free automatic prop can store the entire displayed list. Parcel gardens use parcel-relative rows, independent plants use world coordinates and the current selection keys include array indices. Before enabling individual automatic prop overrides, define stable identities through regeneration and changes in density, test exact deletion and movement across saves and Undo, and measure shared capacity, per-array limits and history separately. Preserve authored overlaps. Any new persistence contract requires separate approval.
