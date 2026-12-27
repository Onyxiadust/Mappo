# RVIV-14 · PNG export

The current preview uses the landscape export module to keep a single finished PNG and the visible canvas paired only while their dialog is open. Repeating Preview with the same accepted view and output settings does no drawing or encoding. No image is retained for a future dialog. Width, height and extent edits invalidate the previous output. The callback checks its ticket and accepted view, dimensions, area and both runtime ground settings. Accepted style, lighting and layer content come from a single immutable export scene with fixed maximum quality. The source viewport is captured once when the modal opens. Editor marks, warning overlays and motion previews are excluded.

## Edge tiles

The full-size PNG ground pass uses its existing exact pixel grid. For magnified or 1:1 edge tiles, the sampler skips rows and columns outside the visible crop, with an extra six samples on each side beyond the padded grid. Marks are culled one metre from the viewport and jitter at most 0.24 metres. Six samples span at least three metres. No sample positions, visible geometry, interpolation or draw order change. Partial tiles never enter the shared tile cache. Reduced-scale tiles use the full sampler. Navigation, worker tasks and ordinary editor draws use the full domain. No export worker, new persistent buffers or changes to the PNG encoder.

## Run the focused tests

Use Node 24.24.0, Playwright 1.62.1, @napi-rs/canvas 0.1.100 and the matching headless browsers. See the [build guide](../rco08/README.md) for build and verification. From the source root, export CHROMIUM with the path to the Chromium executable. Set PREVIOUS to a separate verified RVIV-13B source tree with its built preview and receipt.

```sh
set -eu
D=tests/rviv14
A="$PREVIOUS/artifacts/preview/MappoStudio-RVIV-13B.html"
B="$PWD/artifacts/preview/MappoStudio-RVIV-14.html"
for engine in firefox chromium;do
  node "$D/measure.cjs" "$A" "$engine" A
  node "$D/measure.cjs" "$B" "$engine" B
done
node "$D/edges.cjs" "$PREVIOUS"
for engine in firefox chromium;do
  for suite in pixels lifecycle;do
    node "$D/$suite.cjs" "$A" "$engine" A
    node "$D/$suite.cjs" "$B" "$engine" B
  done
  node --expose-internals "$D/controls.cjs" "$B" "$engine" labels
done
```

The default 1920 × 1080 benchmark opens High Pass, Old Trails, Small seed 42 and Aurelis. For each map, the first open and repeat pair warms the browser. Ten subsequent pairs are scored. The open interval begins before the export button click and ends when Download PNG is enabled, including scene preparation, full drawing and asynchronous encoding. The repeat interval starts with Preview and uses the same endpoint. Both use a pre-installed observer and a synchronous check so an already-ready result does not wait an extra frame. The close interval includes delivery of the close event. Browser file dialogs, physical display and disk writes are outside these intervals.

The diagnostic profile is separate from timing. It records inclusive timestamps inside an ephemeral copy of the HTML. The lifecycle probe observes boolean ownership flags in another disposable copy to avoid retaining scene references. It covers late callbacks, invalid dimensions, errors, closing repeatedly, replacement and recovery. Pixel tests run on the pinned files. For each downloaded file they verify its PNG dimensions, decode the image, compare every RGBA byte with the canvas and compare hashes with the previous build. The edge probe checks successive crops, subpixel offsets and zoom changes with no application state. Label tests replay the RFX-02 suite on the current preview. The two browser suites run offline.

## Large export isolation

Keep full 4K pixel comparisons in separate processes, one at a time. Each diagnostic read of a 3840 × 2160 RGBA canvas requires about 31.6 MiB in addition to normal rendering and decoding. The bundled QA runner serializes them. The large.cjs check runs ten ordinary 4K downloads in a fresh Linux Chromium process, reads only the files and compares their bytes with the prior verified image. It records host memory availability and the system out-of-memory counter. This is a host diagnostic, not an application heap measurement. Pass the prior 4K file digest as the last argument. For the manual height label case, append labels to the pixels.cjs command.
