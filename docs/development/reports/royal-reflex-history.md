# Operation Royal Reflex · RRF-04 through RRF-06

One candidate for draft #165, compared against [RRF-03](../checkpoints/royal-reflex-rrf03.json) at 3c9f56f3. This is a development build. The owner approved these three stages together. RRF-07, Grand, merge and release remain separate.

## What changes in the editor

When you click Apply, Mappo checks the proposed edit against the current city. Thousands of buildings can have identical outlines in different locations. The editor now can reuse the first successful outline check within an action when the coordinates let it prove an exact match. It still checks where each building sits and what it touches. Undo and Redo compare the city directly with stored pieces of the save, avoiding two temporary copies.

In the sparse 2,048-building fixture, copying one building took 2,989,313 of the 4,000,000 available work units. That leaves 25.27% free, up from 4.42%. The margin above the 25% goal is only 10,687 units. This measures the safety budget for a specific edit. It does not predict how many other buildings will fit, or how fast a map will run on a particular computer.

## Browser clicks

Median milliseconds from trusted click to the second animation frame. Each cell shows RRF-03 → RRF-06 and how often RRF-06 finished sooner in five paired trials. A second frame is a chance for the browser to present the result. It does not measure display hardware.

| Browser and move | Apply | Undo | Redo |
|---|---:|---:|---:|
| Chromium direct | 607.8 → 589.9 (4/5) | 616.7 → 515.3 (5/5) | 622.8 → 614.5 (3/5) |
| Chromium coordinated | 684.4 → 660.1 (3/5) | 614.7 → 584.5 (4/5) | 722.5 → 576.9 (4/5) |
| Firefox direct | 815 → 661 (4/5) | 663 → 563 (4/5) | 660 → 636 (3/5) |
| Firefox coordinated | 696 → 748 (1/5) | 630 → 527 (4/5) | 645 → 530 (4/5) |

Undo improved in all four comparisons. Firefox coordinated Apply was slower in the first set, so we repeated that route with ten more measured pairs. Median Apply went from 750.5 to 744 ms with five wins, Undo from 679.5 to 563.5 ms with nine wins, and Redo from 695.5 to 595.5 ms with ten wins. The slowest candidate Apply in that repeat took 980 ms versus 875 ms at entry. Count coordinated Apply as inconclusive. Review also varied in that repeat, rising from 727 to 818.5 ms with five wins and unchanged measured work. Recheck this route before claiming a consistent end-to-end improvement.

Each pair reimports the same connected city with 2,048 buildings and moves the same served building by one metre. The browser harness checks consent effects, position, Review work, project digests, replay and stack depths. Each mode gets a cold pair and two warmups, then five measured pairs with alternating order. These small samples describe typical time on the shared Xeon 8573C Linux host, headless at 1600 × 1000 and density 1. They cannot establish desktop tail latency. The 50% time reduction remains a goal.

## Editing engine

The following work counts are deterministic across five pairs. All limits remain unchanged.

| Operation | Apply | Undo | Redo |
|---|---:|---:|---:|
| copy | 3,823,004 → 2,989,313 (5/5) | 3,632,046 → 2,425,287 (5/5) | 3,615,834 → 2,409,075 (5/5) |
| direct | 3,246,564 → 2,696,774 (5/5) | 3,520,012 → 2,314,240 (5/5) | 3,520,012 → 2,314,240 (5/5) |
| coordinated | 3,246,564 → 2,696,774 (5/5) | 3,520,012 → 2,314,240 (5/5) | 3,520,012 → 2,314,240 (5/5) |

Median engine times in milliseconds exclude browser drawing. An independent host run compares both trees after a warmup pair, reopening the input for every trial. A copy advances the allocator, so Undo restores the records while preserving the higher counter. Project, effects, history storage, encoded save and reopened project agree between builds for each route.

| Operation | Apply | Undo | Redo |
|---|---:|---:|---:|
| copy | 832.2 → 679.2 (5/5) | 609.6 → 467.7 (5/5) | 695.5 → 439.6 (5/5) |
| direct | 708.6 → 571.2 (4/5) | 690.1 → 566.1 (4/5) | 672.9 → 485.4 (5/5) |
| coordinated | 647.3 → 616.7 (3/5) | 641.7 → 530.1 (4/5) | 575.2 → 465.3 (5/5) |

## Verification boundaries

- RRF-04 uses checked frozen identities for geometry facts within the current action. The first occurrence of a ring runs the complete geometry checks. A bounded set of up to 256 entries retains its winding requirement and every ordered offset for integer rings of 3–16 vertices. The ±100,000 coordinate envelope makes the differences exact. Fractional or larger shapes take the original path. Intersection checks between shapes remain independent. The detached rectangle contender stays disabled.
- RRF-05 extends structural reuse to eligible copies. The editor still checks allocation, referenced assets, uniqueness, membership, consent and the complete candidate against the accepted world. Review supplies no validation receipt to Apply.
- RRF-06 checks both packed manifests in order against fresh canonical output, down to the last byte. It preserves storage, eviction limits, monotonically increasing IDs and independent verification on each replay.
- Focused tests cover changed bytes, forged handles, insufficient work, winding, non-simple rings, coordinate limits, denied consent and 2K replay. The [build fingerprints](../metrics/royal-reflex-rrf06-candidate.json) and [paired results](../metrics/royal-reflex-rrf06-pairs.json) identify the exact builds and observations.

To repeat, freeze the RS-08 inputs and run the development scripts royal-reflex.mjs for both engines in direct and edit modes and royal-reflex-history.mjs against the RRF-03 and RRF-06 checkouts. Reverting the entire batch restores RRF-03, including its inventory and build bindings.
