# RVIV-12 · Local Studio edits

Build the [offline preview](../rco08/README.md) from the current source. This batch changes only derived placement work while Studio evaluates a settlement outline, forest, lake or river edit. The native Engine F graph and Schema 12 are unchanged.

## What can be reused

A tree's paint-mask test answers one question. Does a circle at these exact coordinates and radius fit inside this outline? The answer depends on the complete ring and the circle alone. The approved local-edit implementation owns one temporary map per request and lends it to the scatter evaluator during each synchronous step. A generator restores the prior context before a yield, a return or an exception. Closing a generator clears its scratch space.

The mask must be one validated paint operation on a grove with one polygon, at least 32 outside edges and no holes. The existing grid slot is only an address. A source key alone cannot prove identity. Compare the entire serialized shape and the actual x, y and radius. Recalculate the original check on any mismatch. Retry points, other brush shapes and short outlines continue through the original exact routines. A hit pays the original work charge. If that charge could exhaust the meter, execute the precise original sequence so the error and spent work agree. The existing candidate ceiling bounds the slot count. No final instance, document, preview, permission, acceptance or rejection is retained.

All dependencies beyond the mask are evaluated on each pass. This includes protected relations and their endpoints, world transforms, access paths, bridge decks and carriers, obstacle clearance, terrain rims, cell priority, suppression and retry spacing. Seed, size and mix changes produce new candidate values. Water graph changes and multi-region ownership remain on the full path. Nothing predicts that a distant road or a neighboring district is unchanged.

## Reproduction

Use the packaged trusted fixtures with Node 24.24.0 and Playwright 1.62.1 on Linux. Set CHROMIUM to the local Chromium executable. Run from a fresh extraction outside Git. The first command checks the file manifest, rebuilds both revisions and compares receipts. Keep the timing run separate from browser checks and profiling.

```sh
bash Evidence/tools/reconstruct.sh
cd lab
source env.sh
cp ../Evidence/raw/{fixtures,search,crossings} raw/
node --expose-internals "$D/trace.cjs" "$A" A >raw/traceA
node --expose-internals "$D/predict.cjs" "$A" >raw/predicted
bash tools/timing.sh
bash tools/qa.sh
python3 -B tools/results.py
bash tools/export.sh B
```

The stored drafts preserve generated identities. The earlier fixtures come from RVIV-11. The find and crossings scripts record how the additional paired river maps were made. A fresh generation allocates new IDs. The river stress case intentionally verifies the existing work-exhaustion response on the original dense fixture. It also requires a successful bridge refit on the companion map.

The timing harness fixes the clock for the town save. The browser worker runs unmodified and compares all archive bytes except that timestamp on the town operation. For each browser it compares the complete returned image, worker stages, generated counts and edited content. Separate instrumentation verifies hits against the original full circle routine with an independent meter. The regression test fails on an incorrect mask decision, incorrect charge, missing hit, scope leak or stale reuse. Check the raw observations before drawing conclusions from small timing changes.
