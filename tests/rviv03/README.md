# RVIV-03 · Reuse unchanged artwork on label replay

A trusted Undo or Redo on Small originally regenerated and copied the entire clean artwork even when the raw pixels were identical. A forward label edit already knew when a name could change scenery. The history UI now checks this after Engine F accepts the new revision. Only the call to present that revision may reuse the existing clean surface. The UI continues to rebuild selection, history state and displaced labels, including their leaders.

## Eligibility

The editor must have the same session, consecutive revisions, the same world properties, relation and allocation references, and the same ordered entity references except for one building. All of that building's fields except payload, and all payload fields except label, must match by identity or exact primitive value. These are accepted immutable records with enumerable data fields. A change in membership, order, geometry, dimensions, identity, custom fields or any other payload property fails the comparison. This protects the inputs to the deterministic render plan. The existing scenery classification must agree, including household props and road finishes.

The existing surface test independently checks the unfiltered accepted plans, world, project, artwork, palette, appearance, scatter, matching, camera, viewport, pixel scale, detail settings, lighting and render state. Drafts, movement, incompatible layers, unavailable surfaces and ambiguous selections keep their existing fallback. The transient indication is cleared in a finally block before notification. No new canvas, retained history snapshot, per-entry cache, persistence change or alternative validation route is involved. The normal surface storage is four logical bytes per backing pixel, subject to the existing 8,388,608-pixel limit. This describes RGBA storage and excludes implementation-specific browser and GPU overhead.

A completed camera restore can use a different raster path from a fresh edit. A clean image captured by that restore may serve feedback at its current revision. The next label revision takes the ordinary render path. A later replay with unchanged dependencies is eligible again.

## Fractional dimensions

An editor canvas can round its backing dimensions up when the CSS width or height times device scale ends in a fraction. The final row or column could then accumulate translucent pixels over multiple distinct frames. On a clean capture miss the renderer initializes only those rounded edges with the existing opaque terrain background. The full artwork and feedback must then match a fresh redraw down to the last device pixel. Integer-aligned dimensions skip that work.

## Reproduction

Use Node 24.24.0 with Playwright and a local Firefox and Chromium installation. REF names the trusted RVIV-02 HTML. Set CHROMIUM when using a custom executable. From the source root run the following commands.

```sh
set -eu
npm run build:preview
npm run verify:preview
APP="$PWD/artifacts/preview/MappoStudio-RVIV-03.html"
S=tests/rviv03
node "$S/guards.cjs" "$APP"
for browser in firefox chromium
do
  node "$S/trace.cjs" "$REF" "$browser" A
  node "$S/trace.cjs" "$APP" "$browser" B
  node "$S/trace.cjs" "$APP" "$browser" matrix
  node "$S/pixels.cjs" "$REF" "$APP" "$browser"
  node "$S/controls.cjs" "$APP" "$browser" labels
  node "$S/controls.cjs" "$APP" "$browser" reload
done
node "$S/controls.cjs" "$APP" firefox handoff
for first in A B
do
  for browser in firefox chromium
  do
    for map in Small Westmarch Fernford
    do
      node "$S/timing.cjs" "$REF" "$APP" "$browser" "$first" "$map"
    done
  done
done
```

The trace counts visible-canvas copies into the clean surface, excluding tile captures. The matrix forces a full redraw via physical and artistic mode changes. Context loss uses synthetic notifications and separate lost-context guards. The isolated guard test checks the emitted source text before substituting boundary collaborators to count calls. Timings run separately with real button clicks, one warm-up and ten measurements per side, direction and run. The handler and second frame are separate measurements. Use the two sets of medians independently. The fixed Westmarch archive is the cross-build pixel control. New generated worlds may have different IDs.

For rollback reverse only the RVIV-03 patch against this exact checkpoint. Rebuild RVIV-02 from source. Preserve all earlier local work. Hosted qualification remains pending authorization.
