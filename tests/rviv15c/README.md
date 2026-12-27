# RVIV-15C · Decoration counts during building label history

The Layers panel used to run a fresh parcel survey whenever a name changed on Undo or Redo. This patch carries a scalar count between accepted views when the existing scenery check says a rename preserves the yard. The count is tied to the exact view via a weak key. A zero count is valid. No view, model, object list, rendering surface or history evidence is kept alive by this table.

The fast card path bridges accepted renames without a panel refresh. History requires the existing comparison of both validated endpoints, including entity order, geometry, allocation and relationships. Both paths check the active view, consecutive revisions, session and the same canvas, palette, scatter, artwork and matching objects. An unknown count or rejected transition falls back to the existing count calculation when Layers refreshes. The yard model remains available to renderers through its original path. A role change like Blacksmith can change the artwork with no change to the number of items.

## Local checks

Build and verify as described in the [preview guide](../rco08/README.md). Run from the source root with Node 24.24.0, Playwright 1.62.1 and the matching browser versions. Set CHROMIUM to the local executable and BEFORE to the verified RVIV-14 HTML. Use a quiet host for the timing runs and keep pixel checks separate.

```bash
set -eu
after=artifacts/preview/MappoStudio-RVIV-15C.html
tests=tests/rviv15c
node "$tests/guards.cjs" "$after"
for browser in firefox chromium; do
  node "$tests/scenery.cjs" "$BEFORE" "$after" "$browser"
  node --expose-internals "$tests/controls.cjs" "$after" "$browser" labels
done
node --test tests/native-world-{land,structure,archive}.test.js tests/native-public-api-history.test.js
```

The scenery comparison uses a U-shaped building on Westmarch with a clothesline. It reads the Layers display, watches the ordinary weak map writes for full yard models and compares the exact map pixels and serialized records between builds. The baseline remeasures the yard on number replay. The candidate must avoid that work on Undo, Redo and pointer feedback. The test checks renumbering, changing a trade, branching after Undo and loading a saved copy with the same world ID. The label suite uses the maintained RFX-02 tests with the current pin in a temporary test tree.

For timings, run panel.cjs with APP pointing at the file and PIN set to its SHA-256. Pass the browser followed by West for direct opening or Tiny,Fernford,West,Wide for the original mixed route. Direct uses ten renames. Mixed uses 40 per map. Both perform ten alternating undo and redo pairs per editable map. Small replays height after exercising the other controls. Label edits and history steps use trusted events through the second animation callback. Compare only matching maps, actions and routes. The full record accompanies the local source checkpoint.

When saving the two scenery runs to log files, use check-output.cjs with their paths to verify the per-field comparisons on reopen. The initial archive import and the editor's own saved archive can enumerate record fields in a different order. This check compares every field at each item index. The browser check independently compares the raw serialized items across builds at the same point in the sequence.
