# Batch 16 · Make the entire map visible in editor and export

Fit world measures the visible map, including independent decorations, edited planting and transformed parcel items. Hiding Decor or choosing a physical view can change the fit. An empty selection of layers falls back to the world bounds. Current view retains the requested camera crop. City and vegetation uses all accepted layers. Both PNG modes include elevation bands regardless of the temporary Display setting.

Measure and the minimap share a column. Measure moves below the minimap when both are visible. Closing the minimap releases that space.

## Regression checks

Use Node 24.24.0 with Playwright 1.62.1 and Firefox and Chromium installed. CHROMIUM can specify a local Chromium executable. Tests run offline in the checkout or extracted Source folder.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-16.html
pin=$(node -p 'require("./tests/batch16/reference.json").sha256')
node --expose-internals tests/batch16/world.cjs "$app" "$pin"
node --expose-internals tests/batch16/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch16/browser.cjs "$app" "$pin" chromium
```

| Case | Verification |
| --- | --- |
| UI-11 | Place a silver birch and an oak at the same outlying coordinates. Compare 1920 × 1080 RGBA buffers with and without each tree. Check the crop and decode downloaded PNGs. Check margins around each crown and a moved replacement. |
| UI-12 | Export High Pass twice, turn off elevation bands and export, then restore and export again. Compare pixel hashes within each browser and check the revision. |
| UI-13 | Read the fitted camera from the saved workspace. Project both crowns into the viewport, exercise hidden and isolated layers, reopen the map and verify empty bounds. |
| UI-16 | Keep the 10.012 m result, units and guidance visible while resizing between 1440 × 900, 1280 × 800, 390 × 740 and 320 × 568. Repeat and exit Measure. |

The three direct suites are batch16-bounds, batch16-export-firefox and batch16-export-chromium. Each browser uses its own rasterizer and world. A digest from another browser is never used as a pixel reference.
