# ROX Lab · Portable Windows x64 trial

This optional Tauri research shell is separate from the [Electron desktop application](../desktop/README.md). Its build is local only. Use the extracted Windows folder in a writable location. Leave `WebView2Loader.dll` next to `mappostudio-rox.exe`. WebView2 must be installed. The lab is unsigned and intended for local testing. The profile, including any recovery checkpoints you enable, stays in `rox-webview` beside the program. The browser editor and this lab have separate profiles.

Double-click the executable for JavaScript, `Run Rust.cmd` for strict WASM or `Test fallback.cmd` to exercise a broken module. The two switches are `--rust` and `--fallback`. Save a copy before switching. The lab offers no installer, file association, updater or Steam integration.

The Rust application hosts WebView2. Tauri serves the verified single-file editor through its local protocol. The page and its worker run the geometry module as WebAssembly. The native process does not execute the map calculation. Tauri capabilities are empty and the shell adds no file commands. The page retains its existing File and download controls.

## Rebuild using the local Windows GNU route

Start at the root of a fresh full source copy with Node 24.24.0, Rust 1.101.0 GNU x64 and its bundled linker. The Tauri dependency versions are 2.13.1 and tauri-build 2.8.1, pinned in the separate Cargo workspace. Offline builds require the dependencies from `desktop-rox/Cargo.lock` in the Cargo cache. Use the LLVM MinGW UCRT release 20261215 x86_64 and GNU MinGW binutils 2.47 in separate local directories. Give the two environment variables below their respective installation roots. These settings apply to the current PowerShell process.

```powershell
npm.cmd run build:rox
if ($LASTEXITCODE) { throw 'Build failed' }
npm.cmd run verify:rox
if ($LASTEXITCODE) { throw 'Verification failed' }
$pin = (Get-Content rox/trial-lock.json -Raw | ConvertFrom-Json).trial.sha256
node desktop-rox/stage.mjs artifacts/rox $pin
if ($LASTEXITCODE) { throw 'Desktop staging' }
$env:CARGO_TARGET_DIR = Join-Path $PWD 'desktop-rox/target'
$env:RUSTFLAGS = '-C linker=rust-lld -C linker-flavor=ld.lld'
$env:PATH = "$env:ROX_LLVM\bin;$env:ROX_GNU\bin;$env:PATH"
$env:RC = Join-Path $env:ROX_LLVM 'bin/x86_64-w64-mingw32-windres.exe'
$env:AR = Join-Path $env:ROX_GNU 'bin/ar.exe'
$env:CARGO_NET_OFFLINE = 'true'
cargo fmt --manifest-path desktop-rox/Cargo.toml -- --check
if ($LASTEXITCODE) { throw 'Formatting' }
cargo build --manifest-path desktop-rox/Cargo.toml --release --locked --offline -j 2
if ($LASTEXITCODE) { throw 'Desktop build' }
cargo clippy --manifest-path desktop-rox/Cargo.toml --release --locked --offline --no-deps -- -D warnings
if ($LASTEXITCODE) { throw 'Desktop Clippy' }
```

The release directory contains the executable and WebView2 loader. An earlier GNU link produced an access violation in a host build utility. The above linker choice worked here. Compiler paths and link metadata can affect executable bytes. Check that each new local build serves exactly the HTML pinned in `rox/trial-lock.json`. Earlier lab executables belong to their original research checkpoint.

## Replay acceptance from the source root

Use Node, Playwright 1.62.0 and Python 3.12.16. Run [the full ROX demonstration check](../ROX-LOCAL.md#rebuild-the-demonstration-and-exercise-it-offline) first. The fixture below is its raw synthetic river file. The numbered demonstration maps use a different camera.

```powershell
$exe = 'desktop-rox/target/release/mappostudio-rox.exe'
$river = '../fresh-proof/checks/recovery.json'
foreach ($mode in 'js','rust','fallback') {
    node tests/rox01/desktop.cjs $exe $river "../fresh-lab-$mode" $mode full
    if ($LASTEXITCODE) { throw "Lab $mode" }
}
```

The test copies the binary to each new directory, starts only that copy hidden, and attaches Playwright to an ephemeral loopback debugging port. It records the embedded bytes, counters, saved archive, reopened project, PNG export and recovery after process restart. The Python helper checks the process ID and exact binary path before asking that window to close. Ordinary launches do not enable that debugging interface.

To investigate pixel differences separately, set `$env:ROX_SOFTWARE_CANVAS='1'` in the test process and use new directories. Normal WebView2 exports can vary slightly between repeated runs of the same JS build. Compare map content independently and pin the rendering path when comparing PNGs. The distributed lab retains WebView2 defaults.
