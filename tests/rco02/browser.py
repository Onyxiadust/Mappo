"""Check a trusted, independently built RCO-02 candidate in an isolated offline page."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
WORKER_OBSERVER = ROOT / 'tests/rco01/workers/observe.js'
PRESET = ROOT / 'tests/rrs/browser/wildmere.json'
SOURCE = ROOT / 'src/consolidation/landscape/ground-detail.js'

# A missing fifth argument means Auto. The last row restores it on the same item.
CASES = [
    ['parcel:7', 3, 'scree', 100],
    ['parcel:7', 3, 'scree', 0],
    ['parcel:7', 3, 'scree', 66, 0],
    ['parcel:7', 3, 'scree', 0, 83],
    ['parcel:7', 3, 'scree', 100, 83],
    ['parcel:7', 4, 'scree', 100],
    ['parcel:7', 3, 'pine', 100],
    ['parcel:é', 3, 'scree', 100],
    ['parcel:7', 3, 'scree', 100],
]
# Exercise both exports via the same arguments in the source module and running bundle.
SAMPLE = """(api, rows) => rows.map(row => ({
    auto: api.automaticGround(...row.slice(0, 4)),
    effective: api.resolveGroundDetail(...row)
}))"""

# The native mount retires one static menu command and creates the editor controls.
# Count that lookup even if a second mount removes or replaces the first controls.
OBSERVE_MOUNT = """
(() => {
  const lookup = document.getElementById;
  window.editorStarts = 0;
  document.getElementById = function (id) {
    if (id === 'nw-context-related') window.editorStarts++;
    return lookup.call(this, id);
  };
})();
"""

LOADED = """async () => {
  const scripts = document.scripts, script = scripts[0];
  if (scripts.length !== 1 || script.hasAttribute('src') ||
      !['', 'text/javascript', 'application/javascript'].includes(script.type))
    throw Error('Expected a single classic inline script');
  const bytes = new TextEncoder().encode(script.textContent);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return {
    scriptSha256: Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join(''),
    scripts: scripts.length,
    editorStarts: window.editorStarts,
    mounts: ['nw-diagnostic-headline', 'nw-placement-tip', 'nw-add', 'nw-generation-studio']
      .map(id => document.querySelectorAll('#' + id).length),
    trace: window.workerTrace
  };
}"""


def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def source_outputs():
    js = f"""
      const api = await import(process.argv[1]);
      console.log(JSON.stringify(({SAMPLE})(api, JSON.parse(process.argv[2]))));
    """
    return json.loads(subprocess.check_output([
        'node', '--input-type=module', '--eval', js, SOURCE.as_uri(), json.dumps(CASES)
    ]))


def exercise(browser, path, report, expected, reference):
    context = browser.new_context(offline=True, service_workers='block',
                                  viewport={'width': 1432, 'height': 1000}, device_scale_factor=1)
    errors = report['errors'] = []
    requests = report['externalRequests'] = []
    url = path.as_uri()
    context.on('request', lambda r: requests.append(r.url)
               if r.url != url and not r.url.startswith(('blob:', 'data:')) else None)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('websocket', lambda ws: requests.append(ws.url))
    page.set_default_timeout(45000)
    setup = {'omitPlacement': False, 'landSeed': json.loads(PRESET.read_bytes())['seed']}
    page.add_init_script(script=OBSERVE_MOUNT + 'window.workerTest = ' + json.dumps(setup)
                         + ';\n' + WORKER_OBSERVER.read_text(encoding='utf-8'))
    try:
        response = page.goto(url)
        require(page.url == url, 'Document redirected')
        # Firefox does not always expose the navigation body on file URLs.
        if browser.browser_type.name == 'chromium':
            report['responseSha256'] = digest(response.body())
            require(report['responseSha256'] == report['sha256'], 'Page bytes changed')
        loaded = page.evaluate(LOADED)
        require(loaded['scriptSha256'] == report['expectedScriptSha256'], 'Wrong running script')
        require(page.evaluate("""() => typeof window.__rco02?.automaticGround === 'function' &&
                              typeof window.__rco02?.resolveGroundDetail === 'function'"""),
                'Missing RCO-02 ground detail exports')
        actual = page.evaluate('rows => (' + SAMPLE + ')(window.__rco02, rows)', CASES)
        report.update(cases=CASES, sourceOutputs=expected, outputs=actual)
        require(actual == expected, 'Ground detail differs from the imported source')

        # Check the actual in-page module against independently evaluated RRS-05
        # values. Different test inputs or a limited nine-row smoke pass cannot
        # substitute for the full matrix.
        values = page.evaluate("""keys => {
          const {automaticGround, resolveGroundDetail} = window.__rco02;
          return Array.from({length:101}, (_,n) => keys.map(key => {
            const v = automaticGround(...key,n);
            if (resolveGroundDetail(...key,n) !== v ||
                resolveGroundDetail(...key,n,0) !== 0 ||
                resolveGroundDetail(...key,n,73) !== 73 ||
                resolveGroundDetail(...key,n) !== v)
              throw Error('Incorrect Auto or override for ' + key + ' at ' + n);
            return v;
          }));
        }""", reference['keys'])
        require(values == reference['matrix'], 'Ground outputs differ from RRS-05')
        report['automaticDigest'] = digest(json.dumps(values,separators=(',',':')).encode())
        require(report['automaticDigest'] == reference['automaticDigest'], 'Wrong matrix identity')
        report['automaticChecks'] = sum(map(len,values))

        page.locator('#nw-add').click()
        page.locator('#nw-add-building').click()
        page.mouse.move(710, 415)
        page.wait_for_function("""() => {
          const tip = document.querySelector('#nw-placement-tip');
          return !tip.hidden && (tip.dataset.state === 'valid' ||
                 tip.textContent === 'Click to check and place');
        }""")
        report['placementTip'] = page.locator('#nw-placement-tip').inner_text()
        require(page.evaluate('workerTrace.previews > 0'), 'Missing Placement worker preview')
        page.keyboard.press('Escape')

        page.locator('#nw-generation-studio').click()
        page.locator('#earth-file').set_input_files(PRESET)
        page.locator('#earth-use:enabled').wait_for(timeout=210000)
        require(not page.locator('#studio-feedback').is_visible(), 'Studio warning')
        report.update(page.evaluate(LOADED))
        require(report['scriptSha256'] == report['expectedScriptSha256'], 'Script changed')
        require(report['editorStarts'] == 1 and report['mounts'] == [1] * 4, 'Editor mount count')
        trace = report['trace']
        require({w['name'] for w in trace['starts']} == {'Mappo Placement', 'Mappo Generation Studio'}
                and all(w['blob'] for w in trace['starts']), 'Missing or unexpected worker')
        require(all(trace[k] > 0 for k in ('previews', 'terrain', 'regional')),
                'Missing matched worker response for placement or Wildmere generation')
        require(not trace['errors'] and not errors, 'Worker or page error')
        require(not requests and page.url == url and len(context.pages) == 1, 'External activity')
        report['deferred'] = ['Mappo Ground worker is outside the native pilot']
    finally:
        context.close()


def run(args, report):
    source = args.html.resolve()
    data = source.read_bytes()
    report.update(browser=args.browser, candidate=source.name, sha256=digest(data), bytes=len(data))
    require(report['sha256'] == args.sha256, 'Candidate digest mismatch')
    scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>', data.decode('utf-8'), re.I | re.S)
    require(len(scripts) == 1, 'Expected one script in file')
    report['expectedScriptSha256'] = digest(scripts[0].replace('\r\n', '\n').replace('\r', '\n').encode())
    require(digest(PRESET.read_bytes()) == 'deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de',
            'Wildmere preset changed')
    report['moduleSha256'] = digest(SOURCE.read_bytes())
    reference = json.loads(args.reference.read_bytes())
    require(reference['passed'] and reference['module'] == report['moduleSha256']
            and reference['reference'] == 'f8be4c1dd4c07d184eadee434c4930d78d689b631f0cb132e5098388513df81a'
            and len(reference['keys']) == 214, 'Wrong reference evidence')
    expected = source_outputs()
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
        path = Path(folder).resolve() / 'pilot.html'
        path.write_bytes(data)
        opts = {'executable_path': os.getenv(args.browser.upper())}
        if args.browser == 'chromium':
            opts['args'] = ['--disable-gpu', '--disable-dev-shm-usage']
        browser = getattr(pw, args.browser).launch(**opts)
        report['version'] = browser.version
        try:
            exercise(browser, path, report, expected, reference)
        finally:
            browser.close()
        require(path.read_bytes() == data == source.read_bytes(), 'Candidate changed')
        require(report['moduleSha256'] == digest(SOURCE.read_bytes()), 'Source module changed')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('browser', choices=['firefox', 'chromium'])
    parser.add_argument('html', type=Path)
    parser.add_argument('sha256')
    parser.add_argument('reference', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.exists() or args.output.suffix != '.json':
        parser.error('Use a new .json report path')
    report = {'passed': False}
    try:
        run(args, report)
        report['passed'] = True
    finally:
        with args.output.open('x', encoding='utf-8') as file:
            json.dump(report, file, indent=2)
            file.write('\n')
    print('PASS', args.browser, report['version'], 'one script and editor, offline workers,',
          len(CASES), 'source comparisons,', report['automaticChecks'], 'reference values')
