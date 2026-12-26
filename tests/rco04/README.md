# RCO-04 · Decorations from source

This local build is an isolated development milestone. RRS-05 remains the playable editor. The private build lacks later save fields and must never be used as a general save editor. No production engine, save format, rollback, historical builder or release command has been changed.

## How to edit

The direct entry still mounts one offline script. Edit the functions in `src/consolidation/decorations/`. The source profile selects 205 declarations and initializers from 88 modules at ten lexical owners. Fourteen bindings are local to the existing Studio and editor factories. The linker resolves named source imports, including shared elevation declarations, before emitting the script. The virtual imports `mappo:native` and `mappo:context` denote native declarations and the live enclosing factory respectively. These are static inputs to the project linker. A browser ES module loader cannot resolve them independently.

The original profile remains independently reproducible. The new profile selects a single active declaration at each position. The regular map pointer listener uses two arguments. The bridge capture listener uses three and retains its own native implementation. The roof pass follows scatter in the decoration renderer so roofs cover objects correctly. The profile digest protects selection and order. Changing an existing function body requires no profile edit.

- The catalog module for each family owns variants and sizes. Keep semantic tags, physical site rules, companions and explicit modes in catalog/tags.js. Check the menu, validation, artwork and saved identifiers together. The ownership test indexes all 168 current identifiers, including the nine later entries that still belong to landscape builders.
- placement/survey.js owns traversal. Load saved rows, reserve their geometry, evaluate parcels in planting, boundary and detail order, then evaluate independent placements. The free pass in placement/public-space.js runs fields, woodland edges, public squares and banks, street furniture, then wilderness. All passes share the same evolving spatial index, occupancy tests and row budget. Preserve iteration, orientation and keyed random calls.
- model/frame.js builds the actual row lists from each live snapshot. It caches generated rows only across compatible snapshots. The original saved rows remain authoritative, including a saved empty yard. The spatial survey never replaces explicitly erased free decorations. Keep the zero density early return and the original unset-density behavior distinct.
- The budget is the existing schema maximum of 9,216 free rows. RDA-12J inserted shoreline lines without checking the remaining budget. In the full fixture its result was 9,237. The private source follows the active RRS-05 limit, as shown by the full and one-slot-left cases. The test also requires unchanged unconstrained RDA-12J output.
- The ordinary compiler stages native and module sources and their manifests with read-only access. The protected pre-F rollback is verified before staging. A missing provider, unresolved import, changed engine file or incorrect selection must fail. The former 25 nested builders, eight recovered rulesets and RV4-02 cache builder are now comparison inputs only for this profile.

## Rebuild and test

Use Linux, Node 24.24.0 with its bundled Acorn 8.19.0, Git, Python 3.12 with assertions, @napi-rs/canvas 0.1.100, Pillow 13.0.0, Playwright 1.62.0 and its Chromium and Firefox browsers. See ../rco01/README.md for dependency setup. The browser drivers accept CHROMIUM and FIREFOX executable overrides. The in-memory comparisons execute trusted editor code. Browser checks open unmodified, hash-checked HTML.

Run these commands from a clean project root. Make a second independent copy at ../Source-B before creating any outputs. Use new evidence paths for each run.

```sh
set -eu
E="$(mktemp -d)"
D=artifacts/rrs
P=artifacts/consolidation-decorations
C=$P/MappoStudio-RCO-04-private.html
H=6a148f96f3368508889d08913758fd00c111c3c8a1891d4b75984ad2be02c3aa
J=$D/MappoStudio-RDA-12J.html
L=8c31d6f09366200c47fb395a951cbae4b79e11e69c7ee805dc0d149728d47bb0
T=tests/rco04
for path in . ../Source-B
do
  (cd "$path"
   npm run build:rco04
   npm run verify:rco04
   echo "$H  $C" | sha256sum -c -
   npm run build:rco03
   npm run verify:rco03
   npm run build:rco
   npm run verify:rco
   node scripts/development/native-playable.mjs
   node scripts/development/native-playable.mjs --verify
   npm run build:history
   npm run verify:history
   npm run test:rrs -- integrity)
done
cmp "$C" "../Source-B/$C"
cmp "$P/receipt.json" "../Source-B/$P/receipt.json"
cp "$P/receipt.json" "$E/"
node tests/rco01/freeze.cjs "$D" "../Source-B/$D" "$E/frozen.json"
for test in structure capacity draws stages compare
do
  node --expose-internals --expose-gc "$T/$test.cjs" "$D" "$C" "$H" "$E/$test.json"
done
node --expose-internals "$T/ownership.cjs" "$C" "$H" "$E/compare.json" "$E/ownership.json"
python3 -Bu "$T/controls.py" "$D" "$E/controls.json"
for engine in firefox chromium
do
  python3 -Bu "$T/browser.py" "$engine" "$J" "$L" "$E/history-$engine.json"
  python3 -Bu "$T/browser.py" "$engine" "$C" "$H" "$E/direct-$engine.json"
  python3 -B "$T/browser_compare.py" "$E/history-$engine.json" "$E/direct-$engine.json" "$H" "$E/paired-$engine.json"
  python3 -Bu tests/rco03/browser.py "$engine" "$J" "$L" "$E/workers-history-$engine.json"
  python3 -Bu tests/rco03/browser.py "$engine" "$C" "$H" "$E/workers-direct-$engine.json"
done
python3 -Bu "$T/tiles.py" "$C" "$H" "$E/direct-firefox.json" "$E/tiles.json"
python3 -B "$T/check_evidence.py" "$E"
```

To inspect the supplied evidence from an extracted Source folder, run `python3 -B tests/rco04/check_evidence.py ../Evidence`. That command validates recorded data against source and decodes the thumbnails. The procedure above reruns the software independently.

## Scope

The whole-editor browser comparison uses RDA-12J. All 159 active menu entries have matching thumbnails per browser. The original 2,477 ordered statements include 2,475 with identical syntax after resolving the example, painter bodies and Studio controls. Compare the generated cache against RV4-02 separately. Check the new placement traversal using focused stage fixtures, ordered draws, live geometry and row comparisons.

All 10,482 ordered rows across 22 scenes agree with RDA-12J. Ten examples open directly. For twelve examples that include later fields, the tests first require the same refusal from both older readers, then feed the unchanged scene from the restored reader to both placement engines. All 5,320 parcel rows and the shared free-placement subset also agree with RRS-05. The later independent landscape is different on 20 maps. RCO-05 owns nine additional IDs, eighteen updated rules and later rendering, placement and save fields. The existing Chromium slope-reopen issue in the later renderer remains recorded for RCO-06. This milestone makes no performance, complete save compatibility, hosted qualification or cutover claim.
