# Royal Launch 13 · Controls and shortcuts

Press **?** in the main editor or choose **Quick start → Controls & shortcuts**. The same reference is available under **Settings → Keyboard shortcuts**. Close it with **Esc**, **?** or the X. Use Tab to focus the list and scroll with the keyboard in smaller windows.

The 24 entries cover navigation, selection and movement, drawing and reshaping, editing and review. Use the keys shown for the current selection and tool. For example, arrow keys nudge an editable selection, while dragging empty space pans the map. The reference covers the main editor. Generation Studio and decoration placement retain their tool-specific controls.

The sheet reads the applied preferences every time it opens. Unsaved changes in the keyboard settings have no effect on the reference. If a customized command claims F or M, the sheet points to the corresponding navigation button. There is no new stored preference, map field or preset change. This build proceeds directly from RL-11. RL-12 is separate.

## Local verification

Run from Source with Node 24.24.0 and Playwright 1.62.1. Use installed Firefox and Chromium browsers and set CHROMIUM for a custom executable if needed. Tests open isolated offline profiles.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-13.html
for e in firefox chromium; do
  node tests/rl13/controls.cjs "$f" "$e"
  node tests/rl11/layout.cjs "$f" "$e"
  node tests/rl11/journey.cjs "$f" "$e"
done
```

The dedicated test checks accessible names, all 24 term and definition pairs, key labels, focus return, map command isolation, text entry, active dragging, vertex mode, custom bindings, reset, reload, Generation Studio and seven viewport sizes per browser. Small windows retain a visible close button while the list scrolls. The two existing suites check the Quick start layout and the full first-use journey including generation, placement, movement, saving, reopening and PNG export.

These are automated Linux checks with an inspection of the browser accessibility tree. They do not establish screen-reader compatibility on every platform or certify each individual shortcut in every tool. Native Windows and Edge qualification remain open.
