// The reducer has no Playwright installation. Pin the headless shell entry
// from Playwright 1.56.1's browsers.json here and independently check the
// installed registry and the running process in every browser worker.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CHROMIUM, requireSupportedBrowser} from './native-browser-policy.mjs';

const require = createRequire(import.meta.url);
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const dependencies = json(new URL('./native-browser-deps/package.json', import.meta.url));
export const NATIVE_BROWSER = Object.freeze({
  engine: CHROMIUM, playwright: dependencies.devDependencies.playwright,
  revision: '1194', browserVersion: '141.0.7390.37'
});
export const RUNTIME_FILE = 'browser-runtime.json';

export function verifyNativeRuntime(runtime) {
  assert.deepEqual(runtime, NATIVE_BROWSER, 'Unexpected native browser runtime');
  return runtime;
}

export function observeNativeBrowser(browser) {
  const playwright = require('playwright/package.json').version;
  const core = require.resolve('playwright-core/package.json');
  assert.equal(json(core).version, playwright);
  const registry = json(join(dirname(core), 'browsers.json')).browsers;
  const shell = registry.filter(entry => entry.name === 'chromium-headless-shell');
  assert.equal(shell.length, 1);
  const engine = requireSupportedBrowser(browser.browserType().name());
  const browserVersion = browser.version();
  assert.equal(browserVersion, shell[0].browserVersion, 'Chromium differs from installed Playwright registry');
  return verifyNativeRuntime({engine, playwright, revision:shell[0].revision, browserVersion});
}

// Every worker contributes one runtime receipt, including lanes whose domain
// records carry no browser version. The retry digest covers this file too.
export function recordNativeBrowser(directory, browser, slot) {
  const dir = directory instanceof URL ? fileURLToPath(directory) : directory;
  const {source, sha256:build} = json(join(dir, 'manifest.json'));
  const runtime = observeNativeBrowser(browser);
  const {GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT, MAPPO_EXECUTION_ATTEMPT, MAPPO_PLAN_PROOF} = process.env;
  const row = {version:1, runtime, slot, source, build, runId:GITHUB_RUN_ID ?? null,
    planAttempt:Number(GITHUB_RUN_ATTEMPT ?? 0),
    executionAttempt:Number(MAPPO_EXECUTION_ATTEMPT ?? GITHUB_RUN_ATTEMPT ?? 0),
    digest:MAPPO_PLAN_PROOF ? JSON.parse(MAPPO_PLAN_PROOF).digest : null};
  writeFileSync(join(dir, RUNTIME_FILE), JSON.stringify(row, null, 2)+'\n', {flag:MAPPO_PLAN_PROOF?'wx':'w'});
  return runtime;
}

export function verifyRuntimeReceipt(row, context, slot) {
  const {source, build, runId, planAttempt, executionAttempt, digest} = context;
  assert.deepEqual(row, {version:1, runtime:NATIVE_BROWSER, slot, source, build, runId,
    planAttempt, executionAttempt, digest}, 'Mismatched Chromium runtime receipt');
  return row.runtime;
}
