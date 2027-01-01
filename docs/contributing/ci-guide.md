# Testing the New World draft

Use the [current policy](ci-policy.md) and [routing guide](../../tests/rdg04/README.md) on `feature/new-world-native-foundation`. Keep [PR #165](https://github.com/Onyxiadust/Mappo/pull/165) in draft. **Chromium** is the supported standalone browser. An Electron packaging change also needs checks using the packaged application.

## Choose the artifact

| Target | Local verification | What the check covers |
| --- | --- | --- |
| Current editor | `npm run build:preview` and `npm run verify:preview` | [RST-17](../../tests/current-preview.json) in `artifacts/preview/` is also the desktop editor. |
| Native editor | `npm run build` and `npm run verify` | The independent Schema 12 build in `artifacts/native-preview/` has its own coverage plan. |
| Desktop | [Packaging and local checks](../../desktop/README.md) | Electron on Linux and Windows uses the verified current editor, verified input hashes, a restricted application archive and Chromium FFmpeg. |
| Rust experiment | `npm run verify:trial -- --build` and [ROX playback](../../ROX-LOCAL.md) | Check the WASM payload, replay recorded calls and exercise the original and all three trial modes. |
| Historical control | [RRS instructions](../../scripts/development/rrs/README.md) | Reproduce the 52 frozen stages, retain original digests and compare the current editor independently. |

Use Node 24.24.0 and npm 11.21.3 for the preview, desktop and ROX. Native checks use Node 22.23.5 and npm 10.9.9. Use the [restoration workflow](../../.github/workflows/royal-restoration.yml) for history toolchains and Linux canvas package digests.

## Run locally

Check the [current preview guide](../../tests/rco08/README.md) for the Python and canvas dependencies. Install JavaScript Playwright from its own lock. Use a clean environment without executable overrides. The following Bash commands select only the headless Chromium shell.

```bash
set -euo pipefail
deps="$PWD/scripts/development/native-browser-deps"
npm ci --prefix "$deps" --include=dev --omit=optional --ignore-scripts --no-fund --no-audit
export NODE_PATH="$deps/node_modules${NODE_PATH:+:$NODE_PATH}"
node "$deps/node_modules/playwright/cli.js" install --only-shell chromium
```

For the hosted native and Rust jobs the [installer](../../scripts/development/native-browser-install.sh) uses a fresh destination and checks the complete Linux payloads for Chromium shell 1194 and FFmpeg 1011. Python preview tests use Playwright 1.62.0 with its own Chromium. Keep the two installations separate.

Run focused tests first. For a routing change run these Node 22 checks, then reproduce the full proposed push range and inspect every scheduled case. Some tests need real symlinks on Linux.

```bash
node scripts/development/velocity-catalog.mjs --check
node --test tests/rdg04/*.test.mjs tests/rdg05/*.test.mjs tests/rf02/*.test.mjs tests/rf03/*.test.mjs
node --test tests/native-security.test.js
```

With the preview toolchain installed and a fresh destination, verify the portable export independently. Rebuild from the extracted archive as well if you deliver a ZIP.

```bash
npm run build:preview
npm run verify:preview
name=$(node scripts/development/current-preview.cjs filename)
npm run pack:preview -- ../fresh-preview
(cd ../fresh-preview && npm run build:preview && npm run verify:preview)
cmp "artifacts/preview/$name" "../fresh-preview/artifacts/preview/$name"
cmp artifacts/preview/receipt.json ../fresh-preview/artifacts/preview/receipt.json
```

## Read the hosted results

- [Draft routing](../../.github/workflows/ci.yml) checks the candidate and draft state. The [push planner](../../scripts/development/native-push-routing.mjs) chooses the native route. Ordinary checks can escalate. Completed batches request `[native-batch]`.
- [Native Qualification](../../.github/workflows/native-successor.yml) checks 33 Node shards and 86 Scout browser jobs. The first 32 and remaining 54 browser jobs follow the measured assignment order. The core receipts cover Scout, the current API and current blockers. Validate the combined report and the full set of supplemental results.
- [Royal Restoration](../../.github/workflows/royal-restoration.yml) selects the [direct inventory](../../scripts/development/preview-push-routing.mjs). Full coverage includes seven history suites and 73 direct suites. Of the latter, 70 run against current inputs and three compare against frozen inputs. Check the platform jobs and their package identities when selected.
- [Security Sentinel](../../.github/workflows/native-security-sentinel.yml) screens changed text, checks workflow safety and audits the two npm locks. Read the dependency findings even when the job passes.
- [Royal Oxidation](../../.github/workflows/royal-oxidation.yml) runs when the isolated experiment, its shared sources, build inputs or behavioral checks change. Keep its proof separate from the default editor and desktop evidence.

For every route, match the repository, commit, run, plan, artifact digests and applicable attempt. Reject missing, conflicting, skipped or stale work. [Retry rules](../../tests/rdg04/README.md) allow an unchanged job to count only with verified matching inputs. Keep the original failure and all attempt numbers. Confirm the standalone SHA-256 after copying.

The [previous guide](https://github.com/Onyxiadust/Mappo/blob/f80869f9a104eb05b1380e06704a12f0c9880f4a/docs/contributing/ci-guide.md) records older CI names, markers and deployment procedures. Publication, activation, Grand and release actions each have separate approval gates.
