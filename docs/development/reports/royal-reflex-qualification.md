# Royal Reflex · RRF-07 comparative qualification

**Keep the editing changes.** The complete campaign saved 66.5–168.5 ms per typical move across four browser routes. Undo and Redo improved in 72 of 80 paired comparisons. The sparse copy cleared the budget target. The goal of halving latency remains unmet.

The owner approved qualification of RRF-01 through RRF-06 on draft #165. Compare the [RV-07 entry](../checkpoints/royal-velocity-rv07.json) at 5e8f6d21 directly with [RRF-06](../checkpoints/royal-reflex-rrf06.json) at afa0b491. RRF-07 changes measurement and documentation only. The HTML remains byte-identical to RRF-06. No edits to save formats, caps, history policy or CI. Grand, merge and release remain separate.

## What the editor feels like

Median milliseconds per action, before → after. The move column adds Review and Apply for each trial before taking the median. It excludes time spent deciding whether to approve. A direct move and a coordinated move both shift the same building one metre. The latter also evaluates related changes.

| Browser and route | Review | Apply | Move | Undo | Redo |
|---|---:|---:|---:|---:|---:|
| Chromium direct | 699.0 → 638.0 | 707.4 → 643.3 | 1,381.3 → 1,268.3 | 721.2 → 567.2 | 685.5 → 566.8 |
| Chromium coordinated | 774.6 → 749.7 | 693.6 → 653.3 | 1,478.6 → 1,412.1 | 658.8 → 556.8 | 674.3 → 565.1 |
| Firefox direct | 670.0 → 636.0 | 837.0 → 732.0 | 1,482.0 → 1,361.5 | 654.0 → 557.5 | 705.5 → 562.0 |
| Firefox coordinated | 869.0 → 787.0 | 807.0 → 778.5 | 1,709.5 → 1,541.0 | 744.5 → 640.5 | 738.5 → 603.0 |

Times the candidate finished sooner out of ten alternating pairs per route.

| Browser and route | Review | Apply | Move | Undo | Redo |
|---|---:|---:|---:|---:|---:|
| Chromium direct | 7/10 | 7/10 | 8/10 | 10/10 | 10/10 |
| Chromium coordinated | 5/10 | 7/10 | 6/10 | 9/10 | 10/10 |
| Firefox direct | 5/10 | 7/10 | 6/10 | 8/10 | 10/10 |
| Firefox coordinated | 7/10 | 5/10 | 6/10 | 8/10 | 7/10 |

All 16 action medians were below one second. All 40 candidate moves took more than a second in total. Five of 160 candidate clicks took at least one second, all during Firefox coordinated editing. The slowest candidate Review took 1,864 ms and Undo reached 1,859 ms there. The slowest combined move in that route fell from 3,668 to 2,902 ms. Both builds had outliers. Ten measurements make the nearest-rank p95 equal to the maximum. Do not extrapolate a desktop p95 from these runs.

## Engine checks

Median milliseconds for five measured pairs after a warmup pair. These omit browser drawing. The sparse copy duplicates one building in the 2,048-building fixture. Direct and coordinated moves use the connected fixture of the same size. In every pair the two engines agreed on effects, project state, Undo, Redo, history bytes, saved bytes and reopened project.

| Action | Review | Apply | Undo | Redo |
|---|---:|---:|---:|---:|
| copy | 798.5 → 814.5 | 892.6 → 779.6 | 679.6 → 603.8 | 637.4 → 534.2 |
| direct | 597.5 → 530.6 | 667.3 → 546.4 | 646.4 → 473.1 | 607.1 → 430.2 |
| coordinated | 766.6 → 776.2 | 734.0 → 634.7 | 630.6 → 520.9 | 615.2 → 508.0 |

Work units consumed under the original four-million limit per operation.

| Action | Apply | Undo | Redo |
|---|---:|---:|---:|
| copy | 3,823,004 → 2,989,313 | 3,632,046 → 2,425,287 | 3,615,834 → 2,409,075 |
| direct | 3,246,564 → 2,696,774 | 3,520,012 → 2,314,240 | 3,520,012 → 2,314,240 |
| coordinated | 3,246,564 → 2,696,774 | 3,520,012 → 2,314,240 | 3,520,012 → 2,314,240 |

The sparse copy left 25.27% available, up from 4.42%. Copy Review took 16 ms longer at the median. Its slowest Apply took 1,195 ms compared with 1,111 ms at entry. The spare margin over the 25% target is 10,687 units. This figure describes one operation. It does not increase portable city limits.

## Wider controls

Both engines ran the same 20 cases. The size series covers direct and coordinated moves at 8, 128, 512, 1,024, 2,048 and 2,304 buildings. Four sparse cases cover coordinated movement, copy, road splitting and parcel rotation. Four save-only cases cover connected, citywide, illustrated and flat artwork inputs.

All 16 edits completed with replay and all four save-only cases passed. At 2,304 buildings, each replay used 2,548,252 work units, down from 3,905,130. This leaves 36.3% available, up from 2.4%. Each side opened the other engine’s output and re-encoded identical bytes. Separate full-writer comparisons matched the fragment writer across all five frozen projects, including record counts, byte totals and work charges.

## Evidence and next decision

The [measurements](../metrics/royal-reflex-rrf07.json) identify both HTML hashes, input and output digests, counts, maxima and the raw evidence hashes. See the earlier [Review](royal-reflex.md) and [Apply and replay](royal-reflex-history.md) reports for the changes being assessed.

Run royal-stewardship-rs08-fixtures.mjs once. Use royal-reflex.mjs with the fixture directory, firefox or chromium, direct or edit, the two HTML files in entry order, a new JSONL path and 10. Each mode alternates the build order following a cold pair and two warmups. The observer measures trusted click to second animation frame, a presentation opportunity. Both headless browsers used 1600 × 1000 at density one on the shared Xeon 8573C Linux host. Use royal-reflex-history.mjs with the fixture directory, two source roots and 5, then royal-reflex-qualification.mjs with the same paths. Run the timed series sequentially.

Retain the qualified build. For further work, profile Firefox coordinated Review and Apply on a normal desktop to separate browser pauses from computation before changing the engine again. To roll back all runtime changes, restore the RV-07 application together with its manifest, inventory and build bindings.
