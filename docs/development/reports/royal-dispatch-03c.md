# Royal Dispatch · RD-03C combined drawing

**Read-only pilot.** The [campaign](../../plans/0.4x/royal-dispatch.md) measures Firefox coordinated response against the standard editor. Zoom passed the 50% reduction goal (-79.0%). Repeats passed the 5% completion limit (-9.2%), and changed moves passed that limit (-7.4%). Completion during zoom changed by +15.3%. These results cover one warm city on a shared host.

**Keep RD-03C as a pilot.** Firefox coordinated repeats finished within 4.5 ms of the cache-only pilot, and changed displacements within 6 ms of the regional pilot. Those gaps are small on a shared machine. The browser showed the camera update before Review in all ten Firefox coordinated zoom trials. Nine full draws occurred during that series. Compared with standard, Review took 58 ms longer during zoom. The slowest Firefox coordinated zoom took 165.8 ms, above the later 100 ms responsiveness goal. Ten samples are insufficient for a reliable tail estimate.

Dismissing a completed Firefox coordinated move took 16 ms versus 126 ms for standard. Interrupting a busy worker has a separate replacement cost. The next useful check is a sequence of different selected buildings with camera changes, timing selection, initial capture, Review and dismissal together. This will test how much the gains depend on a stable background.

## What gets reused

The dedicated worker still computes every Review. Compact results describe changed rows, including the building and its access path. The main thread checks the accepted revision, drawing options, camera, selection and full ordered change data. For an exact repeat, it restores the accepted background and copies the small saved rectangle over it. It draws editor overlays afterward.

For a new move, the pilot uses [RD-03B](../checkpoints/royal-dispatch-rd03b.json) to redraw nearby buildings and paths in their original order. The affected rectangle includes the old and new locations, paths, strokes and shadows. Shared layers still draw and unchanged strips are restored. Only that rectangle is saved for the next repeat. The accepted image and the two most recently used patches share an 8 MiB pixel limit. This adapts [RD-03A](../checkpoints/royal-dispatch-rd03a.json) to allow a hit on the first exact repeat.

Unsupported views follow the standard renderer. These include close-ups above 0.5 pixels per metre, non-unit device scale, imagery, authored styles, hidden layers, diagnostics and missing or mismatched backgrounds. Camera changes can invalidate the background. No cached pixels authorize an edit.

## Measured waits

Each number is a median in milliseconds over ten trials unless marked max. Lower is better. Negative changes mean less waiting. The logs use A for [standard](../checkpoints/royal-reflex-rrf07.json), B for RD-03A, C for RD-03B and D for RD-03C. The percentage column compares RD-03C with standard.

### Repeat the same move

| Browser and move | Standard | RD-03A | RD-03B | RD-03C | RD-03C vs standard | RD-03C max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 381.0 | 341.5 | 378.5 | 346.0 | -9.2% | 433 |
| Firefox direct | 454.0 | 374.5 | 450.0 | 356.0 | -21.6% | 645 |
| Chromium coordinated | 398.4 | 341.5 | 402.1 | 261.9 | -34.3% | 493.5 |
| Chromium direct | 559.2 | 484.7 | 524.7 | 397.5 | -28.9% | 551 |

### Change the displacement

| Browser and move | Standard | RD-03A | RD-03B | RD-03C | RD-03C vs standard | RD-03C max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 439.0 | 439.0 | 412.5 | 406.5 | -7.4% | 562 |
| Firefox direct | 434.0 | 418.5 | 472.0 | 437.0 | +0.7% | 566 |
| Chromium coordinated | 511.7 | 474.4 | 420.6 | 437.0 | -14.6% | 917.3 |
| Chromium direct | 547.0 | 615.0 | 487.4 | 443.7 | -18.9% | 652.5 |

### Zoom while Review runs

| Browser and move | Standard | RD-03A | RD-03B | RD-03C | RD-03C vs standard | RD-03C max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 450.8 | 106.7 | 91.8 | 94.8 | -79.0% | 165.8 |
| Firefox direct | 491.6 | 102.0 | 93.7 | 94.4 | -80.8% | 138.5 |
| Chromium coordinated | 587.6 | 147.0 | 126.8 | 120.3 | -79.5% | 464.5 |
| Chromium direct | 723.1 | 148.9 | 125.1 | 131.0 | -81.9% | 179.6 |

### Finish Review while zooming

| Browser and move | Standard | RD-03A | RD-03B | RD-03C | RD-03C vs standard | RD-03C max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 380.0 | 330.5 | 432.0 | 438.0 | +15.3% | 563 |
| Firefox direct | 422.0 | 385.0 | 474.5 | 460.0 | +9.0% | 588 |
| Chromium coordinated | 631.9 | 320.4 | 492.3 | 526.8 | -16.6% | 782.2 |
| Chromium direct | 727.0 | 502.1 | 729.1 | 580.7 | -20.1% | 782.5 |

### Dismiss a completed changed move

| Browser and move | Standard | RD-03A | RD-03B | RD-03C | RD-03C vs standard | RD-03C max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 126.0 | 138.5 | 14.5 | 16.0 | -87.3% | 36 |
| Firefox direct | 125.5 | 115.0 | 12.0 | 11.0 | -91.2% | 20 |
| Chromium coordinated | 176.4 | 163.3 | 24.5 | 21.2 | -88.0% | 45.4 |
| Chromium direct | 191.5 | 151.0 | 18.6 | 16.7 | -91.3% | 24.1 |

## Which path ran

Each cell counts cached, regional and standard Review draws in that order. A zoom can trigger additional draws within a trial, so counts can exceed ten. All 40 quiet repeats hit the cache. All 40 distinct moves used regional updates.

| Route | Repeat | Changed | During zoom |
|---|---:|---:|---:|
| Firefox coordinated | 10 / 0 / 0 | 0 / 10 / 0 | 0 / 1 / 9 |
| Firefox direct | 10 / 0 / 0 | 0 / 10 / 0 | 0 / 1 / 9 |
| Chromium coordinated | 10 / 0 / 0 | 0 / 10 / 0 | 5 / 1 / 5 |
| Chromium direct | 10 / 0 / 0 | 0 / 10 / 0 | 9 / 0 / 1 |

## Where the time went

Firefox coordinated, RD-03A / RD-03B / RD-03C, in ms. The message estimate subtracts worker time from round trip and includes queueing. Remaining time includes UI work, drawing and frame waits. Separate medians do not add exactly. Worker time can vary independently of drawing cost.

| Move | Worker | Message estimate | Remaining time |
|---|---:|---:|---:|
| Repeated | 311.0 / 264.0 / 314.0 | 1.0 / 0.5 / 1.0 | 26.0 / 105.5 / 31.0 |
| Changed | 277.0 / 283.0 / 288.5 | 1.0 / 1.0 / 0.5 | 151.5 / 122.5 / 108.5 |

## Verification and limits

The offline driver rotated four builds in Firefox and Chromium. It measured 480 Review clicks on a loaded 2,048-building city at 1600 × 1000. It timed click to effects plus two animation frames, and external wheel dispatch to zoom change plus two frames. The separate Cancel timer covers the scripted click through two frames after dismissal. Warm measurements exclude startup, selection and initial capture. Each condition uses one building. Ten distinct offsets ran last. Compare builds within the same row. Small samples cannot establish reliable tail latency or predict desktop performance.

Effects, target IDs and work matched the standard editor. The pilots matched serialized intent, effects, connectivity and plan. Separate comparisons with RD-03A checked exact canvas PNGs and plans in both browsers across 16 overview views, 16 close-ups and eight illustrated views. The tests checked drawing routes and the pixel budget. They cover selected fixtures only. Cancellation, supersession, pan, refusal, city replacement, blocked startup and HTTP readiness were checked separately. Memory and worker replacement are single diagnostics.

- Firefox process-tree peak RSS changed by +5.3%. A canceled busy worker needed 2.88 seconds for replacement.
- Chromium process-tree peak RSS changed by +12.5%. A canceled busy worker needed 2.84 seconds for replacement.

The main editor retains all commit authority. The worker holds its private Review and cannot Apply. Standard editor, saves, limits and synchronous calls are unchanged. No long-session memory or committed-edit qualification was attempted. Scout covers the standard application. The detached comparison is local.

## Reproduction

Run the commands below from the repository with Node, Playwright and the frozen RS-08 fixture directory. Set BASE to the RRF-07 HTML, FIX to the fixture directory, and RS08_CHROMIUM if needed. Use an empty output directory for the logs. See the [metrics and SHA-256 hashes](../metrics/royal-dispatch-03c.json).

```sh
s=scripts/development
node "$s/royal-dispatch-display.mjs" "$BASE" old.html
node "$s/royal-dispatch-region.mjs" "$BASE" regional.html
node "$s/royal-dispatch-combined.mjs" "$BASE" new.html
node "$s/royal-dispatch-combined-controls.mjs"
node "$s/royal-dispatch-controls.mjs"
node "$s/royal-dispatch-display-controls.mjs"
node "$s/royal-dispatch-region-controls.mjs"
for engine in firefox chromium; do
  for mode in edit direct; do
    node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" "$mode" "final-$engine-$mode.jsonl" 10 combined old.html timed regional.html
  done
done
for engine in firefox chromium; do
  node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" edit "pixels-$engine-edit.jsonl" 1 combined old.html visual regional.html
  node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" edit "art-$engine-edit.jsonl" 1 combined old.html art regional.html
  node "$s/royal-dispatch-probes.mjs" "$FIX" "$BASE" new.html "$engine" combined >"probes-$engine.jsonl"
done
```
