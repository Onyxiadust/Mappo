# RE-12 | Independent browser sessions

The trial follows RE-11 on bee0cc8f. Draft PR #165 retains the single dispatcher, eight paired Node jobs, all timeouts, standard runner class, exact build checks and the combined verifier. Six additional browser jobs bring Scout to 49 workers, 51 executed jobs including planning and verification. The three fast jobs remain skipped for qualification. Grand and standalone preview retain their existing engines and inventories.

## Placement replay

| Simultaneous workers | Cumulative change | [RE-10](https://github.com/Onyxiadust/Mappo/actions/runs/49042544810) seconds | [RE-11](https://github.com/Onyxiadust/Mappo/actions/runs/49044066611) seconds |
|---:|---|---:|---:|
| 43 | Observed | 610 | 627 |
| 44 | Separate Firefox Scout | 587 | 597 |
| 46 | Separate base API cases per engine | 570 | 514 |
| 47 | Consolidate Firefox Canvas API and seven law checks | 518 | 514 |
| 49 | Isolate each engine’s bridge matrix | 470 | 493 |

Estimates subtract the relocated group times from the observed job finish offsets. Add the median browser finish offset minus its internally timed duration to each new job, then retain the original slowest Node finish and verification tail. Allocate 55% of API wall time to the base worker and allow ten extra seconds there. At 70% the modeled critical path stays the same. RE-11 measured operation substeps for the first 20 cases, remaining 10 and mixed cases totalled approximately 85/42/9 seconds on Chromium and 110/54/10 on Firefox. These substeps omit setup, controls and other work. Queue pressure and runner variation can change the result. Eight minutes is a target.

## Evidence

- The Scout worker owns Chromium and the existing two-engine stewardship check. Firefox runs independently. Each session keeps its own overlapping Reality browser and direct Hands-On journey. The final verifier binds both fragments to one identity, verifies both engines, compares their rotation outcomes and publishes the original combined format.
- Every base API case starts with its own archive import. The first 20 cases through corner-parcel run together. The remaining 10 start at split-local and stay with the mixed prefix, both viewport checks and controls. Each case keeps its full Review, Cancel, consent, Apply, Undo, Redo, save, reopen and independent law checks. The verifier joins the two fragments in fixed order and enforces the original 30-case receipt per engine.
- The Firefox Canvas worker retains 13 API and seven law operations. Distinct timing names separate identical IDs. Each bridge matrix runs intact. No playability history is split.
- The [new roster](../../../scripts/development/royal-express-re12-inventory.json) measures 181 groups because two API calls now have two parts each. All 80 scheduled files and the lane-independent digest of 2,200 coverage requirements remain fixed. The importer also accepts prior schedules.

Revert this batch together to restore the 43-worker layout.
