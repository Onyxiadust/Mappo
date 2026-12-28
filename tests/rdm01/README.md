# RDM-01 · Decoration movement

In Select, click a decoration to open its card. Dragging normally pans the map. Hold the Move shortcut (Q by default) before pressing the mouse and release the mouse first to move the decoration. Releasing the shortcut early cancels the preview. Vertex handles in V mode remain a separate editing action.

## Regression checks

Use Node 24.24.0 with Playwright and its Firefox and Chromium browser engines. CHROMIUM can point to a custom executable.

```sh
npm run build:preview
npm run verify:preview
for browser in firefox chromium
do
  node tests/rdm01/browser.cjs "$browser" artifacts/preview/MappoStudio-RDM-01.html
done
```

The test opens the pinned offline editor and imports High Pass with a bench, a surveyed oak or a rail fence at the camera centre. It checks card selection and pan displacement, compares serialized positions and Undo availability, tests pressing Move too late, and cancels by key release, Escape and simulated focus loss. A full Move drag must produce the expected displacement and round-trip through Undo and Redo. Additional checks cover a fence vertex and reassignment of the Move shortcut.
