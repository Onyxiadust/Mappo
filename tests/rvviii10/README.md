# MappoStudio · Royal Velocity VIII

Open the local HTML preview in Firefox or Chromium. In High Pass, enable adaptive navigation and select a mountain. Tap the arrows. The blue shape follows the proposed move over the original terrain until review. Pause to see the exact proposed terrain. Use Escape to cancel, or E to apply a valid review. Try Undo and Redo.

## Implementation and limits

1. Royal Watch records exclusive times for elevation grid fitting, shading, mesh construction, contour calculation and slopes. Counts cover affected cells, reused cells, hits, promotions, guides and review captures. Previous reports remain readable.
2. Pin the accepted High Pass surface and keep one alternate. Key both by exact ordered band geometry and rises. Check slopes separately.
3. During keyboard input show the translated guide over the clean accepted view. Require matching host, display, styling, camera and scene inputs. Never let a provisional drawing populate an accepted still.
4. Mark both old and new band extents. Recheck every relaxed lattice node and include surrounding cells for the 2.5 m lighting stencil. Rebuild affected mesh faces and contour segments in the original order.
5. Retain fixed survey constraints and up to 64 signed distance arrays per grid. Reuse unchanged rim profiles. Keep raw elevation data separate from sloped output.
6. Evaluate band crossings once per affected row. Preserve exact edge exclusion, double precision accumulation, two samples per metre and the existing shading and interpolation equations.
7. Replay the clean background while moving. Release an oversized guide before capturing review above 4,194,304 backing pixels. Survey height tags are selection independent, so High Pass reviews can reuse an exact capture. Other terrain and unsupported views retain their normal review path.
8. After engine acceptance only, reuse matching elevation data. Reuse underlying artwork only for an exact camera, equivalent independently verified plan, unchanged styling and checked affected records. A carried junction must match its accepted plan point.
9. Escape and rejected moves retain the accepted elevation surface. Repaint the normal feedback and errors. The guide is detached from the accepted image used for partial redraws.
10. Compare 60 keyboard intervals and nine map states on each browser. Check the terrain math separately, including changed order, slope, subtraction, removal, movement of a subtree and exact sample boundaries.

## Reproduction

Use Node 24, Playwright with Firefox and Chromium, and @napi-rs/canvas for the mathematical comparisons. CHROMIUM optionally selects the Chromium executable. BEFORE should point to the verified MappoStudio-RVVII-10.html in the previous checkpoint. It is a test fixture only. Run timing tests serially on a quiet host.

```sh
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-RVVIII-10.html
out=$(mktemp -d)
for b in firefox chromium; do
  node tests/rvviii10/mountain.cjs "$b" "$BEFORE" "$out/baseline-$b.json"
  node tests/rvviii10/mountain.cjs "$b" "$app" "$out/final-$b.json"
  node tests/rvviii10/nudge.cjs "$b" "$app" "$out/nudge-$b.json"
done
node tests/rvviii10/compare.cjs "$out"
node tests/rvviii10/surfaces.cjs "$BEFORE" "$app"
node tests/rvviii10/recorder.cjs "$app"
for b in firefox chromium; do
  for check in guide interaction browser; do
    node tests/rvviii10/$check.cjs "$b" "$app"
  done
done
```

From an extracted checkpoint, run `node tests/rvviii10/compare.cjs ../Evidence` to recheck the archived runs. The independent declaration and ownership checks in tests/rco08 require the protected historical reference and its inventory. The original native build pins remain unchanged.

The mountain replay uses an offline browser viewport of 2046 × 998, pixel ratio 1.25, zoom 3.09 and 0.01 m taps. It checks 60 alternating inputs with one additional right in place of a left for a net +0.02 m. Timings include the first frame. Apply and history actions include two frame callbacks, while ready includes the quiet interval after input. Royal Watch records slow intervals only. Test-only forced delays for observability are confined to separate unscored checks.
