# RE-11 | One push decision

Approved after [RE-10](royal-express-re10.md) on 265b0000. This batch changes draft CI routing only.

## Evidence

All [14 Fast Change Checks runs](../metrics/royal-express-re11.csv) corresponding to the RE-09 census plus RE-10 started a second router alongside qualification, then skipped all three fast jobs. These duplicate job intervals sum to 174 seconds. They ran concurrently. The expected benefit is one fewer runner per push and a single routing decision. The qualification wall time still depends on the slowest worker.

The four cancelled qualifications had 156 to 625 seconds between consecutive run creations. A short delay would have postponed normal work without avoiding those starts. Keep cancellation of superseded runs. Never reuse evidence across commits or attempts.

## Execution contract

The existing Native Qualification planner owns the draft check, commit range, run and attempt. The former native-fast.yml jobs now live under native-successor.yml. Security Sentinel and the PR guard remain independent. Look at the final job and its evidence to distinguish the routes.

| Selected route | Required work | Evidence |
|---|---|---|
| Ordinary reviewed edits | Fast Node cohorts, runtime browser smoke when selected, fast verifier | Fast evidence only |
| Completed batches, sensitive or uncertain scope | Existing Scout plan, eight paired Node jobs, 35 browser jobs and combined verification | Exact candidate Scout evidence |
| Explicit full successor request | Existing Grand matrix and verifier | Existing full browser evidence |

Fast jobs independently reconstruct the route. Full jobs continue to reconstruct their assignment. The complete plan artifact includes the routing JSON alongside the successor plan. The three skipped fast jobs have no runner cost in the qualification census. A missing or failed qualification job still invalidates the sample. Neither route waives a required check.

Check every registered suite against its fast and deferred titles before emitting a plan. The stale RS-12 catalogue on c91ef71f fails this check for native-current-engine.test.js. The corrected version on 8ef9356e passes. This replay demonstrates early detection for that defect only. It does not establish that all cancelled runs were preventable.

Rollback by reverting the complete RE-11 commit together, including the prior workflow, its tests and the catalogue. No application, runner class, deadline, permission, test selection, dispatcher delay or release change.
