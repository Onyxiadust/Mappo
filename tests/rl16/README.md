# Royal Launch 16 · Alpha diagnostics

Choose **Settings → Diagnostics → Export diagnostics** to download one JSON file. Reproduce the problem with monitoring enabled, then export in the same tab. For a slow Studio preview, close Studio and export in the editor. Keep **Record detailed timings** off unless an analysis needs a breakdown of individual frames. No report is submitted automatically.

## Privacy and scope

The default report includes the milestone, script fingerprint where available, browser family and major version, OS family, screen and viewport in CSS pixels, device pixel ratio, visual viewport scale, canvas dimensions, entity counts, operation names, error codes and timing data. The browser can round or mask display and platform data. Pixel ratio may reflect browser zoom and system scaling together.

Royal Watch retains its existing 500-spike local history when storage is available. Spikes can span maps and sessions. The newest 48 accepted actions and Save map requests, 20 error summaries, 120 editor draw measurements, 32 qualifying Studio runs and the latest available seed set are tab-local. Disabling monitoring stops new observations. **Clear** removes the recorded diagnostics and seed context. It leaves the map, undo history and recovery checkpoints alone.

Each export starts with two optional attachments off. Closing the settings panel, reloading, clearing or attempting an export resets permission. Review files before sharing.

- **Include generation seeds** adds only the available numeric layer seeds in `reproduction`. The source distinguishes a completed preview from a world accepted in Studio. Opening another map invalidates these seeds. A map loaded from disk may have no generation history. Seeds alone cannot recreate changed settings, hand edits or assets.
- **Attach current map** puts a complete Save map archive in `archive`. It can contain private names, labels, geometry, artwork and the saved view. The attachment covers the applied editor state. Unapplied Studio drafts and pending edits stay out. Save that object as a separate JSON file to open it in the editor.

## Report structure

The existing `MappoStudio.RoyalWatch.1` output retains its original settings, incident, frame and Studio fields. The additive `alpha` section has version 1. Its SHA-256 covers the shipped inline program. The build receipt separately identifies the entire HTML. Operations with unrecognized names appear as `other`. Unknown errors use `UNEXPECTED`. Arbitrary exception text, stack traces, filenames, IDs and input values are excluded by default.

The render summary measures elapsed time in the editor scene pass, including nested work. It reports last, mean, p95 and maximum in milliseconds with the sample count. Its times overlap the existing foreground spans. A long frame can also reflect browser scheduling and graphics work. Studio workers may run concurrently. Action proximity helps reconstruct events but cannot establish causation.

## Targeted checks

Use Node 24.24.0 and Playwright 1.62.1 with the corresponding Firefox and Chromium browsers. Set CHROMIUM to use a separate binary. Run from Source after extraction.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-16.html
for engine in firefox chromium; do
  node tests/rl16/diagnostics.cjs "$f" "$engine"
  node tests/rl14/feedback.cjs "$f" "$engine"
done
```

These checks use offline Linux browser sessions. They compare the fingerprint and current counts, exercise editing and errors with private test values, force a slow frame, check eight exact generation seeds and Studio timings, open an exported attachment and check single-use permission on success, failure, replacement and reload. The feedback regression checks startup, rejected file reads, stale callbacks, PNG preparation and preset failures.
