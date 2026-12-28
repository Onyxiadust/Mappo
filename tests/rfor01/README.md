# RFOR-01 · Draw a forest

Choose Forest under Nature in the + menu. Click at least three distinct corners. Backspace corrects the outline. Press the configured review key (E by default) to close the polygon and inspect the proposed trees. Use Apply or press that key again to plant them. Escape cancels either stage.

Forest and Lake now share the land drawing path, including snapping, camera navigation, ring validation, point limits and review controls. A new forest uses the existing manual grove defaults for oaks and spruces and the existing Decor permissions. The outline is temporary. Approved trees remain individually editable decorations. This changes no saved formats or physical terrain and leaves the advanced vegetation editor separate.

The browser checks require Node 24, Playwright, Firefox and Chromium. CHROMIUM can point to a local executable.

```sh
npm run build:preview
npm run verify:preview
for browser in firefox chromium; do
  node tests/rfor01/forest.cjs "$browser" artifacts/preview/MappoStudio-RFOR-01.html
  node tests/rfor01/browser.cjs "$browser" artifacts/preview/MappoStudio-RFOR-01.html
done
```

The forest check uses the same outline for a real lake and a refused planting within that lake. It verifies retained points, the lake ID reservation on Undo, both winding directions, Backspace, cancellation, review count, saved positions, unchanged map entities, Undo, Redo, archive reopening, locked and hidden Decor, layer isolation and lake review. The second check covers diagnostics and editing history.
