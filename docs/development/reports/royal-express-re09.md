# RE-09 | Royal Express III timing census

Baseline on draft PR #165 at [34cd104b](https://github.com/Onyxiadust/Mappo/commit/34cd104b39c1637770511494c49cdfe8c3c71af7). The owner authorized measurement and inventory only. RE-08 remains live with eight paired Node jobs and 23 browser jobs. The planner and final verifier bring successful Scout qualifications to 33 jobs. A ceiling of 100 has not been load tested.

## Decisions supported by the evidence

The [timing database](../metrics/royal-express-re09.json) covers 12 consecutive Native Qualification attempts from RS-12 through RS-14C. All were first attempts on their own commits. Eight succeeded, four were cancelled and none failed outright. No synthetic runs were requested. The eight successes used the same 105 files and 16 logical Node shards. Case counts grew from 1,400 to 1,408. They are comparable scheduling samples, not identical product workloads.

| Measure | Observed result |
|---|---|
| Workflow creation through combined job completion | 12m 09s minimum, 12m 47.5s median, 13m 30s maximum |
| Successful runner-minutes | 227.1 minimum, 230.4 median, 236.9 maximum |
| Cancelled runner-minutes | 695.8 total, excluded from successful medians |
| Worker overlap | 31 in all eight runs |
| Planning through latest worker start | Median 20s from workflow creation through plan completion, then 4.5s to last start |
| Final tail | Median 56.5s including median 36.5s for independent verification |
| Browser setup | Median 29s for container initialization, 6s checkout, 1s install, 2s upload per job |

Runner use sums actual job intervals once, including the paired shards. It is not a billing estimate. Start lag includes dispatch and queue effects. GitHub step timestamps have second resolution. Zero-second compile entries do not prove zero compilation cost. Keep unknown intervals separate. The database retains cancelled job steps even when the final job reports failure.

| Last worker | Finishes last | Component medians |
|---|---:|---|
| Chromium Palette Sparse | 5/8 | 261.9s imagery, 201.5s primary, 59.0s 09A, 54.8s 09C1, 62.4s 09B2 |
| Firefox Blockers | 3/8 | 304.8s blockers, 241.2s Hands-On, seven Canvas checks |

RE-10 should first separate imagery, Hands-On and independent supplements from these workers. Test the proposed 53-worker allocation against smaller alternatives. The uninterrupted Firefox Connected scene alone took a median 367s, and Firefox API took 363.2s. Preserve the complete playability history. Do not assume 100 workers improve those sequences.

## What changed

The [browser roster](../../../scripts/development/royal-express-re09-inventory.json) records the exact ordered lane, engine and group keys. The historical RE-02 list retains 177 entries. Apply the RE-08 supplement moves and names, then add the Chromium and Firefox RS-07 parity operations to reach 179. The existing 80 routed receipts remain unchanged. The old timing summary compared against 177 and discarded complete measurements. The updated summary checks all identities and order. A telemetry mismatch still warns without replacing an actual qualification result.

The secondary Node reporter records individual test events in each shard report under report.total.cases. Use the shard, filename, location, name and occurrence within the report to identify repeated cases. A case can originate in an imported test file. Nested times can overlap. Use native file totals for file comparisons and job intervals for capacity planning. The eight historical combined reports expose 840 file durations and counts totalling 11,248 test executions. Individual historical durations are unavailable and recorded as null. No test selection, workflow, timeout, evidence requirement or application source changed.

## Rebuild the database

1. For each attempted run create its own directory. Save the GitHub Actions run response as run.json and the matching attempt's jobs response as jobs.json with all jobs and steps. The importer also accepts a jobs array inside run.json. Use the matching run attempt for both. Keep cancelled and failed runs separate.
2. For successful Scout attempts extract successor-combined-evidence.json as combined.json and each worker's royal-express-timing.json as its lane name plus .json. The run ID, attempt, commit and build must agree. For case data include all 16 successor-N.json envelopes at that same level. Omit all envelopes for historical runs without case timing.
3. Run the following in the repository root with the input directories after the output filename.

```sh
node scripts/development/royal-express-census.mjs /tmp/census.json /tmp/scouts/*/
node --test tests/ci-node-timing.test.js tests/native-browser-tiers.test.js
```

The database includes column names in fields. Job and step offsets are seconds since creation. Browser group offsets are milliseconds from that worker's internal clock. Keep build hashes and environment identities with timing comparisons. Group times exclude runner setup and artifact transport. Browser groups are outer operations, not individually timed gestures.

To roll back, revert the RE-09 commit as one unit. Keep old qualification evidence intact. A schedule change requires a new ledger and a separate decision.
