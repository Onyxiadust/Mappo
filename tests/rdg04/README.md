# RDG-04 · Choosing checks and retrying failed jobs

Use this procedure on the New World development branch. [AGENTS.md](../../AGENTS.md) governs approval, editor delivery, qualification and GitHub actions. An ordinary push never earns completed-batch or release credit.

## Choosing checks

| Stage | When to use it | What runs |
| --- | --- | --- |
| Development | Working locally on a patch | Reproduce the failure, check the affected modules and their consumers, then verify the related user journeys. Follow all existing delivery requirements when providing an editor. |
| Integration | An authorized ordinary push | Native standalone verification, selected unit tests, security checks and applicable browser coverage. An isolated preview change selects the relevant Chromium feature checks from the direct preview matrix. |
| Qualification | A completed batch, a sensitive change or an uncertain range | All planned native workers, their combined verification, 7 history suites and 73 direct preview suites. Separate approval still governs Grand and release work. |

The [native router](../../scripts/development/native-push-routing.mjs) checks the full Git comparison with the push parent, including deletions and both sides of renames. Both workflows use the [same preview rules](../../scripts/development/preview-push-routing.mjs). An eligible change to a listed presentation module can include its tests, documentation and a matching reference update. Feature selections combine across modules. The pin alone cannot establish eligibility. Unknown owners, changed inventory in a pin, missing comparison data, CI policy, save or history changes and world geometry go to qualification. Keep the completed-batch marker even for a small fix.

Under [RDG-05](../rdg05/README.md) a dedicated job builds from the checkout and a fresh source export. Each selected direct job verifies the standalone and receipt in its own workspace. All preview integrations include isolation, inventory, input, Chromium, interaction and redraw. Native runtime changes retain the entire supplemental matrix. Documentation-only changes can skip both supplemental matrices. Inspect the preview planner summary and native routing log together.

## Assigning new checks

Compare the measured runtime of related checks with the time left on their proposed worker. Include setup and verification. Keep the current deadline and give expensive checks their own worker. Measure the full hosted run before proposing any consolidation or retirement of existing jobs. Record the revision, run, attempt, worker and elapsed time, and distinguish queue time from execution time. Keep evidence of failures and retries.

RDG-11 adds two named steps to the five-minute planner for the current preview locator and resource bounds. Each step has its own result and duration in GitHub Actions. The long Crownreach replay has a separate 15-minute direct preview worker. The Chromium roster preserves the earlier workload boundaries. Changes to the locator, either reader, test assignments or the new workloads trigger full qualification.

## Reproducing a plan

Run the [exact proposed push procedure](../../docs/development/reports/royal-express-re05.md) in a clean checkout. With the same push environment, run the preview planner alongside the native planner. Check the selections against the changed modules. Compare the qualification roster, timing assignments and browser waves to the last accepted revision.

```sh
node --test tests/rdg04/*.test.mjs tests/rdg05/*.test.mjs
python3 -B tests/rdg03/test_assess.py
node --test tests/rdg11/locator.test.mjs
node --test tests/rdg11/bounds.test.mjs
node scripts/development/native-push-routing.mjs preview
```

## Retrying a native job

For a transient failure, preserve the job log, run ID, attempt and diagnostics. With authorization, rerun the failing job and its dependents in the same workflow run. A code fix gets a new push and an independent plan. A failure in the planner, a missing input, an expired history bundle or a changed runner requires a fresh plan. The history bundle retains its existing one-day lifetime.

1. The original planner supplies its attempt, SHA-256 of the route and assignment inputs, and runner fingerprint. Candidate history is checked by digest before restoring the exact commit. The commit pins the workflow, browser installer and dependency lock.
2. The worker verifies the standalone. Successful jobs seal the complete payload under the actual execution attempt. Failed browser jobs keep their diagnostics. The versioned evidence formats use the plan attempt as their shared key. The [adapter](../../scripts/development/native-proof.sh) scopes that key to the proof process and exposes the actual attempt separately. Each outer receipt uses the unmodified runner context.
3. On a partial retry the aggregate rechecks draft PR #165 and reads every page of the run's job history using read-only access. For each required worker, the latest job under the original plan must have completed successfully. A newer failure, incomplete history, duplicate, missing receipt, mismatched runner image, Node or npm version, changed build or altered payload blocks acceptance. A full rerun starts a new plan.
4. The [verifier](../../scripts/development/native-retry.mjs) checks every receipt before staging the original worker files for the existing domain validators. The final artifact includes `retry-evidence.json` with the plan, actual execution numbers, build and payload digests and, for partial retries, the selected GitHub job IDs. Consult this record alongside the domain evidence. Keep timings from distinct executions separate.

For a hosted rehearsal, check that every expected job is present, only the intended jobs reran, the original failure is still visible and the combined result identifies the correct worker attempts. Local replay alone provides no hosted qualification.
