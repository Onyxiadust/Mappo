# RS-08 · What a 2K edit costs

Owner-approved measurement only, 12 December 2026. [PR #165](https://github.com/Onyxiadust/Mappo/pull/165) entered at `c3f1d289cfa0ddd24fa7d92ccdc3bcbc24b22004` with [33/33](https://github.com/Onyxiadust/Mappo/actions/runs/48943635054). The comparison HTML has SHA-256 `dccbb408ca00583262c98795e60500448003a8de4fadfae32960bf696aef98e3`. O6 fixes the workload at 2,048 buildings. O7 makes the 100/33/500/500 ms goals advisory until reference conditions are agreed.

Measure Q08–Q12 using development scripts and existing fixtures. Keep the application, public API, archives, work budgets, CI assignments, deadlines and frozen references unchanged. Risks include observer overhead, shared compute, nondeterministic identity and confusing a refused edit with a fast one. Keep raw attempts and guard the exact inputs. Use the current PR branch and normal completed-batch Scout. Revert this measurement batch as a unit if needed. No scheduled benchmarking, F01 changes, optimization, merge or release.

## What to do with the baseline

**Keep the 2K workload.** Every measured coordinated move succeeded. Direct Review exhausted work at 512 buildings and above on an equivalent movement. Three distant lakes also blocked a small access-related movement. Carry these deterministic failures into RS-09 and RS-10. They remain failures even if a faster machine cuts latency.

The owner chose the shared Xeon Platinum 8573C Linux host for repeat comparisons. Use this series to choose experiments. It cannot qualify desktop performance. Debian 13 exposed nine processors and 9.73 GiB RAM with Node 24.24.0. Both browsers ran offline and headless at 1600 × 1000 CSS pixels and DPR 1, with a separate DPR 2 case. Chromium 141.0.7390.37 reported SwiftShader through WebGL. Firefox 153.0 exposed no WebGL renderer. The Canvas 2D backend, physical GPU, monitor refresh, power state and clock limits were unavailable.

Sessions overlapped on shared compute. One-minute load averages at movement starts were 0.37, 5.31 and 11.27 for Chromium, and 0.90, 6.34 and 11.13 for Firefox. Some high-tail measurements include substantial contention. The raw records include start/end times, memory and load. Match session overlap when repeating, or collect a new paired control under quieter conditions. Do not attribute a difference across load regimes to an optimization.

## Movement at 2,048 buildings

Import the same connected project before each trial. Center the camera at (607, 2416), zoom 4. Select building 9998, set X displacement to zero and Y to one metre, and keep clearance and reconstruction disabled. Review and Apply use trusted clicks. Require the target and its access record 9999 in the review. Check accepted geometry and exactly one Undo after consent. Full IDs and the camera-adjusted input hash are in each edit plan.

Each browser completed 34 + 33 + 33 trials across three fresh starts. All 100 Reviews and 100 Applies per engine succeeded. Zero refusals, errors, timeouts or missing samples in these series. Exclude one cold trial and two warmups per start. All times below are milliseconds.

| Engine and action | Status change p95 | Synchronous p95 | Two-frame median | Two-frame p95 | Two-frame max | Driver p95 |
|---|---:|---:|---:|---:|---:|---:|
| Chromium Review | 1,550 | 1,550 | 969 | 1,586 | 1,808 | 1,752 |
| Chromium Apply | 1,538 | 1,538 | 974 | 1,567 | 1,696 | 1,722 |
| Firefox Review | 1,852 | 1,852 | 1,190 | 1,871 | 2,546 | 1,997 |
| Firefox Apply | 1,750 | 1,750 | 1,290 | 1,760 | 2,155 | 1,874 |

~~~mermaid
xychart-beta
    title "Coordinated edit p95 on the shared host (ms)"
    x-axis ["Chromium Review", "Chromium Apply", "Firefox Review", "Firefox Apply"]
    y-axis "Elapsed ms" 0 --> 2000
    bar [1586, 1567, 1871, 1760]
    line [500, 500, 500, 500]
~~~

The line marks the advisory 500 ms goal. Capture begins on the target click. A mutation observer records the status update. Document bubbling closes the synchronous interval after the current synchronous paint. The first animation callback is the earliest measured opportunity to show the response. Its p95 was 1,575 / 1,542 ms for Chromium Review / Apply and 1,853 / 1,752 ms for Firefox. We found no evidence of a 100 ms visible acknowledgment. The second callback is a presentation proxy. Neither callback measures physical display or input queue time. Driver time includes automation and transport.

Cold two-frame Review times were 918 / 1,143 / 2,325 ms in Chromium and 1,007 / 1,155 / 2,126 ms in Firefox. Cold Apply times were 974 / 1,332 / 2,245 and 979 / 1,386 / 1,250 ms respectively. Warm public archive import had median / p95 of 1,198 / 2,072 ms in Chromium and 1,396 / 2,100 ms in Firefox. The edit excludes setup. The fixture builder contributes no Generate samples.

Chromium spent 1,152,786 Review and 3,244,931 Apply units. Firefox spent 1,153,708 and 3,243,928. Flag charges of at least 1,900,000 and 3,800,000 respectively for review.

## Q08 and Q09 · Separate controls

Each sparse action ran on a fresh copy followed by Undo, Redo, Save and reopen with semantic equality apart from identifier allocation state. Effects below are ID suffixes. The raw records retain full IDs, action digests and requests. Each path is a single diagnostic, with no percentile claim.

| Sparse operation | Effects | Review / Apply units | Review / Apply ms | Undo / Redo ms |
|---|---|---:|---:|---:|
| Move with access | 100, 72, 73 | 1,292,484 / 3,515,927 | 1,869 / 1,427 | 980 / 1,457 |
| Copy functional building | 16704–16708 | 936,517 / 3,823,004 | 2,524 / 1,912 | 1,786 / 1,317 |
| Split local road | 70, 16704, 16705, 104, 112 | 1,456,793 / 3,555,711 | 911 / 1,519 | 1,194 / 807 |
| Rotate parcel 90° | 71 | 1,452,539 / 3,593,811 | 811 / 772 | 816 / 687 |

Copy used 95.58% of Apply. For the dry comparison, build connected cities with capacity audit enabled. Move the first building in builder order one metre on Y. This target and order differ from the sorted waterfront above.

| Tiles | Buildings | Direct Review units | Coordinated Review units | Coordinated Apply units |
|---:|---:|---:|---:|---:|
| 1 | 8 | 13,228 | 5,976 | 15,364 |
| 16 | 128 | 1,731,342 | 69,563 | 202,373 |
| 64 | 512 | Exhausted | 273,003 | 809,327 |
| 128 | 1,024 | Exhausted | 544,099 | 1,619,014 |
| 256 | 2,048 | Exhausted | 1,085,857 | 3,238,469 |
| 288 | 2,304 | Exhausted | 1,221,254 | 3,643,323 |

**Water.** Start with the dry waterfront. Create ten-metre lakes at X = 90,000 + 20k, Y = 90,000 through automatic crossing. The first three Reviews charged 1,649,447, 1,790,886 and 1,944,605. Applies charged 3,584,864, 3,712,023 and 3,865,886. Review four exhausted 2,000,000. The accepted three reopened.

In separate externally composed files, verify admission and Save before testing actions. The 0.1 m building movement used 1,323,597 with zero lakes. Three, four and five each exhausted the 1,400,000 access search limit. Retiring the last of four used **1,999,998 of 2,000,000** Review units. Retiring the fifth exhausted the allowance. Those files did not come from five successful UI additions. Refusals preserved the accepted view by identity and retained history. All nine refusals across the 31 controls are identified in the raw data.

## Q10 · Navigation and rendering

The frozen illustrated input has 2,048 access-required buildings, 8,248 entities, 8,448 relationships, four water bodies, six physical bridge spans, a warped roof, a regional ground override, painted ground and a grove. The starting illustrated builder admitted 8,278 combined records, 8,704 decoded pixels, 26 scatter instances and 51,187 history bytes for two edits. Reopening starts a clean history. The [fixture manifest](../metrics/royal-stewardship-rs08-fixtures.json) gives exact serialized sizes, camera transforms, IDs and hashes.

**Two distinct artwork controls matter.** The pilot applied the pack to all 16 citywide slots. At Fit in Chromium, two measured wheel events took 6,891 and 8,349 ms. The flat equivalent still took seconds. Firefox recorded 382 and 374 ms for the two warped events. Preserve this severe interaction for RS-11. It has only two pilot samples per case and no valid tail estimate. For the repeated matrix we removed all 16 city defaults while retaining the same city, installed pack, scoped art, ground paint, warp and scatter. The corresponding flat control removes only the warp and its domain declaration. Do not apply scoped-art results to a city wearing the whole pack.

Use trusted mouse wheel events at canvas center with alternating −60 and +60 deltas. Compare the saved close camera with Fit. Reset from the exact file for each display condition. The final transform after each sequence must match the start within 0.001. History remains empty. Isolate each detail switch under Artistic Fit, resetting all others. The DPR 2 run uses the same CSS viewport. The observer records the synchronous event including camera work and drawing submission. A second animation callback gives the presentation proxy. Each engine and condition has three fresh starts with 100 measured events each. Exclude one cold event and three warmups per start. The test submits one event at a time and waits for frame opportunities, so it does not characterize burst coalescing or sustainable FPS.

**Milliseconds per wheel event.** The middle columns give synchronous median / p95 / maximum. The last column gives two-frame p95 for Chromium / Firefox.

| Condition | Chromium | Firefox | Presentation proxy |
|---|---:|---:|---:|
| Connected close | 21 / 45 / 180 | 40 / 66 / 119 | 82 / 77 |
| Connected Fit | 233 / 344 / 753 | 267 / 387 / 726 | 410 / 399 |
| Illustrated close | 106 / 168 / 418 | 72 / 119 / 232 | 188 / 131 |
| Illustrated Fit | 316 / 466 / 822 | 314 / 456 / 711 | 557 / 466 |
| Flat close | 103 / 188 / 308 | 75 / 158 / 330 | 208 / 169 |
| Flat Fit | 295 / 517 / 815 | 334 / 522 / 746 | 616 / 529 |
| Physical | 27 / 47 / 1064 | 60 / 108 / 280 | 95 / 124 |
| Ground detail off | 172 / 278 / 504 | 206 / 335 / 665 | 379 / 348 |
| Water detail off | 226 / 391 / 916 | 253 / 426 / 680 | 478 / 446 |
| Road detail off | 219 / 363 / 745 | 205 / 343 / 711 | 401 / 358 |
| Roof detail off | 248 / 344 / 558 | 231 / 343 / 703 | 395 / 357 |
| Scatter detail off | 234 / 363 / 1227 | 293 / 426 / 589 | 441 / 445 |
| DPR 2 | 434 / 656 / 1189 | 356 / 537 / 1427 | 771 / 549 |

All 7,800 measured events were trusted, handled and complete. There were no timeouts, refusals or missing samples in these 26 series. No condition met the 33 ms p95 goal here. The 1,064 ms Chromium Physical maximum is retained. Fitting the connected city raised median work about elevenfold in Chromium and sevenfold in Firefox. Switching the illustrated overview to Physical cut median work by 91% and 81% respectively. Flat and warped medians moved in opposite directions between engines. One roof does not explain the overview cost. Profile composition and detail passes before attributing gains to any specific cache. Recheck the full-pack case separately. The observed detail differences combine rendering work, caches, run order and host contention.

**Secondary diagnostics.** Across 39 fresh navigation pages per engine, driver median / p95 to generated startup was 653 / 1,050 ms for Chromium and 974 / 1,664 for Firefox. The three scoped illustrated Fit file Opens took 4,158 / 4,570 / 3,447 ms in Chromium and 3,090 / 2,833 / 1,907 in Firefox. Median Save-and-read time across six per engine was 1,228 and 1,018 ms. These include file handling. Each close-view replay selected building 72 at the warped roof, saved it, reopened it and compared authored data excluding workspace and save time.

Each profile also dispatches synthetic pairs without and with observation in ABBA order, then forces a separate one-pixel read. On illustrated Fit the plain and observed median dispatch times were 356.5 and 347.3 ms in Chromium, 324 and 305 ms in Firefox. The negative differences show that run-to-run noise obscures the cost. Subtract nothing. Forced reads took 0–0.2 ms and 3–4 ms respectively. Chromium's largest reported sampled JS heap was 11.9 MB. The values are coarse. Firefox did not expose that counter. Neither supports conclusions on leaks, resident memory or GPU usage.

**Calculation.** Sort the successful timed observations and take the one-based rank at ceiling(0.95 × n), using the same rule at 0.5 for median. Retain maximum, attempted count and explicit failure categories. Reject a missing or duplicate trial before comparing builds. In the regression, 94 samples of 20 ms and six of 750 ms yield a median of 20 and p95 of 750. Removing one flags coverage, even if the percentile is unchanged.

## Q11 and Q12 · Preservation

33 focused boundary, artwork, history and compatibility tests passed. Exact entity, relation and archive byte ceilings admitted the controls. Excess records and the extra archive byte refused atomically. The retained 32-entry eviction and image limits remained in force. Both offline continuous sessions passed the RS-03 journey, including access, water, artwork, paint, replacement cancellation, Save, Undo, Redo and reciprocal reopen. Session-local identifiers ended in 49 and 189 under namespaces `ab1b37de9cfe7688dc78e5e014d33ae0` and `93e9dcc6fc10251f78f61419bc3ef91b`. This journey runs separately from independent reset trials.

## Hosted evidence and F01 handoff

GitHub Actions supplied independent checks on the same source and HTML in [run 48943635054, attempt 1](https://github.com/Onyxiadust/Mappo/actions/runs/48943635054). I fetched and revalidated the two water, two responsiveness and eight RP-10 receipts against the producers and inputs. Keep the observations separate. The local Firefox was 153.0, whereas the hosted RP-10 environment recorded 142.0.1. Hosted Chromium was 141.0.7390.37. These are existing controls for the baseline commit. Future CI results belong to their own source SHA.

| Hosted series | Chromium | Firefox |
|---|---:|---:|
| Water journey, completed actions | 11/11 | 11/11 |
| Water-away Apply headroom out of 4,000,000 | 11,852 | 12,940 |
| Water actions reaching 95% of Apply | 6 | 6 |
| Connected first Review to canvas, median of three (ms) | 750 | 961 |
| Connected repeated Review to canvas (ms) | 338 | 421 |
| Apply to canvas (ms) | 799 | 955 |
| Undo to canvas (ms) | 697 | 829 |
| Redo to canvas (ms) | 692 | 828 |
| Connected pack A01 / A02 automation (ms) | 2,989 / 2,814 | 3,573 / 3,232 |
| Sparse pack A01 / A02 automation (ms) | 2,685 / 2,504 | 4,750 / 4,514 |

Road over water, island, banks, carrier bend, wet split and moving water away reached the advisory zone on both engines. The last action left roughly three tenths of one percent. See the hosted section of the archive for all 11 cumulative actions, actual input-to-canvas values and separate Node work. Pack time includes automation, assertions and an independent mirror. No individual pack result gives an end-user p95.

| From first job start to last completion | [RS-06](https://github.com/Onyxiadust/Mappo/actions/runs/48940402136) | [RS-07](https://github.com/Onyxiadust/Mappo/actions/runs/48943635054) |
|---|---:|---:|
| Elapsed | 974 s | 899 s |
| Sum of job durations | 13,966 s | 13,820 s |
| Peak simultaneous workers | 27 | 29 |
| Firefox supplement, creation to start | 284 s | 213 s |
| Firefox supplement, running | 617 s | 616 s |
| Upload step within that job | 2 s | 3 s |

The Firefox supplement finished last on both runs. Of 75 seconds saved, 71 correspond to earlier scheduling. Treat creation-to-start as a queue proxy. Total job seconds are not a bill. The RS-07 critical worker spent 572 seconds executing its browser harness. Across 23 browser jobs, container setup consumed 695 aggregate seconds, checkout 130, browser package install 34 and compilation only six. The existing isolation requires independent workers. F01 should model starting long workers earlier before considering duplicated installs or more splits. Do not remove independent checks, change runner classes or infer a service quota from these observations.

## Reproduction and rollback

Use the exact implementation commit introducing [these fixtures](../metrics/royal-stewardship-rs08-fixtures.json) on the PR. Its parent is the comparison SHA above. The HTML must match the parent. The source SHA of the measurement stays with the build that was exercised. [Raw observations](../metrics/royal-stewardship-rs08-observations.json.gz) are compressed JSON with full numeric precision. Run the first command to recheck the observations and regenerate the distributions.

~~~sh
node scripts/development/royal-stewardship-rs08-report.mjs docs/development/metrics/royal-stewardship-rs08-observations.json.gz
node --test --test-name-pattern='^RS-08' tests/native-successor-regression.test.js
~~~

For a fresh measurement use the matching Playwright browsers and a disposable directory. Set RS08_CHROMIUM to the absolute path of the matching headless shell if needed. The original runs overlapped by design. For optimization comparisons alternate the two builds in matched slots, record overlap, and retain the new control alongside the candidate. Do not pool engines, resolutions or display conditions.

~~~sh
export GITHUB_SHA=$(git rev-parse HEAD)
npm run build
npm run verify
out=$(mktemp -d)
node scripts/development/royal-stewardship-rs08-fixtures.mjs "$out"
cmp "$out/fixtures.json" docs/development/metrics/royal-stewardship-rs08-fixtures.json
node scripts/development/royal-stewardship-rs08-controls.mjs "$out"
for session in 0 1 2; do
  for browser in chromium firefox; do
    for series in edit nav; do
      node scripts/development/royal-stewardship-rs08-browser.mjs "$out" "$browser" "$series" "$session"
    done
  done
done
node scripts/development/royal-stewardship-rs03.mjs
node --test --test-name-pattern='^RS-06|^RS-04|^RP-10 history boundary|^RCV-08D |^RCV-09C3A |^RCV-09A pack preparation|^RI-01 maximum' tests/native-{palette,palette-rp10,world-structure,waters,public-api-roads,imagery,workbench}.test.js
~~~

For the separate citywide diagnostic use the stress series. Repeating an isolated case does not create a new hosted witness. Keep the archived CI extract attached to its original source. Do not replace any of the archived sessions with a retry. The small permanent tests replay observations and exercise missing, duplicated, foreign, refused, timed-out, slow and valid fast samples. They launch no benchmark sessions.
