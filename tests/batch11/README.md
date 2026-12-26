# Batch 11 · Align terrain validation and property surveys

## What changed

The existing terrace rule now checks stationary homes when a depression regains a cliff. The clearance remains 0.5 m. A terrain change can reuse validated appearance settings only when the same IDs still have the same eligibility for a mountain finish. Review asks for an incompatible finish to be cleared before making the hill a depression. It never discards the finish automatically.

In the playable editor, `Mappo.world.surface({x,y})` returns the existing contour fields plus `effectiveHeightMm`. This is the ground elevation in millimetres used for bridge approaches, including fractional millimetres. The field includes continuous shoulders through 70% and uses the full rise at a rim. The existing `heightMm`, `parentHeightMm`, `bandHeightMm`, band IDs and `kind` keep their meanings. Internal contour queries keep their previous record shape. Bridge admission still checks the complete route, both banks and grade limits.

Property surveys include the actual swept width and endpoints of each bridge interval. Overlapping corridors exclude a cell just once. The reported clear area is still a conservative grid estimate. The road-facing end of a bound driveway comes from the connection port. If there is no road connection, its entrance port supplies the orientation. Surveying leaves the stored path order intact. No changes to map saves, presets or Undo formats.

## Local checks

Run in the checkout or the extracted Source directory with Node 24.24.0. Browser checks require Playwright 1.62.1 and Firefox and Chromium. CHROMIUM can point to a local Chromium executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-11.html
pin=$(node -p 'require("./tests/batch11/reference.json").sha256')
node --expose-internals tests/batch11/world.cjs "$app" "$pin"
node --expose-internals tests/batch11/browser.cjs "$app" "$pin" firefox
node --expose-internals tests/batch11/browser.cjs "$app" "$pin" chromium
```

The tests use the offline editor and compare the accepted archive, revision and Undo/Redo state across refusals. Browser automation exercises the editor API at three viewport sizes.

| Finding | Acceptance |
| --- | --- |
| GEO-05 | The −5 m depression refuses a restored cliff 0.1 m from a building. The same edit succeeds at 1.1 m. Check both sides of the 0.5 m threshold. |
| GEO-06 | A sandstone hill retains its 37% wear. A sign change requires clearing the incompatible finish in Review. Raised edits and unstyled depressions succeed. |
| GEO-07 | At x = 20, 70 and 80 m the gentle shoulder reads about 16, 18,564 and 20,000 mm. Raw contour heights still read 0, 0 and 20,000 mm. Check both crossing outcomes and nested signed bands. |
| GEO-08 | A 20 m deck covers the parcel entirely. A 10 m deck leaves 69 m² and a 3 m clear span. Verify placement, Undo, Redo, reversed intervals, bends and round ends. |
| GEO-21 | Reverse the stored points and endpoint references together. Compare every cell, the front vector and the 59.5 m² rear zone after reopening. Test a bent approach too. |

The full checkout also checks the Batch 10 connections and bridges. Historical reconstruction uses the original two survey modules at their previous hashes. Neither enters the playable build. The water checks verify Batch 07’s exact work allowance from the prior flat world while retaining the earlier ceilings on actual work of 2 million for Review, 4 million for Apply and 6 million for independent admission.

Direct jobs are batch11-survey, batch11-terrain-firefox and batch11-terrain-chromium. Full qualification is routed on a separately authorized submission.
