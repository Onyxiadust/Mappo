# ROX-02 · Offline toolchain check

This independent probe sends two integers through wasm-bindgen and checks for 42. It also tries plain JavaScript and a truncated payload in fresh offline Chromium pages. It rejects external requests and page errors. The editor uses its own WASM interface.

Run the following from this directory with Rust 1.101.0 and its WASM target, cached locked crates, wasm-bindgen CLI 0.2.132, Node 24.24.0 and Playwright 1.62.0 with the matching Chromium headless shell.

```powershell
cargo build --release --locked --offline --target wasm32-unknown-unknown --target-dir target
if ($LASTEXITCODE) { throw 'Probe build' }
wasm-bindgen --target no-modules --out-dir pkg target/wasm32-unknown-unknown/release/rox_probe.wasm
if ($LASTEXITCODE) { throw 'Probe bindings' }
node check.cjs
if ($LASTEXITCODE) { throw 'Offline probe' }
```

Three records should pass. Chromium has one JS result, one WASM result and one explicit fallback. These are toolchain checks only. Use the separate [full browser example](../../../ROX-LOCAL.md) to verify map processing.
