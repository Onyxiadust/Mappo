# Operation Royal Velocity

[Approved scope](../../plans/0.4x/royal-velocity.md) · [Entry observations](../metrics/royal-velocity-entry.json)

## RV-01 · Camera response

Verified draft #165 at 0a25f477, Scout 49070330579 and Sentinel 49070330620. The unchanged entry HTML matches the RCV-12A download byte for byte. Use the eight chromium-{scene}.json saves from the RCV-12 evidence bundle. The prefix identifies the saving browser. Both engines open identical inputs.

Run royal-velocity.mjs from scripts/development with arguments engine, input directory, fresh output JSONL, rounds, entry HTML and optional candidate HTML. RV_BROWSER can identify a local browser executable. Run royal-velocity-report.mjs with both JSONL files. For the entry screen use one round. For the final run use ten per build alternating first position in each pair.

The harness fits the map at 1440 × 960, uses Balanced artistic rendering, moves a middle-button pan out and back in eight steps and sends four wheel inputs. Each input waits for a draw. The primary proxy measures trusted event time to completion of its canvas frame, including queued work. It does not measure monitor scanout, continuous-event coalescing or desktop frame rate. The separate settling observation ends at the last map frame after a 320 ms quiet window and two animation callbacks. Compare settled PNGs inside each browser. Memory observations are peak summed 2D canvas pixels seen by the probe and the optional browser heap counter in bytes, not total process or GPU memory. The probe retains canvas references within one case.

The single entry route includes 384 inputs across 32 cases. 26 cases exceeded 100 ms at the 95th percentile. With 12 inputs this percentile is the maximum. Reserve judgments for the paired comparison. Rollback removes the detached probe and documentation only.
