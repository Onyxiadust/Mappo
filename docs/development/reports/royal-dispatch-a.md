# Royal Dispatch · RD-02 and RD-03

**Hold activation.** Keep [RRF-07](../checkpoints/royal-reflex-rrf07.json) at d1c110b5 as the default editor. This is a detached experiment on draft #165 under the [revised campaign](../../plans/0.4x/royal-dispatch.md). The current single-file application and public API remain unchanged.

## Pilot decision

In Firefox coordinated editing, zoom response improved from 399.1 to 95.1 ms. The worker let the camera respond before the proposal in all ten trials. The median quiet Review increased from 339 to 446 ms. That passes the 50% input improvement target and fails the 5% completion limit. The slowest worker zoom was 150.7 ms, above the later 100 ms tail target. Ten samples per cell are preliminary.

The pilot uses two execution threads for the editor, one UI thread and one dedicated computation worker. They can overlap input with a Review. They do not divide the calculations for one Review among multiple workers. The main host remains the only editor allowed to commit.

## Benchmark results

Median milliseconds. A is the unmodified RRF-07 application. B is the detached build opened with #sync to disable the worker. C is the same file in worker mode. Negative changes mean less waiting. The last column is the slowest measured C trial.

### Wheel dispatch to visible zoom change

| Route | A | B | C | C vs A | C max |
|---|---:|---:|---:|---:|---:|
| Firefox coordinated | 399.1 | 392.6 | 95.1 | -76.2% | 150.7 |
| Firefox direct | 430.1 | 397.2 | 77.6 | -82.0% | 92.3 |
| Chromium coordinated | 421.4 | 400.1 | 103.0 | -75.6% | 207.9 |
| Chromium direct | 485.8 | 402.8 | 85.5 | -82.4% | 392.9 |

### Quiet click to the displayed proposal

| Route | A | B | C | C vs A | C max |
|---|---:|---:|---:|---:|---:|
| Firefox coordinated | 339.0 | 364.5 | 446.0 | +31.6% | 600 |
| Firefox direct | 403.0 | 451.0 | 549.0 | +36.2% | 801 |
| Chromium coordinated | 376.0 | 353.0 | 374.1 | -0.5% | 544.7 |
| Chromium direct | 389.1 | 422.2 | 416.0 | +6.9% | 551.5 |

### Click to proposal while zooming

| Route | A | B | C | C vs A | C max |
|---|---:|---:|---:|---:|---:|
| Firefox coordinated | 347.5 | 359.5 | 482.5 | +38.8% | 707 |
| Firefox direct | 400.5 | 362.0 | 455.5 | +13.7% | 595 |
| Chromium coordinated | 483.8 | 470.8 | 388.4 | -19.7% | 602.2 |
| Chromium direct | 554.0 | 482.0 | 534.6 | -3.5% | 560.9 |

### Where the time went

| Route | Hello | Serialize | Load | Compute | Messaging | Display | Zoom first |
|---|---:|---:|---:|---:|---:|---:|---:|
| Firefox coordinated | 228.0 | 32.0 | 1221.0 | 271.0 | 38.0 | 128.5 | 10/10 |
| Firefox direct | 213.0 | 69.0 | 1208.0 | 329.5 | 34.5 | 138.0 | 10/10 |
| Chromium coordinated | 272.4 | 33.4 | 871.7 | 219.4 | 32.8 | 116.5 | 7/10 |
| Chromium direct | 279.2 | 35.9 | 1089.3 | 236.3 | 33.1 | 120.2 | 9/10 |

Hello includes worker launch. Serialize is the main thread snapshot conversion. Load includes the worker opening and validating the city. These are one-time observations for each imported city, outside the warm Review timings. Compute, messaging and display are quiet medians. Messaging is round trip minus worker compute. Display is the remainder of click-to-proposal time, including result handling and drawing. Independently calculated medians need not sum.

Firefox coordinated worker compute alone took 271 ms at the median, with 38 ms outside compute on the round trip and 128.5 ms outside that trip. A second worker cannot remove those last two costs by itself. Investigate smaller display payloads and less drawing before parallelizing separate tasks.

### Additional checks

| Browser | A peak MiB | C peak MiB | Change | Escape observed | Next proposal |
|---|---:|---:|---:|---:|---:|
| Firefox | 987 | 1102 | +11.7% | 44 ms | 2256 ms |
| Chromium | 656 | 748 | +14.0% | 52 ms | 1867 ms |

These one-shot Linux diagnostics sampled summed browser-process-tree RSS every 125 ms through three reviews per fresh browser. Shared pages may be counted more than once. Escape measures driver key dispatch through observed cancellation. Next proposal includes restarting the disposable worker, loading, replacing a queued intent and computing the new result. These are not p95 values or a leak test. In the probes, html identifies the pilot under test for the entire comparison. A loaded the baseline identified separately in the metrics.

In a separate coordinated run the driver sent Escape 140 ms after mouse release and waited for the cancellation status and two frames. Three-trial medians in milliseconds follow in A, B, C order. Firefox measured 421.4, 290.1, 124.2. Chromium measured 570.3, 429.8, 216.5. These include a redraw. They differ from the earlier one-shot status check. Repeat with 3 escape after the output filename in the benchmark command.

## Evidence and limitations

- Inherit the verified RRF-07 control. Reuse its connected 2,048-building input, target and one-metre displacement. Here the same revision stays open across repeated cancel and review cycles. Royal Reflex reimported before each trial, so compare only within this new series. The fitted overview was used in each arm. The driver ran on the shared Xeon 8573C Linux host with Firefox 153 and Chromium 141.
- The driver opens three offline pages at 1600 × 1000 and density one in each headless browser. It rotates the foreground page in balanced permutations. Setup includes one cold quiet trial and two warmups per arm, followed by ten measured quiet and ten wheel observations per arm per route. All 240 measured clicks used trusted input. Fixed wheel dispatch is approximately 140 ms after mouse release. Clocks use the midpoint of the shortest of five round trips. The slowest selected half-trip was 0.9 ms.
- The driver checks the zoom label after the camera draw and waits two animation frames. For Review it checks the effects and either the standard enabled Apply button or the completed read-only worker display, followed by two frames. These are presentation proxies. This does not test committing with the worker.
- For A, B and C, check the ordered visible effects, target IDs, matched work counts and empty Undo stack. B and C also compare complete serialized intent, effects, connectivity and drawing plan. A has no experimental inspection hook. Cold and repeated work counts differ, so each count is compared at the same trial position. A preliminary run exposed that distinction.
- In a preliminary Firefox coordinated run, worker zoom response measured 498.8 ms against 506.6 ms. An optional hover redraw competed with the camera. The final worker mode defers hover while reviewing and while its read-only result is displayed. This comparison measures the combined scheduling policy. It cannot attribute the gain solely to threading.
- Checks include invalid displacement, actual camera pan, revision replacement, superseding intent, Escape, startup blocked, local hosted handshake and offline file operation. Deterministic scheduler checks cover all six routing fields, invalid replies, faults, timeout and stale work. The hosted handshake uses a test-only loopback server. The standalone needs no server.
- The demonstration covers the explicit single-building Review button for direct and coordinated moves with clearance, reconstruction and access loss off. Other operations use the original editor. A worker result cannot be applied. Open a copy of a city, select a building, choose the move settings and click Review. Cancel or Escape discards the result. Close the experiment and reopen RRF-07 to return to the qualified application.

## Authority boundary

The scheduler binds each request to a generation, session, revision, job, intent and protocol version. It admits one queued replacement, rejects mismatched messages and terminates a disposable busy worker on cancellation. The embedded Blob uses only the trusted inline bundle. Snapshots carry no validation receipts. Worker failure leaves the main host intact. An interrupted Review requires a new click.

The worker retains the actual host and private review handle and confirms identity via isReviewCurrent. A future Apply could address that same worker and use that handle with the exact approved effect list. The main host cannot adopt the cloned result or use it as authority. A shared commit design, recovery and opt-in asynchronous API still need approval before moving writes. No extra worker, Apply, history migration, default activation, Grand or release is authorized.

## Reproduction

Use scripts/development/royal-dispatch.mjs with the RRF-07 HTML and a destination path. Run royal-dispatch-controls.mjs. For each browser run royal-dispatch-bench.mjs with the RS-08 fixture directory, original HTML, detached HTML, browser, edit or direct, a new JSONL output and 10. Then run royal-dispatch-probes.mjs with the fixture directory, both HTML paths and browser on Linux. Set RS08_CHROMIUM for a custom Chromium executable. The [metrics](../metrics/royal-dispatch-a.json) pin the builds and raw timing files. Scout qualifies the default build. The detached evidence is separate.
