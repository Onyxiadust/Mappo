# RGS-01 · Generation Studio

The Studio opens in Relief with settings visible. The map uses the space previously occupied by Preview, Inspect and Settlement density. Select a settlement on the map to open its local settings. Presets keep their density values. The × beside Reroll world closes the Studio using the existing dialog cleanup. Use world remains the way to accept a draft.

The project version remains 0.4.0-dev. The native body digest tracks the updated Studio sources. The world schema, preset format, generation algorithms and editor history are unchanged.

Run in a clean source directory with Node 24 and Playwright with Firefox and Chromium installed. CHROMIUM may specify the local Chromium executable.

```sh
npm run build:preview
npm run verify:preview
for browser in firefox chromium; do
  node tests/rgs01/studio.cjs "$browser" artifacts/preview/MappoStudio-RGS-01.html
  node tests/rgs01/browser.cjs "$browser" artifacts/preview/MappoStudio-RGS-01.html
done
```

The Studio check opens the offline editor, generates a world, checks desktop and narrow layouts, selects a settlement, round-trips a preset and closes with the mouse and keyboard. It compares the accepted world across closing and reopening. The second check covers diagnostics, history and archive reopening.
