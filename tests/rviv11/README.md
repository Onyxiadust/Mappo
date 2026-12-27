# RVIV-11 · Settlement regeneration

Open the [preview guide](../rco08/README.md) to build the standalone editor. Use the supplied evidence package to reproduce paired tests. No new preset, saved property, permission or version is required.

## Changes

During a local rebuild, street-parcels.js keeps a single ordered list of lots intersecting a window around the current footprint. If a footprint extends beyond any side, the list is rebuilt from the row. Appended lots are considered before every query. Inclusive bounds retain touching edges. Reverse contact order, entrance checks, later expansion sets and custom occupancy remain intact. The 24 m margin determines when the list is reused. It never limits placement.

The admission profile also identified repeated tree placement inside long painted outlines. The shared scatter.js path applies to one paint operation with a single polygon, no holes and at least 32 edges. After the original point classification, an outside center cannot fit. For an interior center, only edge boxes that touch its padded square can be closer than its radius. Every other edge keeps its one-unit work charge. The extra 0.0000001 m margin covers binary64 rounding of the clamped segment projection at the supported coordinate scale. Borderline distances use the original function and strict comparison. A failed containment still pays for all remaining edges. Brush strokes, multi-operation masks, cutouts and multipart polygons use the ordinary routine. There is no cache across calls.

## Verification

Use Node 24.24.0, Playwright 1.62.1, Firefox and Chromium. Run these from the extracted package root with Bash. Adjust CHROMIUM for your machine. The reconstruction uses a new directory and verifies the hashes before applying the reverse patch to a separate copy.

```sh
bash Evidence/tools/reconstruct.sh
cd lab
source env.sh
cp ../Evidence/raw/fixtures raw/
for side in A B; do
  node --expose-internals "$D/trace.cjs" "${!side}" "$side" > "raw/trace$side"
  node --expose-internals "$D/profile.cjs" "${!side}" "$side" > "raw/cpu$side"
done
bash tools/timing.sh
bash tools/lots.sh
bash tools/qa.sh
python3 -B tools/results.py
bash tools/export.sh B
```

The three stored fixtures are trusted Studio drafts generated from RVIV-10. Use the included bytes for an exact replay. Generating new inputs with fixtures.cjs creates fresh world IDs. Instrumentation runs in memory against the pinned compiler output. The shipped editor contains no test hooks. The timing probe compares complete generator execution with the 50 to 87 percent interval, excluding map setup, worker transfer and drawing. The separate lots probe captures the arguments at the actual parcel call and times only the original function using those arguments.

Require a lower median for the fitting interval and for complete regeneration on the affected case. Inspect raw order and any variance. Stop on an ordered candidate difference, missing home, changed road, altered meter, unexpected exception, archive difference or same-browser pixel change. Keep the prior and candidate receipts together with the incremental patch.
