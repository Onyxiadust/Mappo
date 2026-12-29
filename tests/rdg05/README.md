# RDG-05 · Shared builds and current editor checks

A full Royal Restoration run includes 7 historical suites and 103 direct suites. The [push planner](../../scripts/development/preview-push-routing.mjs) selects the same suites as [RDG-04](../rdg04/README.md) and then separates jobs that need historical files. Documentation-only pushes can skip all three producers.

| Producer | Verification before publication | Consumers on a full run |
| --- | --- | --- |
| History on Node 22.23.5 | Reproduce 52 frozen checkpoints and RRS-05, then replay from clean sources and compare the result | 7 restoration suites |
| References on Node 24.24.0 | Apply the same independent checks under the preview test toolchain | Inventory, maps and input |
| Current preview on Node 24.24.0 | Build and verify from the checkout and a fresh source export. Compare HTML and receipt byte for byte | All 103 direct suites |

The previous full workflow invoked both history commands in 15 jobs. The two producers now run those pairs in parallel. The 100 jobs that use only the current preview can start as soon as it is ready. These include separate decoration history checks on dense and older maps, mixed transactions, Firefox and Chromium. Seven RDG-10 jobs cover two brush workloads, brush editing in both browsers, copy capacity and diagnostics, dense scenery and Crownreach generation. RDG-11 adds a dedicated Crownreach replay with 100 individual edits. RW-17 runs name validation and save capacity on one worker and checks save and reload in separate Firefox and Chromium jobs. [Batch 03](../batch03/README.md) checks mixed grove placement and history on one worker and exercises opening and editing on separate Firefox and Chromium workers. [RST-14C](../rst14c/README.md) runs the Studio and diagnostics regressions together on one new worker per browser. The isolation and resource suites still perform their own clean builds and destructive controls. Runner time and elapsed time are different measurements. The job counts alone cannot predict the elapsed time.

## Trust and recovery

The [workflow](../../.github/workflows/royal-restoration.yml) supplies the artifact name, producer attempt and digest separately through job outputs. Each job checks the clean Git revision, workflow run, producer, platform, architecture, Node and npm versions, toolchain-specific Python version for history, and complete file set. A job retry can use the original producer within that run. Changed sources, missing artifacts, mismatched inputs or toolchain changes require a fresh verified producer. Preserve failed attempts. Follow [GitHub permissions](../../AGENTS.md#5-delivery-and-github-procedures) before retrying.

The [history packer](../../scripts/development/frozen-history.mjs) uses one compressed stream. The independent [frozen ledger](../rco01/common.cjs) fixes the filenames, sizes, order and SHA-256 values. Unpacking verifies every file and reads it back before exposing the directory. A historical build or archive never enters the current compiler.

The [preview verifier](../../scripts/development/preview-evidence.mjs) checks the current pin, source and tool hashes and isolated build receipt. Each job gets private copies. No job consumes an earlier run's files. Test artifacts expire after one day. These artifacts are for CI. Follow the [preview guide](../rco08/README.md) before handing off a playable file.

## What to test

For new editor work, describe the user action and expected outcome. Check persisted data, visible results and failure handling directly. If a test depends on a private function or on matching an obsolete renderer, preserve its historical reproduction path and add an equivalent, falsifiable check of the behavior. Keep historical checkpoint hashes frozen.

- Firefox and Chromium exercise Studio, whole-map save and reopen, PNG exports, planted and shared scenes, camera movement, display switches, worker fallback and an independent clean view. The current run leaves terrain annotations at the default.
- Artistic checks 36 frames in Chromium across three fresh sessions. The controls must change the image. Returning to the original settings must restore every pixel, both immediately and after a delay.
- Interaction tests verify selection feedback, rejected edits, bridge refitting, Undo, Redo and reopened map content. Redraw compares partial updates to full and fresh paints, including fallback, clipping and work budgets.
- Inventory still traces source ownership. Maps preserves the 22-map compatibility checks. Input retains the independent picking, geometry, source, camera and texture probes.

Use the dependencies in the [preview guide](../rco08/README.md). Run the affected suites individually from the repository root. For example, the following commands check the handoff rules, Firefox and redraw.

```sh
node --test tests/rdg04/routing.test.mjs tests/rdg05/*.test.mjs
node --test tests/rdg11/locator.test.mjs
node --test tests/rdg11/bounds.test.mjs
bash tests/rco08/ci.sh firefox
bash tests/rco08/ci.sh redraw
```

Other current checks use `chromium`, `artistic` or `interaction`. The same runner accepts `inventory`, `maps` and `input` for historical comparisons. Use the original [paired browser procedure](../rco08/browser.md) to investigate a renderer difference. Keep old reports separate from current behavior evidence. A current report makes no claim of historical pixel equality.
