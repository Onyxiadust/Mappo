# Operation Royal Velocity

[Approved scope](../../plans/0.4x/royal-velocity.md) · [Entry observations](../metrics/royal-velocity-entry.json)

## RV-01 · Camera response

Verified draft #165 at 0a25f477, Scout 49070330579 and Sentinel 49070330620. The unchanged entry HTML matches the RCV-12A download byte for byte. Use the eight chromium-{scene}.json saves from the RCV-12 evidence bundle. The prefix identifies the saving browser. Both engines open identical inputs.

Run royal-velocity.mjs from scripts/development with arguments engine, input directory, fresh output JSONL, rounds, entry HTML and optional candidate HTML. RV_BROWSER can identify a local browser executable. Run royal-velocity-report.mjs with both JSONL files. For the entry screen use one round. For the final run use ten per build alternating first position in each pair.

The harness fits the map at 1440 × 960, uses Balanced artistic rendering, moves a middle-button pan out and back in eight steps and sends four wheel inputs. Each input waits for a draw. The primary proxy measures trusted event time to completion of its canvas frame, including queued work. It does not measure monitor scanout, continuous-event coalescing or desktop frame rate. The separate settling observation ends at the last map frame after a 320 ms quiet window and two animation callbacks. Compare settled PNGs inside each browser. Memory observations are peak summed 2D canvas pixels seen by the probe and the optional browser heap counter in bytes, not total process or GPU memory. The probe retains canvas references within one case.

The single entry route includes 384 inputs across 32 cases. 26 cases exceeded 100 ms at the 95th percentile. With 12 inputs this percentile is the maximum. Reserve judgments for the paired comparison. Rollback removes the detached probe and documentation only.

## RV-02 · Generated fast inventory

Run npm run build or npm run inventory in the full development checkout before staging. Include the generated fast catalog with the tests. npm run inventory:check and the qualification planner are read-only. The first run on the RV-01 tree reproduced all 57 suites, 761 fast cases and 10 deferrals byte for byte. A deliberately stale run with the RV-02 case failed. The next build added that case automatically and preserved the application bytes.

The generator accepts the existing literal top-level test convention. It carries reviewed selections forward, appends new fast names in source order and checks the known suite tree against RV-01. A separate dispatch parser verifies exact membership. The reviewed baseline and push parent constrain policy and previous names. Changes to suite membership, removals, renames or deferrals require explicit review and a policy update. Dynamic registrations are unsupported. Use full Git history. The generator does not stage or commit files. On CI only the checked-in list is accepted. The existing fast event verifier checks selected passes, skips, failures and duplicates. Full Scout still inventories all active files. This is an independent consistency check inside the repository, not an external trust boundary.

Rollback restores the prior package scripts and planning step, retaining all test cases and their explicit registrations. No change to permissions, runner types, deadlines, required checks or the application.

## RV-03 · Session measurement

The mounted editor now records only visible camera rendering work, on the actual backing surface. No hardware name, persistent device profile or external calls. The rolling pressure estimate uses eight valid samples, a three-of-five slow signal and eight consecutive fast samples for recovery. Full-detail timing has a separate smoothed estimate. Changing the session view, surface size or density discards old observations. The existing movement and idle rendering decisions remain unchanged here.

The local workbench and responsiveness tests cover invalid inputs, reset and recovery. Chromium Hamlet and Sparse matched entry settled pixels at both densities. Rollback removes the sampler and its call sites. The canvas size and portable data limits are unchanged.

## RV-04 · Adaptive motion

Workspace now has a session switch. Above the original overview threshold, the first reduction reuses the overview surface treatment but retains roofs. The second uses the existing simplified overview. The full scene still carries editor overlays, picking geometry and image positions. Disabling adaptation immediately resets the pressure window and repaints. The original rule for distant maps remains available with either switch position.

The mounted control probe checks operation in Artistic and Hybrid, Physical exclusion, disabling adaptation, matching settled pixels and unchanged project content. It deliberately uses synthetic input for state checks only. Timings use the separate trusted-input harness. Capital and Hamlet pilot comparisons alternate builds for two rounds per density. Initial observations included full-detail work at the end of a pan before the first wheel input. Review that transition during RV-05. Rollback restores the previous presentation arguments and removes the session control and detail selector.

### RV-04A · First registration correction

Scout 49141462224 failed the Chromium Village round trip after 21.57 s in the primary probe. Sentinel 49141462239 passed. The same failure reproduced locally. A second mounted Capital probe identified temporary textures still active two animation frames after discrete zoom. Two subsequent local Village launches rejected a rebuilt manifest without a source identity before testing. Keep the exact image assertion and its original deadline. For adaptive button steps at zoom 0.5 or above, cancel pending motion and queue a full frame. The probe now reads full within two frames. Wheel and drag movement still use the temporary budget. Rollback is confined to centerZoom in preview-app and the corresponding build pins.

The corrected local Village route completed four exact registrations in 1050, 1007, 1020 and 951 ms. The original matched after 1405, 1521 and 1819 ms before failing on the fourth. These single observations describe the reproduction only. Hosted Village passed in 25.06 s on Scout 49142554678. The aggregate and Sentinel passed for 7f463871.

## RV-05 · Full detail after motion

Keep 160 ms without eight samples and a full redraw estimate. Otherwise wait 80 ms plus 70% of the smoothed full presentation time, capped at 240 ms. A completed restoration updates only the cost estimate. New movement overtakes even a restoration already waiting for its animation frame. Pan release keeps the last camera delta eligible for motion detail, so an immediately following wheel no longer has to wait for an unconditional full frame. Button clicks retain the RV-04A fix. Turning adaptation off restores the original timing.

The delay starts after reduced drawing. A full redraw and browser scheduling still take additional time. The RS-11 standalone observer recognizes the bounded delay range. The default 160 ms scheduler assertion remains unchanged. Rollback restores the RV-04A frame scheduler, pan release and fixed delay. No saved preferences or files change.

All 145 focused Node tests passed. Mounted Capital in both engines matched the immediate project snapshot and current-view PNG preview against full detail. Synthetic direction reversals, hide/show events, blur, viewport resize, display modes and the switch were exercised. These controls are separate from trusted latency measurements.

### RV-05A · First observer correction

Scout 49143374724 failed Node shard 20, while Sentinel 49143374761 passed. The private RS-11A timing wrapper recognized zero painter signatures after the new restoration argument. The failing assertion reproduced locally in 222 ms. Extend the exact signature list by one and check the forwarded argument and unsupported signature rejection. Local retest passed in 429 ms. These durations are test execution times. The HTML is byte-identical to RV-05. Revert the wrapper and expectations with the corresponding painter signature if rolling back.

## RV-06 · Alternating comparison

The baseline was 0a25f477 and the candidate was 1623dc82. Both browsers ran together on the shared Linux host. Each of the 32 cases used ten alternating pairs, 120 trusted inputs per build. All 640 settled images matched within each case. No route had more than one map draw after the final input frame. The evidence includes both first-round images for every case.

28/32 met the campaign goal. 9 baseline and 20 candidate cases met 100 ms outright. 26 improved. Median paired p95 change was -30.6%. The last frame finished later in 24 cases at p95.

All times are milliseconds. Lower is better. The last column scores input response only. Settled time includes the final input, any quiet interval, scheduling and the full render. With ten rounds, p95 settled time is the slowest round.

| Browser, scene, density | Median | p95 | Change | Settled p95 | Goal |
|---|---:|---:|---:|---:|---|
| Chromium Capital 1× | 226.2 → 32.1 | 448.7 → 294.0 | -34.5% | 368.7 → 535.0 | Met |
| Chromium Capital 2× | 338.0 → 31.6 | 1168.0 → 789.8 | -32.4% | 490.8 → 877.1 | Met |
| Chromium Hamlet 1× | 33.5 → 34.9 | 66.1 → 84.1 | +27.2% | 53.6 → 173.8 | Met |
| Chromium Hamlet 2× | 96.0 → 18.3 | 190.3 → 130.8 | -31.3% | 177.2 → 269.1 | Met |
| Chromium Township 1× | 36.3 → 35.1 | 72.9 → 70.8 | -2.9% | 58.5 → 93.3 | Met |
| Chromium Township 2× | 76.4 → 20.5 | 150.5 → 105.4 | -30.0% | 121.0 → 230.4 | Met |
| Chromium Metropolis 1× | 32.9 → 31.7 | 205.7 → 75.9 | -63.1% | 474.2 → 484.4 | Met |
| Chromium Metropolis 2× | 36.0 → 35.4 | 286.5 → 113.8 | -60.3% | 650.5 → 629.0 | Met |
| Chromium Sparse 1× | 29.5 → 27.3 | 146.5 → 64.8 | -55.8% | 297.1 → 248.2 | Met |
| Chromium Sparse 2× | 31.8 → 30.1 | 184.4 → 91.6 | -50.3% | 317.9 → 350.0 | Met |
| Chromium Irregular 1× | 28.3 → 27.5 | 146.2 → 73.1 | -50.0% | 427.5 → 276.8 | Met |
| Chromium Irregular 2× | 32.6 → 30.8 | 179.1 → 83.9 | -53.2% | 340.8 → 257.2 | Met |
| Chromium Connected 1× | 29.0 → 30.9 | 134.7 → 72.7 | -46.0% | 287.6 → 249.4 | Met |
| Chromium Connected 2× | 30.3 → 30.1 | 170.4 → 95.0 | -44.2% | 310.7 → 313.4 | Met |
| Chromium Illustrated 1× | 36.6 → 36.8 | 255.5 → 91.5 | -64.2% | 401.1 → 469.9 | Met |
| Chromium Illustrated 2× | 34.7 → 37.7 | 342.5 → 105.4 | -69.2% | 540.4 → 597.2 | Met |
| Firefox Capital 1× | 137.0 → 39.0 | 245.0 → 125.0 | -49.0% | 234.0 → 528.0 | Met |
| Firefox Capital 2× | 217.0 → 70.0 | 303.0 → 230.0 | -24.1% | 302.0 → 580.0 | Met |
| Firefox Hamlet 1× | 28.0 → 27.0 | 48.0 → 48.0 | +0.0% | 51.0 → 69.0 | Met |
| Firefox Hamlet 2× | 90.0 → 37.0 | 157.0 → 79.0 | -49.7% | 157.0 → 333.0 | Met |
| Firefox Township 1× | 36.0 → 35.0 | 54.0 → 49.0 | -9.3% | 54.0 → 206.0 | Met |
| Firefox Township 2× | 90.0 → 38.0 | 129.0 → 80.0 | -38.0% | 167.0 → 327.0 | Met |
| Firefox Metropolis 1× | 62.0 → 60.0 | 94.0 → 98.0 | +4.3% | 563.0 → 567.0 | Met |
| Firefox Metropolis 2× | 94.0 → 90.0 | 139.0 → 131.0 | -5.8% | 610.0 → 648.0 | Miss |
| Firefox Sparse 1× | 48.0 → 50.0 | 84.0 → 80.0 | -4.8% | 424.0 → 546.0 | Met |
| Firefox Sparse 2× | 64.0 → 65.0 | 104.0 → 98.0 | -5.8% | 431.0 → 487.0 | Met |
| Firefox Irregular 1× | 49.0 → 49.0 | 77.0 → 81.0 | +5.2% | 503.0 → 421.0 | Met |
| Firefox Irregular 2× | 70.0 → 67.0 | 115.0 → 116.0 | +0.9% | 517.0 → 474.0 | Miss |
| Firefox Connected 1× | 52.0 → 50.0 | 78.0 → 77.0 | -1.3% | 374.0 → 446.0 | Met |
| Firefox Connected 2× | 68.0 → 65.0 | 111.0 → 113.0 | +1.8% | 502.0 → 482.0 | Miss |
| Firefox Illustrated 1× | 57.0 → 57.0 | 89.0 → 87.0 | -2.2% | 421.0 → 439.0 | Met |
| Firefox Illustrated 2× | 78.0 → 75.0 | 136.0 → 115.0 | -15.4% | 510.0 → 642.0 | Miss |

Chromium 141.0.7390.0 peak observed canvas area in millions of pixels 10.94 10.94 and peak reported JS heap in MiB 11.35 11.35 in baseline then candidate order.

Firefox 153.0 peak observed canvas area in millions of pixels 11.13 11.13 in baseline then candidate order. Firefox did not expose a heap counter.

### Investigation and disposition

Chromium Hamlet 1× rose 27.2% in the primary run. Ten additional isolated alternating pairs (RV_SCENES=hamlet RV_DPR=1) measured 57.6 → 57.4 ms at p95, with exact images. The slowdown did not reproduce. The main score retains the original result. Set RV_IMAGES to an existing directory to save first-round PNG pairs.

All four misses were in Firefox at 2×. Of the 76 candidate inputs above 100 ms across those four cases, 51 were pan movements and 25 were wheel inputs. Inspect both paths, starting with Metropolis. The distant overview already simplifies the scene. Profile its drawing costs before reducing further detail. Changing only the idle delay cannot fix slow frames during sustained movement.

- RV-01 and RV-02. Keep the benchmark and independent inventory checks. Correction authority expires with this campaign.
- RV-03. Keep session measurement and unchanged portable limits. The results describe this Linux host only.
- RV-04. Keep the session switch and temporary detail in the draft. Revisit high-density Firefox before general acceptance. The button correction preserved the exact registration test.
- RV-05. Keep cancellation of obsolete work. Revise the delay heuristic after separately comparing fixed and adaptive waits with the same motion detail. The combined comparison cannot isolate the contribution of either change. Full detail often came back later.
- RV-06. Evidence complete. The performance goal was missed in four cases. Hold final acceptance for owner review. Switching off Adaptive navigation restores the prior camera policy for the session. Reverting the RV-03 through RV-05 application changes and corresponding build pins restores the entry renderer while retaining test tooling.

The [comparison data](../metrics/royal-velocity-comparison.json) contains input and image hashes, timing distributions summarized by percentile, and memory observations. No release or artistic sign-off.
