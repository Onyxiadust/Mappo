# RHC-01 · Uphill roads

Open the preview in relief view. At a terrace crossing, the grassy edge tapers into exposed earth. A shadow marks the lower approach and sunlight picks out the crest. The existing ramp grade supplies a visual cutoff of 12% for retaining walls on vehicle ramps with cobbles, dressed stone or classic paving. An automatic finish uses the local road survey. Unknown finishes, custom artwork and foot ramps keep earth. Bridge crossings and grazing contacts are excluded. Very short approaches or subpixel shoulders can lose detail.

Only the painted map changes. The renderer keeps its intersection cache on the road survey for the current plan. No persistent setting, physical slope, road width, routing or history format changes.

## Local checks

Use Node 24.24.0 and the normal preview commands. The two optional test tools use @napi-rs/canvas and Playwright with Firefox and Chromium. BEFORE points to the verified RVIV-15H HTML. The scripts check the file digests before use.

```sh
npm run build:preview
npm run verify:preview
node tests/rhc01/banks.cjs
for browser in firefox chromium
do
  node tests/rhc01/browser.cjs "$BEFORE" artifacts/preview/MappoStudio-RHC-01.html "$browser" "../samples-$browser"
done
```

The browser test imports High Pass at the same coordinates for both versions, changes only the ramp finish for the paved comparison, checks the flat control, and exercises selection, Escape and zoom at ultrawide size. Compare image hashes within each browser. The geometry test covers the cutoff, automatic and overridden surfaces, reversed and diagonal segments, tangency, bridge exclusion, and drawing state.
