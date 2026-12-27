# RVIV-04 · Roof controls and visual height

This batch targets finding 02, after RVIV-03. On Small, select a building, choose Hipped and Flat, and step Visual height with the arrow keys. Drag to reverse the shadow direction of travel, then press Escape before release. The previous height and history depth should remain intact. Physical height under More is a separate property.

## Scope and fallbacks

The card gives its synchronous preview a one-use marker containing the accepted view, target and complete serialized request. The editor consumes it before asking Engine F for the normal review. Only a current appearance review for the exact building, with no entity effects and one matching scope, may skip the intermediate paint. The card still checks the actual review and applies through the existing host. A public review or a compound change remains visible until explicitly accepted or canceled. Selection, history, focus restoration and the full presentation of the accepted state continue normally.

A second optimization uses the existing pre-shadow terrain image. A committed roof action may carry that base over one revision when the pose and rendering keys match and the existing atlas comparison proves a single roof-only change. It checks project, scene geometry, entity list, artwork, scatter, palette, matching and all non-roof appearance settings. The editor recomposes the entire foreground, including old and new shadow footprints, roads, fences, yards, roofs, imagery, selection and labels. This avoids clipping uncertain pixels near adjoining buildings. It needs no new accepted-state buffer. The travel overview only encodes explicit roof color. Profile and height edits can reuse it after checking all color overrides and the rest of the overview inputs. A new detail pyramid still owns the new scene.

The interactive draft can keep one separate terrain surface for the visible canvas. Its limit is 3,000,000 backing pixels, at most 12,000,000 logical RGBA bytes. The 1,440 × 900 test window uses 1,176,480 map pixels at scale 1, or 4,705,920 bytes. This excludes GPU overhead. The draft surface is discarded on the next non-draft travel presentation and is never promoted into the accepted camera. Hidden or unavailable buffers, special draped terrain, changed inputs, incompatible dimensions and missing coverage keep the ordinary renderer. On Firefox, releasing the mouse after Escape could send a second input and change event. Visual height now ignores those canceled events until a new gesture or a range key starts.

## Reproduce

Use Node 24 with Playwright, Firefox and Chromium available. REF points to the verified RVIV-03 HTML. Set CHROMIUM for a custom binary. Run from the source root. Use separate passes for timing and instrumentation.

```sh
set -eu
npm run build:preview
npm run verify:preview
APP="$PWD/artifacts/preview/MappoStudio-RVIV-04.html"
S=tests/rviv04
node "$S/guards.cjs" "$APP"
for first in A B; do
 for browser in firefox chromium; do
  for map in Small Fernford; do
   node "$S/time.cjs" "$REF" "$APP" "$browser" "$map" "$first"
  done
 done
done
for browser in firefox chromium; do
 for map in Small Fernford; do
  node "$S/trace.cjs" "$REF" A "$browser" "$map"
  node "$S/trace.cjs" "$APP" B "$browser" "$map"
  node "$S/check.cjs" "$APP" B "$browser" "$map"
 done
 node "$S/cross.cjs" "$REF" "$APP" "$browser"
 node "$S/controls.cjs" "$APP" "$browser" labels
 node "$S/controls.cjs" "$APP" "$browser" reload
done
node "$S/controls.cjs" "$APP" firefox handoff
```

Small uses seed 42 and the first building. The fixed Fernford archive contains rotated buildings, road weathering, yards, water and hillside terrain. Its first appearance review also reports a decorations change. Both timing runs explicitly approve the same preliminary change to another building before measuring the intended target. The original compound case is tested separately. The cross-build test uses the same Fernford target and pose, including intermediate drag frames. Live drafts and warm settled frames are both checked.

Start timing at trusted click or keydown after hover has settled. End at the second animation callback. The work field measures dispatch alone and omits the browser's default range action. It is not the keyboard latency. Measure one warm-up and ten trials per action, build and run. Each run has its own browser processes. Reverse the starting order and alternate builds. During one continuous drag per pair, collect animation intervals, input spacing and mouse-up to second frame. Compare each browser, action, map and run separately. Report late frame shares over 25 ms and p95 only for groups of at least 40 intervals.

## Rollback

The one-use review marker in editor/cards/actions.js and elevation/editor/mount.js can be removed independently of terrain reuse. Restore the unconditional review paint while retaining the roof commit indication if needed. The rendering changes can be reversed independently by restoring the camera and presentation modules and removing the commit indication. The visual-height cancellation fix belongs to editor/cards/compact.js. For a complete rollback reverse Evidence/RVIV-04.patch from the matching local checkpoint and rebuild RVIV-03. No save, schema or release changes were made.

## Pixel controls

The unmodified reference and candidate must match exactly on each settled Fernford frame. The Firefox check also compares every intermediate pixel directly. Chromium 158 can change antialiasing when copying a partially rendered canvas. A third Chromium pass takes a disposable snapshot from the original RVIV-03 canvas just before shadows during preview only. It never draws that snapshot back. This pass targets the shadow line in the hash-pinned reference and must observe at least four captures. Every intermediate RGBA hash must match this control as well. The logs keep the original unsplit comparison. There is no channel tolerance on the final result.

Zooming can hide the selection card. The test invokes the existing Show selection control if needed, checks slider focus, presses the arrow, then requires a half-metre step and a new revision before opening the public preview. An arrow sent to the map would instead open a displacement review and invalidate the starting image for the cancel test.
