# RFX-02 building labels

A label can affect both its sign and the generated surroundings. The compact card still submits a synchronous public review and requires the exact current single-building effect before Apply. Only this transient review skips its paint. Explicit previews remain visible and cancelable. An accepted edit restores the final selection once.

A text-only change keeps the clean artwork for the precise transition between the two accepted views. The sign pass still measures the new text and checks displaced signs and leaders. The original camera, layer, draft, context, lighting and surface checks remain in force. A change to the inferred use, road landmark or household type gets a full refresh, including the layer counts. The same classifier now serves decoration placement, road finishes and invalidation. Specialized properties can inspect more words in the name and fall back conservatively.

## Reproduction

Use Node 24.24.0, Playwright 1.62.1 and its Firefox and Chromium browsers with test dependencies outside the export. CHROMIUM may point to a local Chromium binary. From the maintained root or extracted Source directory run the following commands.

```sh
set -eu
npm run build:preview
npm run verify:preview
export APP="$PWD/artifacts/preview/MappoStudio-RFX-02.html"
pin=$(node -p "require('./tests/rfx02/reference.json').sha256")
for engine in firefox chromium
do
 node tests/rfx02/profile.cjs "$engine" timing 40
 node tests/rfx02/profile.cjs "$engine" plain 40
done
for engine in firefox chromium
do
 node tests/rfx02/profile.cjs "$engine" paints 5
 node tests/rfx02/labels.cjs "$APP" "$engine"
 node --expose-internals tests/batch14/browser.cjs "$APP" "$pin" "$engine"
done
```

Run timing on a quiet machine before profiling or other tests. Each edit uses the visible building field in a new small world, seed 42, at 1440 × 900. The clock starts with Tab and stops at the second animation callback. Text entry and physical monitor latency are outside this interval. Each sample checks the saved name in the snapshot and the expected Undo depth. Keep all samples, including the first one. For 40 samples the nearest-rank p95 is the 38th smallest. The timing series uses Market 1 through Market 40. Its first name makes a previously unnamed home a market. The plain series changes both words without a role change. The separately instrumented paints series counts canvas transform resets with paintScene in the stack.

The functional test checks exact RGBA pixels for the background and the complete sign overlay independently. It also forces a fresh scene by switching from artistic to physical display and back. A freshly sampled ground layer can differ slightly from the original unchanged backdrop. Check the live backdrop against itself with signs hidden, and compare freshly sampled scenes at the same pose. Keep observations of changes in ground sampling separate from sign placement. Other checks cover input, history, explicit reviews, negative cases, household and road changes, label visibility, viewport changes, map and PNG downloads, and reopening.
