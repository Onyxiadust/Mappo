# Royal Dispatch | Revised Batch III, RD-12 through RD-15

The goal is to shorten Preview and Apply in the experimental full editor while keeping the main thread available. Keep Original drawing checks selected. Standard behavior, portable format, worker authority, work limits and history accounting stay unchanged.

## Profile and decisions

[RD-12](https://github.com/Onyxiadust/Mappo/actions/runs/49196523449) compared the instrumented editor with the pinned RD-11 build in 18 GitHub Actions jobs. For each of 27 sessions per browser we added exclusive times for the initial action and Apply. The median for structural validation was 255 ms in Firefox and 223.9 ms in Chromium. The median for computing drawing changes was 12 and 8.2 ms respectively. Four to seven calls to the structural entry point include scoped lookups. They do not represent four to seven complete traversals.

- RD-13 reuses decoded address components in a worker-local map capped at the sum of the entity and relationship limits. Every lookup still checks the current allocator. A fragment writer reuses key order only for identical input key sequences and retains sort charges. The cache holds at most 64 layouts per writer.
- RD-14 indexes the descriptors of frozen records and dense arrays during the second, post-freeze import traversal. Only that traversal can populate the index. A different object or expected field sequence takes the normal checks. The work charges, field values, array bounds, IDs, references, policies, geometry and consent are independently checked as before. Changed records remain on the full path. Ending the worker drops the index.
- RD-15 combines both and pairs each version with the exact RD-11 experimental file. The standard build and RD-11 output hashes remain pinned. No further parallelism, default activation, Grand, merge or release.

## Measurement

Each browser has four runners per variant with six alternating pairs per runner for a coordinated move in a 2,048-building city. Report elapsed time to the second animation frame for Preview plus Apply, paired percentage change, wins, worker setup and replay separately. Compare the combined version on other editing routes, including a pause and a second building. These smaller samples are exploratory. Keep audit and recovery out of speed claims.

Compare exports, effect IDs, inspector and history after each pair. Include the standard editor in recovery and audit comparisons. The separate audit build repeats original descriptor checks, compares address and order results and challenges stale allocation, malformed addresses, keys, exhausted work, array limits, holes, accessors and changed values. Verify fragment output against the original writer. Recovery exercises stale proposals, cancellation, saving, restart, pending Redo and handback.
