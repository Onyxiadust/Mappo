# RVIV-05 · Reviews, road tools and cancellation

The [current Chromium replay guide](../rdg05/chromium.md#fixtures-and-worker-starts) includes the equivalent on the selected editor.

RVIV-05 covers findings 05 and 06 after the RVIV-03 clean-map work and RVIV-04 roof controls. This is a local development checkpoint. Use the standalone HTML to check a road in vertex mode, drag its interior point, and press Escape at review. The original road and history should remain. A width change can commit directly when it reshapes only the selected road sections and their automated driveway followers. A bridge, slope or width operation with additional effects still needs the normal review.

## What changed

The road width control and the building-card code for bridge and slope settings already determine whether a review is safe to apply immediately. They now pass that same test through the internal synchronous preview. The marker is consumed as the request starts, checked against the exact view, selection, target and operation, and cleared on exit. The full review still goes through the host. Separate public requests have no marker. All refusal, permission, effect, consent, bridge, landing, connectivity, history and acceptance checks remain in place.

The editor keeps the existing clean artwork separate from temporary geometry. The accepted factory remains responsible for comparing plan and input identities. On a draft miss the renderer can park the existing surface outside hover and damage lookup. The matching camera worker can stay alive, and never paints the draft into the accepted image. Cancellation can reuse that surface only on a full key match. Selection, signage, vertex handles and feedback are drawn again. An accepted edit changes the scene and cannot reuse the previous image as its result. An intervening camera move, surface loss, scale or lighting change, different layer plan, resumed camera or incompatible draft keeps the ordinary rendering path.

The renderer sometimes trims its offscreen margins. Canceling a geometry review on that camera can change the sampling origin. The first such cancellation uses a normal render. Subsequent cancellations at a stable pose may hit. An image reused across a label revision also needs a new sample on cancellation. Plain text feedback can preserve a compact camera when the text is overlaid without replacing its raster.

This change retains at most the existing single editor surface of 8,388,608 backing pixels, up to 32 MiB of logical RGBA. At 1280 × 800 the map surface is 1280 × 717, about 3.50 MiB. At 1440 × 900 it is 1440 × 817, about 4.49 MiB. A live preview can extend the lifetime of the already accepted camera tiles and worker until the review ends. No per-edit image list, new persistent fields or higher budgets are required. Logical byte counts exclude browser overhead and GPU allocation.

## Reproduction

Use Node 24 with Playwright and Chromium. Set REF to the verified RVIV-04 standalone HTML and CHROMIUM if using a custom binary. Use an offline browser context. Run the timing commands on their own. The other commands collect instrumentation separately.

```sh
set -eu
npm run build:preview
npm run verify:preview
APP="$PWD/artifacts/preview/MappoStudio-RVIV-05.html"
S=tests/rviv05
node "$S/guards.cjs" "$APP"
for b in chromium;do
 for s in A B B A;do
  file=$REF
  if [ "$s" = B ];then file=$APP;fi
  node "$S/perf.cjs" "$file" "$s" "$b" 10
 done
done
for b in chromium;do
 for s in A B;do
  file=$REF
  if [ "$s" = B ];then file=$APP;fi
  node "$S/visual.cjs" "$file" "$s" "$b"
  node "$S/risks.cjs" "$file" "$s" "$b"
  node "$S/snap.cjs" "$file" "$s" "$b"
 done
 node "$S/controls.cjs" "$APP" "$b" labels
 node "$S/controls.cjs" "$APP" "$b" reload
done
node "$S/controls.cjs" "$APP" chromium handoff
```

The fixed cases file came from the public RVIV-04 editor using fixtures.cjs. It uses seed 42 for Small and seed 17 for the other generated test projects. Preserve the checked-in identities when comparing builds. Running the fixture generator in a disposable directory creates fresh IDs. The separate Aurelis file matches the one in the audit evidence. The visual driver compares the complete RGBA buffer, accepted project, canvas, scatter, palette, selection, feedback, revision and history. Undoing a crossing retains the allocation high-water mark for created IDs. The test verifies that exact increase and the entire remaining project.

Width, length and slope steps start on trusted keydown. Drag releases start on trusted pointerup. Vertex review cancellation starts on Escape. The second animation callback is the response endpoint. Event dispatch work can exclude browser default actions. API runs time preview, apply, cancellation and invalid input independently. A first preview and cancel are kept as warm-up. Longer drags count animation intervals only while the pointer is held. Replayed short releases exercise the same end path. Existing frame scheduling already replaces obsolete visual requests during a drag. The change adds no throttling and does not postpone validation past release.

## Rollback

To disable cancellation reuse, revert render/scene.js and redraw/present.js under the editor and camera/travel/presentation.js together. To restore intermediate synchronous paints, revert editor/cards/actions.js and elevation/editor/mount.js together. The incremental patch in Evidence reverses the complete batch on this exact source. Restore the RVIV-04 pins and rebuild after rollback. The full hosted qualification, push, merge and release gates remain separate.
