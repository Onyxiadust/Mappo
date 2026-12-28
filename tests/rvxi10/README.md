# Royal Velocity XI · RVXI-10

This is a local, offline MappoStudio 0.4.0-dev preview for Schema 12. The release name follows the previous ten-step checkpoints. These five approved areas share one candidate.

## Scope and safeguards

- The camera keeps a second padded pan view only when both fit alongside sharp history in the existing pixel allowance. A return requires matching scale, viewport, density and revision plus complete coverage. Wheel movement, preparation and disposal release the spare. The countryside sampler prefers exact tiles and keeps up to 121 temporary tiles per live pyramid. Its existing size function spans at most ten complete tiles along either axis plus a partial edge. The temporary tiles cannot become settled or exported artwork.
- The slider uses the existing clean draft capture on eligible fractional or large backing stores. The host still validates and applies independently. Sharing requires the same camera, display, world, revision, full plan, appearance, policy and relation checks plus a single matching height change. An unpainted value, changed final value or unsupported configuration follows the ordinary renderer. A shelf carrying a junction still requires review.
- Royal Watch separates pan composition, countryside sampling, idle preparation, worker dispatch and local fallback painting. The timer following a draw can now cross an animation boundary. Its two elapsed fields overlap the earlier draw interval. They cannot establish GPU, compositor or browser causation. No saved map fields change.
- Vegetation excludes a diagonal cliff line only beyond the full distance query radius for an entire tile. Compatible samples retain their original order. Retired foreground stain canvases are detached before repainting. The sample cache remains capped at 288.
- An unchanged set of shelf rings can reuse its relaxed ground grid. Step heights still contribute to the final surface. Uncut cells use the original triangular winding and centroid order. Ring fitting skips distant projections after the crossing test. Continued, individually reviewed mountain taps use 72 ms of quiet. The first tap retains 125 ms and rapid sequences use the existing adaptive schedule. No validation or history check is bypassed.

## Reproduction

Use Node 24, Playwright with Firefox and Chromium, and @napi-rs/canvas. CHROMIUM may select the local executable. Set BEFORE to a verified RVX-10 standalone file and OUT to an empty result directory. The supplied rollback patch can produce the earlier source in a separate copy. Run timing pairs serially on a quiet host.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVXI-10.html
for test in taps wide mountain pose pan modes; do
  for browser in firefox chromium; do
    node tests/rvxi10/$test.cjs "$browser" "$BEFORE" "$OUT/$test-before-$browser.json"
    node tests/rvxi10/$test.cjs "$browser" "$app" "$OUT/$test-verified-$browser.json"
  done
done
node tests/rvxi10/compare.cjs "$OUT"
for test in surfaces camera habitat; do
  node tests/rvxi10/$test.cjs "$BEFORE" "$app"
done
node tests/rvxi10/recorder.cjs "$app"
for browser in firefox chromium; do
  node tests/rvxi10/interaction.cjs "$browser" "$app"
  node tests/rvxi10/browser.cjs "$browser" "$app"
done
```

Taps time ten successive 0.01 m steps on the western High Pass mountain at 1.23× on a 2046 × 998 viewport at 125% scale. They include input settling through enabled Apply. Royal Watch separately measures each review interval. Wide and mountain check 60 intervals each at 1.23× and 3.09×. Pose checks 60 wheel intervals and exact restored pixels. Pan measures 16 wide pointer reversals at 3.08× including two frame callbacks per command and automation overhead. Its duration is not a single-frame time. These synthetic fixtures approximate the supplied RVX-10 diagnostics. No user map, machine or exact gesture sequence is assumed.

The height preview check compares each pixel with the prior accepted edit, including the fractional bottom and right edge. RVX-10 allowed earlier ink into that edge during the temporary preview. The checks also compare accepted, cancelled, rejected and restored states. Test instrumentation and the performance recorder are separate from map contents.
