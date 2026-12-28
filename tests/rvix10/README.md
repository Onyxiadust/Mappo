# Royal Velocity IX · RVIX-10

Local MappoStudio 0.4.0-dev preview. The diagnostics build marker is RVIX-10. Existing schema 12 documents, undo transactions and validation rules are unchanged.

## Scope

1. Royal Watch records animation queue delay and recorder callback cost. A cancelable task marker splits observed post-render delay into time to the next timer and time after that timer. These intervals can overlap measured work. They cannot identify GPU time.
2. The recorder distinguishes travel layers, canvas copies, direct draws, pending workers and restoration. The bypass reason is an allowlisted category. Old incidents remain readable. Map content stays out of the new fields.
3. A selected, unedited yard object can follow the moving camera over cached artwork. Placement, dragging, active drafts and unsupported display modes retain their direct paths.
4. Prefer a sharp image or covered buffer. During inward zoom a fully covering sharp history entry can serve steps up to 2.25× when no better source exists. A motion image never becomes authoritative.
5. A queued newer frame supersedes a stale restoration timer. Keep one existing direct decoration backing for an exact return, outside the ordinary hover and damage caches. Invalidate on context loss and reject mismatched poses, painters, revisions and settings.
6. Skip covered layers when composing a preview and avoid duplicating a travel snapshot at an unchanged pose. Preserve canvas and history limits.
7. Retain vegetation near a zoom reversal for two additional foreground passes within the 288-entry ceiling. Reuse rim samples only if ordered input geometry, side, identity and rise match. Painting checks depth separately. Separate sample reuse from texture hits.
8. Dragging a terrain band can reuse the accepted background under a provisional guide. A synchronous routine release with auto-commit can skip the intermediate draw after the editor checks the exact selection, consequences and review. Manual review, rejection and cancellation stay available.
9. Pass the final selection to the terrain Apply refresh. Avoid a second inspector rebuild and redraw. Preserve the additional vertex pass when restoring individual vertex keys.
10. Exercise both browsers, including the edited decoration case, unselected wheel motion, mountain keyboard movement, history, viewport changes and invalid edits. Test recorder recovery and habitat pixels separately.

## Local reproduction

Use Node 24 and Playwright with Firefox and Chromium. The habitat comparison uses @napi-rs/canvas. Set CHROMIUM to use a particular executable. The earlier HTML is an optional comparison fixture built with the supplied reverse patch in a separate source copy. BEFORE and OUT below should name that HTML and an existing results directory. Run timed checks serially on an idle host.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVIX-10.html
for test in camera pose zoom mountain; do
  for engine in firefox chromium; do
    node tests/rvix10/$test.cjs "$engine" "$BEFORE" "$OUT/$test-before-$engine.json"
    node tests/rvix10/$test.cjs "$engine" "$app" "$OUT/$test-verified-$engine.json"
  done
done
node tests/rvix10/compare.cjs "$OUT"
node tests/rvix10/recorder.cjs "$app"
node tests/rvix10/habitat.cjs "$BEFORE" "$app"
for test in release interaction browser decor; do
  for engine in firefox chromium; do
    node tests/rvix10/$test.cjs "$engine" "$app"
  done
done
```

The camera test selects a bench on High Pass at 3.84×, viewport 2046 × 998 and device pixel ratio 1.25. Each of the 60 wheel events advances one animation callback. Pose uses an off-center anchor at 1364 × 998. Both use reduced motion for reproducible poses and verify settled pixels within each browser. Zoom exercises ordinary elapsed-time easing. Its final floating-point transform may vary, so the check compares archived camera coordinates and uses the fixed-step tests for image equality. Mountain runs 60 arrow taps at 3.09× and compares nine states. The reference for accepted artwork is the original full Redo. Recorded incidents cover slow frames only. Raw callback arrays include the fast ones too. The 95th percentile is the 57th sorted interval. Single release and history measurements are observations, not percentiles.
