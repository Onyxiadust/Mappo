# RE-14 | Scout scheduling and independent references

The owner approved this trial after [RE-13](royal-express-re13.md) on 43791757. The [previous qualification](https://github.com/Onyxiadust/Mappo/actions/runs/49047180355) took 457 seconds. All 100 workers ran, with a peak of 62. The Firefox 08B supplement started at 177 seconds and finished at 394. The final phase took another 63 seconds. The mixed and blocker reference reconstructions took 31.316 and 38.278 seconds in parallel.

## Schedule

- The [timing inputs](../../../scripts/development/royal-express-re14.json) use median file milliseconds from RE-11 through RE-13 for 23 Node shards. Assign longest files first to the lightest shard. Preserve the old RE-13 weights for offline replay.
- Request all 76 browser jobs in descending RE-13 job duration, with lane name breaking ties. This ordering is advisory. Keep the original worker assignments, continuous journeys and report order.
- Use the remaining standard Ubuntu slot for a five-minute independent reference job. Rebuild the exact standalone and both source references from a clean checkout without test artifacts. Pass the compact identifiers through the job output. Final verification requires job success, matching source, attempt, run, tier and rebuilt manifest, both reference results and all original browser comparisons. No cross-run cache. Grand skips this worker and keeps its original checks.
- The planner and final verification run outside these 100 slots. Fast routing, browser deadlines, permissions, toolchain and application code remain unchanged.

Measure actual overlap, last worker, final verification and total observed runner time against 457 seconds and 273.77 runner-minutes. The target is under 420 seconds. A single run cannot establish sustained performance. Revert this batch together to restore RE-13.
