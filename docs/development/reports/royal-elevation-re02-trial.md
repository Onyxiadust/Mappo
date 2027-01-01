# Royal Elevation · RE-01B and RE-02 trial

Historical trial at b14f644. Batch I-B supersedes the trial builder with a verifier of the actual standalone. See the [active guide](../../api/0.73.0/integration.md).

14 December 2026 Pacific. Work is limited to Batch I. The standard distribution remains on 0.72.0 with terrain admission closed. Only the isolated proof builders enable the candidate. [Contract](../../api/0.73.0/reference.md) · [Handbook](../../api/0.73.0/integration.md) · [Constitution](../../plans/0.4x/royal-elevation.md)

## Source and reproducibility

The maintained graph includes world-terrain.js. The earlier 56-module graph and its renderer-substitution build are pinned to d7339ef24295a35e169112d2f637b358f5f38539. Both original digests remain independent assertions. Current graph digests are recorded separately. The full build and browser trials use the ordinary compiler. The trial page changes only the compile-time admission constant in memory. It has no URL flag, global setter or project-controlled opt-in.

Run `node --import ./scripts/development/native-current-tests.mjs --test --test-name-pattern=elevation tests/native-world-geometry.test.js` to exercise the isolated host. The two current-law browser lanes run royal-elevation-browser.mjs in addition to the existing witnesses. A trial passing does not qualify the standard artifact as terrain-enabled.

## Candidate evidence

| Group | Evidence and limits |
|---|---|
| EL01 | The host fixture round-trips formats 1–8, adds a band, compares visual roots and removes it. The allocator remains monotone. |
| EL02–04 | Signed rises, limiting precision, nesting and strict boundaries. The independent integer-grid oracle checks 1,749 points. |
| EL05 | Pointer drawing, cancel, height changes, copy, delete, scale, rotation, Q drag and vertex editing in isolated pages. Additional host controls cover parent transforms. |
| EL06 | Missing, duplicate, reordered, stale and forged consent, locked or denied descendants, independent full geometry and delta verification. |
| EL07 | Candidate occupancy covers transformed building outlines, water, parcels, junctions, full-width carriers and bridge intervals. Both insertion orders use the same physical predicates. Admission and replacement tests include overlapping structures. Scoped building proof declines terrain bases. Mounted malformed and occupied imports preserve the open project. Reverse-placement checks include full and adaptive scans. |
| EL08 | Required domain, allocation, format refusal and canonical save tests. Each test browser opens the other browser’s exchange file. The unchanged pre-terrain reader was separately checked locally against format 9. |
| EL09 | Recovery slot readback with two generations, Undo/Redo, failed review and replacement controls. Recovery retains the 1 MiB ceiling. The host checks eviction at 33 edits and branching after Undo. A rejected drawing survives API Open, Generate and history attempts until completed or cancelled. |
| EL10 | [Chromium](https://github.com/Onyxiadust/Mappo/actions/runs/49361168159/job/151909090783) and [Firefox](https://github.com/Onyxiadust/Mappo/actions/runs/49361168159/job/151909090757) passed exchange and gestures at 3adf105ac456244f565f99a635f554a21bb516d7. Later changes require fresh evidence. |
| EL11 | Connected 2,048-building fixture starts at 8,191 entities and 8,448 relations. Adding one distant band costs 1,196,400 Review and 2,727,279 Apply units locally. Save size 4,396,925 bytes. One history entry retains 9,705,486 bytes. Reopen and replay pass. The structural test admits 9,216 bands only at the structure layer. Full checks exhaust the bounded meters. A 700-band separated fixture opens but refuses a height edit atomically at the 2M Review limit. |
| EL12 | Deterministic local build and separate current and historical hashes. Check the exact-head aggregate and Security Sentinel before any acceptance claim. |

The temporary occupancy rule also covers depressions. No land support, ramps, cliff crossings, schema conversion, release, merge or deployment is included. Retain a pre-terrain export. The prior reader cannot open files with terrain.

## Reproduce and review the activation candidate

Run `node scripts/development/royal-elevation-candidate.mjs` to build twice and verify the file written under `artifacts/elevation-trial/`. Compare manifest.json with ELEVATION_CANDIDATE in both current-law jobs. The [focused browser run](https://github.com/Onyxiadust/Mappo/actions/runs/49377102671) exercised the corrected draft guard and scrollable review diagnostics. The gated candidate SHA-256 is `6e8d4608a925aad7eb9f3ee84f2c14ffa01e09810aae862ad7b308ce7daab4c2`.

For a future standard activation, keep a closed reader for refusal tests. Enable the maintained source gate, align the API inventories and browser expectations with 0.73.0, and run the admission witnesses on the actual enabled build. Refresh current fingerprints while preserving historical pins. Require fresh qualification and Security Sentinel on that commit. Preserve separate pre-terrain saves for rollback.
