# RCO-02 · Direct offline pilot

**Use RRS-05 for actual editing.** The private pilot is a native preview with a ground calculation available to tests. It has no completed decoration controls. Do not use it to edit production saves or distribute it as a playable build.

The new source module owns the automatic value for a given parcel ID, row index, decoration kind and integer map setting. Its resolver also accepts an optional per-item value. Omit that fifth argument to restore Auto. Zero is a manual setting. Editing the module and rebuilding is sufficient for the private entry. RRS-05 keeps its original history until cutover.

## Build and verify

From the project root or extracted Source folder, use Node 24.24.0, npm, Git and Python 3.12 with LF files. The isolated compiler uses Acorn 8.19.0 shipped inside this Node build through the explicit build-only flag. No network installation is required for the private build. This pilot toolchain is narrower than the ordinary preview's supported Node range.

```sh
npm run build:rco
npm run verify:rco
```

The private artifact and receipt go to artifacts/consolidation. Verification runs a fresh compiler and compares the entire file and receipt. Obtain the expected digest independently from the checkpoint. A stale receipt alone is sufficient to fail verification.

The outer task checks the protected pre-F rollback and all 57 Engine F identities through the ordinary inventory. It creates a temporary tree limited to JavaScript sources, the F manifest, the direct compiler and the shared assembler. The child process can read only that tree. It has no generated input files, historical transforms, rollback HTML, test outputs, network dependency or write permission. The outer task writes the result only after compilation succeeds. The receipt records the actual graph, input identities and DFS back edges.

The original preview still uses its own entry and unchanged startup sequence. Both builds reuse the native dependency visit and final template fill. The native files retain a single scope and their original order, including 35 existing back edges. The compiler checks their named imports and rejects duplicate top-level bindings. A new module has a private function scope. Only static named imports, including aliases, and named function, class or immutable declarations are supported. Dynamic imports, circular pilot imports and mutable exports fail. Keep side effects in the entry. This small packager is specific to the pilot.

## Replay the checks

Use the test environment described in [the reference guide](../rco01/README.md), including @napi-rs/canvas 0.1.100 and Playwright 1.62.0 with Firefox and Chromium. The native compiler needs neither of them. On Linux the browser scripts honor PLAYWRIGHT_BROWSERS_PATH, FIREFOX and CHROMIUM. Supply fresh report paths. The following commands assume the private build above has passed. Only run trusted local editor files.

```sh
set -eu
E=../pilot-replay
mkdir "$E"
T=tests/rco02
C=artifacts/consolidation/MappoStudio-RCO-02-private.html
H=a4db9a2bc3d136da9bda8ac6e2906be7944823f0a1b667eb71e9fb30cf512021
npm run test:rco -- "$E/controls.json"
npm run build:history
npm run verify:history
npm run test:rrs -- integrity
node scripts/development/native-playable.mjs
node scripts/development/native-playable.mjs --verify
node --expose-internals "$T/reference.cjs" artifacts/rrs/MappoStudio-RRS-05.html "$E/reference.json"
for engine in firefox chromium
do
  python3 -Bu "$T/browser.py" "$engine" "$C" "$H" "$E/reference.json" "$E/$engine.json"
done
cp artifacts/consolidation/receipt.json "$E/"
```

For an independent second build start from a separate clean source copy in ../Source-B and repeat the private build, verification and two RRS build commands there. Compare the private bytes and receipts in both trees. The freeze test compares all historical stages and the final preview.

```sh
cmp "$C" "../Source-B/$C"
cmp artifacts/consolidation/receipt.json ../Source-B/artifacts/consolidation/receipt.json
node tests/rco01/freeze.cjs artifacts/rrs ../Source-B/artifacts/rrs "$E/frozen.json"
python3 -B "$T/check_evidence.py" "$E"
```

For a quick consistency check on the supplied results run `python3 -B tests/rco02/check_evidence.py ../Evidence` from Source. This rechecks archived results against the files in the project. Fresh behavioral evidence requires the full commands above.

## Interpretation

- The model comparison opens the fixed Ground Detail fixture with RRS-05. Every one of 214 items is evaluated at all 101 levels. Two additional UTF-16 keys cover a zero index and composed and decomposed Unicode. Both browsers check the full matrix, explicit zero, manual 73 and restored Auto in the actual compiled pilot.
- The reference adapter uses the original card handlers with small DOM and commit doubles. It compares their values and labels with the source resolver. It draws each eligible item through the RRS-05 renderer twice, first with the normal row and then with the module's resolved percentage. The test checks raw RGBA equality and visible positive controls. A separate comparison checks the arguments of the later activity brush. This is focused evidence for the calculation. The candidate's complete card and drawing integration is still pending.
- Browser checks require a single running classic script and editor mount, no external requests, a real Placement preview and both terrain and regional results from the Studio worker. Mappo Ground is a later worker. It remains covered in the restored reference by RCO-01.
- The isolated controls remove the module, break bindings and dependencies, corrupt the output and stale its receipt. A successful source-only edit with identical private names in two modules changes a live result from 31% to 32%. Restoring source must restore every output byte. The modified copy is deleted.
- This local checkpoint preserves the development branch base and RCO-01 additions. It provides no approval for GitHub activity or for the next phase.
