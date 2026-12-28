# RWATCH-04 · Residential flowers and lag diagnostics

## Use the recorder

Open Settings (gear) → Diagnostics. Monitoring is on when the editor starts unless previously disabled in this browser. Clear the previous recordings before a short reproduction if useful. Repeat the slow action, pause briefly and select Export diagnostics. Attach the downloaded JSON to your report. Include what felt slow and whether the map was open in the editor or Generation Studio. The recorder never sends a report itself.

The default threshold is 50 ms. You can enter a whole number from 20 to 2,000 ms. Turn on intensive profiling for a short reproduction to add up to 96 exclusive timing segments to each incident. Disable it afterwards. Clear removes the incident history and counters and keeps the current settings.

## Interpretation

The recorder samples foreground frame intervals using the monotonic browser clock. Intervals below 20 ms are discarded. The six counters cover 20–49, 50–99, 100–249, 250–499, 500–999 and 1,000+ ms. Only intervals reaching the chosen recording threshold get individual records. Hidden tabs reset the timing baseline. A frame interval includes refresh wait. For instance, a 30 Hz screen can regularly produce 33 ms intervals.

Each incident includes the local wall-clock timestamp in Unix milliseconds, build, browser family and major version, viewport, pixel ratio, zoom, world counts and estimated viewport intersections. The counts use area, road and path bounds and do not account for occlusion or layer visibility. Up to eight recent classified actions within ten seconds give context. They cannot prove the cause of a pause.

The selfMs fields are elapsed time charged once per instrumented phase. A nested phase suspends its parent. The view can record terrain, ground vegetation, water, roads, buildings, decorations, labels, overlays, scene composition and cache work. Engine spans include geometry, relationships, candidate preparation, validation, reconstruction, transaction, rendering plan and history. Cache counters describe observed work, including still image reuse and roof cache results. Missing fields indicate no measurement for that phase or counter in this frame. There is no per-object tracing.

Unaccounted time includes browser scheduling, refresh wait, pauses and uninstrumented work. The main thread cannot directly identify a GPU stall, garbage collection, or a particular background worker as the cause. Generation and imports can appear as actions. The monitor does not record an entire asynchronous generation job as a blocking frame. A hard crash can prevent the in-progress frame or recent unsaved records from being recovered.

## Storage and privacy

Only diagnostics use the mappo.royal-watch.v1 browser storage keys. The 500-record ring writes changed blocks of 20 after a short delay, and tries to flush on hide and exit. Reload recovery depends on the same browser storage context. File copies, different browsers and private browsing can start separate histories. Without storage the recorder stays in memory. Use one active copy to avoid competing writes. No map save or undo schema changes. Recovery rebuilds the allowed fields from numeric measurements and predefined action, phase and browser categories. No map geometry, IDs, clipboard contents, file paths, names, text entry or key values are exported.

## Reproduce the focused checks

Use Node 24.24.0 with Playwright 1.62.1 and @napi-rs/canvas 0.1.100 for local tests. Set BEFORE to the verified RDM-01 editor. The optional CHROMIUM variable chooses the Chromium executable. Run the cost probe separately on a quiet host.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RWATCH-04.html
node tests/rwatch04/flowers.cjs "$BEFORE" "$app"
node tests/rwatch04/recorder.cjs "$app"
for browser in firefox chromium
do
  node tests/rwatch04/browser.cjs "$browser" "$app"
  node tests/rwatch04/cost.cjs "$browser" "$app"
done
```

The flower check counts actual habitat submissions for the four-house example, 100 residential placements in total and matching rural controls. In the 10 m residential zone, 4 m cells retain wildflowers at a deterministic 15% rate. Other eligible flower locations use grass. The rule only affects automatic terrain drawing. Individual gardens and saved decorations remain untouched.

The recorder checks cover threshold boundaries, pause, nesting, bounded retention and storage failure. Browser tests use offline High Pass, deliberate stalls and actual JSON downloads. The cost probe alternates enabled and disabled label work for 60 scored intervals in each state per browser. A separate isolated simulation times the shipped recorder code, 3 pointer events, 6 nested engine calls and a multistage draw per frame. It includes synthetic 4,000-object context counts and a storage write every 120 frames. The 1% target is relative to a 16.67 ms frame budget. The probe omits actual drawing and cannot guarantee overhead for every system or workload.
