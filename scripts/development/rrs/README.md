# MappoStudio · Royal Restoration

**Frozen RRS-05 reference** · [Current preview instructions](../../../tests/rco08/README.md) · Schema 12 · 0.4.0-dev · 24 December 2026

Open `MappoStudio-RRS-05.html` offline. Open `Old-Trails-RRS-05.mappo.json` to see a restored Scattered rocks group at the center of the screen. Select the group, move it, undo, save and open the saved file again. This example uses a copy of Old Trails with only its camera changed.

## Rebuild from source

Run these commands from the project root. The tested build toolchain is Node 24.24.0, Git 2.56 and Python 3.12.16. Python uses its standard library. Set `PYTHON` to the interpreter path if needed. Preserve LF line endings, including for the native and residential inputs. The standalone itself needs only a desktop browser.

```sh
npm run build:history
npm run verify:history
```

The output is `artifacts/rrs/MappoStudio-RRS-05.html`. Verification checks the actual delivered bytes, rebuilds in a new temporary directory, compares all 52 stage hashes and the corrected output, and compares the final files byte for byte. Failed builds return a nonzero exit status. A previously verified file may still be present after failure.

For history and regression work run the following commands. The first one is useful in isolation when checking the eight recovered stages. The second creates all 52 intermediates and the final editor. Allow at least 300 MB for the outputs and another 300 MB for temporary test files.

```sh
node scripts/development/rrs/build.mjs --through RDA-12J
npm run build:history
```

The existing native build, frozen rollback, residential job and qualification workflows retain their roles. The restored editor is a separate **development preview**, like RDA-12B. The compatibility aliases build:rrs and verify:rrs now follow the direct preview. Use the history commands above only to reproduce the frozen reference. No migration, engine activation, merge or deployment is included.

## Source ownership and replay

| Stage | Maintained inputs | Check |
| --- | --- | --- |
| RRS-01 | Engine F and the existing residential source through RDA-12B, followed by eight modules in `recovered/` | Unique matches and exact SHA-256 at each step through 12J |
| RRS-02 | `stages/` sources for RDA-13 through 14, RV4, then RDA-15 and 15A | Exact file identity through RDA-15A |
| RRS-03 | RV5 followed by RDA-16 through 20, including both canopy files | Exact RDA-20 before any shoreline change |
| RRS-04 | Required input staging, unconditional canopy installation, final checks and `shoreline.mjs` | Reject missing sources, stale output and corruption. Exercise dry-bank placement and existing edits |
| RRS-05 | `tests/rrs/` and the locked final build | Offline editing, maps, World, artwork, picking and performance |

`history.json` is ordered by actual build parent. A stage must receive the verified previous output. Builders run in new directories with only their listed source inputs and the just-built parent. No ZIP, map, prebuilt stage, network download or third-party package is needed to build. The repository's original frozen rollback remains a required, verified native input. The script ignores generated intermediates already on disk.

The eight modules were reconstructed from adjacent audited snapshots. Their original test suites and build scripts were unavailable. The remaining 43 builders use their recovered source files. RDA-13C retains the original folder name `rda14`, RDA-14 uses `living14`, and RV4-11A uses `rv411fix`. RV4-01 and RV5-01 were measurements of existing builds. RV5-02 through RV5-05 share a single delivered build.

Keep verified historical stages frozen. Add subsequent preview changes as named source modules after the last verified boundary and register their output checks in the maintained builder. Use a separate stage for intentional visible changes. A hash mismatch needs investigation before revising a reference. Keep original examples unchanged and test the actual standalone.

## Shoreline behavior

RDA-16 removed a specific placement call while adding the current habitat system. RRS-04 queues an optional companion only for a qualifying boulder on a river or rocky freshwater bank. The deterministic roll selects a subset of eligible sites. The group uses the dry side, collision checks and height-independent footprint of the existing placement routine. The final pass respects exclusions and remaining capacity and still leaves all preexisting indices intact. Explicitly edited or cleared landscapes stay authoritative. A procedural layout may gain groups on reopen without changing the saved physical project. The original Old Trails save has 13 groups in RV5-08, zero in RDA-20 and 10 in RRS-05.

## Tests

Install the optional test dependencies separately. The example installs the canvas dependency locally without updating the root manifest. Playwright needs its browser packages. Existing compatible browser installations can use the environment settings in the test scripts.

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@0.1.100
python -m pip install playwright==1.62.0
python -m playwright install firefox chromium
npm run build:history
npm run test:rrs
python -Bu tests/rrs/browser/editor.py firefox artifacts/rrs/MappoStudio-RRS-05.html tests/rrs/fixtures
python -Bu tests/rrs/browser/editor.py chromium artifacts/rrs/MappoStudio-RRS-05.html tests/rrs/fixtures
python -B tests/rrs/performance/run.py artifacts/rrs/MappoStudio-RDA-20.html artifacts/rrs/MappoStudio-RRS-05.html artifacts/rrs/performance.json
```

The Node suites also run individually with `npm run test:rrs -- integrity decor history maps velocity world` and any subset of those names. The historical canopy check requires exact equality with RDA-19. The candidate check additionally accounts for precisely three appended groups on Wildmere. The 22-map test compares every prior independent record and parcel yard and allows only appended Scattered rocks. The road finish, ground settings and nine new object kinds are exercised together. `node tests/rrs/example.cjs` generates the close-up test save and two native renders. Run browser timing separately on a quiet host. See the performance test README for the measured intervals.

To reproduce the previous editor run `node scripts/development/rrs/build.mjs --through RDA-20`. The pre-repair file still has the shoreline omission. Do not downgrade newer saves to RDA-12B. The RRS steps introduce no new save format.
