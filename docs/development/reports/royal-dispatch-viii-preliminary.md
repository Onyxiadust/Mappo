# Royal Dispatch VIII — Preliminary owner decision

13 December 2026 (Pacific). Frozen evidence head [ca32489b](https://github.com/Onyxiadust/Mappo/commit/ca32489b664e15396cb4fc57d540c2a621efee82). No engine, default, API, schema, work-budget or distribution change in this record.

## Evidence

[Security Sentinel](https://github.com/Onyxiadust/Mappo/actions/runs/49204544330), [Native Qualification](https://github.com/Onyxiadust/Mappo/actions/runs/49204544348), and [Royal Dispatch sessions](https://github.com/Onyxiadust/Mappo/actions/runs/49204544408) concluded success. The Dispatch workflow produced 160 artifacts. This independent preliminary audit inspected 18 of those ZIPs, not the complete matrix. Green workflow status is not adoption qualification.

Connected 2,048 buildings, two independent sessions of 25 measured pairs per route; cold and warmup rows excluded. Medians and nearest-rank p95 in milliseconds, standard → RD27. Pair time is per-trial Review + Apply. Recorded witness objects matched in each inspected quiet-operation pair.

| Browser / route | Review median / p95 | Apply median / p95 | Pair median / p95 |
|---|---|---|---|
| Firefox direct | 463 / 481 → 483.5 / 526 | 479 / 511 → 463 / 480 | 942 / 992 → 944.5 / 989 |
| Firefox coordinated | 634 / 713 → 640 / 713 | 551.5 / 630 → 521 / 564 | 1180 / 1342 → 1146 / 1277 |
| Firefox group | 361.5 / 404 → 380.5 / 414 | 638 / 677 → 572 / 629 | 1004.5 / 1073 → 960.5 / 1027 |
| Chromium direct | 489 / 569.1 → 419.5 / 488.4 | 510.9 / 600.1 → 479 / 563.6 | 1008 / 1164.6 → 901.8 / 1050.8 |
| Chromium copy | 682.9 / 743.4 → 543.9 / 603 | 655.6 / 706.8 → 598.1 / 650 | 1333.1 / 1444.5 → 1149.5 / 1240.4 |

Firefox connected Review pan (50 pairs): median 686 → 155.5 ms, p95 872 → 223 ms (74.4% reduction). The 100 ms absolute p95 criterion is missed despite a large relative improvement. Firefox group Review median is 5.26% slower, slightly beyond the 5% gate. None of the above paired-sum median improvements reaches the 15% speed target, though Chromium copy comes close.

Connected cold launches, 20 per configuration per browser: median first-map Firefox 1859 → 1896.5 ms; Chromium 1402 → 1461.5 ms. Maximum observed sampled process-tree PSS peaks Firefox 738403 → 841112 KiB (+13.9%), Chromium 457412 → 619406 KiB (+35.4%); Chromium exceeds the +25% ceiling. Median per-trial peaks also exceed that ceiling in Chromium (+32.7%). Hosts included AMD EPYC 7763 and 9V74, not the charter's original Xeon; paired within-session comparison only, no desktop extrapolation.

Connected replacement tests in both browsers completed 100 replacements: 101 created, 100 terminated, maximum one live worker, one final live worker, zero outstanding blob URLs, one retained event, no anchors, one retained undo entry. This is bounded observed evidence, not proof of complete garbage collection.

## Recommendation

Keep RRF-07 standard as default. Preserve the existing frozen RD27 experimental opt-in only, with its existing restrictions (fresh plain cities, numeric building editing, warning that returning to standard clears history). No route is ratified for default activation. Do not raise budgets or change format, API, release or merge state. End the optimization expedition at Batch VIII rather than opening another optimization batch without owner approval.

This is a conservative decision on observed missed gates; the complete per-route scorecard, sparse copy work, remaining recovery/compatibility, both-layout input/cancellation, memory and lifecycle evidence are not independently verified here. The original 160 raw artifacts remain the evidence source. Owner activation decision remains outstanding.