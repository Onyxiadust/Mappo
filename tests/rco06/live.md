# RCO-06 offline camera checks

Use a trusted independently verified RRS-05 comparison file and a fresh build from maintained source. The test reads both and serves neither over a network. Use Python 3, Playwright with Chromium and Firefox, and Pillow for the shared RCO-05 helpers. Set `CHROMIUM` or `FIREFOX` if using a compatible non-default executable.

From the repository root, set `REF` and `CANDIDATE` to the HTML paths. Set `CANDIDATE_SHA` to the independently verified build digest. Set `OUT` to an empty report directory outside the source tree.

```bash
REFERENCE_SHA=f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a
for engine in chromium firefox
do
  python3 tests/rco06/live.py "$engine" "$REF" "$REFERENCE_SHA" "$OUT/live-reference-$engine.json" || exit 1
  python3 tests/rco06/live.py "$engine" "$CANDIDATE" "$CANDIDATE_SHA" "$OUT/live-$engine.json" \
    --reference "$OUT/live-reference-$engine.json" --reference-html "$REF" || exit 1
done
```

## What the checks cover

Each run uses fresh offline browser contexts with service workers blocked. It checks input bytes, the loaded inline script digest, mounts, page errors, network requests and unchanged files. Chromium also checks the navigation response bytes. Use a matching engine and version for each comparison. The test refuses to overwrite reports.

- **Actual editor.** Two contexts open unmodified HTML from disk. One allows real dedicated workers. The other refuses the named ground worker constructor. Both open Wayfarers, change coverage, undo and drag. They must agree on saved camera coordinates and raw canvas pixels after each step.
- **Worker lifecycle.** An initialization script observes Blob URL revocation, geometry transfers, job keys, trusted reply packets and tile cache insertions. It holds the first completed batch until Old Trails has queued replacement work. Old rows must stay out and new rows must enter. The test invokes the actual 30-second idle callback early, then replays a retired port callback while a new port is busy. A synthetic error exercises cancellation and cleanup. Navigation must keep working without repeated worker creation.
- **Navigation.** The test reopens Old Trails, reverses pans, steps zoom in and out, reverses trusted wheel inputs, resizes the viewport and cycles display modes. The wheel sequence uses the browser's reduced-motion setting. This fixes each endpoint because the regular navigator drops unfinished easing when direction changes. The test checks overlay removal at rest, live camera layer creation in Firefox, and unchanged world state. JSON records the saved camera and raw RGBA SHA-256 of each settled canvas. Comparison is exact at each named step, including the first view and the post-undo view independently.
- **Full rendering.** A separate disposable copy contains a test-only startup hook. It compares cold, offset and returned camera images to the corresponding crops from a fresh full native render using identical scene, padding and raster dimensions at pixel ratios 1, 1.5 and 2. It requires one capture and two cache hits per case. A separate check delays browser animation callbacks beyond the quiet deadline, verifying motion followed by a single restore with one yielded frame.

Worker scheduling can affect job counts, so the test validates every response and each admission rule within a run. The two builds must agree on lifecycle outcomes, late-frame ordering, input sequences, saved coordinates and fresh renders. These are correctness checks. They establish no performance threshold or GPU qualification.

## Comparing warm and cold Old Trails views

The report lists every raw mismatch under `differences`. The 21 live and four blocked-worker frames use exact RGBA SHA-256 comparisons. Four specific live views also have independent checks because prior camera positions and backing dimensions can affect their pixels.

**Wheel reversal.** Both builds must save the original camera (306, 151, 10) and the exact same endpoint (306, 151, 10.000000000000002). This one-step floating-point difference used to trigger a fresh raster. The candidate must restore the exact original artwork. Its `wheelBack` frame must equal both editors' reopened, pre-wheel and final reversal frames and an independent full native paint at the original zoom. The `roundoff` entry keeps the historical endpoint hash and the complete evidence for the return.

**Resize and display changes.** Three additional views test the terrain renderer.

| View | Historical reconstruction | Required candidate pixels |
| --- | --- | --- |
| `small` | At 980 × 657 and camera (283.4, 164, 10), render with compact margins of 64 and 48 pixels. | Match a cold camera and a fresh full paint with the normal 123 and 83 pixel margins. |
| `hybrid`, `physical` | At 1432 × 917 and camera (306, 151, 10), carry the terrain shadow cache from padded Artistic artwork through both display changes. | Match a cold camera and a fresh full paint using each mode's own backing size. Switching from padded artwork must also produce those same pixels. |

For these views the command opens independent, disposable copies of **both** verified files. It calls the native renderer directly with a fresh terrain shadow cache for each full paint. Both files must produce identical fresh paints and identical cold-camera results. The historical editor's warm pixels must match the historical reconstruction exactly. Every candidate pixel must match both cold RRS-05 and the independent fresh result. The `nativeChecks` entries retain all five digests and dimensions. Differences anywhere else fail immediately. There is no pixel tolerance or percentage threshold.
