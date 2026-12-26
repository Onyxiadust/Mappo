# Batch 12 · Preserve history on ineffective actions

Reattaching identical pixels with the same frame or repeating an alignment returns INVALID_INPUT with an unchanged message. The editor preserves Redo. A first explicit frame, a change to opacity or clipping, or deliberately resetting a warp with an affine alignment is an edit. Tools replaces the pixels and retains the frame attached to the building. Map saves and preset formats are unchanged.

An empty Undo or Redo keeps the original review available for Apply. A successful replay retires it. The direct movement planner rejects coordinates that cannot represent the requested movement with GEOMETRIC_CONFLICT. It uses the calculated coordinates, with no fixed minimum distance.

## Local checks

Run in the checkout or the extracted Source directory with Node 24.24.0. Browser checks require Playwright 1.62.1 and Firefox and Chromium. CHROMIUM can point to a local Chromium executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-12.html
pin=$(node -p 'require("./tests/batch12/reference.json").sha256')
node --expose-internals tests/batch12/world.cjs "$app" "$pin"
node --expose-internals tests/batch12/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch12/browser.cjs "$app" "$pin" chromium
```

## Regression cases

| Case | What the checks verify |
| --- | --- |
| HIS-05 | Undo a label edit. Reapply identical placement and pixels separately. Compare revision, archive except savedAt, and history including bytes. Redo must restore the label. Check reordered keys, changed opacity, dimensions, malformed chunks and a change confined to the last byte. |
| HIS-06 | Attach green pixels, move corner 2 by 0.2 m, Undo, Redo and reopen. Reject a request containing stored deformation geometry. Replace with red through Tools, apply, compare footprint and mapping, Undo, Redo and reopen. |
| HIS-07 | Immediately apply the original review after each empty stack refusal. Reject old reviews after successful Undo and Redo. |
| HIS-09 | Reject displacements of ±1e-18 m on the fixture. Accept a 0.1 m displacement, including one with a sub-precision component on the other axis. |

The full checkout uses batch12-history, batch12-images-firefox and batch12-images-chromium. Historical reconstruction reads the prior versions of four affected modules from the frozen archive. Only maintained modules enter the playable editor.
