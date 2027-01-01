# Royal Oxidation

**The default editor is RST-17.** Its JavaScript runs offline in Chromium and in the [Electron desktop package](desktop/README.md). The separate ROX-01 file embeds a 26,977-byte Rust WebAssembly module. Only the fixed-obstacle checks for household yard items use it. This experiment does not change the save format, the normal compiler profile or the desktop application’s security policy.

## Try the river edit

Extract the demo ZIP, keep its folders together and open **Open ROX.html** in Chromium. Choose **Try Rust / WASM** or open `Editor/MappoStudio-ROX-01.html#rox=rust`. Open `Maps/01 River crossing.mappo.json`, select the river near the middle of the map and choose **Edit banks**. Move the marked corner 12 m east and 25 m north. At the included zoom that is 72 canvas pixels right and 150 up. Review and apply. The new bridge ends in `:8680`. Undo the edit, then compare with `Maps/02 With bridge.mappo.json`.

The [reference](tests/rst17/README.md) opens the same maps. Save a copy before switching. Open each mode in a new tab or reload after changing the fragment. The normal preview has no ROX object.

| Mode | What runs | JS batches | Rust batches | Substitutions |
| --- | --- | ---: | ---: | ---: |
| `#rox=js` or no fragment on the trial | JavaScript | 367 | 0 | 0 |
| `#rox=rust` | Require the embedded module and stop on load error | 0 | 367 | 0 |
| `#rox=fallback` | Deliberately damage the module to test recovery | 367 | 0 | 367 |

These counts are the changes during **review**, after opening the map. Inspect `__ROX.stats().operations.householdVacancy` before and after the edit. Strict Rust prepares 16 lots and tests 21,870 candidate positions. The independent `nativePrepared` and `nativeBatches` counters come from inside Rust. Generation Studio has a separate worker. Page counters alone cannot establish worker execution. The optional `#rox=rust&trace=1` mode adds instrumentation and should be kept out of latency comparisons.

## Reproduce the files

Use a clean checkout with LF line endings or an extracted source ZIP. Use Node 24.24.0 and npm 11.21.3. Both HTML builds use declared sources and need no network, server or Rust installation.

```bash
set -euo pipefail
npm run build:preview
npm run verify:preview
npm run build:rox
npm run verify:rox
```

| Output in `artifacts/` | Bytes | SHA-256 |
| --- | ---: | --- |
| `preview/MappoStudio-RST-17.html` | 5,517,114 | `3c47ac77da107654e0579db0a6d734192e6bd76470492dee15d95e72c51ad888` |
| `rox/MappoStudio-ROX-01.html` | 5,559,778 | `dba41fa0cf2b31d517a1dd6112ca5abac4d9227e0957d69c03153522213105cb` |

Compare both HTML files and both receipts with [the trial lock](rox/trial-lock.json). To test the minimal source export, run `npm run pack:preview -- ../fresh-inputs` and repeat the four HTML commands inside that new directory. Use the full source for Rust and the browser tests.

## Prove the Rust payload and recorded answers

Use Rust 1.101.0 with rustfmt, Clippy and the `wasm32-unknown-unknown` target. The two core crates use no registry dependencies.

```bash
set -euo pipefail
cargo fmt --manifest-path rox/Cargo.toml --all -- --check
cargo test --manifest-path rox/Cargo.toml --workspace --all-targets --locked --offline
cargo clippy --manifest-path rox/Cargo.toml --workspace --all-targets --locked --offline -- -D warnings
node --test tests/rox01/portable.test.mjs tests/rox01/evidence.test.mjs
npm run verify:trial -- --build
node tests/rox01/replay-port.mjs ../fresh-native-replay
```

The verifier checks the reviewed JavaScript and experimental providers, builds Rust offline, compares the exact embedded asset, verifies both HTML files and receipts, and replays 7,877 original and 7,884 expanded calls. The separate native adapter must reject both a changed result flag and a changed error. `node rox/kernel.mjs --check` verifies the import-free module without rewriting the asset. Its SHA-256 is `6b82ce841f82f6250600549e8d0afe20e3802beb70812b475a021b3449e27e5f`.

## Rebuild the demonstration and exercise it offline

Install the [locked JavaScript Playwright environment](docs/contributing/ci-guide.md#run-locally). Use Playwright 1.56.1 and its matching Chromium 141.0.7390.37 headless shell. Use a new output directory each time.

```bash
npm run test:rox -- ../fresh-proof
```

Open `../fresh-proof/demo/Open ROX.html`. The full test drives real pointer edits on the reference and all three trial modes. It checks fixed and live save times, reopened projects, both maps, distinct canvas images, five launcher layouts and four launches. It repeats Studio replacement, diagnostics, two decoration flows and recovery in each trial mode. `../fresh-proof/checks/summary.json` records the browser version, digests and executed cases. `--demo` after the output directory builds and tests the examples and launcher only.

## Limits and source

- [Geometry](rox/geometry/src/lib.rs) and the [browser adapter](rox/browser/src/lib.rs) reuse parsed geometry within a lot. [Packing](src/consolidation/rox/placement/batch.js) preserves binary64 inputs. JavaScript retains dynamic ordering, changing centers, general indexing, water rules, bridge decisions, authoring, rendering and persistence.
- The [experimental profile](src/consolidation/rox/profile.json) selects seven providers in three owners. Its [hosted checks](.github/workflows/royal-oxidation.yml) run independently of the packaged desktop tests. They use the whole push range, including renamed files. Complete qualification and changes to the trial, editor, build tools or shared fixtures trigger the proof. The seven-day `rox-proof.json` artifact records the commit, run, attempt, editor and receipt hashes, Rust replay totals and all 15 browser checks. It contains no saved maps.
- The [recording adapter](rust/household-vacancy-rs/README.md), [small toolchain probe](tests/rox01/probe/README.md) and [Windows WebView2 lab](desktop-rox/README.md) are optional research tools. They are outside the normal editor and the supported Electron packaging route.
- Read [the findings and handoff](docs/development/checkpoints/chromium-rox.md) for the original measurements, coverage, limitations and rollback. Performance gains were specific to one workload. The default remains JavaScript.
