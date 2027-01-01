# Serial Chromium memory checks

Use [the current large-map diagnostic](../rdg03/README.md#large-map-memory-and-repeated-card-selection) for fresh RST-14C and selected-editor measurements. The rest of this page describes the older RRS-05 and RCO-06 inputs.

## Why repeat the original measurement

The original dual-browser camera comparison blocked Firefox Old Trails peak proportional set size (PSS) on the median and p95. Two Firefox processes were kept alive with the first idle during the second launch. Across all three sessions the second process had the higher median, including when RRS-05 launched second. The difference already appeared during map opening. The cause of the allocation difference remains uncertain.

| Session | First launch | Second launch | First / second open peak, MiB | First / second median trial peak, MiB |
| --- | --- | --- | ---: | ---: |
| 1 | RRS-05 | RCO-06 | 577.24 / 647.39 | 703.535 / 753.26 |
| 2 | RCO-06 | RRS-05 | 591.87 / 650.89 | 678.275 / 762.785 |
| 3 | RRS-05 | RCO-06 | 588.22 / 686.67 | 707.265 / 775.1 |

The [RCO-01 procedure](../rco01/performance/README.md) calls for fresh same-host measurements and explicit review when controls are inconsistent. Keep the original flags, all timing results and the separate four-launch diagnostic intact. The serial qualification isolates the disputed Firefox Old Trails memory result. Its sample contains only fresh trials.

## Protocol

Use the [camera test environment](perf.md) on a quiet Linux host with Chromium. The script checks the sealed RRS-05 hash, the RCO-06 checkpoint digest, Old Trails and the browser-loaded script in each temporary instrumented copy. The original HTML files must stay unchanged. Set REF and C to the reference and candidate HTML paths and E to a new evidence directory. Run from the repository root.

```sh
python3 -Bu tests/rco06/memory.py "$REF" "$C" "$E/memory.json"
python3 -B tests/rco06/memory.py "$REF" "$C" "$E/memory.json" --verify
```

A is RRS-05 and B is the verified RCO-06 private build. The first session uses **ABBA then BAAB**. Every letter starts a fresh browser. The driver must have no browser children before launch, exactly one browser root during measurement, and no browser children after closing. The test checks termination before launching again. Process identity, timestamps, all PSS samples, startup, map import and warmup measurements remain in the report.

Each browser opens Old Trails once and runs one recorded unscored pan and wheel pair followed by two scored pairs. The viewport, camera resets, trusted gestures, revision checks, final pose and settled layer checks match the camera comparison. A trial contributes its peak browser-tree PSS across both gestures, sampled by the RCO-01 reader with a 150 ms wait between readings. This is a sampled total across browser processes. Shorter peaks can be missed.

## Decision and revalidation

Each build contributes four trial peaks per block and eight per session. For each block and the combined session, compare the median and nearest-rank p95 separately. At these sample sizes p95 is the maximum. Add the largest of three reference median absolute deviations, 5% of the reference median and 8 MiB to each reference statistic. The RCO-01 summary function applies the same rounding and limits throughout.

Any overage starts two more complete, serial sessions automatically. Session two runs BAAB then ABBA. Session three restores the initial order. Overages for the same statistic and scope (ABBA, BAAB or combined) in two sessions block acceptance and exit with code 2. No measurements are removed. Startup, import and warmup are diagnostics only.

The verification command recomputes the instrumented hashes, trial checks, summaries, flags and decision without launching Chromium. It also runs in-memory negative controls for missing trials, incomplete sampling, process reuse, failed shutdown, version changes, forged peaks, unrestored camera and synthetic pressure. A failed functional or evidence check stops qualification.
