# RCV-11 · The Gilded Horizon

[Scope](../../plans/0.4x/royal-canvas-contract.md) · [Editor instructions](../../guides/native-editor.md) · [Build identity](../metrics/royal-canvas-rcv11-candidate.json) · [Measurements](../metrics/royal-canvas-rcv11-research.json)

The owner approved implementation after b6f4c4ae. Its [Scout](https://github.com/Onyxiadust/Mappo/actions/runs/49067090096) and Security Sentinel passed. RCV-11 adds 8,144 bytes to the single-file build. Schema 12, API 0.72.0, archive limits and the Canvas 2D backend are unchanged.

## Clean images and artwork review

Export PNG builds a separate artistic scene from the accepted host view, without review plans, editor decorations, temporary lighting, quality reductions or hidden-layer filtering. A derived plan removes disconnected-building indicators while retaining geometry and artwork. City framing uses the physical bounds and scatter radii with a margin. It does not promise that arbitrary decorative overhangs or distant shadows fit. Current view expands one axis when proportions differ. The dialog previews and downloads the same encoded image. Changed dimensions invalidate it. A replaced view requires reopening.

The 64–4,096 edge range and 8,388,608 pixel ceiling bound the export backing store to 32 MiB of RGBA. Encoder, browser, existing editor and cached image allocations add memory. One encoding runs at once. The canvas is reduced to one pixel on invalidation and the download URL is revoked. Rendering is synchronous before asynchronous encoding. Large exports can briefly pause editing.

The Creator Desk now shows both actual roof variants per theme on opening. Local Chromium and Firefox tests exercised theme previews, accepted imports, undo, city and viewport exports, dimension refusal, stale results, physical mode, close and replay. On the 2,048-building illustrated scene both browsers downloaded 64 × 64, 3,840 × 2,160 and 4,096 × 2,048 PNG files at display DPR 2. The mounted roof witness also checks downloaded bytes against the canvas, editor state, history and display independence. Local review covered all three themes. Owner decisions on their appearance remain open.

## Backend decision

**Retain Canvas 2D.** The detached WebGL 2 test compares a single flat building pass on the same 2,048 axis-aligned rectangles from the RS-08 illustrated fixture. The 1,024 × 640 buffer uses two views. Each condition has three warmups and 24 alternating measured draws with full RGBA readback. Static instance uploads and shader setup are outside the timings. The comparison excludes other passes, lighting, painted textures, outlines and the editor. Readback includes synchronization and is not a navigation benchmark.

| Browser and view | Canvas median ms | WebGL 2 median ms | Differing red-channel pixels / occupied union |
|---|---:|---:|---:|
| Chromium 141 local | 2.8 | 25.1 | 0 / 13,632 |
| Chromium 141 overview | 3.7 | 41.0 | 5,876 / 5,876 |
| Firefox 153 local | 3 | unavailable | unavailable |
| Firefox 153 overview | 4 | unavailable | unavailable |

Chromium exposed SwiftShader software rendering on a Xeon 8573C host. The non-antialiased prototype disagreed on small fractional footprints. Firefox did not expose WebGL 2 in this headless session. Neither result establishes hardware performance. Simulated context loss left the independent Canvas buffer readable. A future prototype should discard lost resources, redraw from the accepted scene in Canvas, and rebuild only after restoration and validation. Require hardware-backed tests in both browsers, edge coverage parity, full-scene timings and real loss/recovery before considering activation.

## Storage decision

**Keep current limits and investigate a separate compressed format before raising pixel capacity.** Four 1,024² images reach 4,194,304 shared pixels and consume 16 MiB as RGBA. Encoded as native chunked base64 JSON, the image records alone require 22,386,257 bytes, exceeding the 20,971,520-byte archive cap. Usable headroom also depends on the city and history. Compression does not reduce the number of decoded pixels.

| Input | Current JSON bytes | Gzip bytes | Decoded RGBA bytes |
|---|---:|---:|---:|
| Illustrated city | 4,463,891 | 217,523 | 34,816 |
| Harbor Slate | 146,760 | 47,913 | 106,496 |
| Sunbaked Borough | 140,932 | 46,905 | 102,400 |
| Pine March | 125,359 | 40,793 | 90,112 |
| Four opaque flat images | 22,386,257 | 55,707 | 16,777,216 |
| Four grain images | 22,386,257 | 4,737,354 | 16,777,216 |
| Four high-entropy images | 22,386,257 | 16,870,174 | 16,777,216 |

The final three inputs are synthetic payloads, not valid city files. Level-six gzip round-tripped their JSON bytes. The illustrated city compresses unusually well because its geometry repeats. No compressed input is accepted by this build.

For a separately authorized experiment, compare 8 and 16 megapixel shared artwork budgets (32 and 64 MiB raw RGBA). Budget encoded files, inflated bytes, decoded resources, undo retention, caches and simultaneous export independently. Test bounded streaming decode, version rejection, hostile expansion, exact round trips, history and peak memory before selecting a limit. Recheck Review/Apply work on heavily illustrated cities. The 09D Pine March case already consumed 98.98% of the Apply budget.

## Reproduction

Run the following from the repository with the test browsers installed. The WebGL code stays outside the product graph.

```sh
node scripts/development/royal-stewardship-rs08-fixtures.mjs /tmp/rcv11-input
node scripts/development/royal-canvas-rcv11-research.mjs /tmp/rcv11-input /tmp/rcv11-observations.json
node scripts/development/royal-canvas-rcv06.mjs chromium
node scripts/development/royal-canvas-rcv06.mjs firefox
```

The next batch is the separately authorized RCV-12 integrated qualification. No Grand, merge or release is included here.
