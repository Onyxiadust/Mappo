# RV-07 · Firefox and restoration follow-up

The owner requested a focused follow-up to Royal Velocity on draft #165. Compare against RV-06 at 3870dfca. Keep its automatic catalog checks, session sampler, control, save limits and full-detail exports. The prior campaign's correction authority has expired. No schema, geometry, API, CI configuration, release or merge changes.

## What changed

When camera movement is already expensive after eight samples, use one backing pixel per CSS pixel during the simplified frame on dense displays. This can look softer during navigation. Use the same camera coordinates and actual screen density for budget reset decisions. Return to the bounded native surface on a full draw. The change uses measured pressure in either browser. Physical view and the session opt-out keep the original resolution. Turning off Adaptive navigation in Workspace is the immediate fallback.

Keep the 160 ms default with insufficient history. Preserve the previous 80–240 ms cost curve while dragging. After release or a wheel event, try 80 ms plus 15% of estimated full drawing cost, capped at 110 ms. This shortens the time before a full render can begin. A pause between inputs can still allow an intermediate redraw.

## Experiments

A detached three-pair Firefox test isolated density alone on the four high-density maps. All four medians improved. Illustrated p95 rose from 152 to 210 ms while trials overlapped, prompting isolated measurement. A separate four-pair check compared fixed 160 ms and the shorter wait on identical reduced surfaces. Worst settling improved 531 → 499 ms on Metropolis and 487 → 443 ms on Irregular. Treat these small trials as exploratory.

The first integrated prototype used the short interval even with the button held. It showed one extra frame in three Illustrated and one Metropolis Firefox runs out of ten each. The revision uses the longer curve during a drag. Some initial tests overlapped unrelated local checks. The final comparison ran one engine at a time. All 223 focused Node tests passed. Mounted Capital exercised a 2880 → 1440 → 2880 backing width in Artistic and Hybrid modes in both browsers. Physical and disabled modes retained 2880. Immediate archive content and full export preview matched. Synthetic checks also exercised blur, hide/show and resize.

## Paired results

Use the existing Royal Velocity route and identical RCV-12 fixture bytes. At 1440 × 960 CSS pixels, alternate the two builds for ten pairs per case. Each build receives 120 trusted inputs per case. Times in ms run from event to canvas completion. Settling includes any delay and final draw. Its p95 is the slowest of ten rounds. Extra frames count draws above the usual 14 per route. Shared Linux results do not establish desktop performance.

| Case | Median input | p95 input | Median settled | p95 settled | Extra frames |
|---|---:|---:|---:|---:|---:|
| Firefox Illustrated 2× | 68 → 56 | 89 → 75 | 473 → 384 | 491 → 430 | 0 → 0 |
| Firefox Metropolis 2× | 87 → 59 | 114 → 105 | 548 → 400 | 612 → 451 | 0 → 0 |
| Firefox Connected 2× | 65 → 50 | 85 → 74 | 373 → 287 | 394 → 355 | 0 → 0 |
| Firefox Irregular 2× | 64 → 48 | 87 → 68 | 381 → 288 | 448 → 356 | 0 → 0 |
| Chromium Metropolis 2× | 32.9 → 32.7 | 108.1 → 112.3 | 478.2 → 351.6 | 553.8 → 462 | 0 → 1 |
| Chromium Illustrated 2× | 36.7 → 39.8 | 98 → 100.9 | 542.6 → 472.9 | 649.5 → 571.9 | 0 → 0 |
| Firefox Irregular 1× | 46 → 48 | 62 → 64 | 320 → 260 | 353 → 330 | 0 → 0 |

All 140 settled images agreed within their respective cases. No route drew more than once after the last input frame. The four high-density Firefox cases improved on both p95 measures. Three were under 100 ms even in the paired baseline for this comparison. These runs cannot replace the original 32-case score. Metropolis missed both the absolute 100 ms response goal and 20% improvement against its paired RV-06 baseline. Four of the eight candidate inputs over 100 ms on that map were in the first route. Keep the cold observations.

The controls settled faster with 3–4% increases in p95 response. A Chromium Metropolis wheel sequence included a 269 ms intermediate draw. This is a risk when a pause looks like the end of input. No change to the 10% investigation threshold or the original acceptance criteria.

[Candidate identity](../metrics/royal-velocity-rv07-candidate.json) · [Paired data](../metrics/royal-velocity-rv07-comparison.json) · [Entry verification](../checkpoints/royal-velocity-rv06.json)

## Independent repeat of Metropolis

Ten further alternating pairs per engine at 2× retained all 40 exact images. No intermediate frame recurred. Firefox p95 input was 149 → 92 ms and p95 settled was 681 → 523 ms. Chromium p95 input was 114.7 → 114.1 ms. Its median settling improved 495.1 → 348.1 ms, but the worst settling time increased 595.6 → 653.3 ms. Keep both runs. The slower tail varies between runs.

Recommend retaining the candidate on the draft for desktop review, with the original session switch available. Revert this batch alone to recover RV-06. No claim of universal 100 ms response or final owner acceptance.
