# Household clearance replay

This test adapter accepts a complete packed lot and one item. It returns a JavaScript array or a RangeError with the original message. The editor instead reuses a prepared lot through a narrower WASM interface. Both use [the same Rust geometry](../../rox/geometry/src/lib.rs).

## Check the public fixtures

Start in the repository root. Use Node 24.24.0 and Rust 1.101.0. The native adapter checks 7,884 calls, including 7,460 successes, 259 rejected dimensions and 165 rejected lots. It also refuses two deliberate corruptions. The recordings are independent of the compiler.

```bash
set -euo pipefail
node rox/migration/portable.mjs --check
node --test tests/rox01/portable.test.mjs
node rox/migration/replay-recording.mjs rust/household-vacancy-rs/cases.jsonl
node tests/rox01/replay-port.mjs ../fresh-native-replay
```

The expanded fixture has SHA-256 `ca92220205c5fa428dc108126fcfd5c41c452b58f54d3a86fd14afa711f62181`. It contains 7,439 measured inputs, 29 intercepted calls, 220 generated inputs and 196 boundary inputs. The earlier 7,877-call recording is preserved separately.

## Verify with Rust Anything

Rust Anything fingerprints the raw text it records. That includes the absolute path of the test runner. The public recordings retain repository-relative provenance. [The original receipt](../../rox/evidence/ra-original-receipt.json) describes the private source recording. Pairing it with the normalized file would fail the tool’s integrity check.

To repeat the full check on Windows, install Rust Anything 6.5.0, Rust 1.101.0 GNU x64 with its WASM target and wasm-bindgen CLI 0.2.132. Cache the locked Cargo dependencies first. Use a new private directory outside the checkout.

```powershell
node rox/migration/record-proof.mjs ../fresh-private-recording
if ($LASTEXITCODE) { throw 'Recording verification failed' }
```

The script copies only the required inputs, exports all measured proposals and records the JavaScript answers with error text. It writes separate portable copies of `cases.jsonl` and `test-inputs.jsonl` and checks both against the repository. It runs the Rust contract tests, builds the adapter and asks the tool to compare the untouched raw recording. The first gate establishes the local test inventory and the second checks it. Keep the private folder and its audit entries out of Git.

The CLI can observe 114 of 114 source lines. Condition coverage and one error path are unknown. Its scalar canary cannot mutate these array answers and the tool does not fuzz this wasm-bindgen adapter. Keep those limitations with the results. For actual editing, see [the browser experiment](../../ROX-LOCAL.md).
