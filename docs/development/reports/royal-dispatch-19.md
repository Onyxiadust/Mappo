# Royal Dispatch | Batch IV, RD-16 through RD-19

The owner approved continuing the experimental editor after RD-15. The next optimization targets were selected from [Batch III](https://github.com/Onyxiadust/Mappo/actions/runs/49198178931). Preview plus Apply won 23 of 24 matched moves in each browser. Worker setup took 1.3% longer in Firefox and 2.0% longer in Chromium. Firefox Undo took 2.4% longer. The next comparison uses the exact combined RD-15 build as its control.

## Candidates

- RD-16 shortens the synchronous part of switching to worker mode. The existing host sends its frozen, accepted format 1 city through the native canonical sorter and bounded writer. The recipient still scans, validates and admits the packet before taking control. The original host remains available on failure. Saving from either editor retains the normal export path.
- RD-17 uses unaligned four-byte comparisons for history chunks, checking the tail byte by byte. The rolling hash uses the same 256 coefficients in an unsigned array. Keep all original boundaries, byte equality checks, history charges and limits.
- RD-18 keeps projected coordinates from the frozen import traversal for up to 32,768 points. Weak keys refer to immutable geometry. A new or changed object takes the full calculation. Each hit repeats the original work charges. All polygon, collision and relationship checks still run.
- RD-19 combines the three candidates for a separate paired comparison. An audit variant also compares the handoff against the native save after normalizing its timestamp, tests rejection of a truncated packet, checks offsets and tails, recomputes projected coordinates and reopens exports in the standard editor.

## Comparison and boundaries

Each browser runs four jobs of six alternating pairs per candidate, using the plain 2,048-building fixture. Measure the synchronous click separately from setup through the second frame. Report setup, Preview plus Apply, Undo, Redo and setup plus first edit. Compare within the same round and runner. Keep auxiliary routes separate. Audit and restart trials include the standard editor and are excluded from the timings.

Keep the main editor, API, save format, work and history limits unchanged. No additional workers, default activation, Grand, merge or release. This is a performance experiment on GitHub Actions.
