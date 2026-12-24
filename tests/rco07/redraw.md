# RCO-07 redraw checks

Run from the source root with Node 24.24.0, Acorn 8.19.0, @napi-rs/canvas 0.1.100, Python 3.12, Playwright 1.62.0, psutil 7.2.2 and the RCO-06 browser setup. REF points to the sealed RRS-05 HTML. By default MappoStudio-RDA-20.html is beside it. Use --archive for another location. C points to the candidate HTML and H holds its independently verified SHA-256. Use a new evidence path.

```sh
python3 -Bu tests/rco07/redraw.py "$REF" "$C" "$H" "$E/redraw.json"
```

To run the two parts separately, record a calibration first. The paired result includes both builds.

```sh
python3 -Bu tests/rco07/redraw.py "$REF" "$REF" \
  f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a \
  "$E/redraw-reference.json"
python3 -Bu tests/rco07/redraw.py "$REF" "$C" "$H" "$E/redraw.json" \
  --reference-report "$E/redraw-reference.json"
```

The Node adapter executes the original RV5 compare-ink assertions against RDA-20. Only access to the direct editor factory changes. Old Trails covers buildings, groups, streets, inclines and junctions. Bank Fit Bridges supplies a real bridge span. The original junction circle tolerance is confined to its small Skia seam. Both builds must still produce the same comparison transcript.

The live test adds a temporary startup probe to each verified build and checks the browser-loaded inline script. Firefox and Chromium run offline at 1280 × 800 and DPR 1. The probe invokes editor state transitions synchronously so each comparison uses the same accepted revision and camera. Separate UI tests cover trusted pointer delivery.

For each browser and each of Old Trails and Westmarch, the probe checks hover, hover removal, building selection, a switch to a road, dismissal, group selection and group dismissal. The first five must exercise the real local restore path. The group cases require full restoration. The road transition uses multiple rectangles, with one clipped at the Old Trails viewport edge. No changed pixel may lie outside the reported rectangles during a local restore.

Each visible canvas is compared byte for byte with an unclipped repaint and again with the clean surface discarded and a new call to the normal presentation path. The probe flips one channel in a detached copy to verify detection. These browser checks require zero mismatches across the entire RGBA image. Both builds must agree on frame hashes, selections, revisions, camera poses and restoration rectangles.
