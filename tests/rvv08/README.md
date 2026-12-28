# Royal Velocity V · RVV-08

Use the standalone editor offline. In Artistic view, keep adaptive navigation enabled. Move a building with Q and, while a review is open, pan, zoom and hover. Check the final pose before applying or cancelling. The ground and buildings at newly exposed edges may be simplified while moving. Release restores the full scene. Switching adaptive navigation off forces the direct rendering path for a comparison.

## Implementation

| Batch | Change |
|---|---|
| RVV-01 | Royal Watch records display mode, edit category, review or drag state, navigation stage, render path, cache decisions and additional time measurements. |
| RVV-02 | One bounded image per editor holds the current draft through imagery, before selection, warnings, guides or pointer feedback. The image belongs to the draft. |
| RVV-03 | Pan and zoom sample that original image. The existing world overview fills newly exposed edges with the current review geometry. The frame scheduler restores an exact view at rest. |
| RVV-04 | Stationary hover replays the clean image and recomputes feedback, contours, labels and tools. Backing edges are cleared at fractional scales. Stroke caps and joins match the full pass. |
| RVV-05 | An independent presentation factory reuses the same immutable scene during a review or gesture. Roof preparation remains keyed to the scene, building identity, lighting and architecture. |
| RVV-06 | Live motion replays the existing background that excludes the moving items. The same renderer draws the motion and placement feedback on each frame. |
| RVV-07 | Dense habitat tiles filter by column before the distance scan. World-space sampling, order and spacing stay fixed. A per-pass lookup groups identical plant sprites by size, variant and type. |
| RVV-08 | Compare the user recording with a matched pending move on High Pass. Check direct and replayed pixels, history, storage and renderer inventory. |

The draft surface follows the existing backing limits of 8,388,608 pixels and 8,192 pixels per side. A new scene, layer, visual setting, backing size, DPR, lost surface or camera change at rest invalidates reuse. Unsupported modes, marked terrain selections, busy yard tools, marquee and conflicting drafts fall back to direct rendering. The cache is never a save, history entry, worker result or authoritative map. The label fast path stays separate.

## Reading Royal Watch

Use Settings → Diagnostics → Export diagnostics. Earlier RWATCH-04 incidents remain readable in the same browser storage context. Each row has its own build. Only fixed categories and numeric values are carried into render metadata.

- render.state identifies a review, live gesture, other draft or accepted scene. The stage and path apply to the last draw in an interval. cache.renders counts all draws.
- draftCold, draftSourceChanged, draftViewChanged, draftDisplayChanged and draftLost identify missing or incompatible artwork. draftDisabled, draftUnsupported and draftTooLarge describe deliberate bypasses. draftCapture, draftMotion, draftHit, dragReplay and hoverReplay count work performed.
- Input delay measures the largest observed event age at dispatch. Callback delay measures time since the frame timestamp. beforeWorkMs and afterWorkMs bound time around instrumented spans. These observations overlap and must never be summed with selfMs. A frame can contain several actions. GPU fences, garbage collection, worker time and operating system scheduling remain unattributed.
- Separate habitat-field, habitat-marks, settlement-ground, contours and draft-replay timings subdivide earlier totals. Compare total frame intervals across builds. Successful fast frames can fall below the recording threshold.

## Focused local checks

Use Node 24, Playwright and @napi-rs/canvas. Set BEFORE to the verified RWATCH-04 HTML. Supply a local CHROMIUM executable if necessary. Run timing checks one at a time. The private original diagnostics file is optional for the final aggregate comparison and is excluded from this package.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVV-08.html
node tests/rvv08/recorder.cjs "$app"
node tests/rvv08/habitat.cjs "$BEFORE" "$app"
for b in firefox chromium
do
  node tests/rvv08/browser.cjs "$b" "$app"
  node tests/rvv08/interaction.cjs "$b" "$app"
  node tests/rvv08/replay.cjs "$b" "$BEFORE" "before-$b.json"
  node tests/rvv08/replay.cjs "$b" "$app" "after-$b.json"
done
node tests/rvv08/compare-trace.cjs "$TRACE" before-firefox.json after-firefox.json before-chromium.json after-chromium.json
```

The final comparison is specific to the original recording. The replay uses a 2046 × 998 CSS window at 1.25 device scale, 4.76 px/m, 268 entities and an access-preserving building translation. A real middle-button press anchors the pointer. Synthetic moves advance 4 CSS pixels per animation callback. Four initial intervals are warm-up. The next 60 are scored. Separate interaction checks force delays for diagnostics and compare exact canvas fingerprints with the direct path. Their timings are excluded.
