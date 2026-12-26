# RDG-10 · Large-map editing and scenery

MappoStudio 0.4.0-dev still uses Schema 12. This patch changes no portable fields, saved limits, work budgets or reserved-cell rules. Open the HTML offline. A useful manual check is to load Wildmere, paint a small mixed grove, then use Undo and Redo. Reopen the saved map and select the new trees. A distant oak should leave the existing mountain detail in place.

## What changed

- Each brush phase validates its own requested distribution, converts vegetation into ordinary editable rows and checks the resulting archive once. The review measures the difference in the affected fields and reuses that phase’s validated canvas count. Apply recalculates the candidate from the request. Saving still performs a separate full check.
- The native archive writer uses the sorted, frozen canvas produced by the same validation. A cleared canvas must still validate before omission. History compares canonical bytes, including on maps opened with older mixed key orders.
- A vegetation stroke stores its changed canvas and scatter sections as one reversible transaction. Large changes share exact blocks with the retained Undo branch when that reduces the encoded cost. Raw entries remain available for small changes. Before moving the history cursor, replay checks the current endpoint, restores the requested sections, validates the entire candidate and checks the target bytes. History retains at most 32 steps, with 16 MiB of encoded storage on ordinary maps and the existing 40 MiB allowance on extended worlds.
- Visible automatic scenery no longer needs spare save slots. Its existing generation ceiling still applies. Mountain spacing uses map extent and terrain geometry. Roadside spacing uses road geometry. A single planting no longer changes either grid through the saved row count. The original companion survey still runs when creating stored plants.
- Some unsaved mountain and roadside detail can look different the first time an existing map opens. Authored coordinates and saved source keys remain intact. A moved item stays editable if its site disappears. A unique resampled site overlapping its edited origin in the same world stays clear. A different site cannot inherit that edit.
- Copy capacity uses the proposed parcels and decorative buildings, including their joint credit. Additional access paths still consume space. Refusals distinguish validation work, records, links, Undo, file size, artwork, brush cells and individual lists.

## Checks from the maintained source

Use Node 24.24.0. The browser checks require Playwright and its Firefox and Chromium installations. Set CHROMIUM to an installed Chromium executable if needed. Run from the source root.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RDG-10.html
pin=$(node -p "require('./tests/rdg10/reference.json').sha256")
for map in wild harvest; do
  node --expose-internals tests/rdg10/brush.cjs "$app" "$pin" "$map"
done
for test in crown survey capacity; do
  node --expose-internals "tests/rdg10/$test.cjs" "$app" "$pin"
done
for browser in firefox chromium; do
  node --expose-internals tests/rdg10/brush-browser.cjs "$app" "$pin" "$browser"
done
```

The browser test imports the audited Wildmere map through the mounted editor API, reviews and applies the exact stroke, then operates the toolbar and compares downloaded and reopened archives. RDG-06B and RDG-07 cover pointer editing. The independent RDG-08 tests cover mixed transaction types and retained history on large decorations.

## Expected results

| Case | RDG-08 | RDG-10 |
| --- | --- | --- |
| Wildmere, first mixed stroke | Review exhausted 2 million work units | 9 plants, 7 rocks, 20 reserved cells, 2,240 added save bytes |
| Crownreach Max, 2,048 parcels | Bench failed during Apply | 9,153 combined records and 119 added save bytes |
| Six mixed strokes, Harvest Lanes | 1,078,083 Undo bytes | 130,849 bytes |
| Six plant strokes | 1,077,450 Undo bytes | 119,757 bytes |
| Six rock strokes | 9,899 Undo bytes | 9,899 bytes |
| Dense map with one spare save slot | 0 automatic items | 2,410 automatic items, also at zero spare slots |
| Copy of an eligible decorative building | Rejected at 9,219 | 9,220 accepted, 9,221 refused |

The Harvest comparison measures encoded storage across the six entries. It excludes the editor heap and saved file. A separate 33-stroke case measures eviction against an exhaustive count and replays the 32 retained steps in each direction. The dense map is the fixed RDG-09 fixture with 5,937 saved plants. The tests check generated rows, origins, shades, local clearings, cached redraws and reopen behavior.

Seven dedicated preview suites cover these cases. Hosted qualification is separate from the offline tests. The preserved historical engine and view inputs under scripts/development/rda12b/frozen are for the full test checkout only.
