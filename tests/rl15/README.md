# MappoStudio · RL-15

The editor opens on High Pass. Choose **File → Sample worlds…** to open a copy of Willowmere, Cairnwick, Stonefall Crossing or Saltwind Bay. Reopen High Pass restores the original startup project and framing.

Each card shows a crop of the actual map. The gallery creates its image elements on first use. A selection decompresses just one local archive and passes its bytes to the existing replacement and Open procedures. Closing the dialog cancels unfinished work. There is no Studio generation, fetch or storage change. The same archives are supplied under Examples for use with File → Open map.

## Verification

From Source, use Node 24.24.0 and Playwright 1.62.1 with installed Firefox and Chromium. CHROMIUM may point to a separate binary.

```bash
set -eu
npm run build:preview
npm run verify:preview
f=artifacts/preview/MappoStudio-RL-15.html
for engine in firefox chromium; do
  node tests/rl15/samples.cjs "$f" "$engine" ../Examples
  node tests/rl15/cancel.cjs "$f" "$engine"
  node tests/rl14/feedback.cjs "$f" "$engine"
done
```

The sample checks compare actual downloads with each standalone project, camera, palette, canvas and required domains. They change a building label, undo the edit, check replacement choices and open the bridge file through the file picker. The cancellation check pauses decompression in an isolated page, tests Escape and exercises the file fallback without a decoder. The RL-14 checks cover loading feedback, stale file reads, PNG export and invalid presets.

The local browser runs cover Linux Firefox and Chromium. The narrow viewport is a layout check in those browsers. The gallery uses DecompressionStream for gzip and WebP for the thumbnails. File → Open map can open the separate JSON files without that decoder. The editor and archive schema remain 0.4.0-dev and Schema 12.
