# RCV-12A · Edge compositing and stable drawing order

[Contract](../../plans/0.4x/royal-canvas-contract.md) · [Build identity](../metrics/royal-canvas-rcv12a-candidate.json)

The owner approved correction after [RCV-11 Scout](https://github.com/Onyxiadust/Mappo/actions/runs/49068196089) on 1f04c3a1. Independent offline tests exposed a Chromium redraw cost and inconsistent first-open overlap order. The follow-up authorization includes buildings.

## Reproduction and fix

Use Capital with 1,000 buildings, all Palette slots and Sunbaked Borough. Select Fit, artistic, balanced at 1440 × 960. On the fixed Linux test host, eight synchronous display-change samples gave baseline Chromium medians of 3,079 ms at DPR 1 and 10,005 ms at DPR 2. A trace attributed 3,354 of 3,996 ms to drawImage. Removing both edge assignments on a disposable input reduced a separate DPR 1 probe to 58 ms, but lost the artwork.

Keep the original coordinates, mask and clip. The existing 128 × 128 RGBA transfer tile now handles any finished edge rectangle that fits, including at zoom 0.5 and above. Clear and copy only the used region. Keep the direct copy for larger bounds, small backing canvases and unavailable tile contexts. The extra scratch allocation remains at most 64 KiB of pixel data per target. No new cache or quality reduction.

For Sparse and Irregular, compare the same artistic Fit view before and after the first Save/Open. Both have 2,048 buildings. The archive writes records in ID order. Draw a sorted copy of roads and a filtered, sorted building list so antialiasing at overlaps follows that same order. Sorting roads alone left one blue level of difference at pixel (582, 208) on Chromium Irregular at DPR 1. Sorting buildings resolved that isolated difference. Preserve source arrays, picking, path and bridge station order, accepted geometry, history and save format.

## Checks

The renderer tests cover ordering of frozen plans, scratch reuse and large-rectangle fallback. The RP-10 reference renderer remains pinned. Compare pixels, picking and physical state at both densities including wide edges, regional clipping, selection and transformed images. Repeat the eight-scene offline matrix against the exact standalone artifact and report timings separately from hosted qualification. Timing is advisory on shared hardware. No automatic artistic acceptance, release or Grand displacement coverage is claimed.
