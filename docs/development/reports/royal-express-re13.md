# RE-13 | Hundred-worker Scout trial

After [RE-12](royal-express-re12.md) on 9de2a619 the owner prioritized elapsed time and approved a full-width trial. Request 100 standard Ubuntu workers. Planning and independent aggregation run in separate phases. Actual overlap depends on available capacity. Keep the existing image digest, toolchain, permissions, fast path, security checks and timeouts. Grand retains its 16 Node workers and four browser lanes.

## Allocation

- [24 Node jobs](../../../scripts/development/royal-express-node.mjs) each run in their own checkout. Assign all 105 files by descending median duration to the lightest current shard. The [measurements](../../../scripts/development/royal-express-re13-node.json) are rounded file milliseconds from Scout runs 49042544810, 49044066611 and 49045687847. The three heaviest files fill their own jobs. New files retain conservative fallback weights. File times overlap, so the sums describe relative load. Actual job times are measured separately.
- [76 browser jobs](../../../scripts/development/royal-express-re13-inventory.json) split Canvas supplements by engine and case. Each engine has its own Canvas API and law groups, functional layouts, water 2K, responsiveness and direct Hands-On sessions. Every RP-10 primary and supplement is independent. Keep all six playability journeys continuous and both cross-browser outcome comparisons. Direct Hands-On leaves the main sessions, increasing the timed group count from 181 to 183.
- The verifier compares every worker's HTML, manifest and current engine receipt byte for byte with the independently compiled and verified local files. It rejects missing and extra workers, verifies all 24 shard envelopes and retains the lane-independent digest for 2,200 coverage requirements. Expect 102 executed jobs plus three runnerless fast skips. When collecting measurements, paginate both jobs and artifacts.

## Long sessions

Preserve all browser input, transaction history, snapshot comparisons and the independent law checks. Full snapshot transport for packed observations reuses the existing tagged gzip bytes. Decode those bytes in Node in place of a second traversal over the browser protocol. Keep at most three privately decoded observations by compressed byte identity. Discard removed entries and clear the cache on a mismatch. Every comparison still reads the live application snapshot anew.

In a local diagnostic using the 2,048-building connected fixture, three full captures with unchanged and project comparisons took 15.146 seconds before and 3.978 seconds after in Chromium, 21.600 and 3.696 in Firefox. Both versions returned the same complete fixture. This is a small harness experiment. Compare hosted time including setup, queueing and aggregation against RE-12's 501 seconds and 241.35 runner-minutes. More container starts and artifact downloads can raise runner consumption. No billing or sustained speed claim follows from this trial.

Revert the whole RE-13 commit to restore RE-12. Keep historical inventories and schedules for the offline census.
