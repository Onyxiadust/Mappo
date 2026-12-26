# Batch 05 · Enforce settlement occupancy and map bounds

The editor checks the finished proposal during preview and application. A settlement that had an eligible home must keep at least one owned, access-required building with positive footprint overlap. The check follows district ownership. A shared edge is legal between towns, and touching a boundary alone does not make a home count. Existing empty outlines remain editable. Opening and saving an imported town does not add buildings or remove its outline.

Studio checks the proposed assignment changes and the new shape on a private draft. It compares the result with the original town and any donors. Forest, town and lake edits use the dimensions of the generation recipe. Generation also checks forest sites and decoration centers. These bounds apply to Studio worlds, leaving the open editor free to work outside an earlier generation rectangle.

## Reproduce

Build with Node 24.24.0 from the project root or extracted Source folder. Browser tests use Playwright and its Firefox and Chromium installations. CHROMIUM can specify a local executable.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-05.html
pin=$(node -p "require('./tests/batch05/reference.json').sha256")
node --expose-internals tests/batch05/ownership.cjs "$app" "$pin"
for scenario in towns lake
do
  node --expose-internals tests/batch05/bounds.cjs "$app" "$pin" "$scenario"
done
for engine in firefox chromium
do
  node --expose-internals tests/batch05/browser.cjs "$app" "$pin" "$engine"
done
```

- GEO-01 and GEO-02 use the seed 17 small town with eight functional buildings. The checks cover a 100 m translation, reshape, 0.1× resize, half-turn, last occupant, joint relocation, transfers, replacements, history and reopen.
- GEO-03 checks creation, movement, reshape, separate towns and a legal shared edge.
- GEN-05 and GEN-06 use the 1,200 × 960 m default world. They reject x = 630 and y = 595, retry Town 2 at 70%, test a two-way change of membership, and inspect saved maps at the exact edges.
- GEN-19 compares the Plateaus size control and a direct edit at x = 395. A vertex at x = 360 survives the full handoff.
