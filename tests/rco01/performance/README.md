# RCO-01 · Browser timing and memory baseline

This diagnostic opens an unmodified standalone from disk in offline Firefox and Chromium. It stores the exact file hash, checks the inline script digest in each browser, and verifies that the file hash stayed unchanged after every pair. The test opens the Old Trails fixture at the same fixed camera as the existing pointer tests. The fixture is hash checked before adjusting its in-memory camera. The file on disk stays unchanged.

## Repeat the measurement

Run from the repository root on quiet Linux with readable process memory statistics. The recorded run used Python 3.12.16, Playwright 1.62.0 and psutil 7.2.2. Use the same browser binaries, viewport and machine when comparing results. Playwright's installed browsers work by default. Set FIREFOX or CHROMIUM to specific executables when necessary. Keep the result filenames unique.

```sh
python -m pip install playwright==1.62.0 psutil==7.2.2
python -m playwright install firefox chromium
python -Bu tests/rco01/performance/baseline.py \
    artifacts/rrs/MappoStudio-RRS-05.html \
    tests/rrs/fixtures/Old-Trails-RDA-15A.mappo.json \
    browser.json --rounds 4
python -B tests/rco01/performance/check.py browser.json
```

A future candidate run takes an independently verified digest. Both HTML and report paths are explicit. The reference digest is fixed in the script for baseline runs.

```sh
python -Bu tests/rco01/performance/baseline.py \
    "$CANDIDATE" tests/rrs/fixtures/Old-Trails-RDA-15A.mappo.json \
    candidate.json --rounds 4 --sha256 "$EXPECTED_SHA256"
python -B tests/rco01/performance/assess.py browser.json candidate.json \
    --candidate-sha256 "$EXPECTED_SHA256"
```

## What the numbers measure

Each round starts two fresh browser processes, one at a time, with engine order reversed on alternating rounds. A **cold** measurement covers a new browser context, first page load, first Old Trails import, first hover, building card and switch to a road. A **warm** measurement repeats the import and inputs in the same running page. The operating system may cache files between cold runs. The test requires a later accepted revision on reimport and keeps that revision unchanged during each pointer sequence. Missing targets, incorrect selected IDs, hidden cards, browser errors, external page requests and stale imports are fatal.

| Field | Measurement |
| --- | --- |
| startupMs | Wall time from navigation to two frame callbacks after page load. Excludes browser launch. Cold only. |
| importMs / openMs | Time inside the public archive import call, and total time through two subsequent animation frame callbacks. The import text is already in memory. |
| openHoverMs / switchHoverMs | Time from a trusted pointer move until the expected hover kind is observed and two frame callbacks elapse. |
| openCardMs / switchCardMs | Time from a trusted pointer press until the expected entity and its open card are observed and two frame callbacks elapse. |
| peakPssMiB | Maximum observed sum of Linux proportional set sizes for the browser and its descendants. Includes browser overhead and accounts for shared pages proportionally. |
| samples | Raw elapsed milliseconds, process count and total PSS in KiB per reading. The sampler waits 150 ms between scans. Cold covers startup through the final road selection. Warm covers reimport and the repeated pointer sequence. |

The test requires browser process termination after each pair. Worker start counts provide context only. Dedicated worker tests cover individual worker paths. These measurements estimate responsiveness and sampled process memory. They do not report GPU presentation, exact peak allocation, retained JavaScript heap or memory leaks. Keep the existing RV4/RV5 camera, gesture, worker, dense-map and rendering probes alongside these measurements.

## Predeclared decision rule

Each browser, state and metric has an independent distribution. Store all raw values, median, nearest-rank p95, minimum, maximum and median absolute deviation (MAD). Four pairs per browser are a smoke sample. With this count the p95 is the maximum. Never discard outliers or pool browsers.

- For timing, the allowance is the largest of three times MAD, 10% of the median and 2 ms.
- For process memory, use the largest of three times MAD, 5% of the median and 8 MiB.
- Add that allowance to the reference median and p95 separately. These upper bounds are stored under medianCeiling and p95Ceiling. Faster results are welcome if the behavior still matches.
- A comparison above either bound exits with a review flag. Recheck in two additional quiet, same-host sessions with the order of reference and candidate reversed. Two or more overages of the same metric and statistic across three valid sessions block cutover. Changed host conditions or inconsistent controls require fresh paired measurements and an explicit review of the original result. Keep the historical report unchanged.
- Any functional failure always stops acceptance. A timing pass alone cannot qualify a build. The control script verifies summary consistency and rejection of synthetic slowdown, missing samples, fabricated memory and browser mismatches.
