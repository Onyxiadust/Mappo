# MappoStudio · Royal Velocity VII

The current offline preview is MappoStudio-RVVII-10.html. Open High Pass in Artistic view. Select a building and tap Right eight times at about five taps per second, pause until Apply is available, and tap Left again. Check the total, Preview, E, Undo and Redo. Escape should discard uncommitted movement. Full validation can still take time on large scenes.

## Changes and boundaries

1. Keep the bare movement background separate from the reviewed scene across taps of the same selection. The additional surface is limited to 4,194,304 backing pixels. Wider views retain the single-surface path.
2. Schedule review from the actual painted movement and recent input cadence. Start at 225 ms, adapt between 65 and 330 ms, leave at least 48 ms after drawing, and keep a 650 ms fallback if no frame arrives. A returned displacement of zero clears the draft.
3. Reuse country samples away from old and new affected bounds, including a sampling margin. Fall back to resampling on extensive changes.
4. Reuse settlement brush work and unchanged habitat cells. Keep current clipping, detail and paint order.
5. Match frozen roof footprints and holes exactly. Keep styles scoped to their appearance inputs. Redraw the moved foreground.
6. Bound extra camera waits using the previous paint cost and wheel cadence. Leave navigation easing and final detail restoration enabled.
7. Size travel, country, settlement and habitat caches to visible demand. Keep travel detail history within 6–24 million pixels, with a 12-million ceiling on devices reporting 4 GB or less.
8. Reuse a current keyboard review on identical Preview requests only when the host, selection, settings and exact displacement match.
9. After independent engine acceptance, allow the clean underlying artwork of an equivalent single move to serve the next matching view. Repaint overlays. Live outlines never qualify. Changed scenes and unsupported cameras retain the ordinary redraw.
10. Record reuse in Royal Watch and verify paced, rapid, interrupted and committed movement, camera endpoints, graphics and recovery.

The build keeps schema 12 and the same validation and history rules. No changes to the generator, save format, hosted checks or release gates.

## Focused local checks

Use Node 24, Playwright with Firefox and Chromium, and @napi-rs/canvas for the image checks. CHROMIUM can select a local Chromium executable. Set BEFORE to the verified MappoStudio-RVVI-09.html from the prior checkpoint. The old HTML is a comparison fixture only. Use a fresh output folder. Run timed workloads serially.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVVII-10.html
out=$(mktemp -d)
for b in firefox chromium; do
  for task in pace nudge zoom replay; do
    node tests/rvvii10/$task.cjs "$b" "$BEFORE" "$out/$task-before-$b.json"
    node tests/rvvii10/$task.cjs "$b" "$app" "$out/$task-$b.json"
  done
  node tests/rvvii10/scale.cjs "$b" "$app" "$out/scale-$b.json"
  node tests/rvvii10/parity.cjs "$b" "$BEFORE" "$app"
  node tests/rvvii10/interaction.cjs "$b" "$app"
  node tests/rvvii10/browser.cjs "$b" "$app"
done
node tests/rvvii10/compare.cjs "$out"
node tests/rvvii10/recorder.cjs "$app"
node tests/rvvii10/terrain.cjs "$BEFORE" "$app"
node tests/rvvii10/habitat.cjs "$BEFORE" "$app"
```

To audit the supplied runs directly from Source, use `node tests/rvvii10/compare.cjs ../Evidence`. This checks the recorded reproduction, including the earlier eight-review case. Work counts depend on event timing and Royal Watch's threshold. On another machine inspect raw intervals if the same conditions do not reproduce. The forced slow frames in the continuation check occur after all scored samples. Compare pictures at matched poses with parity.cjs. Review the parent preview guide for independent coverage and structure checks using the protected historical fixture.
