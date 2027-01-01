# Royal Dispatch · RD-03B partial redraw

**Keep the standard editor while the pilot is read-only.** On the connected city, Firefox coordinated zoom delay changed by -80.5% and the time to review a changed move by -2.2% versus standard. Relative to [RD-03A](../checkpoints/royal-dispatch-rd03a.json), changed Review time moved by -19.8%. The [campaign](../../plans/0.4x/royal-dispatch.md) calls for at least 50% faster median input response and at most 5% extra quiet Review time in this case.

**Hold activation.** Firefox coordinated zoom cleared the input target, and a changed move was within the completion limit. An identical repeat took 8.5% longer than standard and finishing during zoom took 22.4% longer. Firefox direct moves with changing offsets took 13.4% longer than standard. On both browsers, changed coordinated moves beat RD-03A by about 20%. The 12 ms lead over standard for changed Firefox coordinated moves is too small to call a reliable win here.

## How it works

The worker still recomputes the proposal and transmits changed rows. The pilot saves a single image of the accepted view before editor overlays, limited to 8 MiB. A matching background lets it combine old and new building footprints and access paths into one padded rectangle. Padding covers the roof shadow, selection stroke, warning symbol and path width. It skips distant buildings and paths, preserves the order of nearby objects, and keeps the other layers intact.

A tight clip failed the first Chromium comparison after zooming. Eight pixels in one column differed by up to two color levels. The revised version paints the reduced scene at full canvas coordinates, then restores four unchanged strips from the accepted image. Only the affected rectangle contributes new pixels. The browser still copies most of the background and paints shared layers. The editor draws the handles afterward. The rejected version contributes no timing data.

The optimization requires a single selection, ordinary artistic rendering at unit scale, a matching view and a camera at or below 0.5 pixels per metre. Close views, custom imagery, hidden layers, unsupported changes and rectangles above one quarter of the canvas use normal rendering. Changing a camera can require a new snapshot. This experiment replaces RD-03A's repeated-proposal drawing cache. It keeps its compact worker messages.

## Comparison

Median milliseconds from this run, with ten samples per build in each row. Lower is better. Negative changes mean shorter waits. A is [RRF-07](../checkpoints/royal-reflex-rrf07.json), B is the prior worker pilot and C is this experiment. Max is the slowest sample.

### Review with ten different displacements

| Browser and move | Standard | RD-03A | RD-03B | vs standard | vs RD-03A | RD-03B max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 555.5 | 678.0 | 543.5 | -2.2% | -19.8% | 1014 |
| Firefox direct | 637.0 | 747.5 | 722.5 | +13.4% | -3.3% | 1260 |
| Chromium coordinated | 480.5 | 507.2 | 403.6 | -16.0% | -20.4% | 507.9 |
| Chromium direct | 477.9 | 589.2 | 535.8 | +12.1% | -9.1% | 795.6 |

### Zoom response during Review

| Browser and move | Standard | RD-03A | RD-03B | vs standard | vs RD-03A | RD-03B max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 749.1 | 145.6 | 146.3 | -80.5% | +0.5% | 363.4 |
| Firefox direct | 817.5 | 219.2 | 153.6 | -81.2% | -29.9% | 806.4 |
| Chromium coordinated | 594.4 | 206.2 | 154.6 | -74.0% | -25.0% | 560.4 |
| Chromium direct | 628.5 | 139.1 | 112.8 | -82.1% | -18.9% | 177.3 |

### Review with an identical displacement

| Browser and move | Standard | RD-03A | RD-03B | vs standard | vs RD-03A | RD-03B max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 550.0 | 458.5 | 597.0 | +8.5% | +30.2% | 721 |
| Firefox direct | 555.0 | 585.5 | 551.0 | -0.7% | -5.9% | 706 |
| Chromium coordinated | 478.5 | 357.2 | 428.8 | -10.4% | +20.0% | 474.6 |
| Chromium direct | 582.2 | 480.8 | 641.3 | +10.2% | +33.4% | 1240.2 |

### Review completion while zooming

| Browser and move | Standard | RD-03A | RD-03B | vs standard | vs RD-03A | RD-03B max |
|---|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 575.0 | 558.5 | 704.0 | +22.4% | +26.1% | 1272 |
| Firefox direct | 620.5 | 610.5 | 796.5 | +28.4% | +30.5% | 1104 |
| Chromium coordinated | 625.0 | 388.9 | 618.1 | -1.1% | +58.9% | 834.4 |
| Chromium direct | 653.6 | 497.7 | 605.5 | -7.4% | +21.7% | 891.7 |

## Firefox coordinated breakdown

RD-03A → RD-03B, in ms. Worker time includes comparing rows. The message estimate subtracts worker time from round trip and includes queueing. The remaining time includes UI work, drawing and frame waits. Separate medians do not add exactly.

| Move | Worker | Message estimate | Remaining time |
|---|---:|---:|---:|
| Repeated | 427.0 → 407.5 | 1.0 → 1.0 | 29.0 → 138.5 |
| Changed | 435.0 → 398.0 | 1.5 → 0.5 | 201.0 → 159.5 |

The changed-move interval after dispatch and worker time fell from 201 to 159.5 ms. Worker time also varied, so the total improvement cannot be attributed entirely to drawing. Repeated moves had a much larger remaining interval than RD-03A (138.5 versus 29 ms). The next experiment should reuse an exact prior drawing for repeats and use a regional update for changed moves, within one shared memory limit. Include selection, camera movement and cancellation in end-to-end timing before deciding whether to proceed.

## Verification and limits

The offline driver rotated builds on a shared host. It measured 360 clicks in two browsers on one loaded 2,048-building city at 1600 × 1000. Each trial timed click to effects plus two animation frames, with external wheel dispatch to zoom change plus two frames for the input test. These approximate display time. Warm trials exclude startup and cancellation. Selection and background capture can move cost outside the timed interval. The changed series ran last, varying the displacement of one building. Compare builds within a row. Ten observations cannot establish reliable tail latency or desktop performance.

All measured effects, target IDs and work counts matched the standard build. The pilots matched serialized intent, effects, connectivity and plan. All 80 changed worker trials across the two pilots had corresponding witnesses, including 40 partial redraws in RD-03B. Separate comparisons against RD-03A checked canvas PNGs and plans for 16 partial views, 16 close-up full draws and eight illustrated full draws in Firefox and Chromium. They cover selected fixtures only. Browser controls checked pan, refusals, cancellation, supersession, city replacement, blocked startup and HTTP readiness. Memory and replacement are single diagnostics.

- Firefox process-tree peak RSS changed by +4.3%. A canceled busy worker needed 2.11 seconds for replacement.
- Chromium process-tree peak RSS changed by +19.8%. A canceled busy worker needed 3.06 seconds for replacement.

The main editor retains all commit authority. The worker holds its private Review and cannot Apply. Standard editor, saves, limits and synchronous calls are unchanged. No long-session memory or committed-edit qualification was attempted. Scout covers the standard application. The detached comparison is local.

## Reproduction

Run the commands below from the repository with Node, Playwright and the frozen RS-08 fixture directory. Set BASE to the RRF-07 HTML, FIX to the fixture directory, and RS08_CHROMIUM if needed. Use an empty output directory for the logs. See the [metrics and SHA-256 hashes](../metrics/royal-dispatch-03b.json).

```sh
s=scripts/development
node "$s/royal-dispatch-display.mjs" "$BASE" old.html
node "$s/royal-dispatch-region.mjs" "$BASE" new.html
node "$s/royal-dispatch-controls.mjs"
node "$s/royal-dispatch-display-controls.mjs"
node "$s/royal-dispatch-region-controls.mjs"
for engine in firefox chromium; do
  for mode in edit direct; do
    node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" "$mode" "final-$engine-$mode.jsonl" 10 region old.html
  done
done
for engine in firefox chromium; do
  node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" edit "pixels-$engine-edit.jsonl" 1 region old.html visual
  node "$s/royal-dispatch-bench.mjs" "$FIX" "$BASE" new.html "$engine" edit "art-$engine-edit.jsonl" 1 region old.html art
  node "$s/royal-dispatch-probes.mjs" "$FIX" "$BASE" new.html "$engine" region >"probes-$engine.jsonl"
done
```
