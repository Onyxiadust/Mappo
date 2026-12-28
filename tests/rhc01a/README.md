# RHC-01A · Subtle uphill roads

The painted shoulder follows the terrace edge with a smooth, shallow curve. Its depth is limited to one eighth of the road width per side. A soft shadow marks the lower approach and a faint warm highlight marks the upper side. On eligible paved vehicle ramps of at least 12% grade, a single course shows at close zoom. At low zoom, small shoulders and individual joints fade from view. Crossing geometry, bridge exclusions, finish selection and saved data are unchanged from RHC-01.

## Check the preview

Build using Node 24.24.0. The two drawing checks additionally use @napi-rs/canvas and Playwright. Set BEFORE to the verified MappoStudio-RHC-01.html path.

```sh
npm run build:preview
npm run verify:preview
node tests/rhc01a/banks.cjs
for browser in firefox chromium
do
  node tests/rhc01a/browser.cjs "$BEFORE" artifacts/preview/MappoStudio-RHC-01A.html "$browser" "../comparison-$browser"
done
```

The isolated drawing test checks the maximum painted footprint and lighting alpha on a steep 50 px road in addition to the original material, direction and geometry cases. The offline browser check compares both releases using the same High Pass camera, road finish and viewport per case. Flat-road pixels must match. Inspect the earth, paved and vertical crops for visual scale. The wide case checks selection, Escape and wheel input.
