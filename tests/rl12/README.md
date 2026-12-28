# Royal Launch 12 · Public editor language and controls

This preview builds on RL-13. It keeps the Quick start tour and the shortcut reference. The version remains 0.4.0-dev with Schema 12. The supported public entry point is the plain HTML file.

The default object inspector now leaves out the retired tool drawer, including Workspace and API Playground. The separate full-controls development layout and the editor API remain available to maintainers. A control can still be disabled when it needs a selection, a checkpoint or an edit to undo.

Map and checkpoint versions, property uses, appearance settings, placement guidance and PNG export use editor terms. To review a removal, select a building on High Pass and choose **More → Review deletion**. Expand **Changes to the map** to see each direct and automatic change. **Technical details** retains the exact IDs and evidence for troubleshooting. Choosing **Cancel** leaves the map and its history alone.

## Local verification

Use Node 24.24.0 and Playwright 1.62.1 with local Firefox and Chromium binaries. Set CHROMIUM to override the Chromium binary. Run these checks from Source with the supplied synthetic map fixture in Evidence. Tests use isolated offline browser profiles. The last check interrupts only a disposable Chromium renderer.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-12.html
fixture=../Evidence/river.json
for browser in firefox chromium; do
  node tests/rl12/language.cjs "$f" "$browser"
  node tests/rl13/controls.cjs "$f" "$browser"
  node tests/rl11/layout.cjs "$f" "$browser"
  node tests/rl11/journey.cjs "$f" "$browser"
  node tests/rl10/integrity.cjs "$f" "$fixture" "$browser"
  node tests/rl10/tabs.cjs "$f" "$browser"
  node tests/rl10/recovery.cjs "$f" "$fixture" "$browser"
done
node tests/rl10/interruption.cjs "$f" "$fixture"
```

The RL-10 recovery assertions now wait for “checkpoint” and “recoverable map”. The database, map format and checkpoint numbering are unchanged. The structural inventory tracks renderMap as a reviewed source change because it formats the connection message. The public editor suite tests the common paths above. It does not exhaust every error, every object type or every operating system.
