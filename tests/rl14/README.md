# Royal Launch 14 · Loading and operation feedback

The editor identifies three startup steps. Map reads show activity in the footer. Problems with a file have an explanation and a suggested next step, with the diagnostic available for troubleshooting. Saving a local checkpoint and checking its contents are distinct stages. The map save, recovery and preset formats remain unchanged.

Export PNG shows drawing and encoding separately, and only enables download for the current preview. Try reducing the dimensions after an error. When the browser takes the file, check its downloads list.

Generation Studio keeps its estimated stage progress and elapsed time. It shows a reminder after five seconds and avoids displaying a made-up percentage when an estimate is unavailable. During Use world the editor can cancel preparation before the synchronous map change begins. The existing replacement confirmation still protects pending work. Closing a dialog, canceling a preview or editing dimensions invalidates unfinished results.

## Focused local checks

Run under Node 24.24.0 and Playwright 1.62.1 with installed Firefox and Chromium. Set CHROMIUM for a custom binary. Use the supplied local fixture from Evidence. From Source run the following commands.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-14.html
for engine in firefox chromium; do
  node tests/rl14/feedback.cjs "$f" "$engine"
  node tests/rl14/studio.cjs "$f" "$engine"
  node tests/rl11/journey.cjs "$f" "$engine"
  node tests/rl10/integrity.cjs "$f" ../Evidence/river.json "$engine"
  node tests/rl10/recovery.cjs "$f" ../Evidence/river.json "$engine"
done
```

The feedback test delays a file read and a PNG callback in isolated offline pages. It checks each startup step, stale reads, invalid files, actionable import guidance, preview errors and recovery, and malformed presets. The Studio test opens a fixed recipe, cancels handoff, then uses the same preview. The journey and recovery tests exercise real file downloads, editor and Studio changes, unsaved edits, checkpoint restoration, damaged records and storage failures.

These checks cover Linux browsers. Progress messages describe actual phases. A long synchronous drawing or validation step can still pause animation and input until that step returns. The checks do not establish a speed improvement or verify browser download permissions on all systems.
