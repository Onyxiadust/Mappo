# Royal Velocity VI · RVVI-09

Open the standalone editor offline. Keep adaptive navigation on in Artistic view. Select a High Pass building and tap the arrows. During a burst the outline shows a provisional displacement. After 150 ms of quiet, the editor requests a fully validated review. Apply remains disabled until that succeeds. Escape discards the move. Pressing E early runs the review immediately. If more than a routine translation is involved, inspect the affected records before pressing E again.

| Batch | Implementation |
|---|---|
| RVVI-01 | Royal Watch distinguishes keyboard input, move reviews, replaced reviews and Apply. It counts merged taps, reviewed taps and painted frames. It can recover both older diagnostic builds. |
| RVVI-02 | Add each discrete tap at millimetre precision and draw the newest total through the existing frame queue. Preserve configured directions, movement limits, selection scope and the existing repeat-key policy. |
| RVVI-03 | Retain a background without the moving objects during the burst. Reuse vegetation samples only with matching ordered local and wide inputs, including masks, holes, tree radii, roads, water and terrain. |
| RVVI-04 | The same immutable scene and clean background retain unchanged roof and building pixels during motion. A new review, altered display, canvas loss or incompatible pose invalidates reuse. |
| RVVI-05 | Draw the moving geometry, labels and live feedback separately using the gesture renderer. Unsupported descriptors use ordinary review. The existing draft backing limits and direct redraw fallback still apply. |
| RVVI-06 | Run the full review once after the burst, or on a tool transition. Discard obsolete timers on selection or view changes. A zero total or Escape cancels the pending draft. The host still checks effects, authority, revision, dependencies and geometry on Apply. |
| RVVI-07 | Reproject a covered wheel image up to 2.25×. Bound a new wheel composition to about 2.25 million pixels before rounding. Motion surfaces remain temporary. Still preparation uses its original quality. Record layer, compose and reuse timings separately from event age and callback delay. |
| RVVI-08 | For an immediate routine Apply, omit the redundant intermediate paint after validation. Transfer matching habitat artwork between foreground plans with a single owner. Check density, cliff depth, zoom and surface health when restoring. Preserve the 288-tile limit per field. |
| RVVI-09 | Replay pending pan, repeated keyboard movement and zoom in offline Firefox and Chromium. Compare fixed poses, history, recorder recovery and vegetation against RVV-08. |

Royal Watch still stores only slow intervals. Counts for a whole burst are attached to its review when recorded. Silent fast frames do not appear in totals. The camera timings measure browser-side calls and cannot separate GPU scheduling from browser composition. The existing project schema and storage format stay unchanged.

## Reproduction

Use Node 24 with Playwright and @napi-rs/canvas available. Set BEFORE to the verified RVV-08 HTML. Supply CHROMIUM if using a local browser executable. Run timing cases one at a time. Each browser test opens an offline temporary profile. The original recordings are private and excluded from the package.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVVI-09.html
node tests/rvvi09/recorder.cjs "$app"
node tests/rvvi09/habitat.cjs "$BEFORE" "$app"
for b in firefox chromium
do
  node tests/rvvi09/browser.cjs "$b" "$app"
  node tests/rvvi09/interaction.cjs "$b" "$app"
  node tests/rvvi09/parity.cjs "$b" "$BEFORE" "$app"
  for side in before after
  do
    file="$app"
    if [ "$side" = before ]; then file="$BEFORE"; fi
    node tests/rvvi09/nudge.cjs "$b" "$file" "$side-$b.json"
    node tests/rvvi09/replay.cjs "$b" "$file" "pan-$side-$b.json"
    node tests/rvvi09/zoom.cjs "$b" "$file" "zoom-$side-$b.json"
  done
done
```

With both original JSON files, run `node tests/rvvi09/compare-trace.cjs "$RWATCH_RECORDING" "$RVV_RECORDING" .` against those results. This evidence comparison checks the supplied scenario and the observed slow intervals. Different machines can fall below the logging threshold. Use the functional checks independently.

The keyboard sample includes the cold frame and 59 later frames. Report post-burst review wait and synchronous E handling separately. The pan sample uses four warm-up moves. The continuous wheel sample reverses direction during easing, so compare pixels separately at a fixed camera using parity.cjs.
