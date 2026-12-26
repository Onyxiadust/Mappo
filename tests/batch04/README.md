# Batch 04 · Keep forests editable through Studio handoff

Studio validates an internal draft without consuming its forest sources. A changed outline is evaluated on a private copy so Undo can restore its parent. Water, road and settlement edits keep the forest masks available. Use world installs ordinary editable plants. The preview and the editor use the same planting rules and seed, including the mixed rock reservations.

New Studio worlds and public landscape previews use 70% decoration density and 75% ground coverage by default. Reset retains the settings used at installation for the current session. Saved documents and portable preset formats are unchanged. A fresh preview of an older recipe without scenery fields uses defaults. Repeat the reset check when Batch 09 addresses recipes.

## Run the checks

Use Node 24.24.0. The sequence and Plateaus cases use @napi-rs/canvas 0.1.100. Browser cases use Playwright with Firefox and Chromium installed. Set CHROMIUM for an alternative Chromium executable. Run from the project root with the test dependencies available on the Node module path.

```sh
set -eu
npm run build:preview
npm run verify:preview
app=artifacts/preview/MappoStudio-BATCH-04.html
pin=$(node -p "require('./tests/batch04/reference.json').sha256")
for caseName in water sequence plateaus
do
  node --expose-internals tests/batch04/world.cjs "$app" "$pin" "$caseName"
done
for engine in firefox chromium
do
  node --expose-internals tests/batch04/browser.cjs "$app" "$pin" "$engine"
done
```

- GEN-01 exercises all default lakes and rivers separately and repeats with 0%, 1% and 75% wild cover.
- GEN-02 checks Sand and settlement changes separately and in sequence, then density, vertex movement, installation and reopen. The browser checks Undo before Use world.
- GEN-03 and GEN-04 compare the actual preview planting with the installed map, expand the shoreline, preserve an authored oak with a dry center, and reject an out-of-bounds lake.
- GEN-07 expands w2nd and compares the full set of plant kinds, positions and transforms with the editor and reopened archive.
- GEN-21 compares Plateaus with public preview and reset. A second browser run exercises 35% decoration density, 60% ground coverage and 65% ground detail. The optional final argument edits or reset selects one browser scenario. Comparisons exclude generated identifiers.
