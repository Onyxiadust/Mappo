# RVXIV-01 · Generation Studio

## What changed

New countryside generation leaves former grain rolls unpainted. The grain and furrow recipes are no longer emitted. The orchard and pasture choices keep their original random intervals. Existing archives retain their stored paint. Farm props, including wagons and sacks, remain available.

When a zoomed Studio changes size, the old fitted bitmap can no longer serve as an exact view. RVXIII-10 made worker rendering depend on that bitmap and could rebuild the world image on the foreground thread. A decoration change discarded both camera images, exposing the same issue. The new code reprojects pixels from the same draft temporarily, crops scaled images to the visible region, renders the sharp replacement off-thread and checks the draft, camera revision, options and dimensions before presentation. A restored draft can reattach to the worker once. Fit refreshes the overview. The pixel limit and bounded request queue are unchanged.

RoyalWatch identifies this build as RVXIV-01. Studio incidents can include studioResize, studioReproject and studioFallback counts. A background wait overlaps foreground frames. It can exceed a second during a density change. Restricted browsers retain the slower same-thread path.

## Why full building density can look sparse

For automatic settlements, nwRegionalProfile assigns a household target from width, identity and satellite status. The core layout also uses separate spacing and open-space preferences. nwBuildTownCores can halve the target on a failed fit. Local streets, regional infill and hillside homes are separate passes, so a reduced core target is not the final household total.

nwStreetLots searches street frontage inside eligible districts. Its infill pass normally needs a 5 × 6 m lot, room for access, no overlap and valid terrain. Compact rescue rules can use smaller sites. nwOccupiedDraft restores reserved households and applies the percentage to the available home list, with a separate lot cap. It never creates streets. nwSculptSettlement fits an outline around the resulting roads and properties, which can enclose empty ground. A 100% slider therefore measures occupancy of available homes. The tooltip now explains that behavior. This patch leaves settlement generation and validation unchanged.

## Focused local checks

Use Node 24 and Playwright. Set CHROMIUM for a custom executable and RVXIII to the verified prior standalone in a separate directory. Start in Source with empty preview output.

```sh
npm run build:preview
npm run verify:preview
node tests/rvxiv01/worker.mjs
html=artifacts/preview/MappoStudio-RVXIV-01.html
for browser in firefox chromium; do
  node tests/rvxiv01/resize.cjs "$browser" "$RVXIII" baseline
  node tests/rvxiv01/resize.cjs "$browser" "$html" candidate
  node tests/rvxiv01/resize.cjs "$browser" "$html" fallback
  node tests/rvxiv01/fields.cjs "$browser" "$RVXIII" "$html"
  node tests/rvxiv01/survey.cjs "$browser" "$html"
  node tests/rvxiv01/browser.cjs "$browser" "$html"
done
```

The paired resize sequence loads the same 264-building world at 2046 × 998 and device scale 1.25. It changes canvas height by 78 backing pixels, matching the observed change. Each step records animation-frame intervals for at least 400 ms and through any pending sharp render. Compare the worst gap per action within a browser. The deliberate recorder stall follows all timed steps. These are individual local observations. The original diagnostic file contains no seed or settlement geometry, so this fixture cannot reconstruct the pictured settlement.
