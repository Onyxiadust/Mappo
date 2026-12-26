# RCO-01 · Reference and comparison tests

These tests are separate from the historical build, application, engine manifest and the existing restoration runner. Run commands from the repository root or the extracted Source directory. Use only trusted, locally built app inputs. The comparator executes the supplied editor code. It reads the two explicit files once, checks their identities before running them and rechecks the bytes at the end. Pass an expected digest from the independent build receipt. Never derive that expectation from a suspect candidate.

## Reproduce the starting point

Use the maintained root at development commit `09bf4802d06791925ef13eab1246653d3fbb6b73` and the local tests in this directory. The handoff contains the 533 verified project files used for this replay, plus the added local work. It is a source subset for preview and test reproduction. The full Git repository remains authoritative for general CI.

The verified toolchain used Node 24.24.0, Git 2.56.1 and Python 3.12.16. Preserve LF and Python assertions. Build without external packages. Testing requires @napi-rs/canvas 0.1.100. The parser uses Acorn 8.19.0, available with this Node version via the explicit test-only `--expose-internals` option. Alternatively install the exact Acorn version locally. No application code depends on these test packages.

Start with two clean directories containing identical maintained inputs, excluding artifacts. The following example uses the extracted Source directory. Create the second directory before installing local test dependencies. Choose fresh locations for the second copy and reports.

```sh
set -eu
cp -R . ../Source-B
npm run build:history
npm run verify:history
(cd ../Source-B && npm run build:history && npm run verify:history)
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100 acorn@8.19.0
python -m pip install playwright==1.62.0 psutil==7.2.2
python -m playwright install firefox chromium
A=artifacts/rrs
B=../Source-B/artifacts/rrs
F=MappoStudio-RRS-05.html
S=f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a
T=tests/rco01
E=../repeat
mkdir "$E" "$E/worker" "$E/perf"
node "$T/freeze.cjs" "$A" "$B" "$E/frozen.json"
npm run test:rrs -- integrity
node tests/rrs/shoreline.cjs "$A/$F" tests/rrs/fixtures
```

Keep the frozen history checks available separately. The two HTML files supplied to the next command may live anywhere and have any names. A future candidate gets its own independently established digest. The reference is locked to RRS-05. Use the full pair for qualification. The optional `--focus` argument selects only Old Trails for diagnosis.

```sh
NODE_V8_COVERAGE="$E/v8" node --expose-internals --expose-gc "$T/compare.cjs" "$A/$F" "$B/$F" "$S" "$E/comparison.json"
node "$T/controls.cjs" "$A/$F" "$B/$F" "$A/MappoStudio-RDA-20.html" "$E/controls.json"
for engine in firefox chromium
do
  python -Bu "$T/browser.py" "$engine" "$A/$F" "$B/$F" "$S" "$E/$engine-ui.json"
  python -Bu "$T/workers/check.py" --browser "$engine" --sha256 "$S" --output "$E/worker/$engine.json" "$A/$F"
done
```

The browser tools honor FIREFOX, CHROMIUM and PLAYWRIGHT_BROWSERS_PATH. For a new implementation repeat the worker check against the candidate and its expected digest. A and B at this checkpoint have identical bytes. Both browser contexts operate offline with a single unmodified file. The worker check monitors live message replies and blocks the Placement worker in a separate page. See [workers](workers/README.md) for its scope.

The Node reader compares the live native plan, the entire document and serialized save except the top-level save time, all scatter and parcel placements, independent row order, the catalog, sizes and schema. It cross-opens each map's saved output in the other editor. Old Trails adds an edited group, deletion, undo, redo and explicit clearing. Reports include zero-based positions. The negative control deletes one result only inside an isolated throwaway test case. A second fixture differs in formatting but preserves behavior. Neither file is a release input.

The Node adapter finds the startup invocation structurally, before exposing internal methods in memory. The present adapter requires a single classic script with the current closure, startup and internal names. Unsupported structure fails with an adapter error. Implement a new test adapter if the candidate moves those boundaries. Keep the observable comparisons intact. The independent browser checks execute the actual unmodified application. The paired UI test reuses the original fixture interactions and compares five Wayfarers save snapshots and sampled pixel checks. Fresh Studio identities are verified within each run by reopen and across runs by object counts.

## Rebuild the inventory

```sh
node --max-old-space-size=2304 --expose-internals "$T/inventory/trace.mjs" "$A" "$E/trace.json"
python -B "$T/inventory/join.py" "$E/trace.json" "$E/inventory"
node --expose-internals "$T/inventory/observed.cjs" "$A/$F" "$E/inventory/inventory.json" "$E/comparison.json" "$E/v8" "$E/inventory/observed.json"
```

The tracer verifies the native assembly order and records a source position for all 287 elevation patch sections. It evaluates the maintained pre-12B builders, checks their result against stage 1, then reads the 52 stage outputs and final correction as evidence. No runtime source is extracted for use in a build.

- Each scoped name has a revision history. Named and assigned functions get individual entries. Anonymous callbacks stay within the closest named owner. Repeated names have occurrence suffixes. A rename or move may produce a removal and an addition. Binding and initialization order changes are also recorded.
- Local fingerprints exclude the bodies of separately tracked nested functions. Retained means that this local definition or removal survives in RRS-05. Superseded means that a later revision replaces the recorded text. A superseded revision can still contribute behavior. Use the later-owner chain, the stage contract and the test before changing it. Never infer dead code from this status.
- The inventory joins function parameters, call sites and assignment targets with the stage's owner, declared inputs, effects, final intent, override notes and relevant tests. The assignment list is lexical and cannot capture every indirect effect. The contract notes distinguish indirect evidence and missing original focused tests. The eight recovered stages require targeted fixtures as their features move.
- The observation report matches exact V8 function ranges for both editors in the fixed Node comparison. It does not credit browser-only activity or count an executed function as proof of correctness. An unobserved function still needs preservation. No automatic deletion follows from missing observations.
- History comparisons belong to the original pipeline. New-module proof must exercise the new candidate explicitly. Any unresolved behavior or unexpected difference blocks its migration milestone.

## Performance and replay

Collect timing and memory on a quiet Linux host with the same browser versions, camera, map and viewport. Run this alone. The measurements are an initial screen with four pairs per browser. The largest sample is also the measured p95. The thresholds and confirmation rule are fixed in the [measurement guide](performance/README.md).

```sh
python -Bu "$T/performance/baseline.py" "$A/$F" tests/rrs/fixtures/Old-Trails-RDA-15A.mappo.json "$E/perf/browser.json" --rounds 4
python -B "$T/performance/check.py" "$E/perf/browser.json"
python -B "$T/check_evidence.py" "$E"
```

For a fast evidence consistency check from the supplied Source directory, run `python -B tests/rco01/check_evidence.py ../Evidence` and `python -B tests/rco01/performance/check.py ../Evidence/perf/browser.json`. These commands recheck results without executing the app. The full commands above recreate them. The original build instructions and historical test sets remain in [the restoration guide](../../scripts/development/rrs/README.md).
