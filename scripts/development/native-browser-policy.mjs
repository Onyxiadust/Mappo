// Browser execution and current qualification share one inventory. Frozen
// evidence readers retain their own historical engine names and schemas.
export const CHROMIUM = 'chromium';
export const SUPPORTED_BROWSERS = Object.freeze([CHROMIUM]);

export function requireSupportedBrowser(value) {
  if (!SUPPORTED_BROWSERS.includes(value)) throw Error('Expected Chromium browser');
  return value;
}

// Standalone diagnostics accept one optional engine selector. Extra values
// must not turn a mixed browser request into a passing Chromium-only run.
export function browserArgument(args = process.argv.slice(2)) {
  if (!Array.isArray(args) || args.length > 1) throw Error('Expected at most one browser');
  return requireSupportedBrowser(args.length ? args[0] : CHROMIUM);
}

// Reject contradictory test-runner flags even when every domain assertion
// was copied from a passing API, blocker or rotation record.
export function completedBrowserRow(row) {
  return !!row && typeof row === 'object' && !Array.isArray(row) &&
    !row.skip && !row.skipped && !row.todo &&
    (!Object.hasOwn(row, 'status') || row.status === 'passed') &&
    (!Object.hasOwn(row, 'engine') || row.engine === CHROMIUM);
}

// Local diagnostics may select another Chromium build. Hosted qualification
// always uses the default, independently verified Playwright installation.
export function chromiumExecutable(path) {
  if (path === undefined) return;
  const name = typeof path === 'string' && path.split(/[\\/]/).at(-1);
  if (!name || !/^(?:chromium(?:-browser)?|chrome|google[- ]chrome(?:-stable| for testing)?|chrome-headless-shell|headless_shell)(?:\.exe)?$/i.test(name)) {
    throw Error('Expected a Chromium executable');
  }
  return path;
}
