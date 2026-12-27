# RVIV-09 · First usable view and navigation

Run the [preview verification](../rco08/README.md) before testing. Compare two offline HTML files. A is the verified RVIV-08 editor. B is the verified RVIV-09 editor. The scripts check both pins. Keep prior reference files immutable.

## Change and rollback

The built-in High Pass example used to fit and render the entire map at full detail before requesting its village camera under the loading screen. The editor now records the layout-dependent fit and paints the village first. It keeps the whole-map travel surface, scene handoff and background worker. Previous View should show the fitted world and Forward should restore the village. Other opens, including saved cameras, continue through the existing code. A zero-size canvas keeps the existing fallback. There is no file format or engine change.

Revert the single change in `src/consolidation/elevation/editor/mount.js` with its preview pin, tests and guide update using the incremental patch in the evidence package. Rebuild and compare the previous receipt. Stop for any missing input, incorrect art, blank coverage, stalled background work or crash.

## Measurements

Use Node 24 and Playwright with Firefox and Chromium. Set CHROMIUM for a separate Chromium binary. Use absolute paths for A and B. From the Source directory, run each timing measurement alone on a quiet host. Use a separate output folder for each experiment. The packaged drivers record each result under a distinct name.

```bash
set -eu
D=tests/rviv09
for browser in firefox chromium; do
  for order in AB BA; do
    node "$D/launch.cjs" "$A" "$B" "$browser" "$order" 5
  done
  for side in A B; do
    node "$D/motion.cjs" "${!side}" "$side" "$browser" measure
  done
  for side in A B B A; do
    ULTRAWIDE=1 node "$D/motion.cjs" "${!side}" "$side" "$browser" measure Small-pan
  done
  for side in B A; do
    node "$D/motion.cjs" "${!side}" "$side" "$browser" measure Fernford-zoom Small-pan
    node "$D/restore.cjs" "${!side}" "$side" "$browser"
  done
  node "$D/launch.cjs" "$A" "$B" "$browser" AB 1 full
done
```

- Each startup pair uses separate fresh browser contexts. The built-in clock starts at navigation. Aurelis starts at the public import after the first High Pass zoom. Each context performs just one such import. The primed view requires visible controls after the loading screen. The first accepted click is trusted. The next two frames must show a changed zoom readout and restored detail. Check the additional run through overview and complete detail readiness separately.
- Motion samples use a 1536 × 838 Fernford view at 20 px/m or a 3440 × 1440 Small view (ULTRAWIDE=1), with supplementary 2560 × 720 controls. Each input stream spans 90 active frame intervals before and after background completion. Keep browsers, gestures, maps, launch order and cache states separate. The controlled release test holds the travel distance constant. It measures warm outbound and return gestures separately after an untimed setup pair. Scored zoom recovery includes the normal wheel quiet period.
- For diagnostics use `diagnose.cjs FILE SIDE BROWSER` and `motion.cjs FILE SIDE BROWSER trace Fernford-zoom Small-pan`. These add canvas and worker logging. Chromium also records long layout, paint, composite, raster and garbage collection events. Align their clocks by the recorded timestamp. Timing overlap alone cannot establish a cause. Use `first-paint.cjs PRIOR_LOG CURRENT_LOG` with the corresponding startup traces to detect a hidden detailed fit. Keep profiling, pixel readback and parallel tests out of scored samples.

## Functional checks

```bash
for browser in firefox chromium; do
  node "$D/focus.cjs" "$A" "$B" "$browser"
  node "$D/focus.cjs" "$A" "$B" "$browser" 2560 720
  node "$D/focus.cjs" "$A" "$B" "$browser" 1366 768 idle
  node "$D/pick.cjs" "$A" "$B" "$browser"
  for side in A B; do
    for map in "High Pass" Aurelis; do
      node "$D/completion.cjs" "${!side}" "$side" "$browser" "$map" pixels
    done
  done
done
```

Compare RGBA digests only within the same browser, pose, viewport and stage. Check selection during preparation, bracket keys for camera history, rapid wheel reversals, replacement mid-motion, worker denial, complete overview and exact tile content. The archive includes the full local test driver, comparisons and negative build controls. It also exercises the earlier scheduler, label, fallback, replacement, reload and handoff tests against independently pinned inputs.
