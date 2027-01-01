# Operation Royal Dispatch
MappoStudio 0.4.0-dev   /   Owner-approved plan and revised Batch A   /   13 December 2026

## The editor should respond while it thinks
When you move a building in a busy city, you should still be able to pan, zoom, see what is happening and cancel an obsolete preview. The first goal is a responsive editor. The second is a shorter wait for the actual result. We will score them separately.

### Where we start
Royal Velocity already schedules drawing and restores detail after navigation. Royal Reflex reduced editing work, but Review, Apply, Undo and Redo still run on the same thread as input and drawing. A dedicated Web Worker could free that thread even if the calculation takes just as long.

| RRF-07 median | Review | Apply | Both clicks | Undo | Redo |
|---|---:|---:|---:|---:|---:|
| Firefox direct | 636 ms | 732 ms | 1.36 s | 558 ms | 562 ms |
| Firefox coordinated | 787 ms | 779 ms | 1.54 s | 641 ms | 603 ms |
| Chromium direct | 638 ms | 643 ms | 1.27 s | 567 ms | 567 ms |
| Chromium coordinated | 750 ms | 653 ms | 1.41 s | 557 ms | 565 ms |

The reference city has 2,048 buildings. Both clicks is the median of paired Review and Apply times, excluding human decision time. These historical figures give context. They do not measure input delay during computation. We need a fresh control for that.

### The first experiment
Build one persistent worker in a separate offline candidate. Start with Firefox coordinated Review, where pauses were most noticeable. While it works, send the same timed camera inputs to the old and new editors. Verify that the camera actually moves and that both editors show exactly the same proposed edit.

### What would count as a win?
A 750 ms calculation that lets you keep working can be worthwhile. We would call that a responsiveness gain. Only a shorter time to the correct, usable result earns a speed claim. An early spinner alone earns neither.

> Approved Batch A   •   RD-02 and RD-03 together. Inherit the [RRF-07 control](../../development/checkpoints/royal-reflex-rrf07.json). Build the measuring tools and one reversible prototype. Keep the current editor as the default.

---

## Who does what
Mappo decides which job runs next, which work can be dropped and which result may change the city. The browser still assigns processor time. One worker is the starting point. Extra workers must earn their memory and communication costs.

| Component | Responsibility |
|---|---|
| Main thread | Handle input, camera, drawing, status and consent. Display the last committed city until a complete replacement is ready. |
| Mappo scheduler | Order jobs, combine repeated requests, enforce limits, track cancellations and reject obsolete results before display or commit. |
| Dedicated worker | Run the same native engine routines off the UI thread. Own private working data. Return exact effects, results, diagnostics and measured work. |
| Existing editor | Remain the reference implementation and an offline fallback. Never let both engines independently write the same session. |

### Proposed job rules
1. Handle camera movement, feedback and cancellation immediately on the main thread. Keep the existing frame scheduler.
2. Allow one state-changing transaction at a time. Apply requires the current review and the exact approved effect IDs. Reject overlapping writes visibly. Never queue a second click for automatic execution.
3. Keep one pending Review per active tool. A newer intent replaces an older preview. Preserve an approved transaction. Save uses the last committed revision and identifies it. Open, Generate and session changes invalidate outstanding previews.
4. Admit at most one optional preparation job when idle. Drop it when an interactive request arrives. No speculative mutation or unbounded backlog.

### Cancel means two things
Invalidate the job immediately so its result cannot appear. Stop the actual work at bounded checkpoints that yield to the worker event loop. A cancel message cannot interrupt an uninterrupted synchronous loop. Measure both delays. Terminate only disposable work that can be reconstructed, never the sole copy of committed history.

> Each message carries a protocol version, worker generation, session, city revision, job ID and intent ID. Match every field. A second review at the same revision must invalidate the first.

---

## Build in three approval groups
Each group should produce one reviewable submission and qualification run on draft PR #165. Run smaller local checks while developing. Stop early on a correctness failure. The owner decides whether to fund the next group.

### Group A   /   Prove the idea
RD-01 retired as a standalone phase. Inherit the frozen control and collect missing measurements during the pilot. Verify the RRF-07 HTML hash. Add external input probes, event timestamps and a matched synchronous candidate with the scheduler disabled. Measure baseline input stalls, completion, memory and cold start.
RD-02   •   Build the scheduler and worker transport. Generate an embedded worker from the maintained engine, test offline startup, a version handshake, bounded queues, cancellation, error handling and a startup fallback. Measure an empty round trip and snapshot costs.
RD-03   •   Run direct and coordinated Review in the detached candidate. Compare cold and warm runs with one persistent worker. Check exact effects, errors and proposed geometry. Advance only with exact parity, at least 50% less median input delay and at most 5% extra median Review time on Firefox coordinated moves. Demonstrate a path to Apply without repeating Review on the UI thread.

### Group B   /   Prove safe editing
RD-04   •   Keep a revision-bound working copy. Benchmark a complete snapshot against compact updates. Detect missing revisions and resync from an accepted snapshot. Preserve the exact review handle and explicit consent.
RD-05   •   Add Apply and large copy. Stage changes privately, repeat independent verification and publish once. Exercise duplicate clicks, late replies, failed consent, a crash during commit and the sparse copy budget.
RD-06   •   Add Undo and Redo. Compare history capacity, eviction, redo branching, allocation counters and save bytes. Kill and restart workers at each transaction boundary. Demonstrate recovery without losing the last accepted edit or its history.

### Group C   /   Decide what ships
RD-07   •   Compare one worker with a second for independent read-only jobs. Try idle preparation separately. Keep either only for a measured incremental benefit. Never split one edit into competing writers.
RD-08   •   Repeat the full matrix, publish raw paired runs and recommend adoption per operation. Run Scout and Security Sentinel against the exact candidate. Produce the standalone, rollback build and scorecard.

> Approval of the plan does not enable workers by default. Activation, public API changes, Grand, merge and release are separate decisions.

---

## Protect the city and the offline build
The current public API, version 0.72.0, returns results synchronously. The host also keeps private review objects and packed history. Moving JavaScript objects across a worker boundary cannot preserve those identities automatically.

### The design decision at RD-03
Prototype an isolated worker session with one authoritative editor host inside the worker. UI code receives read-only snapshots and opaque review IDs. Keep the actual review and its base inside that host. Keep the current synchronous editor and API intact in the control build.
Before Group B, prove how synchronous callers and UI edits will share one authority. If transparent compatibility requires blocking the UI, retaining two independent histories or silently returning promises, stop. Present an explicit opt-in asynchronous API proposal for approval. Do not switch modes inside a live editing session without lossless state transfer.

### Publish a change exactly once
Use a transaction ID and expected revision. Stage the result, effects and history transition. Record a recoverable copy of the last committed state and the pending decision before acknowledging publication. Test failures before and after acknowledgment. Reconcile uncertain outcomes by ID. Never retry an ambiguous Apply automatically.
An ordinary city save does not preserve the editor’s private history. Prove bounded recovery using a verified checkpoint plus replayable commands or an equivalent lossless design. Count its cost. If recovery fails, keep the last safe view, block writes and offer an export of that committed revision.

### Keep distribution simple
Build the worker from trusted first-party code inside the single HTML file. Test a Blob URL worker with networking disabled in Firefox and Chromium from file and hosted contexts. Revoke URLs after startup or failure and terminate unused workers. No external scripts, localhost server, imported executable code or required cross-origin isolation.
Test blocked workers, startup timeout, incompatible versions, corrupt messages and missing capabilities. Fall back before accepting worker edits. Retain the original portable schema 12, file limits, independent validation, deterministic ordering and work meters.

> Budget per operation   •   Review 2 million work units. Apply and each replay 4 million. History 32 entries and 16 MiB of encoded storage. Never multiply an allowance by the worker count.

---

## Benchmark the whole experience
Use three configurations. A is the frozen RRF-07 build. B is the new build with scheduling disabled. C is the same build using one worker. Compare A to C for the user benefit and B to C to isolate worker costs. Test a second worker separately.

### Proposed adoption thresholds
| Measure | Pass condition for each enabled route |
|---|---|
| Input during work | At least 50% lower p95 delay to visible camera response and at most 100 ms on the 2K stress test. If the control is already under 100 ms, require no regression beyond 10 ms. |
| Actual completion | Median no more than 5% slower and p95 no more than 10% slower than the frozen control. Target 15% lower median for a speed win. Include final drawing and any synchronization. |
| Cancellation | No stale preview or commit. Acknowledge within 100 ms at p95. Release a superseded worker within 250 ms at p95 or demonstrate safe replacement within that interval. |
| Startup and memory | No more than 10% slower median first usable map. Peak process-tree memory at most 25% above control on the same fixture. No growing retained workers or snapshots across 100 replacements. |
| Correctness | Zero mismatched effects, decisions, committed projects, history, canonical saves or reopen results. Preserve refusals and at least 25% spare Apply work on the original sparse copy. |

### What to measure
Use an external driver to inject trusted pan, wheel and cancel inputs at fixed offsets during a job. Record dispatch outside the page so UI stalls cannot hide queue time. Calibrate clocks and validate actual camera or status changes. Use the second animation frame after the verified change as a presentation proxy. Count missing responses and timeouts as failures.
In separate quiet trials, measure from the original click until the correct result is usable and drawn. Log queue wait, worker startup, snapshot creation, transfer, compute, result installation, redraw, dropped jobs and frame gaps. Do not add overlapping phases. Report Review and Apply individually and as a paired sum.

> These are proposed targets, not measured worker results. A route that misses a gate stays on the current implementation. Report unavailable measurements as unverified.

---

## Runbook and decision record
### Use the same cities and actions
| Fixture | Required checks |
|---|---|
| 8, 128, 512 and 1,024 buildings | Detect overhead on small edits. Exercise direct and coordinated movement. Keep synchronous routing if it wins. |
| Connected 2,048 | Review, Apply, Undo, Redo, rapid changes of intent, pan and zoom during work, explicit cancellation and held approvals. Firefox first, then Chromium. |
| Sparse 2,048 | Copy, road split, parcel rotation, consent rejection and replay. Compare work against 2,989,313 units for copy Apply. |
| Illustrated, flat and citywide | Preserve artwork, water, bridges and asset references. Measure snapshot transfer and memory. Cross-open and re-encode both ways. |
| 2,304 buildings | Verify both move modes, replay, history pressure and recovery. Probe the existing limit without raising it. |

### Compare fairly
Use the shared Xeon 8573C Linux reference, headless Firefox and Chromium at 1600 × 1000 and density one. Record actual versions, hardware and load. Run configurations sequentially in balanced order. Use the same frozen inputs, intent, consent and camera. Separate fresh launch from a persistent worker.
For the pilot use ten matched trials per route after one cold and two warmup trials. Treat tails as provisional. For adoption use 50 matched measured trials per critical route, browser and condition across at least two sessions, plus 20 cold launches per configuration. Report median, nearest-rank p95, maximum, paired wins and every failure. Repeat conflicting results. Keep all raw rows.
Check visible desktop Firefox on the owner’s Ryzen 5 5600X and Core Ultra 9 275HX when available. Keep those results separate from the shared host. Do not infer performance from CPU core counts.

### Evidence to return
Deliver a one-page scorecard, raw timestamps and fixture hashes, correctness and fault logs, HTML fingerprints, memory measurements, and exact CI run links. Report which routes earned activation, which should stay synchronous and how to revert. No automatic activation.

> Decision after the pilot   •   Review [Batch A](../../development/reports/royal-dispatch-a.md) before considering further work. No Group B authorization is implied.

### References

- [RRF-07 results](https://github.com/Onyxiadust/Mappo/blob/d1c110b5/docs/development/reports/royal-reflex-qualification.md) · [Browser benchmark](https://github.com/Onyxiadust/Mappo/blob/d1c110b5/scripts/development/royal-reflex.mjs) · [Engine benchmark](https://github.com/Onyxiadust/Mappo/blob/d1c110b5/scripts/development/royal-reflex-history.mjs)
- [Public API](https://github.com/Onyxiadust/Mappo/blob/d1c110b5/src/native/public-api.js) · [Editor host](https://github.com/Onyxiadust/Mappo/blob/d1c110b5/src/native/engine/preview-host.js)
- [Worker startup](https://developer.mozilla.org/en-US/docs/Web/API/Worker/Worker) · [Structured cloning](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm) · [Termination](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate)
