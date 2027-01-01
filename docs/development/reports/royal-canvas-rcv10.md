# RCV-10 · The Eye of the Kingdom

Scope follows [C56–65](../../plans/0.4x/royal-canvas-contract.md) and the [09D handoff](../../plans/0.4x/royal-canvas-rcv09d.md). The [standalone](../metrics/royal-canvas-rcv10-candidate.json) grew 5,636 bytes from a001cf0d. No new storage domain, public API, capacity, workflow, deadline or GPU change. [Session controls](../../guides/native-editor.md) start in Balanced. GD12 owner feedback is still open.

## Matched measurements

The original build and current build used the same illustrated RS-08 city, 2,048 buildings, shared Xeon 8573C Linux host, offline browser, 1600 × 1000 viewport and DPR 1. Both pages used the saved local camera or Fit. The map was 1600 × 660 in Chromium and 1600 × 671 in Firefox. The four conditions alternated forward and reverse within each browser. Two warmup rounds preceded 24 measured rounds. A redraw dispatch included the synchronous editor and scene work. Two frames measure elapsed time until the second animation callback after dispatch, with no readback in the timed section.

| Browser and camera | Original | Original roofs off | Maximum | Balanced | Original → Balanced two frames |
|---|---:|---:|---:|---:|---:|
| Chromium 141 local | 18.8 / 25.6 | 15.7 / 23.0 | 17.0 / 19.4 | 16.8 / 21.5 | 49.4 / 52.1 → 37.0 / 50.3 |
| Chromium 141 Fit | 203.9 / 318.4 | 192.8 / 327.4 | 189.4 / 258.9 | 127.3 / 235.9 | 259.5 / 372.0 → 162.7 / 266.5 |
| Firefox 153 local | 36 / 179 | 32 / 84 | 34 / 55 | 32 / 54 | 50 / 201 → 47 / 75 |
| Firefox 153 Fit | 196 / 281 | 154 / 265 | 194 / 329 | 116 / 235 | 209 / 301 → 130 / 250 |

Values are nearest-rank p50 / p95 milliseconds. [Raw measured rounds](../metrics/royal-canvas-rcv10-samples.json) include build, scene and screenshot digests. Results are observations on a shared host. The Firefox Maximum Fit p95 increase and variable local tails warrant repeat measurements. These redraws do not establish continuous pan speed, GPU work, desktop frame rates or changes in Review/Apply. During fast overview navigation the existing renderer already defers surface detail until idle.

Reproduce with the two HTML files matching the recorded digests, the RS-08 frozen fixtures directory and the candidate checkout. Run once per browser.

```sh
node scripts/development/royal-canvas-rcv10.mjs chromium FIXTURES OLD.html NEW.html chromium.json
node scripts/development/royal-canvas-rcv10.mjs firefox FIXTURES OLD.html NEW.html firefox.json
```

## Where the work went

An additional diagnostic copy timed the shadow and preparation pass, the building loop before imagery, and the parcel loop. Seven warm Fit draws per setting yielded these indicative median milliseconds. The diagnostic run is separate from the production timings above.

| Browser | Preparation and shadows | Building drawing | Parcel drawing |
|---|---:|---:|---:|
| Chromium Maximum → Balanced | 4.0 → 0.6 | 25.3 → 3.0 | 80.9 → 4.0 |
| Firefox Maximum → Balanced | 6 → below timer precision | 34 → 10 | 56 → 11 |

At Fit, 2,047 procedural buildings were simplified. One used imagery. Cold Maximum built 2,047 roof geometries, with accumulated timer readings of 13.1 ms in Chromium and 6 ms in Firefox. Per-call precision limits these estimates. Warm Maximum reused geometry. Balanced needed no roof geometry at Fit. At the saved local camera, 2,028 procedural buildings were culled and 19 received full detail. Removing subpixel fades also avoided up to 8,192 gradient submissions across 2,048 parcels.

## Invariants and limits

- The current scene owns a disposable cache of at most 4,096 roof records. Each stores numeric bounds and resolved settings, with no raster copy. Overflow is drawn uncached. Camera changes reuse records. Preview lighting replaces the settings cache. Scene identity separates plans, styles, worlds, layers, revisions and drafts. Existing geometry uses weak keys.
- Thresholds use the larger projected dimension of the axis-aligned footprint bounds. A conservative margin includes shadow casters. Tiny roofs keep lit base color, original rings, holes and outlines. Crossing a threshold can cause a visible detail change. Choose Maximum for consistent detail.
- At both cameras Maximum matched original map pixels within each browser. Both other presets matched original local pixels. Physical pixels were identical at both cameras. Archive data apart from save time and edit history stayed unchanged. The roof witness also exercises close zoom, small roofs, session toggles, rotated buildings, holes, manual imagery, physical picking, undo and reopen.
- The new ground shortcut is restricted to parcels without an active Canvas appearance context. Regional masks retain their normal layer path. Richly styled scenes can see smaller gains. Existing sparse-copy and theme Apply work margins are unchanged.
