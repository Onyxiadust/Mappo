# Royal Canvas 09D · Creator Desk and demonstrations

The owner accepted Stewardship at `222985fa` and approved [09D](../../plans/0.4x/royal-canvas-rcv09d.md) on draft [PR 165](https://github.com/Onyxiadust/Mappo/pull/165). See the [editor guide](../../guides/native-editor.md) for import steps. Visual acceptance remains open.

## Portable build

The [build record](../metrics/royal-canvas-rcv09d-candidate.json) measures 2,201,741 bytes, up 35,040 bytes (1.62%). The desk generates the original artwork on demand, offline. Bundled examples come from the public reference files. Regenerate with `node scripts/development/royal-gallery-examples.mjs`. Schema 12, API 0.72.0, existing limits and the default city remain unchanged.

| Snapshot | File bytes | Decoded pixels | RGBA bytes | Materials | Roof images |
|---|---:|---:|---:|---:|---:|
| Harbor Slate | 146,760 | 26,624 | 106,496 | 5 | 2 |
| Sunbaked Borough | 140,932 | 25,600 | 102,400 | 4 | 2 |
| Pine March | 125,359 | 22,528 | 90,112 | 4 | 2 |

Decoded counts cover unique resources before renderer caches. Each theme has one optional matching rule. Pine March has one optional empty grove. Neither option is selected automatically. Import creates no whole-theme lineage.

## Local observations

Chromium and Firefox passed GD01–11 on the portable build. Automated downloads are paced after a Chromium timeout during rapid consecutive clicks. The native validators accepted nine examples and rejected extra geometry and unsupported versions. Review cancellation, partial import, Undo, Redo, reopen, stale revision and profile limits were exercised. The 13-building case had one masked building and twelve fallbacks. The 1000 and 2048 fixtures split evenly between matches and fallbacks. Physical records survived all 24 scale and theme trials across 13, 100, 1000 and 2048 buildings.

| 2048 buildings with matching and available grove enabled | Chromium Apply units | Firefox Apply units |
|---|---:|---:|
| Harbor Slate | 3,780,752 | 3,840,047 |
| Sunbaked Borough | 3,778,333 | 3,837,616 |
| Pine March | 3,899,795 | 3,959,086 |

The peak left 40,914 of 4,000,000 Apply units. These are work charges, not elapsed times. More complex destinations can exceed the limit. Skip optional sections if necessary. No capacity change is implied.

Separate local review used the small city at seed 42. Each browser reopened the other browser’s default and three themed saves with identical archive data apart from save time. Four of eight buildings matched. The comparison includes Fit and close zoom plus the 05 bend, junction and bridge scenes with matching skipped. Existing vegetation was preserved.

## Scout placement

Baseline [49053125156](https://github.com/Onyxiadust/Mappo/actions/runs/49053125156) recorded 73–110 seconds for Canvas, 74–127 for Canvas law and 73–84 for the 09C3A supplement. Local additional group times were 13–14, 5–6 and 39–48 seconds respectively. Hosted timing may differ. The same workers take GD01–04, GD05–09 and GD10–11 respectively. No deadline or worker count changed. Scout adds 22 observations to 1,912. All 288 separate Grand observations remain unchanged.

## GD12 · owner review

Default, Harbor Slate, Sunbaked Borough and Pine March each await a decision at Fit and close zoom. Inspect roof scale, fallback colors, texture repetition, bends, joins and shoreline. Record defects per theme before closing Gallery. RCV-10, tracking whole themes, Grand, merge and release remain separate.
