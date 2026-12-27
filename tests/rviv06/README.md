# RVIV-06 · Decoration commits and parcel yards

This checkpoint covers finding 11 of Operation Royal Velocity IV. It follows the complete local RVIV-05 checkpoint. The editor remains an offline HTML file.

## Try the change

Open the Add menu, select Decorations, search for Bench and place one. Hold Shift while clicking several spots inside and outside parcels. Press R before another placement to rotate it. Press Escape, then Undo and Redo. The bench should follow its owner and the latest accepted edit should be reversible as a single transaction.

## Boundaries

The engine obtains the UTF-8 length, value count, maximum depth and charged work directly from the normal canonical writer. A host-private weak map keys these numbers by immutable canonical canvas. During review the envelope writer can measure the canvas slot as a null placeholder, replace its four bytes and one node with the known figures, then check combined bounds. The canvas starts one level below the envelope. Its opening brace with the canvas key and the placeholder have the same one-token charge. The writer charges one visit and two units for that token. The cached subtree charge therefore deducts three units. The work meter remains identical for the tested cases.

No cache key crosses from a review to a committed instance until the host has parsed the submitted text again, checked world and appearance constraints and matched the canonical bytes exactly. Clearing appearance, first use and a changed identity fall back to the normal writer when no measurement exists. Independent saves, archive decoding, schema, history storage and limits are unchanged. The review shares its already frozen render plan. No proof from a caller is accepted.

The placement tool passes a one-use eligibility test through the existing private synchronous review path. The current view, input text, operation, revision, single expected scope and absence of physical effects must match. Explicit public previews still render. Placement still checks that the review is current before applying. A direct placement drops the old motion images on the first accepted paint because a regular draft would have discarded their crop. This avoids changing pixel sampling on a compact camera. Undo, Redo, non-placement appearance changes and review refusals retain their normal paths.

The existing yard survey compares complete plan, project, evaluated obstacles, forest key and relevant appearance. Its retained rows are separate from saved rows. The order in which props, fences, access paths, trees and neighboring reservations are considered matters. The detached surface experiment is deliberately confined to the test suite. A repeated identical frame is useful for checking pixels but conveys no speed guarantee for a changed yard. No extra offscreen editor buffer was added.

## Reproduction

Use Node 24.24.0 with its bundled Acorn, Playwright and installed Firefox and Chromium. Use the offline RVIV-05 HTML for REF. CHROMIUM can specify a custom executable. Run the scored commands sequentially on a quiet host. The source pack includes the verified Small seed 42 fixture, the audit Aurelis map and the audit Crownreach Max map. Browser state and timings use different rows. The three build pins in the tests correspond to RVIV-05, engine-only and delivered RVIV-06.

```sh
set -eu
npm run build:preview
npm run verify:preview
APP="$PWD/artifacts/preview/MappoStudio-RVIV-06.html"
S=tests/rviv06
for side in A B B A; do
  f=$REF
  if [ "$side" = B ]; then f=$APP; fi
  node --expose-internals "$S/host.cjs" "$f" "$side" score 10
done
for side in A B; do
  f=$REF
  if [ "$side" = B ]; then f=$APP; fi
  node --expose-internals "$S/guards.cjs" "$f" "$side"
  node --expose-internals "$S/survey.cjs" "$f" "$side"
  node --expose-internals "$S/host.cjs" "$f" "$side" trace 10
  node --expose-internals --expose-gc "$S/host.cjs" "$f" "$side" memory 10
  for b in firefox chromium; do
    node "$S/browser.cjs" "$f" "$side" "$b" pixels 2
    node --expose-internals "$S/paint.cjs" "$f" "$side" "$b" 10
  done
done
```

Use a fresh extraction of Source for the engine-only control. In that disposable copy run the following commands with a separate output location for ENGINE. The marker stays RVIV-06. The engine-only build has a separate pin and receipt. Use it only for measurement.

```sh
git apply --reverse ../Evidence/placement.patch
npm run build:preview
cmp artifacts/preview/receipt.json ../Evidence/engine-receipt.json
cp artifacts/preview/MappoStudio-RVIV-06.html "$ENGINE"
```

Back in the original extracted source, run each browser in the two opposite orders. Keep the instrumentation modes out of these timings.

```sh
for b in firefox chromium; do
  for side in H B A A B H; do
    case "$side" in
      A) f=$REF ;;
      H) f=$ENGINE ;;
      B) f=$APP ;;
    esac
    node "$S/browser.cjs" "$f" "$side" "$b" score 10
  done
done
```

The separate underlying native graph can be built with `node scripts/development/native-playable.mjs` followed by `npm run verify`. The ordinary native prebuild inventory command references velocity-catalog.mjs from the full repository. That inventory script was absent from the supplied local checkpoint. The direct preview build and its verifier use the maintained source graph and do not depend on that inventory script. The raw drivers in Evidence document the original scratch layout. The commands here are for the extracted Source directory.

## Rollback

Use the patches only against this exact checkpoint in an isolated copy. Run git apply with --check --reverse first. The placement patch covers the direct review and camera changes. The engine patch covers the two engine owners, immutable inventory and compiler pins. Each can be reversed independently. After a selective reversal recompute the relevant source and output pins before qualification. Reversing RVIV-06.patch restores the complete RVIV-05 checkpoint including its selector and tests. The cumulative from-head.patch includes earlier local work and is separate from the incremental patch.
