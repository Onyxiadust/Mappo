# RCO-06 camera comparison

Run from the repository root on a quiet Linux host with readable process PSS, Python 3.12, Playwright 1.62.0, psutil 7.2.2, Firefox and Chromium. Playwright locates installed browsers by default. Set FIREFOX or CHROMIUM for specific executables. Use the independently verified RCO-06 SHA-256, the sealed RRS-05 HTML and a new output directory.

```sh
python3 -Bu tests/rco06/perf.py "$REF" "$C" "$H" "$E/perf-1.json"
```

An overage writes the session and exits with code 2. In that case, keep the report and collect **both** confirmation sessions, even if session 2 clears. Set ENGINE to the flagged browser, or both if both were flagged. Session 2 reverses opening and trial order. Session 3 repeats the initial order. Stop on a failed behavioral check.

```sh
python3 -Bu tests/rco06/perf.py "$REF" "$C" "$H" "$E/perf-2.json" --session 2 --engine "$ENGINE"
python3 -Bu tests/rco06/perf.py "$REF" "$C" "$H" "$E/perf-3.json" --session 3 --engine "$ENGINE"
```

Validate the raw traces and comparison, including rejection controls.

```sh
python3 -B tests/rco06/perf_assess.py "$H" "$E"/perf-[123].json --output "$E/performance.json"
```

Both builds run offline in separate browser processes at 1280 × 800, DPR 1. Only one receives gestures at a time. Temporary copies add the existing RRS probe at startup. Each copy must reproduce its input exactly after removal of that probe. The test checks the loaded script digest, both fixture hashes, map identity and building counts. It retains launch and import diagnostics separately.

Each browser and map gets a recorded warmup pair (round 0) followed by at least four scored pairs with alternating build order. Each trial resets the camera before a 48-step middle drag and again before 24 wheel inputs. The probe records trusted inputs, motion draws and the final settled frame. Checks include movement, camera travel, no full presentation while drawing motion, unchanged revision, restored layers, browser faults and process exit.

- Draw time covers each moving render call during input. Settling runs from the last delivered input to the last completed draw. A subsequent 240 ms quiet check verifies stability.
- Each scored trial contributes one sampled peak PSS across both gestures for the tested browser process tree. The RCO-01 sampler waits 150 ms between readings and can miss shorter peaks. This measures process memory, including native rendering, and cannot establish a JavaScript heap leak.
- Keep all samples by browser, map and metric. Compare the median and nearest-rank p95 independently using the [RCO-01 rule](../rco01/performance/README.md). The allowance is the largest of three reference MADs, 10% of the reference median and 2 ms for timing. Memory uses three MADs, 5% and 8 MiB. Four trials give a maximum as the p95 for settling and peak PSS. Two overages of the same statistic in three sessions block acceptance.

This comparison covers the RV4 camera path. Worker lifecycle, full-render agreement, build resources and RV5 pointer interactions have separate checks.

## Private build resources

```sh
python3 -Bu tests/rco06/perf_build.py "$H" "$E/perf-build.json"
```

This runs the Node commands behind the RCO-05 and RCO-06 build scripts on the same maintained checkout. Every invocation gets a fresh directory and no existing build outputs. Both private HTML hashes must match their independently verified expectations and each profile must reproduce the same receipt throughout. Build duration runs from process launch through exit, excluding scratch copy setup and subsequent checks. The sampler reads aggregate PSS for the builder and compiler, waiting up to 50 ms between readings. Pair zero is an unscored warmup. A first-session overage triggers two additional four-pair sessions automatically under the same repeat rule.
