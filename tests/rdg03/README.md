# RDG-03 · Editor responsiveness

Use this procedure for current user-facing timing comparisons. Start with the affected action and a verified reference. An isolated slow sample remains visible in the raw data. It cannot force an investigation by itself.

**A crash, freeze, lost input or other functional failure blocks delivery immediately.** Keep the failing evidence even if a subsequent run succeeds. Reproduce correctness failures separately. No timing result can override them.

## How to respond

For an individual action, subtract the reference time from the candidate time for the same statistic. Measure input to visible response or release to settled detail. Keep each action and endpoint separate.

| Increase | Response |
| --- | --- |
| Below 5 ms, including improvements | Record. No additional run or optimization work. |
| 5 ms to under 20 ms | Monitor in subsequent normal measurements. No automatic retest. |
| 20 ms to under 50 ms | Investigate only when it repeats and there is a perceptible effect. Give the observed effect with `--impact`. |
| 50 ms through 100 ms | Prioritize confirmation and investigation. |
| Over 100 ms | Treat a confirmed change as a significant regression. |

Use at least **10 actions per build** for a median and **40** for nearest-rank p95. These are minimums for interpreting the statistic. A four- or eight-action smoke run reports the count and maximum only. Keep extreme values. Review a specific user report on its merits even when aggregate numbers look normal.

**Continuous motion** uses at least 60 consecutive intervals per build during an active gesture. Select the intended refresh rate before testing. At 60 Hz the target period is 16.67 ms. At 120 Hz it is 8.33 ms. Flag either of these changes for confirmation.

- The candidate median or p95 exceeds the target period and worsens by at least one quarter of that period.
- The share of intervals longer than 1.5 periods increases by at least five percentage points. This catches recurring stalls that can fall outside p95.

These are local review thresholds. They assess browser callback cadence. They cannot establish physical display or GPU presentation times. Never substitute render-call duration, input cadence, the largest pending redraw gap or a full-detail settle time for frame intervals.

## Collect only what is needed

Use the [offline browser prerequisites](../rco08/README.md) and a quiet host. Keep the exact trusted reference and candidate HTML, their verified build receipts and the raw reports. Run one browser at a time. Match the browser version, device, viewport, pixel ratio, map, pose, gesture, cache state and sample count. Use fresh Chromium measurements. Keep profilers, instrumented canvas timings and concurrent CI work out of these measurements.

The [collector](measure.py) opens the pinned Fernford map offline with the overview and motion cache ready. Use `open` for a trusted building click through the frame callback following detection of the correct visible card. It discards one warmup and measures 20 actions by default at 1536 × 1080. Request 40 when the tail matters. Use `pan` or `zoom` for 120 active animation-frame intervals by default at 1536 × 838. The motion option `--hz` declares the target and defaults to 60. It cannot change the actual browser refresh rate.

Run from the repository root. Set `REF` and `APP` to the two verified files and `OUT` to a new directory. This example measures a single pair.

```sh
set -eu
mkdir "$OUT"
python3 -B tests/rdg03/measure.py chromium open "$REF" "$OUT/ref1.json"
python3 -B tests/rdg03/measure.py chromium open "$APP" "$OUT/app1.json"
python3 -B tests/rdg03/assess.py "$OUT/ref1.json" "$OUT/app1.json"
```

Use the affected gesture in place of `open` when needed. A collector error, timeout or incomplete gesture yields no valid report. Investigate the failure before continuing. A smoke run can use fewer samples to verify collection.

For a credible material signal, use a second independent pair, reversing launch order. Keep baseline first in the **assessment** arguments. A third pair can resolve disagreement. There is no automatic retry loop.

```sh
python3 -B tests/rdg03/measure.py chromium open "$APP" "$OUT/app2.json"
python3 -B tests/rdg03/measure.py chromium open "$REF" "$OUT/ref2.json"
python3 -B tests/rdg03/assess.py "$OUT/ref1.json" "$OUT/app1.json" "$OUT/ref2.json" "$OUT/app2.json"
```

## Interpret the comparison

The [assessor](assess.py) recomputes each pair independently. A material signal must reach the same threshold for the same statistic in at least two pairs and a strict majority of all submitted pairs. A median cannot confirm a p95. The strongest common level governs. Report disagreements and retain all valid runs.

| Exit | Meaning |
| --- | --- |
| 0 | Read the action. `record` and `monitor` require no escalation. `insufficient`, `same-build-control` and `unconfirmed` are diagnostic. `check-impact` needs evidence of a visible effect before investigating. |
| 1 | Invalid, reused or mismatched evidence. Correct the measurement setup. |
| 2 | A functional failure was reported. Block delivery. |
| 3 | Confirmed `investigate`, `priority`, `significant` or `motion` finding. Review the affected interaction before accepting the change. |

For other actions use the same JSON contract as the collector. Each report contains `format` set to `rdg-03-v1`, a unique `runId`, the build `sha256`, raw `samplesMs`, a `failures` array of descriptions and a `conditions` object. Include browser, version, host, viewport as [width, height], dpr, fixture, scenario, cache (`cold` or `warm`) and kind (`latency` or `motion`). Include `hz` for motion. Identify any additional input, pose or endpoint in the scenario. Never invent missing conditions for historical data.

Run `python3 -B tests/rdg03/test_assess.py` for the synthetic controls. This procedure leaves all functional tests, resource and memory limits, CI deadlines, qualification rules and [historical RCO-08 decisions](../rco08/performance.md) intact.

## Large-map memory and repeated card selection

Use [large_map.py](large_map.py) for the current Chromium diagnostic. Use the authenticated RST-14C file as REF, the selected verified preview as APP and a fresh path as OUT. Install the dependencies from the [preview guide](../rco08/README.md). Keep the same host, browser version, viewport and display scale throughout the comparison.

```sh
python3 -Bu tests/rdg03/large_map.py "$REF" "$APP" "$OUT"
python3 -B tests/rdg03/large_map.py "$REF" "$APP" "$OUT" --verify
```

- Old Trails and Westmarch contain 107 and 894 buildings. Each uses the recorded pointer camera and two building hits from the pinned RV5 target list. The viewport is 1432 × 1000 at DPR 1. Each map runs in reference, candidate, candidate, reference order, with a fresh offline Chromium process per launch.
- The test pans out and back, zooms in and out and saves through the editor to verify each camera endpoint. The allowed numerical error in camera coordinates is less than 10⁻⁸. Each paired initial view and paired final view must have identical RGBA bytes and project content.
- A trusted click opens the first building card and a second click switches to the other building. Timing starts at pointerdown and ends on the callback following the first animation frame with the expected selected object and visible card. The first complete pair is the recorded transition. Ten steady repetitions follow by default. Use `--rounds 40` for a per-launch p95. Median and p95 stay separate for each launch. Navigation times include the scripted input sequence and settling checks.
- Memory observations cover the browser and its descendants after opening, after navigation and after each card pair. Linux uses proportional set size. Other hosts sum resident memory, which can count shared pages more than once. The series records sampled points and cannot establish the true peak or rule out a leak.
- Each completed launch writes its own file. The final comparison requires all launches, the expected IDs, trusted events, matching scripts, mount counts and equal pixels. Verification checks these properties again and compares the raw files to the report. Keep failed attempts in their own directories.

For a functional rehearsal use `--functional` with a different output path. It runs each editor once per map and omits timings. These local diagnostics provide fresh observations for review. They do not alter historical memory, steady-state or release decisions.
