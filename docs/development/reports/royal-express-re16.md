# RE-16 | Faster full-project comparisons in Scout

The owner approved the Firefox blocker investigation after [RE-15](royal-express-re15.md) on 2637108e. The [Firefox job](https://github.com/Onyxiadust/Mappo/actions/runs/49049830083/job/150876033114) took 372 seconds. Its blocker group occupied 330.790 seconds. Of that, the 40-edit session reported about 91 seconds inside timed reviews and applies plus 73 seconds for replay including comparisons.

## Change and verification

The mounted session still reads every live project. Store the pre-edit project as detached JSON text. Compare the complete new encoding against that text. When encodings differ, use the existing sorted-key comparison with the parsed baseline. Preserve array order and the consumed allocation check. This changes only the test harness. Object order may differ after independently decoding the archive.

Use the same page and transaction sequence for both blocker operations, all 40 edits, the eight independent law proofs, 32 undo steps and 32 redo steps. Keep stale and consent refusals, invalid import, save and reopen. The existing blocker protocol test also exercises key reordering, changed fields, omissions, extra keys, allocation changes, type changes, array order and detached observations.

A local diagnostic used the 2,048-building connected fixture and a separately parsed copy. Five equal comparisons against a precomputed baseline took 1,034 ms with sorted keys and 227 ms with the new helper in Firefox. Chromium took 348 ms and 64 ms. This small comparison excludes snapshot production and editor work. It cannot predict overall qualification time. Replay timings include harness work and must not be treated as editor-only benchmarks.

The new RE16_BLOCKER_MS log reports input preparation, public operations and the complete fluency session separately. Browser setup, fixture imports outside those sections and final checks remain in the worker totals. Compare the full run with RE-15's 429 seconds and 266.23 observed runner-minutes. Keep the same 36/40 browser dispatch, 23 Node shards, independent references, deadlines and verification. Revert this batch together to restore the prior harness.
