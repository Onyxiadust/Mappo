# Royal Dispatch VI | Interruptions, recovery and session boundaries

RD-24 retains only the latest pending numeric request. Changing selection or typing invalidates it. Escape immediately changes the visible worker status. An already running calculation finishes on the same authority before another Preview starts. Measure that wait separately. Apply, Undo and Redo always serialize.

RD-25 uses the session, generation, job and base revision to identify a transaction. A reply must match the active request and the next revision. A consistency checksum catches accidental changes to a write reply. This is an internal worker test, with no claim of authentication against an untrusted process. On loss the authority is terminated. Rebuild only the confirmed journal and compare revision, history and project proof. Discard any unacknowledged change. Never send an ambiguous Apply again. A failed session can export its confirmed city, with further edits blocked until restoration.

RD-26 compares the standard and experimental editors through Undo, Redo, branching after Copy, eviction and the 64-command checkpoint. Include an intentionally damaged checkpoint before restoring the intact one. The native history audit checks retained bytes independently because sharing with an evicted manifest can change after rebuilding. Compare logical history and all saved projects.

RD-27 keeps the explicit fresh, plain city restriction. Check public write denial, context menu, Delete, keyboard Apply and the handback prompt. Canceling that prompt must preserve history. A deliberate return to standard preserves the confirmed project and **clears Undo and Redo**. Keep automatic switching off. Save and reopen in standard to use unsupported tools if recovery is unavailable.

Run these checks on GitHub Actions only. The separate HTML cannot replace the standard editor without further review. No public API, capacity, save format, default activation, merge or release change.

### Batch V decision

The initial connected-city screen measured a median 1,031 ms for Chromium Preview plus Apply versus 899 ms on RD-23. Switching and editing cost 2,009 ms. Firefox was essentially tied for the edit at 1,147 versus 1,149 ms and took 2,409 ms with setup. Original sparse copy used 2,989,313 Apply units. Keep the candidate experimental. Its input benefit warrants investigation even where the first edit is more expensive. Retain only the latest pending Preview, never a queue of writes.

The [RD-23B control](https://github.com/Onyxiadust/Mappo/actions/runs/49202988401) discarded Escape timestamps because the exclusive handler stopped propagation. Install a trusted-key observer before page scripts and repeat the four affected controls alongside RD-27. Preserve the first two failed measurements in the evidence.
