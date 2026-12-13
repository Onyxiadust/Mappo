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
