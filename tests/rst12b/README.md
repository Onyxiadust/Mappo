# RST-12B • Three local responsiveness checks

Build with Node 24.24.0 using `npm run build:preview` and `npm run verify:preview`. The desktop editor uses the same HTML. The Windows test package remains unsigned. Extract into a fresh directory and use copies of projects. The [RST-12 desktop guide](../rst12/README.md) still applies.

- **Studio handoff.** Regenerate or apply a settlement change, let the preview settle, then choose Use world. An eligible worker-rendered city can supply prepared bytes and a separate display survey. Applying identical settings retains the exact city. A camera request that outlasts the preparation timer gets priority, then the idle timer restarts. Early use and changed settings or source bytes can still take the normal route. The existing admission and survey checks remain authoritative.
- **Camera restore.** The unpadded camera snapshot can go directly into the bounded travel history. The next pose can reuse an evicted slot. Renderer-owned padded surfaces still need a copy. Repeated settling at the same pose and revision preserves unfinished preparation. A reduction in canvas work alone cannot establish the cause of delays outside the measured draw.
- **Movement.** A refused terrain or water nudge can reuse the untouched accepted image during synchronous review. The editor checks the active selection, view, scene, display key and surface, then redraws the feedback and diagnostics. Draft pixels stay separate. Worker-restored frames always use the normal redraw. The existing large-surface limit and normal fallback still apply.

## Focused regression checks

Run from the repository root with Playwright and Chromium. Set CHROMIUM to the executable if needed. Run the two browser checks again with the original RST-12 file to exercise the baseline assertions.

```sh
app=artifacts/preview/MappoStudio-RST-12B.html
node tests/rst12b/worker.mjs
node tests/rvxvii10/ownership.mjs
node tests/rst12b/handoff.cjs chromium "$app"
node tests/rst12b/restore.cjs "$app"
```

The handoff check applies two settlement edits, compares the accepted world to the worker result and checks both diagnostics counters. The restore check observes canvas calls during four zoom stops and two prohibited movements at fractional pixel density. Compare final pixels on the same host. These probes check behavior and work counts. Measure perceived latency separately on the target Windows hardware.

For rollback, keep RST-12 in its original directory and close the current app before switching. No save or preset format changed.
