# Royal Velocity XII · RVXII-10

MappoStudio 0.4.0-dev, Schema 12. This is a local development preview. No editor command, validation limit, map field or file format changes.

## Changes and safeguards

| Step | Implementation and check |
|---|---|
| 01 | Royal Watch associates the completed scene with its own timing token. A transaction or idle task cannot move that completion timestamp. The recorder test exercises both cases. |
| 02 | The first input and the last scene have separate callback and microtask timings. The prior draw retains its timer and microtask across a frame callback. Gaps and inclusive warm times may overlap other clocks. These values cannot identify GPU time. Existing recorder data stays readable. |
| 03 | During same-scale panning, copy the common rectangle and fill the exposed horizontal and vertical strips. Use integral pixel offsets on the temporary backing. Keep the exact requested pose for presentation. Recompose on invalidation, small fractional shifts or insufficient overlap. |
| 04 | A rapid reversal can reuse either padded view when covered at the right revision, density and scale. Count misses and memory pressure. A nontrivial reorder of sharp history invalidates the old composition. |
| 05 | Prepare the replacement in clipped bands of approximately 240,000 pixels, with at most three bands per callback. Check elapsed time and pending input between bands. A cancellation discards the unpublished surface. The previous completed view remains usable. A single browser call can exceed the scheduling target. |
| 06 | Allow a stationary clean height sample to carry into a review with the same identity, full plan, display and pose. Draw feedback again. A changed junction or other mismatch forces ordinary rendering. Keep the independent single-effect Apply guard and report why a fresh pass was required. |
| 07 | Compare ordered habitat influences, including both old and new bounds, holes and cliff direction. Reuse columns beyond their reach. Restrict partial samples to the same density. Full and partial tile retention share the existing ceiling. |
| 08 | Reuse pre-relaxation samples when nesting and the contributing distances are equivalent, including the saturated tails beyond 37 m. Always relax the complete plane. Compare grades, contours, faces, shading and model samples under edits and reversals. |
| 09 | Recycle compatible evicted camera canvases, retain the two-view budget and release abandoned warm surfaces. Count reuse separately. No increase to the history allowance. |
| 10 | Compare the exact local builds offline in Firefox and Chromium, plus deterministic timing, camera, habitat and elevation checks. Rebuild from the exported source and exercise both directions of rollback. |

## Reproduction

Use Node 24, Playwright with Firefox and Chromium, and @napi-rs/canvas. CHROMIUM may select the local executable. Set BEFORE to a verified RVXI-10 standalone file and OUT to an empty result directory. The supplied rollback patch can produce the earlier source in a separate copy. Run timing pairs serially on a quiet host.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVXII-10.html
for test in taps wide mountain pose pan sweep modes; do
  for browser in firefox chromium; do
    node tests/rvxii10/$test.cjs "$browser" "$BEFORE" "$OUT/$test-before-$browser.json"
    node tests/rvxii10/$test.cjs "$browser" "$app" "$OUT/$test-verified-$browser.json"
  done
done
node tests/rvxii10/compare.cjs "$OUT"
for test in surfaces camera habitat; do
  node tests/rvxii10/$test.cjs "$BEFORE" "$app"
done
node tests/rvxii10/recorder.cjs "$app"
for browser in firefox chromium; do
  node tests/rvxii10/interaction.cjs "$browser" "$app"
  node tests/rvxii10/browser.cjs "$browser" "$app"
done
```

Taps time ten successive 0.01 m steps on the western High Pass mountain at 1.23× on a 2046 × 998 viewport at 125% scale. They include input settling through enabled Apply. Royal Watch separately measures each review interval. Wide and mountain check 60 intervals each at 1.23× and 3.09×. Pose checks 60 wheel intervals and exact restored pixels. Pan measures 16 wide pointer reversals at 3.84× including two frame callbacks per command and automation overhead. Its duration is not a single-frame time. These synthetic fixtures approximate the supplied RVXI-10 diagnostics. No user map, machine or exact gesture sequence is assumed.

Sweep dispatches one pointer move per frame for 60 frames of diagonal panning. It uses a captured middle button at 3.84×. Compare continuous motion separately from the 16 jump commands. Use the sorted 57th interval for p95 on each 60-frame workload. Judge the last settled pixels independently from the archived camera field, which can still reflect the imported pose.

The height matrix covers a shelf with a junction, a single-effect edit and a changed value released before it paints. The 30 ms wait after the multi-effect change ensures that Royal Watch exports fast transitions. It is confined to this functional test. The isolated draft check supplies a matching reviewed plan and four different ways for it to become stale. All test maps are synthetic.
