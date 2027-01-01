# RE-10 | Scout redistribution

Decision on 770d4b33, draft PR #165. Use 43 simultaneous workers on standard runners, plus the existing planner and combined verifier in separate phases. Keep normal fast routing, Grand, the browser deadline, all qualification checks and the product unchanged. No dispatcher changes.

## Timing replay

[Per-run comparisons](../metrics/royal-express-re10.csv) use eight completed RE-09 baseline samples and [RE-09 itself](https://github.com/Onyxiadust/Mappo/actions/runs/49040489661). Exclude cancellations. Only the first row below is observed. Compare the actual hosted run separately.

| Workers | Allocation change from previous row | Median seconds | Median runner-minutes |
|---:|---|---:|---:|
| 31 | RE-08 matrix | 766 | 230.6 |
| 34 | Firefox editing, two Chromium imagery sessions, supplement moves, new Node pairs | 675 | 232.8 |
| 37 | Chromium editing, Firefox irregular imagery, Firefox supplements | 671 | 235.0 |
| 40 | Remaining imagery, two Chromium supplement moves | 653 | 237.2 |
| **43** | **Three functional 2K jobs by layout, each with both engines** | **602** | **239.4** |
| 51 | All 16 Node shards in individual jobs | 602 | 241.5 |
| 53 | Separate 09A supplements on both engines | 602 | 242.9 |

Within each run, sum whole browser group times by destination. Retain each existing job's measured non-group time and start lag. For new jobs use median non-group time and the latest original worker start. Keep planning and the final tail fixed. Pair Node shards by measured execution steps, longest median with shortest. File timings overlap. Bound the Node estimate with the largest observed job overhead and latest start lag. For unpaired jobs charge median Node overhead per additional job. Runner estimates count intervals once. Extra queueing, setup contention, changed browser startup and artifact transfer may affect these estimates. No claim about billing or sustained speed follows from the model.

## Evidence contract

The [ordered inventory](../../../scripts/development/royal-express-re10-inventory.json) retains 179 engine operations. Each imagery layout keeps its original engine. Each playability history stays uninterrupted. Hands-On direct stays in Scout, editing runs once per engine in isolation. Nine Canvas supplements move. Six functional checks launch fresh browsers across three jobs. Preserve all 80 routed receipts and verify every new worker manifest. The independent RS-07 comparison against 770d4b33 found only 206 worker changes across 2,200 requirements. Pin both the updated catalogue and its lane-independent digest. Retain the previous timing roster for historical imports.

The 105 files keep their 16 logical shard identities. Physical pairs become 1+5, 11+13, 6+16, 14+9, 2+12, 8+15, 3+7 and 10+4. Require 45 successful jobs, complete evidence, and a separate timing census. Roll back the entire RE-10 commit together if necessary.
