# Royal Dispatch · RD-03A display experiment

**Keep the standard editor.** Firefox coordinated zoom delay fell by 69.1% versus the standard application. Repeating the same move saved 188 ms versus the previous pilot. Changing the move took 14.5% longer than standard, exceeding the 5% allowance. Zooming during Review still made completion 4.4% slower than standard. Zoom was still 28.7 ms slower than the first worker. The [pilot criteria](../../plans/0.4x/royal-dispatch.md) for median zoom and quiet completion were met only in the repeated coordinated test. Changed direct moves were slightly faster than standard in both browsers, but Chromium direct took 57.1 ms longer than RD-03. These samples cannot establish a general speedup or qualify activation.

The standard build remains [RRF-07](../checkpoints/royal-reflex-rrf07.json). This detached experiment follows [RD-03](../checkpoints/royal-dispatch-rd03.json) on draft #165. The editor still owns all writes. Public calls, work limits and portable saves are unchanged.

## What changed

One dedicated worker still computes the full Review and holds the private result. On compatible maps it compares ordered rows with its original drawing plan. Every measured move sent two changed rows, the building and its access path, plus bounds in place of the full plan. The main thread substitutes those rows into the matching revision. Unsupported domains, images, reordered IDs, changed counts or more than 32 edits retain the full plan.

The pilot remembers up to two exact Review drawings within 8 MiB. A match requires the same base, changed data, view, options, dimensions and transform. Overlays still run. Every click recomputes the proposal. A first visit draws without reading back pixels. The second stores the drawing for reuse on the third. No changed trial reused a drawing.

## Results

Median milliseconds from this run. Smaller is better. Each row uses ten measurements per build. Negative percentages mean less waiting. A is standard, B is RD-03 with its worker enabled and C is RD-03A. This differs from the earlier experiment's B control.

### Zoom while working

| Browser and move | Standard | RD-03 | RD-03A | vs standard | vs RD-03 | RD-03A max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 549.5 | 140.9 | 169.6 | -69.1% | +20.4% | 499.3 |
| Firefox direct | 619.8 | 153.3 | 117.6 | -81.0% | -23.3% | 203.8 |
| Chromium coordinated | 589.6 | 190.2 | 189.2 | -67.9% | -0.5% | 660.8 |
| Chromium direct | 642.8 | 147.2 | 143.1 | -77.7% | -2.8% | 359.1 |

### Review with the same displacement

| Browser and move | Standard | RD-03 | RD-03A | vs standard | vs RD-03 | RD-03A max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 494.0 | 610.5 | 422.5 | -14.5% | -30.8% | 511 |
| Firefox direct | 595.0 | 735.5 | 539.0 | -9.4% | -26.7% | 915 |
| Chromium coordinated | 422.9 | 553.9 | 346.0 | -18.2% | -37.5% | 539.5 |
| Chromium direct | 578.2 | 601.7 | 457.6 | -20.9% | -23.9% | 639.4 |

### Review with ten different displacements

| Browser and move | Standard | RD-03 | RD-03A | vs standard | vs RD-03 | RD-03A max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 500.5 | 660.5 | 573.0 | +14.5% | -13.2% | 706 |
| Firefox direct | 670.0 | 712.5 | 647.0 | -3.4% | -9.2% | 776 |
| Chromium coordinated | 499.2 | 654.0 | 580.0 | +16.2% | -11.3% | 794.9 |
| Chromium direct | 603.3 | 516.9 | 574.0 | -4.9% | +11.0% | 835.1 |

### Review while zooming

| Browser and move | Standard | RD-03 | RD-03A | vs standard | vs RD-03 | RD-03A max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 469.5 | 648.5 | 490.0 | +4.4% | -24.4% | 760 |
| Firefox direct | 509.0 | 820.5 | 580.5 | +14.0% | -29.3% | 1363 |
| Chromium coordinated | 591.6 | 567.8 | 536.5 | -9.3% | -5.5% | 1202.7 |
| Chromium direct | 668.1 | 684.2 | 409.8 | -38.7% | -40.1% | 771.6 |

## Where time went

Firefox coordinated, RD-03 → RD-03A, in ms. Worker time includes comparing rows. The message estimate subtracts worker time from round trip and includes queueing. The last interval includes dispatch overhead, drawing and frame waits. Separate medians do not add exactly.

| Move | Worker | Message estimate | Remaining time |
|---|---:|---:|---:|
| Repeated | 349.5 → 366.5 | 56.5 → 0.0 | 181.0 → 33.5 |
| Changed | 400.5 → 384.0 | 55.5 → 1.5 | 174.5 → 161.5 |

The combined experiment cannot isolate each optimization. Small message estimates approach clock resolution. On changed moves the message estimate fell from 55.5 to 1.5 ms, yet 161.5 ms remained outside the round trip. The next useful experiment is to redraw only the affected region, including overlaps and the old footprint. Compare with a full redraw on each changed move and keep full drawing whenever the bounds are uncertain. A second worker would not remove the UI drawing cost.

An initial version failed the zoomed repeat comparison in Firefox. Its cached image bypassed the stroke cap and join settings inherited by the selection handles. The corrected version restores both and delays pixel readback until a second visit. The first version's timings are excluded. All numbers here use the corrected build.

## Verification and limits

The offline driver alternated builds on the same connected 2,048-building city at 1600 × 1000. After setup it measured 360 clicks across Firefox and Chromium, direct and coordinated routes, and three conditions. It timed click to effects plus two animation frames and external wheel dispatch to zoom change plus two frames. These approximate display time. The varied series ran last, moving the same target by different offsets. Compare builds within each series. Shared-host timing, warm state and small samples limit precision. The slowest sample is descriptive.

All measured clicks matched effect text, target IDs and work across builds. Both workers matched the serialized intent, effects, connectivity and drawing plan. A separate coordinated check matched canvas PNGs and plans against RD-03 across two cameras, repeats, changed movement and zoom in each browser. It covers 32 paired views. It does not cover arbitrary maps or artwork. The worker preview cannot Apply. History stayed empty. The existing worker retains the exact private handle a future authorized Apply would require. Cloned plans never confer permission.

- Firefox process-tree peak RSS changed by +8.8%. A canceled busy worker needed 2.83 seconds for replacement.
- Chromium process-tree peak RSS changed by +17.1%. A canceled busy worker needed 2.88 seconds for replacement.

These are single diagnostics. Cancellation, supersession, pan, refusal, city replacement, blocked worker startup and HTTP readiness were checked separately. No long-session memory or committed-edit qualification was attempted. Scout covers the standard application. The detached comparison is local.

## Reproduction

Run the commands below from the repository with Node, Playwright and the frozen RS-08 fixture directory. Set BASE to the RRF-07 HTML, FIX to the fixture directory, and RS08_CHROMIUM if needed. Use an empty output directory for the logs. See the [metrics and SHA-256 hashes](../metrics/royal-dispatch-03a.json).

```sh
s=scripts/development
node "$s/royal-dispatch.mjs" "$BASE" old.html
node "$s/royal-dispatch-display.mjs" "$BASE" new.html
node "$s/royal-dispatch-controls.mjs"
node "$s/royal-dispatch-display-controls.mjs"
for engine in firefox chromium; do
  for mode in edit direct; do
    node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" "$mode" "final-$engine-$mode.jsonl" 10 display old.html
  done
done
for engine in firefox chromium; do
  node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" edit "pixels-$engine-edit.jsonl" 1 display old.html visual
  node "$s/royal-dispatch-probes.mjs" "$FIX" "$BASE" new.html "$engine" display >"probes-$engine.jsonl"
done
```
