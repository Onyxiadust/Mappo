# RCO-07 browser interaction checks

Run from the repository root with Python 3, Playwright, Chromium, Firefox and Pillow for the shared RCO-05 canvas helper. Set `CHROMIUM` or `FIREFOX` for a compatible executable outside Playwright's normal installation.

Set `REF` to the independently reproduced RRS-05 HTML, `C` to the new standalone build, `H` to the new build's externally verified SHA-256 and `E` to an existing evidence directory. Use a fresh output path.

```bash
python3 -Bu tests/rco07/browser.py "$REF" "$C" "$H" "$E/browser.json"
```

The test checks the pinned reference and fixture digests, then compares the two editors within each browser. Each opens its own unmodified, byte-checked file in a fresh offline context with service workers blocked. A mount observer counts editor starts. The test verifies the loaded inline script digest, checks Chromium navigation bytes, checks for errors and external requests, and rechecks both copies on disk.

Input goes through the browser's mouse, keyboard and file controls. The fixture copies change only the saved camera to frame the targets. The test reads the public world snapshot and the actual saved downloads.

- **Wayfarers.** Move between an overlapping building and parcel, leave the canvas and confirm the original pixels return. Check the selected IDs, popup visibility and placement, retained selection after dismissal, and context menu dismissal. Visit all parcel edge midpoints with vertex mode off. Enter V, insert a point using the visible plus, then exit without closing the card. Check the original ring, complete undo and redo, reopen the saved edit and inspect the vertex count again.
- **Bank Fit Bridges.** Hover over the bridge above its carrier, select it and visit its start, end and width handles. Drag the width handle into a blocked wet-abutment edit. Confirm Apply stays disabled and dismissal preserves the accepted state. Cycle with C to the underlying road and enter and exit its vertex mode. Preview and apply a width of 2.5 metres. Check the matching deck width, inward movement of both bank stations, undo and redo.

Checks compare full accepted snapshot digests and revisions across interactions, raw RGBA SHA-256 values at the named selection and hover states, and saved map hashes including camera and all document domains. Only the save timestamp is excluded from save comparison. Revisions must stay fixed during hover, selection and preview, and advance on accepted edits. Each engine is compared to its own reference. These checks set no latency thresholds.
