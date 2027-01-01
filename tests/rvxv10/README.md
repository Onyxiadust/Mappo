# Royal Velocity XV · Generation Studio

The [current Chromium replay guide](../rdg05/chromium.md#fixtures-and-worker-starts) includes the equivalent on the selected editor.

The build uses the existing Studio worker, with a cooperative fallback. One port holds at most one finished recipe. Terrain bytes, layout ownership and settings determine reuse. A prepared decorated archive can be consumed once. Opening it still goes through the normal editor checks. Save formats and geometry limits stay unchanged.

## Local verification

Run from the source root with Node 24 and Playwright available. PREVIOUS should point to the standalone RCOUNTRY-01 HTML built from the preceding checkpoint. Both builds are checked against their own reference digest. The CHROMIUM environment variable may name a Chromium executable.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVXV-10.html
t=tests/rvxv10
node "$t/ownership.mjs"
node tests/rvxiv01/worker.mjs
node "$t/density.cjs" "$app" full
node "$t/reuse.cjs" "$app"
node "$t/reuse.cjs" "$PREVIOUS" baseline
node "$t/pairs.cjs" "$PREVIOUS" "$app"
node "$t/matched.cjs" "$PREVIOUS" "$app"
node "$t/startup.cjs" "$app"
node "$t/browser.cjs" "chromium" "$app"
node "$t/survey.cjs" "chromium" "$app"
node "$t/interaction.cjs" "chromium" "$PREVIOUS" baseline
node "$t/interaction.cjs" "chromium" "$app" candidate
```

Use a quiet machine for timings. The matched test alternates the order of ten fresh processes per build on the same 296-home map. RSS is the process high-water mark in KiB and includes the harness. The three-map run compares content on four passes through the same ordered sequence. Use totals for that workload and keep individual maps separate. The worker harness includes cloning the result, excluding browser drawing and editor startup. Cover changes use a single warm worker. Vegetation fingerprints normalize transient references to their corresponding definitions.

The browser probe uses an offline 1366 × 768 window. The random initial map varies. Only the imported preset is fixed. Use world gets a 1.4 s review interval after preview on both builds. Set OBSERVE=1 for worker events and frame intervals over 100 ms, REROLL=1 for a random reroll and SETTLE=3600 for an additional interval before loading the preset. Keep instrumented runs separate from timing. The immediate mode skips the review interval. The edit probe follows the idle-frame marker and does not contribute to click timing.

## Profiling

Use separate fresh paths for CPU sampling and function counts. Stack shares overlap. Trace mode requests aggregate worker metrics.

```sh
mkdir -p profiles/count
node --cpu-prof --cpu-prof-dir=profiles --cpu-prof-name=worker.cpuprofile "$t/timing.cjs" "$app"
NODE_V8_COVERAGE=profiles/count node "$t/timing.cjs" "$app"
node "$t/profile.cjs" "$app" profiles/worker.cpuprofile profiles/count/*.json
node "$t/timing.cjs" "$app" candidate first trace
```
